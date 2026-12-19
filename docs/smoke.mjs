import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { chromium } from 'playwright';
import { createApp } from '../server/src/app.js';
const root = fileURLToPath(new URL('../', import.meta.url));
const secret = 'browser-test-only-not-a-production-secret';
const email = 'demo-admin@example.test',
  password = 'LocalDemoPass!2026';
const mongo = await MongoMemoryServer.create({
  instance: {
    args: [
      ...(process.platform === 'win32' ? [] : ['--nounixsocket']),
      '--setParameter',
      'diagnosticDataCollectionEnabled=false',
    ],
  },
});
let server, browser;
try {
  execFileSync(process.execPath, ['src/seed.js'], {
    cwd: root + 'server',
    env: {
      ...process.env,
      MONGODB_URI: mongo.getUri(),
      JWT_SECRET: secret,
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
      ADMIN_NAME: 'Alex Morgan',
      SEED_DEMO: 'true',
      NODE_ENV: 'test',
    },
    stdio: 'inherit',
  });
  await mongoose.connect(mongo.getUri());
  server = createApp({
    jwtSecret: secret,
    clientOrigin: 'http://localhost:5173',
    serveClient: true,
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const screenshot = async (name) => {
    mkdirSync(root + 'screenshots', { recursive: true });
    await page.screenshot({
      path: root + 'screenshots/' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    });
  };
  const signin = async (mail, pass) => {
    await page.getByLabel('Email address').fill(mail);
    await page.getByLabel('Password', { exact: true }).fill(pass);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL(url + '/');
  };
  await page.goto(url);
  await heading('Welcome back').waitFor();
  await screenshot('01-login');
  await signin(email, password);
  await heading('Good to see you, Alex.').waitFor();
  await heading('Recent tickets').waitFor();
  await page.getByText('API gateway returning 502 errors').waitFor();
  await screenshot('02-dashboard');
  await page.getByRole('link', { name: 'All tickets', exact: true }).click();
  await page.getByRole('table').waitFor();
  await screenshot('03-ticket-list');
  await page.getByRole('combobox', { name: 'Priority filter' }).selectOption('Critical');
  await page.getByText('2 tickets · Page 1 of 1').waitFor();
  await page.getByRole('combobox', { name: 'Priority filter' }).selectOption('');
  await page.getByRole('textbox', { name: 'Search tickets' }).fill('VPN');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText('1 ticket · Page 1 of 1').waitFor();
  await page
    .getByRole('link', { name: 'VPN connection fails for remote team', exact: true })
    .click();
  await heading('VPN connection fails for remote team').waitFor();
  await page.getByRole('button', { name: 'Edit ticket', exact: true }).click();
  await page.getByLabel('Status', { exact: true }).selectOption('In Progress');
  await page.getByLabel('Assignee', { exact: true }).selectOption({ label: 'Alex Morgan' });
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Ticket updated successfully.').waitFor();
  await page
    .getByRole('textbox', { name: 'Comment', exact: true })
    .fill('Investigating VPN gateway logs. Will share an update.');
  await page.getByRole('button', { name: 'Post comment' }).click();
  await page.getByText('Comment added.').waitFor();
  await screenshot('04-ticket-detail');
  await page.getByRole('link', { name: 'My queue', exact: true }).click();
  await page.getByRole('table').waitFor();
  await page
    .getByRole('link', { name: 'VPN connection fails for remote team', exact: true })
    .waitFor();
  await page.getByRole('button', { name: 'New ticket', exact: true }).click();
  await heading('Create a ticket').waitFor();
  await screenshot('05-new-ticket');
  await page.getByLabel('Ticket title').fill('Browser smoke test issue');
  await page.getByLabel('Category', { exact: true }).selectOption('Application');
  await page
    .getByLabel('Description', { exact: false })
    .fill('Created through the real React UI and saved to MongoDB.');
  await page.getByRole('button', { name: 'Create ticket', exact: true }).click();
  await heading('Browser smoke test issue').waitFor();
  await page.getByText('Ticket created successfully.').waitFor();
  await page.reload();
  await heading('Browser smoke test issue').waitFor();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete ticket', exact: true }).click();
  await page.waitForURL(url + '/tickets');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await heading('Welcome back').waitFor();
  await page.getByRole('link', { name: 'Create account' }).click();
  await page.getByLabel('Full name').fill('Browser Requester');
  await page.getByLabel('Email address').fill('browser-requester@example.test');
  await page.getByLabel('Password', { exact: true }).fill('Requester-Test123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await heading('Good to see you, Browser.').waitFor();
  await page.getByText('Your workspace is ready').waitFor();
  await page.getByRole('link', { name: 'My tickets', exact: true }).click();
  await page.getByText('No tickets found').waitFor();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await signin(email, password);
  await heading('Recent tickets').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).waitFor();
  await screenshot('06-mobile-dashboard');
  if (
    await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth,
    )
  )
    console.error(
      'Mobile overflow:',
      await page.evaluate(() =>
        [...globalThis.document.querySelectorAll('*')]
          .filter((e) => e.getBoundingClientRect().right > globalThis.innerWidth + 1)
          .slice(0, 20)
          .map((e) => [e.tagName, e.className, e.getBoundingClientRect().right]),
      ),
    );
  assert.equal(
    await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth,
    ),
    false,
    'Page must not overflow horizontally on mobile',
  );
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'All tickets', exact: true }).click();
  await page.getByRole('table').waitFor();
  assert.equal(
    await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth,
    ),
    false,
    'Tickets page must not overflow horizontally on mobile',
  );
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  console.log(
    'PASS: login, dashboard, filter, search, assignment, status, comments, queue, create, reload, delete, registration, scope, responsive navigation and screenshots.',
  );
} finally {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
}
