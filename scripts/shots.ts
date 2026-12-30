/**
 * Plays a game with virtual players, draws every different moment of it in headless Chrome, on the TV and on phones of
 * several sizes, and lists what is cut off. Needs no server: npm run shots -- skulls --players 3,6
 */
import { spawn, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { mock } from 'node:test';
import { pathToFileURL } from 'node:url';
import { WebSocket } from 'ws';
import type { GameDefinition, Player } from '../src/server/game.ts';
import type { PhoneState, TvState } from '../src/shared/protocol.ts';

const CHROME = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
const NAMES = ['Maximiliano', 'Ana', 'Wilhelmina', 'Bo', 'Christopher', 'Eva', 'Bartholomew', 'Gus', 'Alexandrina', 'Jo'];
const PHONES = [[320, 460], [375, 553], [740, 330]];
/** What a keyboard leaves. Only for screens where people type. */
const TYPING = [375, 290];
const SAID = 'This is about as long as a subtitle can be, so it shows what Norbert covers while he is complaining about you.';
const TABS = 6;
const MOST = 48;

const [id, ...flags] = process.argv.slice(2);
const flag = (name: string) => (flags.includes(`--${name}`) ? flags[flags.indexOf(`--${name}`) + 1] : undefined);
if (!id || !CHROME) {
  console.error(id ? 'Set CHROME to the path of Chrome.' : 'npm run shots -- <game id> [--players 3,6] [--only tv|phone] [--match <text>] [--out <folder>]');
  process.exit(1);
}
const out = resolve(flag('out') ?? join(tmpdir(), `shots-${id}`));
const only = flag('only');
const match = flag('match');
const temp = mkdtempSync(join(tmpdir(), 'shots-'));
process.env.DATA_DIR = join(temp, 'data');

const module = await import(pathToFileURL(resolve(`src/games/${id}/server.ts`)).href);
const game = Object.values(module).find((v) => (v as GameDefinition)?.id === id) as GameDefinition;
const { Room } = await import('../src/server/room.ts');
const { Narrator } = await import('../src/server/narrator.ts');

class Screen extends EventEmitter {
  OPEN = 1;
  readyState = 1;
  constructor(private got: (state: any) => void) { super(); }
  send(raw: string) {
    const msg = JSON.parse(raw);
    if (msg.t === 'state') this.got(msg);
  }
  close() {}
  act(a: string, v?: unknown) { this.emit('message', JSON.stringify({ t: 'act', a, v })); }
}

interface Moment { name: string; state: TvState | PhoneState; size: number }

/** Two states with the same shape look alike, so only the one with the most in it is drawn. */
function shapeOf(state: TvState | PhoneState) {
  const { scene, data } = state.view;
  const shape = Object.entries((data ?? {}) as Record<string, unknown>).map(([key, v]) => {
    if (typeof v === 'string' && /^(phase|stage|step|kind|mode|role|result)$/.test(key)) return `${key}=${v}`;
    return v === undefined || v === null || v === false || (Array.isArray(v) && !v.length) ? '' : key;
  });
  return [scene.replace(/^\d+:/, '').split('-')[0], state.opening ?? '', ...shape].filter(Boolean).join(' ');
}

async function play(count: number) {
  const moments = { tv: new Map<string, Moment>(), phone: new Map<string, Moment>() };
  const keep = (map: Map<string, Moment>) => (state: any) => {
    if (state.game !== id) return;
    const key = shapeOf(state);
    const size = JSON.stringify(state.view.data ?? {}).length;
    if (size > (map.get(key)?.size ?? -1)) map.set(key, { name: `${count}p ${key}`, state, size });
  };
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e12 });
  const studio = { clip: () => undefined, whenReady: async () => {}, wake() {} };
  const narrator = new Narrator(studio as any);
  const room = new Room({ code: 'ABCD', joinUrl: 'http://game.test/ABCD', qr: '', games: [game], narrator, version: 'dev', update: () => undefined });
  room.addTv(new Screen(keep(moments.tv)) as any, false);
  const phones = NAMES.slice(0, count).map((name, i) => {
    const phone = new Screen(keep(moments.phone));
    room.join(phone as any, name, undefined, i);
    return phone;
  });
  phones[0].act('room:start', id);
  for (let i = 0; i < 20; i++) await Promise.resolve();
  const running = () => (room as any).game as { run: { autoplay(p: Player): void; tvView(): { scene: string } }; players: Player[] } | undefined;
  if (!running()) throw new Error(`${id} did not start with ${count} players`);
  for (let second = 0, after = 0; second < 7200 && after < 12; second++) {
    const now = running()!;
    if (second === 60) phones[0].act('room:ready');
    if (now.run.tvView().scene === 'final') after++;
    now.players.forEach((p) => now.run.autoplay(p));
    mock.timers.tick(1000);
  }
  room.dispose();
  mock.timers.reset();
  return moments;
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const FAKE_SOCKET = `
  window.__name = (f) => f;
  window.WebSocket = class { constructor() { this.readyState = 0; window.__ws = this; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); window.__ready = true; }, 0); } send() {} close() {} };
  window.WebSocket.OPEN = 1;
  window.__errors = [];
  addEventListener('error', (e) => window.__errors.push(e.message));
  if (location.pathname === '/ABCD') { localStorage.setItem('party:name', 'Ana'); localStorage.setItem('party:token:ABCD', 'x'); }
  window.__show = (msg) => window.__ws.onmessage({ data: JSON.stringify(msg) });`;

/** Tabs in the background don't animate, so this jumps to the end of what isn't endless. */
const FINISH = `document.getAnimations().forEach((a) => { const t = a.effect && a.effect.getComputedTiming(); if (t && t.endTime !== Infinity) a.finish(); })`;

/** Runs in the page. Lists texts that are off the screen, cut by their box, on top of each other, or too small to tap. */
function audit(tv: boolean) {
  const found: string[] = [...(window as any).__errors.map((e: string) => `ERROR ${e}`)];
  const scope = document.querySelector(tv ? '.scene:not(.leaving)' : '#app') ?? document.body;
  const full = tv || document.body.classList.contains('full');
  const short = (text: string) => `"${text.trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const visible = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.1) return false;
    }
    return true;
  };
  const texts: { text: string; r: DOMRect; el: Element }[] = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement!;
    if (!node.textContent!.trim() || !visible(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (!r.width) continue;
    texts.push({ text: node.textContent!, r, el });
    if (r.left < -2 || r.right > innerWidth + 2 || (full && (r.top < -4 || r.bottom > innerHeight + 4))) found.push(`off screen: ${short(node.textContent!)}`);
    for (let e: Element | null = el; e && e !== scope; e = e.parentElement) {
      const s = getComputedStyle(e);
      const box = e.getBoundingClientRect();
      const tall = r.height * 0.3;
      const cutX = s.overflowX === 'hidden' && (r.left < box.left - 3 || r.right > box.right + 3);
      const cutY = (s.overflowY === 'hidden' || (full && s.overflowY === 'auto')) && (r.top < box.top - tall || r.bottom > box.bottom + tall);
      if (cutX || cutY) {
        found.push(`cut off: ${short(node.textContent!)} by .${e.className}`);
        break;
      }
    }
    if (tv && r.left < 260 && r.bottom > 860) found.push(`on top of Norbert: ${short(node.textContent!)}`);
    if (tv && !el.closest('svg') && parseFloat(getComputedStyle(el).fontSize) < 20) found.push(`too small for a TV: ${short(node.textContent!)}`);
  }
  texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => {
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 6 && y > Math.min(a.r.height, b.r.height) * 0.45) found.push(`overlap: ${short(a.text)} and ${short(b.text)}`);
  }));
  if (!tv) for (const b of scope.querySelectorAll('button')) {
    const r = b.getBoundingClientRect();
    if (visible(b) && r.width && (r.height < 32 || r.width < 32)) found.push(`hard to tap: ${short(b.textContent || b.getAttribute('aria-label') || '')} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  if (!tv && document.documentElement.scrollWidth > innerWidth + 1) found.push('scrolls sideways');
  return [...new Set(found)].slice(0, 8);
}

async function browser() {
  const chrome = spawn(CHROME!, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(temp, 'chrome')}`, '--autoplay-policy=no-user-gesture-required',
    '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-device-scale-factor=1', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  process.on('exit', () => chrome.kill());
  const url = await new Promise<string>((ok, fail) => {
    let log = '';
    chrome.stderr!.on('data', (chunk) => {
      const found = /ws:\/\/\S+/.exec((log += chunk));
      if (found) ok(found[0]);
    });
    chrome.on('exit', () => fail(new Error(log)));
  });
  const ws = new WebSocket(url);
  await new Promise((r) => ws.on('open', r));
  let last = 0;
  const waiting = new Map<number, { ok(v: any): void; fail(e: Error): void }>();
  const handlers = new Map<string, (method: string, params: any) => void>();
  ws.on('message', (raw) => {
    const msg = JSON.parse(String(raw));
    if (msg.id) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) w?.fail(new Error(msg.error.message));
      else w?.ok(msg.result);
    } else if (msg.sessionId) handlers.get(msg.sessionId)?.(msg.method, msg.params);
  });
  const send = (method: string, params: object = {}, sessionId?: string) =>
    new Promise<any>((ok, fail) => {
      waiting.set(++last, { ok, fail });
      ws.send(JSON.stringify({ id: last, method, params, sessionId }));
    });

  async function open(path: string) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method: string, params?: object) => send(method, params, sessionId);
    handlers.set(sessionId, (method, { requestId, request }) => {
      if (method !== 'Fetch.requestPaused') return;
      const { pathname } = new URL(request.url);
      const file = join(temp, 'dist/web', pathname === '/ABCD' ? 'phone.html' : pathname);
      const ok = existsSync(file) && statSync(file).isFile();
      const body = ok ? readFileSync(file).toString('base64') : '';
      void call('Fetch.fulfillRequest', { requestId, responseCode: ok ? 200 : 404, responseHeaders: [{ name: 'content-type', value: TYPES[extname(file)] ?? 'application/octet-stream' }], body });
    });
    const run = async (expression: string) => {
      const { result, exceptionDetails } = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const size = (width: number, height: number) => call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const shoot = async () => (await call('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data as string;
    await call('Page.enable');
    await call('Fetch.enable', { patterns: [{ urlPattern: 'http://game.test/*' }] });
    await call('Page.addScriptToEvaluateOnNewDocument', { source: FAKE_SOCKET });
    if (path) {
      await call('Page.navigate', { url: `http://game.test${path}` });
      for (let i = 0; i < 100 && !(await run('!!window.__ready').catch(() => false)); i++) await new Promise((r) => setTimeout(r, 50));
      await run('document.fonts.ready.then(() => 1)');
    }
    return { run, size, shoot, call, close: () => send('Target.closeTarget', { targetId }) };
  }
  return { open, close: () => chrome.kill() };
}

interface Shot { label: string; images: { data: string; width: number }[]; problems: string[] }

const built = spawnSync('node', ['scripts/build.mjs'], { env: { ...process.env, OUT_DIR: join(temp, 'dist') }, stdio: 'inherit' });
if (built.status) process.exit(1);

const counts = (flag('players') ?? [...new Set([game.min, game.max])].join()).split(',').map(Number);
const tv: Moment[] = [];
const phone: Moment[] = [];
for (const count of counts) {
  const played = await play(count);
  tv.push(...played.tv.values());
  phone.push(...played.phone.values());
}
const wanted = (list: Moment[]) => list.filter((m) => !match || m.name.includes(match)).slice(0, MOST);

const chrome = await browser();
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
let scene = 0;

async function drawAll(moments: Moment[], onTv: boolean) {
  const shots: Shot[] = [];
  const queue = moments.map((m, i) => ({ m, i }));
  await Promise.all(Array.from({ length: Math.min(TABS, queue.length) }, async () => {
    const page = await chrome.open(onTv ? '/tv.html' : '/ABCD');
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { m, i } = next;
      // A new number at the start makes the page build the scene again.
      const state = { ...m.state, view: { ...m.state.view, scene: `${++scene}:${m.state.view.scene.replace(/^\d+:/, '')}` } };
      const problems = new Set<string>();
      const images: Shot['images'] = [];
      const [first] = PHONES;
      await page.size(onTv ? 1920 : first[0], onTv ? 1080 : first[1]);
      try {
        await page.run(`__errors.length = 0; __show(${JSON.stringify(state)})`);
        if (onTv) await page.run(`__show({ t: 'say', cut: true, clips: [{ text: ${JSON.stringify(SAID)}, ms: 60000 }] })`);
      } catch (err) {
        problems.add(`ERROR ${(err as Error).message.split('\n').slice(0, 3).join(' ')}`);
      }
      await pause(900);
      await page.run(FINISH);
      const typing = !onTv && (await page.run(`!!document.querySelector('textarea, input:not([type=checkbox]):not([type=range])')`));
      for (const [width, height] of onTv ? [[1920, 1080]] : [...PHONES, ...(typing ? [TYPING] : [])]) {
        await page.size(width, height);
        await pause(onTv ? 60 : 160);
        // The picture goes first: it makes the page draw the new size before it is measured.
        images.push({ data: await page.shoot(), width });
        for (const p of await page.run(`(${audit})(${onTv})`)) problems.add(onTv ? p : `${width}x${height} ${p}`);
      }
      shots[i] = { label: `${i + 1}. ${m.name}`, images, problems: [...problems] };
    }
    await page.close();
  }));
  return shots;
}

/** Many screens in one picture, so they can be compared at a glance. */
async function sheets(name: string, shots: Shot[], perSheet: number, scale: number, columns: number) {
  const page = await chrome.open('');
  for (let at = 0; at < shots.length; at += perSheet) {
    const html = shots.slice(at, at + perSheet).map((s) => `<div style="width:${100 / columns}%;padding:6px;box-sizing:border-box"><div style="font:15px sans-serif;height:36px;overflow:hidden;color:${s.problems.length ? '#c00' : '#000'}">${s.label.replace(/</g, '&lt;')}</div>${
      s.images.map((i) => `<img src="data:image/jpeg;base64,${i.data}" style="width:${i.width * scale}px;margin-right:6px;vertical-align:top">`).join('')}</div>`).join('');
    await page.size(1960, 1000);
    await page.run(`document.body.style.margin = 0; document.body.innerHTML = ${JSON.stringify(`<div id=all style="display:flex;flex-wrap:wrap;background:#fff">${html}</div>`)}; Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
    await page.size(1960, await page.run('document.getElementById("all").offsetHeight'));
    const file = join(out, `${name}-${at / perSheet + 1}.jpg`);
    writeFileSync(file, Buffer.from(await page.shoot(), 'base64'));
    console.log(file);
  }
  await page.close();
}

for (const [name, moments, onTv] of [['tv', wanted(tv), true], ['phone', wanted(phone), false]] as const) {
  if (only && only !== name) continue;
  const shots = await drawAll(moments, onTv);
  shots.forEach((s, i) => writeFileSync(join(out, `${name}-one-${i + 1}.jpg`), Buffer.from(s.images[0].data, 'base64')));
  await sheets(name, shots, onTv ? 9 : 6, onTv ? 0.33 : 0.62, onTv ? 3 : 2);
  const bad = shots.filter((s) => s.problems.length);
  console.log(`${name}: ${shots.length} screens, ${bad.length} with possible problems`);
  for (const s of bad) console.log(`  ${s.label}\n${s.problems.map((p) => `    ${p}`).join('\n')}`);
}
chrome.close();
await pause(300);
rmSync(temp, { recursive: true, force: true });
process.exit(0);
