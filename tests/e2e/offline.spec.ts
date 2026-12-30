import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

interface HostingConfig {
  hosting: { headers: { source: string; headers: { key: string; value: string }[] }[] };
}

let folder: string;
let builds: { first: string; second: string };

function build(outDir: string, translated: boolean): string {
  execFileSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], {
    env: { ...process.env, VITE_SHOW_TRANSLATED_GUIDANCE: String(translated) },
    stdio: 'pipe',
  });
  return outDir;
}

/** Serves a build like Firebase Hosting does, with the security headers from firebase.json. */
class Site {
  readonly requests: string[] = [];
  private readonly server: Server;

  constructor(public root: string) {
    const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8')) as HostingConfig;
    this.server = createServer((request, response) => {
      const path = new URL(request.url ?? '/', 'http://localhost').pathname;
      this.requests.push(path);
      for (const { source, headers } of hosting.headers) {
        if (source !== '**' && source !== path) continue;
        for (const { key, value } of headers) response.setHeader(key, value);
      }
      try {
        const file = join(this.root, path === '/' ? 'index.html' : path);
        const body = readFileSync(file);
        response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
        response.end(body);
      } catch {
        response.statusCode = 404;
        response.end();
      }
    });
  }

  async start(): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(0, 'localhost', resolve));
    return `http://localhost:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    if (this.server.listening) await new Promise((resolve) => this.server.close(resolve));
  }
}

const workerReady = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');

const cachedPaths = (page: Page) =>
  page.evaluate(async () => {
    const found: Record<string, string[]> = {};
    for (const name of await caches.keys()) {
      const requests = await (await caches.open(name)).keys();
      found[name] = requests.map((request) => request.url);
    }
    return found;
  });

test.beforeAll(() => {
  test.setTimeout(120_000);
  folder = mkdtempSync(join(tmpdir(), 'sankat-setu-e2e-'));
  builds = {
    first: build(join(folder, 'first'), false),
    second: build(join(folder, 'second'), true),
  };
});
test.afterAll(() => rmSync(folder, { recursive: true, force: true }));

test('opens and gives stored guidance with the server gone and the network off', async ({
  page,
  context,
}) => {
  const site = new Site(builds.first);
  const url = await site.start();
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto(url);
  await workerReady(page);
  expect(problems).toEqual([]);

  await context.setOffline(true);
  await site.stop();
  await page.reload();
  await expect(page.locator('#offline-note')).toContainText('Phone calls may still work');
  await expect(page.getByRole('link', { name: 'Call 112 now' })).toBeVisible();
  await expect(page.locator('details.topic')).toHaveCount(10);

  await page.getByLabel('What is happening?').fill('saans nahi le raha');
  await expect(page.locator('#reflex')).toContainText('Push hard and fast in the centre');
  await page.getByRole('button', { name: 'Get help steps' }).click();
  await expect(page.getByRole('alert')).toContainText('the AI check is unavailable');
  await expect(page.locator('#reflex')).toContainText('Push hard and fast in the centre');
  await expectNoAxeViolations(page);
});

test('caches only files of this build, never what a person typed', async ({ page }) => {
  const site = new Site(builds.first);
  const url = await site.start();
  await page.goto(url);
  await workerReady(page);
  await page.getByLabel('What is happening?').fill('PRIVATE-WORDS saap ne kaat liya');
  await expect(page.locator('#reflex')).toBeVisible();
  const caches = await cachedPaths(page);
  expect(Object.keys(caches)).toHaveLength(1);
  const paths = Object.values(caches)
    .flat()
    .map((cached) => {
      expect(cached.startsWith(`${url}/`)).toBe(true);
      return cached.slice(url.length).replace(/index-[\w-]{8}\./, 'index-HASH.');
    });
  expect(paths.sort()).toEqual([
    '/',
    '/assets/index-HASH.css',
    '/assets/index-HASH.js',
    '/favicon.svg',
    '/icons/icon-192.png',
    '/icons/icon-512-maskable.png',
    '/icons/icon-512.png',
    '/manifest.webmanifest',
  ]);
  await site.stop();
});

test('a new build replaces the old cache', async ({ page }) => {
  const site = new Site(builds.first);
  const url = await site.start();
  await page.goto(url);
  await workerReady(page);
  const [before] = Object.keys(await cachedPaths(page));
  site.root = builds.second;
  await page.reload();
  await expect
    .poll(async () => Object.keys(await cachedPaths(page)), { timeout: 15_000 })
    .not.toContain(before);
  expect(Object.keys(await cachedPaths(page))).toHaveLength(1);
  await site.stop();
});
