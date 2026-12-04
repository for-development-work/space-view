import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = process.cwd();
const contentRoot = path.join(root, 'content');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(contentRoot, '.' + pathname);
  if (!file.startsWith(contentRoot + path.sep) && file !== path.join(contentRoot, 'sky.html')) {
    res.writeHead(403).end();
    return;
  }
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

let chrome;
let ws;
let tempProfile;
let nextId = 0;
const pending = new Map();
const events = new Map();
let sessionId;
const errors = [];
let frameCount = 0;

function emit(method, params) {
  for (const fn of events.get(method) || []) fn(params);
}
function on(method, fn) {
  if (!events.has(method)) events.set(method, []);
  events.get(method).push(fn);
}
function command(method, params = {}, session = sessionId) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('CDP command timed out: ' + method));
    }, 10000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params, ...(session ? { sessionId: session } : {}) }));
  });
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result?.value;
}
async function waitFor(predicate, description, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await predicate()) return;
    } catch {
      // Navigation can temporarily have no execution context; keep polling.
    }
    await delay(100);
  }
  throw new Error('Timed out waiting for ' + description);
}
async function jsonResponse(requestId, body) {
  await command('Fetch.fulfillRequest', {
    requestId,
    responseCode: 200,
    responseHeaders: [
      { name: 'Content-Type', value: 'application/json; charset=utf-8' },
      { name: 'Access-Control-Allow-Origin', value: '*' }
    ],
    body: Buffer.from(JSON.stringify(body)).toString('base64')
  });
}

try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;

  const executable = process.env.CHROME_BIN ||
    ['chromium', 'chromium-browser', 'google-chrome'].find(name => {
      const locations = ['/usr/bin/' + name, '/usr/local/bin/' + name];
      return locations.some(existsSync);
    });
  assert.ok(executable, 'Chromium executable is required (set CHROME_BIN if needed)');

  tempProfile = mkdtempSync(path.join(tmpdir(), 'space-view-chrome-'));
  chrome = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle',
    '--use-angle=swiftshader', '--remote-debugging-port=0',
    '--remote-allow-origins=*', '--user-data-dir=' + tempProfile,
    'about:blank'
  ], { stdio: 'ignore' });

  const portFile = path.join(tempProfile, 'DevToolsActivePort');
  await waitFor(() => existsSync(portFile), 'Chromium DevTools endpoint');
  const port = readFileSync(portFile, 'utf8').split(/\r?\n/)[0];
  const endpoint = await fetch(`http://127.0.0.1:${port}/json/version`).then(r => r.json());
  ws = new WebSocket(endpoint.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const item = pending.get(message.id);
      pending.delete(message.id);
      clearTimeout(item.timer);
      if (message.error) item.reject(new Error(message.error.message));
      else item.resolve(message.result || {});
    } else if (message.method) emit(message.method, message.params || {});
  });

  const target = await command('Target.createTarget', { url: 'about:blank' }, undefined);
  const attached = await command('Target.attachToTarget', { targetId: target.targetId, flatten: true }, undefined);
  sessionId = attached.sessionId;

  on('Runtime.exceptionThrown', event => {
    errors.push(event.exceptionDetails.exception?.description ||
      event.exceptionDetails.text || 'Uncaught browser exception');
  });
  on('Fetch.requestPaused', async event => {
    try {
      const url = event.request.url;
      if (url.includes('nominatim.openstreetmap.org/reverse')) {
        await jsonResponse(event.requestId, {
          address: { road: 'Test Road', suburb: 'Test District', city: 'Test City', country: 'Test Country' },
          display_name: 'Test Road, Test City'
        });
      } else if (url.includes('/api/interpreter')) {
        await jsonResponse(event.requestId, { elements: [] });
      } else {
        await command('Fetch.continueRequest', { requestId: event.requestId });
      }
    } catch (error) {
      errors.push('Network mock failed: ' + error.message);
    }
  });

  await command('Page.enable');
  await command('Runtime.enable');
  await command('Log.enable');
  await command('Network.enable');
  await command('Fetch.enable', {
    patterns: [
      { urlPattern: '*nominatim.openstreetmap.org/reverse*', requestStage: 'Request' },
      { urlPattern: '*overpass-api.de/api/interpreter*', requestStage: 'Request' },
      { urlPattern: '*overpass.kumi.systems/api/interpreter*', requestStage: 'Request' }
    ]
  });
  await command('Browser.grantPermissions', {
    origin, permissions: ['geolocation']
  }, null);
  await command('Emulation.setGeolocationOverride', {
    latitude: 37.7749, longitude: -122.4194, accuracy: 5
  });
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__smokeFrames=0;
      const originalRAF=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=function(callback){
        return originalRAF(function(time){window.__smokeFrames++;callback(time)});
      };
      window.__smokeRejections=[];
      addEventListener('unhandledrejection',event=>{
        window.__smokeRejections.push(String(event.reason?.stack||event.reason));
      });`
  });

  await command('Page.navigate', { url: origin + '/sky.html' });
  await waitFor(async () => await evaluate("typeof window.THREE !== 'undefined' && typeof window.Astronomy !== 'undefined'"), 'external astronomy and rendering libraries', 30000);
  await waitFor(async () => await evaluate("document.getElementById('go') !== null"), 'application DOM');
  await evaluate("document.getElementById('go').click()");
  await waitFor(async () => await evaluate("window.__smokeFrames > 10"), 'animation frames');
  await waitFor(async () => await evaluate("document.getElementById('info').textContent.includes('37.775')"), 'mock geolocation callback and sky update');
  await waitFor(async () => await evaluate("document.getElementById('loc').textContent.includes('Test City')"), 'mock reverse-geocoding response');

  const result = await evaluate(`({
    frames: window.__smokeFrames,
    info: document.getElementById('info').textContent,
    location: document.getElementById('loc').textContent,
    mapStatus: document.getElementById('mst')?.textContent || '',
    rejections: window.__smokeRejections
  })`);
  frameCount = result.frames;
  errors.push(...result.rejections.map(value => 'Unhandled rejection: ' + value));
  assert.ok(result.frames > 10, 'The animation loop should advance more than ten frames');
  assert.match(result.info, /37\.775/, 'The mocked observer location should reach the app state');
  assert.match(result.location, /Test City/, 'The mocked reverse-geocoding response should be handled');
  assert.equal(result.rejections.length, 0, 'No unhandled promise rejections should occur');
  assert.deepEqual(errors, [], 'No uncaught browser exceptions should occur');
  console.log('Browser smoke test passed:', JSON.stringify({
    frames: result.frames, info: result.info, location: result.location, mapStatus: result.mapStatus
  }));
} finally {
  try { if (ws && ws.readyState === WebSocket.OPEN) ws.close(); } catch {}
  if (chrome && chrome.exitCode === null) {
    const closed = new Promise(resolve => chrome.once('close', resolve));
    chrome.kill('SIGKILL');
    await Promise.race([closed, delay(3000)]);
  }
  if (tempProfile) {
    try {
      rmSync(tempProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch (error) {
      console.warn('Could not remove temporary Chromium profile:', error.message);
    }
  }
  await new Promise(resolve => server.close(resolve));
}
