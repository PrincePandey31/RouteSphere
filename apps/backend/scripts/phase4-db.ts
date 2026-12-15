import dotenv from 'dotenv';
import pg from 'pg';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
dotenv.config({path:fileURLToPath(new URL('../../../.env',import.meta.url))});
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL missing');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL});
const version='004_tracking_dispatch';
const sql=await readFile(new URL('../migrations/004_tracking_dispatch.sql',import.meta.url),'utf8');
const hash=createHash('sha256').update(sql).digest('hex');
try {const db=await pool.connect();try{await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(572002)');const prior=await db.query("SELECT 1 FROM schema_migrations WHERE version='003_operations'");if(!prior.rowCount)throw new Error('Apply Phase 3 migration first');const current=await db.query('SELECT checksum FROM schema_migrations WHERE version=$1',[version]);if(current.rowCount){if(current.rows[0].checksum!==hash)throw new Error('Applied migration checksum differs');}else{await db.query(sql);await db.query('INSERT INTO schema_migrations(version,checksum) VALUES($1,$2)',[version,hash]);}await db.query('COMMIT');console.log('Phase 4 migration ready. Demo passwords and existing shipments preserved.');}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}finally{await pool.end();}
