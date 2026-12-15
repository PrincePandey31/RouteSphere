import dotenv from 'dotenv';
import pg from 'pg';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';
import { hashPassword } from '../src/security/crypto.js';
import { roles } from '../src/security/scope.js';
const root=new URL('../../../',import.meta.url);dotenv.config({path:fileURLToPath(new URL('.env',root))});
if(!process.env.DATABASE_URL)throw new Error('Missing DATABASE_URL');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL});
async function migrate(){const sql=await readFile(new URL('../migrations/002_security.sql',import.meta.url),'utf8');const hash=createHash('sha256').update(sql).digest('hex');const db=await pool.connect();try{await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(572002)');await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');const r=await db.query('SELECT checksum FROM schema_migrations WHERE version=$1',['002_security']);if(r.rowCount){if(r.rows[0].checksum!==hash)throw new Error('Applied migration checksum differs');}else{await db.query(sql);await db.query('INSERT INTO schema_migrations(version,checksum) VALUES($1,$2)',['002_security',hash]);}await db.query('COMMIT');console.log('Phase 2 migration ready');}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}
async function seed(){const db=await pool.connect();const local=new URL('.local/',root);const credentials=new URL('phase2-demo.json',local);await mkdir(local,{recursive:true});try{await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(572003)');const existing=await db.query("SELECT id FROM organizations WHERE slug IN ('routesphere-demo','routesphere-other')");if(existing.rowCount){await db.query('ROLLBACK');console.log('Demo organization exists; no data or passwords changed. Check .local/phase2-demo.json from original seed.');return;}
 const password=randomBytes(18).toString('base64url')+'!a1';const hashed=await hashPassword(password);const emails=['admin','dispatcher','driver','warehouse','customer'];const accounts=[];const sample:Record<string,unknown>={};
 for(const slug of ['routesphere-demo','routesphere-other']){const org=(await db.query('INSERT INTO organizations(slug,name) VALUES($1,$2) RETURNING id',[slug,slug])).rows[0].id;const users:Record<string,string>={};for(let i=0;i<roles.length;i++){const role=roles[i]!;const email=`${emails[i]}@${slug}.example`;users[role]=(await db.query('INSERT INTO users(organization_id,email,display_name,role,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING id',[org,email,emails[i],role,hashed])).rows[0].id;accounts.push({organization:slug,email,role});}
 const warehouse=(await db.query('INSERT INTO warehouses(organization_id,name) VALUES($1,$2) RETURNING id',[org,'Synthetic Indore depot'])).rows[0].id;await db.query('INSERT INTO warehouse_members VALUES($1,$2,$3)',[org,warehouse,users.WAREHOUSE_OPERATOR]);
 const vehicle=(await db.query('INSERT INTO vehicles(organization_id,registration,capacity_kg) VALUES($1,$2,1000) RETURNING id',[org,'DEMO-001'])).rows[0].id;
 const shipment=(await db.query("INSERT INTO shipments(organization_id,tracking_number,customer_id,warehouse_id,status,weight_kg) VALUES($1,$2,$3,$4,'ASSIGNED',100) RETURNING id",[org,slug+'-001',users.CUSTOMER,warehouse])).rows[0].id;
 await db.query('INSERT INTO assignments(organization_id,shipment_id,driver_id,vehicle_id) VALUES($1,$2,$3,$4)',[org,shipment,users.DRIVER,vehicle]);await db.query("INSERT INTO gps_events(organization_id,vehicle_id,event_key,observed_at,latitude,longitude) VALUES($1,$2,'synthetic-1',now(),22.72,75.86)",[org,vehicle]);
 const unassigned=(await db.query('INSERT INTO vehicles(organization_id,registration,capacity_kg) VALUES($1,$2,800) RETURNING id',[org,'DEMO-002'])).rows[0].id;sample[slug]={vehicle,unassigned,shipment};}
 // Write credentials before committing; remove stale file manually only if seed fails.
 await writeFile(credentials,JSON.stringify({password,accounts,sample},null,2),{flag:'wx',mode:0o600});await db.query('COMMIT');console.log('Synthetic demo tenants seeded. Credentials: .local/phase2-demo.json (never commit).');
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}
try{if(process.argv[2]==='migrate')await migrate();else if(process.argv[2]==='seed')await seed();else throw new Error('Choose migrate or seed');}finally{await pool.end();}
