import dotenv from 'dotenv';
import pg from 'pg';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/security/crypto.js';

const root = new URL('../../../', import.meta.url);

dotenv.config({
    path: fileURLToPath(new URL('.env', root))
});

const password = process.env.DEMO_NEW_PASSWORD;

if (!password || password.length < 12) {
    throw new Error('A password of at least 12 characters is required');
}

const credentials = new URL('.local/phase2-demo.json', root);
const demo = JSON.parse(await readFile(credentials, 'utf8'));

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL
});

const db = await pool.connect();

try {
    await db.query('BEGIN');

    let updated = 0;

    for (const slug of ['routesphere-demo', 'routesphere-other']) {
        for (const name of [
            'admin',
            'dispatcher',
            'driver',
            'warehouse',
            'customer'
        ]) {
            const email = `${name}@${slug}.example`;
            const hashed = await hashPassword(password);

            const result = await db.query(`
                UPDATE users AS u
                SET password_hash = $1
                FROM organizations AS o
                WHERE u.organization_id = o.id
                AND o.slug = $2
                AND u.email = $3
                RETURNING u.id
            `, [hashed, slug, email]);

            if (result.rowCount !== 1) {
                throw new Error(`Demo account not found: ${email}`);
            }

            await db.query(`
                UPDATE sessions
                SET revoked_at = now()
                WHERE user_id = $1
                AND revoked_at IS NULL
            `, [result.rows[0].id]);

            updated++;
        }
    }

    await db.query('COMMIT');

    demo.password = password;

    await writeFile(
        credentials,
        JSON.stringify(demo, null, 2),
        { mode: 0o600 }
    );

    console.log(`Successfully updated ${updated} demo accounts.`);
} catch (error) {
    await db.query('ROLLBACK');
    throw error;
} finally {
    db.release();
    await pool.end();
}
