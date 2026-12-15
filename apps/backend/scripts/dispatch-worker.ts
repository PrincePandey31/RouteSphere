import dotenv from 'dotenv';import pg from 'pg';import {fileURLToPath} from 'node:url';import {setTimeout as sleep} from 'node:timers/promises';
dotenv.config({path:fileURLToPath(new URL('../../../.env',import.meta.url))});
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL missing');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:3000,statement_timeout:5000});let stopping=false;
process.on('SIGINT',()=>{stopping=true;});process.on('SIGTERM',()=>{stopping=true;});
async function once(){const db=await pool.connect();try{await db.query('BEGIN');const q=await db.query(`SELECT * FROM dispatch_jobs WHERE state='PENDING' AND available_at<=now() ORDER BY available_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`);const job=q.rows[0];if(!job){await db.query('COMMIT');return false;}await db.query('SAVEPOINT work');try{
 // Recheck the deadline and shipment state at execution; stale jobs do nothing.
 await db.query(`INSERT INTO delay_alerts(job_id) SELECT $1 FROM shipments WHERE organization_id=$2 AND id=$3 AND delivery_due_at=$4 AND status NOT IN ('DELIVERED','CANCELLED') AND delivery_due_at<=now() ON CONFLICT DO NOTHING`,[job.id,job.organization_id,job.shipment_id,job.due_at]);
 await db.query("UPDATE dispatch_jobs SET state='DONE',attempts=attempts+1,last_error=NULL WHERE id=$1",[job.id]);
 }catch{await db.query('ROLLBACK TO SAVEPOINT work');await db.query(`UPDATE dispatch_jobs SET attempts=attempts+1,state=CASE WHEN attempts+1>=5 THEN 'FAILED' ELSE 'PENDING' END,available_at=now()+make_interval(secs=>LEAST(60,power(2,attempts))::int),last_error='PROCESSING_FAILED' WHERE id=$1`,[job.id]);}
 await db.query('COMMIT');console.log(JSON.stringify({event:'dispatch_job_processed',jobId:job.id}));return true;
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}
try{console.log('RouteSphere dispatch worker running');while(!stopping){try{if(!await once())await sleep(1000);}catch{console.warn('Dispatch worker dependency unavailable');await sleep(3000);}}}finally{await pool.end();}
