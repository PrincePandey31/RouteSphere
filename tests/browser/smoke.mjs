import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const demo = JSON.parse(
    fs.readFileSync(
        new URL('../../.local/phase7-demo.json', import.meta.url),
        'utf8'
    )
);

const base = process.env.RS7_WEB_URL ??
    'http://127.0.0.1:3097';

const browser = await chromium.launch({
    headless: true,
    ...(process.env.RS7_BROWSER === 'chrome'
        ? { channel: 'chrome' }
        : {})
});

try {
    for (const role of ['FLEET_ADMIN', 'CUSTOMER']) {
        console.log('Testing browser role:', role);

        const account = demo.accounts.find(
            a => a.organization === 'routesphere-demo'
                && a.role === role
        );

        assert(account, 'Missing demo account: ' + role);

        const page = await browser.newPage();

        try {
            await page.goto(base + '/login', {
                waitUntil: 'load'
            });

            await page.getByRole('button', {
                name: 'Sign in',
                exact: true
            }).and(page.locator(':enabled')).waitFor({
                timeout: 30000
            });

            await page.getByLabel('Organization slug')
                .fill(account.organization);

            await page.getByLabel('Email', { exact: true })
                .fill(account.email);

            await page.getByLabel('Password', { exact: true })
                .fill(demo.password);

            const responsePromise = page.waitForResponse(
                r => new URL(r.url()).pathname === '/api/security/login'
                    && r.request().method() === 'POST',
                { timeout: 30000 }
            );

            await page.getByRole('button', {
                name: 'Sign in',
                exact: true
            }).click();

            const response = await responsePromise;

            console.log('Login HTTP status:', response.status());

            if (!response.ok()) {
                const data = await response.json().catch(() => ({}));
                throw new Error(
                    'Login failed: HTTP ' + response.status()
                    + ' ' + (data.error?.code ?? 'UNKNOWN')
                );
            }

            const signOut = page.getByRole('button', {
                name: 'Sign out',
                exact: true
            });

            await signOut.waitFor({ timeout: 30000 });

            const nav = page.getByRole('navigation', {
                name: 'Workspace'
            });

            await nav.getByRole('button', {
                name: 'Shipments',
                exact: true
            }).waitFor();

            assert.equal(
                await nav.getByRole('button', {
                    name: 'Fleet',
                    exact: true
                }).count(),
                role === 'FLEET_ADMIN' ? 1 : 0
            );

            await signOut.click();

            await page.getByRole('button', {
                name: 'Sign in',
                exact: true
            }).waitFor({ timeout: 30000 });

            console.log('PASS browser ' + role);
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
