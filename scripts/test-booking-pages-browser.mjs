import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';

if (typeof WebSocket === 'undefined') throw new Error('Browser smoke requires Node 22+ native WebSocket.');

const exportRoot = resolve('.next-pages');
await stat(join(exportRoot, 'reservation', 'index.html'));

function findBrowser() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  const candidates = process.platform === 'win32'
    ? ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe']
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return candidates.find(existsSync);
}

const executable = findBrowser();
if (!executable) throw new Error('Google Chrome/Chromium is required for the Pages hydration smoke.');

const mimeTypes = {
  '.jpg': 'image/jpeg', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2',
};
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    if (!pathname.startsWith('/nhahang/')) { response.writeHead(404).end(); return; }
    let relative = pathname.slice('/nhahang/'.length);
    const routePayload = basename(relative).match(/^__next\.(.+)\.__PAGE__\.txt$/);
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    else if (!extname(relative)) relative += '/index.html';
    let file = resolve(exportRoot, relative);
    if (!file.startsWith(`${exportRoot}${sep}`)) { response.writeHead(404).end(); return; }
    if (!existsSync(file) && routePayload) {
      // Next's Windows export nests segment payloads; Linux keeps dotted filenames.
      const segments = routePayload[1].split('.');
      file = resolve(exportRoot, dirname(relative), `__next.${segments.shift()}`, ...segments, '__PAGE__.txt');
      if (!file.startsWith(`${exportRoot}${sep}`)) { response.writeHead(404).end(); return; }
    }
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': mimeTypes[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});

const tempProfile = await mkdtemp(join(tmpdir(), 'mocvi-pages-chrome-'));
let chrome;
let socket;
let nextId = 0;
const pending = new Map();
const requests = [];
const sameOriginFailures = [];
const runtimeErrors = [];

try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  const address = server.address();
  const siteOrigin = `http://127.0.0.1:${address.port}`;
  let debugOutput = '';
  chrome = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', '--remote-allow-origins=*', `--user-data-dir=${tempProfile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', chunk => { debugOutput += chunk; });
  const endpointDeadline = Date.now() + 90000;
  let debuggerPort;
  while (Date.now() < endpointDeadline && !debuggerPort) {
    debuggerPort = debugOutput.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//)?.[1];
    if (!debuggerPort) await new Promise(resolveWait => setTimeout(resolveWait, 100));
  }
  assert.ok(debuggerPort, `Chrome did not expose a local DevTools endpoint: ${debugOutput.slice(-500)}`);

  const debugOrigin = `http://127.0.0.1:${debuggerPort}`;
  const created = await fetch(`${debugOrigin}/json/new?about%3Ablank`, { method: 'PUT' });
  assert.equal(created.status, 200, 'Create an isolated headless page');
  const target = await created.json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', rejectOpen, { once: true });
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const callbacks = pending.get(message.id);
      if (callbacks) {
        clearTimeout(callbacks.timer);
        pending.delete(message.id);
        if (message.error) callbacks.reject(new Error(message.error.message));
        else callbacks.resolve(message.result);
      }
    }
    if (message.method === 'Network.requestWillBeSent') requests.push({ url: message.params.request.url, method: message.params.request.method });
    if (message.method === 'Network.responseReceived' && message.params.response.status >= 400 && message.params.response.url.startsWith(siteOrigin)) {
      sameOriginFailures.push({ status: message.params.response.status, url: message.params.response.url });
    }
    if (message.method === 'Runtime.exceptionThrown') runtimeErrors.push(message.params.exceptionDetails.text);
  });

  function send(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolveCommand, rejectCommand) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        rejectCommand(new Error(`DevTools command timed out: ${method}`));
      }, 45000);
      pending.set(id, { resolve: resolveCommand, reject: rejectCommand, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  async function waitFor(expression, message, timeoutMs = 30000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const value = await evaluate(expression);
      if (value) return value;
      await new Promise(resolveWait => setTimeout(resolveWait, 100));
    }
    throw new Error(`Timed out waiting for ${message}`);
  }
  async function navigate(path) {
    const url = `${siteOrigin}${path}`;
    await send('Page.navigate', { url });
    await waitFor(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`, `document load: ${path}`);
  }
  async function setViewport(width) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width <= 704 });
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

  for (const width of [320, 390, 704, 1440]) {
    await setViewport(width);
    for (const route of ['', 'spaces/', 'contact/', 'menu/', 'reservation/?floor=floor-2&table=T2-B07']) {
      await navigate('/nhahang/' + route);
      const content = await evaluate('document.querySelector("main").innerText');
      assert.match(content, /Thu Cúc/);
      assert.doesNotMatch(content, /Mộc Vị|Mộc Gia|Mộc Tĩnh|Mộc Thượng|T2-B07/);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), route + ' overflow at ' + width);
      if (route === '' || route === 'contact/') {
        await waitFor('document.querySelector("main img")?.naturalWidth > 0', 'gate photo');
        assert.ok(await evaluate('document.querySelector("main img").src.endsWith("/thu-cuc-gate.jpg")'));
      }
      if (route === 'spaces/') {
        for (const area of ['Chòi ven sông', 'Sàn gỗ', 'Nhà kính', 'C01–C06', 'S01–S18', 'N01–N06']) assert.ok(content.includes(area));
        await evaluate('Promise.all([...document.querySelectorAll("main img")].map(img => { img.loading = "eager"; return img.decode(); }))');
        const photos = await evaluate('[...document.querySelectorAll("main article img")].map(img => [img.getAttribute("src"), img.naturalWidth, img.naturalHeight, img.closest("a")?.href === img.src])');
        assert.deepEqual(photos, ['choi', 'san-go', 'nha-kinh-ngoai'].map(name => ['/nhahang/images/restaurant/thu-cuc-' + name + '.webp', 1536, 1024, true]));
        assert.ok(await evaluate('Array.from(document.images).some(img => img.src.endsWith("/nhahang/thu-cuc-plans/tong-the.webp") && img.naturalWidth === 1400)'));
        assert.doesNotMatch(content, /Ảnh minh họa phục dựng/);
      }
      if (route === 'contact/' || route.startsWith('reservation')) {
        assert.equal(await evaluate('document.querySelector("main a[href^=tel]")?.getAttribute("href")'), 'tel:0988178118');
        assert.equal(await evaluate('!!document.querySelector("main form, .floor-plan-section, #preview-floor")'), false);
      }
      if (route === 'menu/') {
        assert.equal(await evaluate('document.querySelectorAll("main img").length'), 0);
        for (const value of ['Salad rong biển trứng cua', '55.000', 'đĩa', '960.000', 'mâm']) assert.ok(content.includes(value), value);
        await evaluate('document.querySelector("input[type=search]").focus()');
        await send('Input.insertText', { text: 'lau ga' });
        await waitFor('!document.querySelector("main").innerText.includes("Salad rong biển") && document.querySelector("main").innerText.includes("650.000")', 'menu search');
      }
    }
  }
  for (const n of [1, 2, 3]) {
    await navigate('/nhahang/spaces/floor-' + n + '/');
    assert.ok(await evaluate('document.querySelector("main").innerText.includes("Chòi ven sông") && !document.querySelector(".floor-plan-section")'));
  }
  await navigate('/nhahang/spaces/');
  const expectedPlans = [
    ['Chòi lá', 'choi-la', 'C', 1, 6],
    ['Sàn gỗ · Nền gạch', 'san-go-nen-gach', 'S', 1, 12],
    ['Sàn gỗ · Nền gỗ', 'san-go-nen-go', 'S', 13, 6],
    ['Nhà kính', 'nha-kinh', 'N', 1, 6],
  ];
  for (const [label, image, prefix, start, count] of expectedPlans) {
    const region = 'document.querySelector("[role=region]")';
    await evaluate(`[...document.querySelectorAll('main button')].find(button => button.textContent === ${JSON.stringify(label)})?.click()`);
    await waitFor(`${region}?.getAttribute('aria-label') === ${JSON.stringify(label)}`, label);
    const codes = await evaluate(`[...${region}.querySelectorAll('button')].map(button => button.textContent)`);
    assert.deepEqual(codes, Array.from({ length: count }, (_, i) => prefix + String(start + i).padStart(2, '0')));
    const metadata = await evaluate(`(async () => {
      const img = ${region}.querySelector('img');
      img.loading = 'eager';
      await img.decode();
      return [img.getAttribute('src'), img.naturalWidth, img.naturalHeight];
    })()`);
    assert.deepEqual(metadata, ['/nhahang/thu-cuc-plans/' + image + '.webp', 1400, 788]);
  }
  await navigate('/nhahang/reservation/?ban=N06');
  await waitFor('document.querySelector("[role=status]")?.textContent.includes("Bàn N06")', 'valid table reference');
  assert.equal(await evaluate('document.querySelector("main a[href^=tel]")?.getAttribute("href")'), 'tel:0988178118');
  await navigate('/nhahang/reservation/?ban=T2-B07');
  await waitFor('document.querySelector("[role=region]")?.getAttribute("aria-label") === "Tổng thể nhà hàng"', 'unknown table reference');
  assert.equal(requests.some(r => r.method === 'POST' || r.url.includes('/api/bookings')), false);
  assert.deepEqual(sameOriginFailures, []);
  assert.deepEqual(runtimeErrors, []);
  console.log('PASS Pages: public navigation, hotline, search, pricing, four widths, no legacy booking or submissions.');
} finally {
  socket?.close();
  for (const callback of pending.values()) clearTimeout(callback.timer);
  if (chrome && chrome.exitCode === null) {
    await new Promise(resolveExit => {
      chrome.once('exit', resolveExit);
      chrome.kill('SIGTERM');
      setTimeout(resolveExit, 5000).unref();
    });
  }
  await new Promise(resolveClose => server.close(resolveClose));
  assert.ok(tempProfile.startsWith(join(tmpdir(), 'mocvi-pages-chrome-')), 'Cleanup only the generated isolated profile');
  await rm(tempProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
