// SPDX-License-Identifier: Apache-2.0
// Runs one Lilin of the Brick Pro in the page (spec/platform/web.md): screen, sound, controls, files.
import { WASI, File, Directory, PreopenDirectory, OpenFile, ConsoleStdout } from './wasi/index.js';

const $ = (id) => document.getElementById(id);
const DOWN = 0, UP = 1, AXIS = 2, SWITCH = 5;
const say = (text) => { $('say').textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { $('say').textContent = ''; }, 4000); };

/* ---------------------------------------------------------------- screen */
const gl = $('lcd').getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
const program = gl.createProgram();
gl.attachShader(program, shader(gl.VERTEX_SHADER, `attribute vec2 at,uv;attribute vec3 kind;attribute vec4 colour;varying highp vec2 q;varying highp vec3 k;varying lowp vec4 c;
void main(){q=uv;k=kind;c=colour;gl_Position=vec4(at.x/512.-1.,1.-at.y/384.,0.,1.);}`));
gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 q;varying vec3 k;varying lowp vec4 c;uniform sampler2D atlas;
void main(){float a=1.,d=length(q);
if(k.x>4.5){vec4 t=texture2D(atlas,q);gl_FragColor=vec4(t.rgb*c.rgb,t.a*c.a);return;}
if(k.x>3.5)a=clamp(k.y-abs(q.y)+.5,0.,1.);
else if(k.x>2.5){a=max(1.-d,0.);a*=a;}
else if(k.x>1.5){a=clamp(k.y-d+.5,0.,1.);if(k.z>0.)a*=clamp(d-(k.y-k.z)+.5,0.,1.);}
else if(k.x>.5)a=texture2D(atlas,q).a;
gl_FragColor=vec4(c.rgb,c.a*a);}`));
['at', 'uv', 'kind', 'colour'].forEach((n, i) => gl.bindAttribLocation(program, i, n));
gl.linkProgram(program); gl.useProgram(program);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
[[2, 0], [2, 8], [3, 16]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, at); });
gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 32, 28);
gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
const texture = () => {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  return t;
};
const letters = texture();

/* ---------------------------------------------------------------- programs: apps.json is made from the web.json of every Lilin (WB8) */
const APPS = await (await fetch('apps.json')).json();
for (const a of APPS) { const b = document.createElement('button'); b.dataset.app = a.id; b.textContent = a.label; b.title = a.version; $('apps').append(b); }

/* ---------------------------------------------------------------- files: in memory, and /data, /samples and /music in this browser */
const dir = (o = {}) => new Directory(new Map(Object.entries(o)));
const root = new PreopenDirectory('/', new Map([['data', dir(Object.fromEntries(APPS.map((a) => [a.id, dir()])))], ['samples', dir()], ['music', dir()], ['assets', dir()]]));
const top_ = (name) => root.dir.contents.get(name);
const flat = (d, at = '', out = {}) => { for (const [n, e] of d.contents) if (e.contents) { out[at + n + '/'] = null; flat(e, at + n + '/', out); } else out[at + n] = e.data; return out; };
function put(d, path, data) {
  const parts = path.split('/').filter(Boolean), last = data === null ? null : parts.pop();
  for (const p of parts) { if (!d.contents.has(p)) d.contents.set(p, dir()); d = d.contents.get(p); }
  if (last !== null) d.contents.set(last, new File(data));
}
const db = () => new Promise((yes, no) => { const r = indexedDB.open('lilith-brickpro', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const done = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
let dirty = false, saving = false, songs = false;           /* songs: /music has changed; it is large and written only then */
async function keep() {
  if (!(dirty || songs) || saving) return;
  const what = [...(dirty ? ['data', 'samples'] : []), ...(songs ? ['music'] : [])];
  dirty = songs = false; saving = true;
  try { const s = (await db()).transaction('files', 'readwrite').objectStore('files'); for (const n of what) await done(s.put(flat(top_(n)), n)); }
  catch (e) { if (!keep.told) say(what.includes('music') ? '歌曲太大，這個瀏覽器存不下，重新整理後要再選一次。' : '這個瀏覽器不能存檔，重新整理後設定會不見。'); keep.told = true; }
  saving = false;
}
async function recall() {
  try { const s = (await db()).transaction('files').objectStore('files'); for (const n of ['data', 'samples', 'music']) for (const [p, d] of Object.entries((await done(s.get(n))) || {})) put(top_(n), p, d); } catch (e) { /* a fresh start */ }
}
setInterval(keep, 2000);
addEventListener('pagehide', keep);

async function assets(app) {
  const list = (await (await fetch('assets.json')).json())[app] || [];
  if (top_('assets').contents.has(app)) return;
  let n = 0;
  const got = await Promise.all(list.map(async (p) => { const d = new Uint8Array(await (await fetch(('assets/' + app + '/' + p).split('/').map(encodeURIComponent).join('/'))).arrayBuffer()); $('note').textContent = `LOADING ${++n}/${list.length}`; return [p, d]; }));
  put(top_('assets'), app + '/', null);
  for (const [p, d] of got) put(top_('assets').contents.get(app), p, d);
}

/* ---------------------------------------------------------------- the program */
let run = null, sound = null, wanted = false;                /* run: {x: exports, ended} */
async function start(app) {
  await assets(app);
  const wasi = new WASI([app], [`LILITH_DATA=/data/${app}`, `LILITH_ASSETS=/assets/${app}`, 'LILITH_SAMPLES=/samples', 'ROTA_MUSIC=/music', 'ROTA_LISTS=/data/rota/lists'],
    [new OpenFile(new File([])), ConsoleStdout.lineBuffered((t) => console.log(t)), ConsoleStdout.lineBuffered((t) => console.info(t)), root], { debug: false });
  const io = { ...wasi.wasiImport };
  for (const n of ['fd_write', 'path_rename', 'path_unlink_file', 'path_create_directory']) { const f = io[n]; io[n] = (...a) => { if (n !== 'fd_write' || a[0] > 2) dirty = true; return f(...a); }; }
  let x, ms = 0, asleep = false, stack;
  const pictures = new Map();
  gl.bindTexture(gl.TEXTURE_2D, letters);
  const page = {
    wait(t) { if (asleep) { x.asyncify_stop_rewind(); asleep = false; return; } ms = t; asleep = true; x.asyncify_start_unwind(stack); },
    atlas(p, w, h) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, w, h, 0, gl.ALPHA, gl.UNSIGNED_BYTE, new Uint8Array(x.memory.buffer, p, w * h)); },
    draw(p, n, cx, cy, cw, ch) {
      if (cw > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(cx, 768 - cy - ch, cw, ch); } else gl.disable(gl.SCISSOR_TEST);
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(x.memory.buffer, p, n * 32), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, n);
    },
    picture_new(id, p, w, h) { pictures.set(id, texture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(x.memory.buffer, p, w * h * 4)); gl.bindTexture(gl.TEXTURE_2D, letters); },
    picture_free(id) { gl.deleteTexture(pictures.get(id)); pictures.delete(id); },
    picture_use(id) { gl.bindTexture(gl.TEXTURE_2D, pictures.get(id) || letters); },
    show() {}, sound(on) { wanted = on !== 0; },
  };
  const code = await WebAssembly.instantiateStreaming(fetch(app + '.wasm'), { wasi_snapshot_preview1: io, page }).catch(async () => WebAssembly.instantiate(await (await fetch(app + '.wasm')).arrayBuffer(), { wasi_snapshot_preview1: io, page }));
  wasi.inst = code.instance;
  x = code.instance.exports;
  stack = x.web_stack();
  if (sound) x.web_rate(sound.sampleRate);
  const me = { x, app };
  me.ended = new Promise((over) => {
    const go = () => {
      try { x._start(); } catch (e) { if (!/exit/.test(String(e) + e?.constructor?.name)) { console.error(e); say('程式停止了：' + e.message); } over(); return; }
      if (!asleep) { over(); return; }
      x.asyncify_stop_unwind();
      const again = () => { x.asyncify_start_rewind(stack); go(); };
      if (ms > 0) setTimeout(again, ms); else next(again);
    };
    go();
  }).then(() => { for (const t of pictures.values()) gl.deleteTexture(t); if (run === me) { run = null; wanted = false; dirty = true; keep(); } });
  run = me;
  for (const [id, v] of axes.entries()) if (v) x.web_event(AXIS, id, v);
  if ($('switch').getAttribute('aria-pressed') === 'true') x.web_event(SWITCH, 0, 1);
  return me;
}
/* the browser's next picture; when it draws none (hidden), a slow clock, so that the sound goes on */
function next(f) { let gone = false; const once = () => { if (!gone) { gone = true; f(); } }; requestAnimationFrame(once); setTimeout(once, 250); }

let busy = Promise.resolve(), chosen = APPS[0].id;
const about = (id) => APPS.find((a) => a.id === id);
function show(app) {                                         /* which one is chosen, and the button for its files */
  const f = about(app).files;
  chosen = app;
  for (const b of document.querySelectorAll('[data-app]')) b.setAttribute('aria-pressed', b.dataset.app === app);
  $('wav').hidden = !f;
  if (f) { $('wav').firstElementChild.textContent = f.label; $('files').accept = f.accept; }
  document.querySelector(`[data-app="${app}"]`).scrollIntoView({ block: 'nearest', inline: 'center' });
}
function choose(app) {
  show(app);
  if (!sound) return;
  busy = busy.then(async () => {
    if (chosen !== app) return;
    release();
    if (run) { const r = run; r.x.web_quit(); await r.ended; }
    $('cover').hidden = false; $('go').hidden = true; $('note').textContent = 'LOADING';
    try { const me = await start(app); $('cover').hidden = true; me.ended.then(() => { if (!run) { $('cover').hidden = false; $('go').hidden = false; $('note').textContent = 'IT HAS ENDED'; $('go').textContent = 'START AGAIN'; } }); }
    catch (e) { console.error(e); $('note').textContent = '載入失敗：' + e.message; $('go').hidden = false; }
  });
}
$('go').onclick = () => {
  if (!sound) {
    sound = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const node = sound.createScriptProcessor(1024, 0, 2);
    node.onaudioprocess = (e) => {
      const n = e.outputBuffer.length, l = e.outputBuffer.getChannelData(0), r = e.outputBuffer.getChannelData(1);
      if (!run || !wanted) { l.fill(0); r.fill(0); return; }
      const x = run.x;
      x.web_audio(n);
      l.set(new Float32Array(x.memory.buffer, x.web_left(), n)); r.set(new Float32Array(x.memory.buffer, x.web_right(), n));
    };
    node.connect(sound.destination);
    sound.keep = node;
    navigator.requestMIDIAccess?.().then(midi, () => {});
  }
  sound.resume();
  choose(chosen);
};
document.addEventListener('pointerdown', () => { if (sound && sound.state !== 'running') sound.resume(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); keep(); } else sound?.resume(); });
for (const b of document.querySelectorAll('[data-app]')) b.onclick = () => choose(b.dataset.app);

function midi(access) {
  const all = () => { let n = 0; for (const p of access.inputs.values()) { n++; p.onmidimessage = (e) => { const [a, b = 0, c = 0] = e.data; if (a < 0xF0) run?.x.web_midi(a, b, c); }; } run?.x.web_ports(n); };
  access.onstatechange = all; all();
}

/* ---------------------------------------------------------------- controls: a button is down while anything holds it */
const holds = Array.from({ length: 20 }, () => new Set()), axes = [0, 0, 0, 0];
const lamp = (b) => document.querySelectorAll(`[data-b="${b}"]`);
function hold(b, who, on) {
  const was = holds[b].size > 0;
  if (on) holds[b].add(who); else holds[b].delete(who);
  const is = holds[b].size > 0;
  if (was === is) return;
  for (const e of lamp(b)) e.classList.toggle('on', is);
  run?.x.web_event(is ? DOWN : UP, b, 0);
}
function lean(id, x, y) {
  axes[id] = x; axes[id + 1] = y;
  run?.x.web_event(AXIS, id, x); run?.x.web_event(AXIS, id + 1, y);
  const s = $(id ? 'rk' : 'lk');
  s.classList.toggle('on', x !== 0 || y !== 0);
  s.firstElementChild.style.transform = `translate(${x * 42}%,${-y * 42}%)`;
}
function release() { holds.forEach((h, b) => { for (const w of [...h]) hold(b, w, false); }); lean(0, 0, 0); lean(2, 0, 0); keys.clear(); }
const finger = (el, moved, ended) => {
  const mine = new Set();
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* gone already */ } mine.add(e.pointerId); moved(e); });
  el.addEventListener('pointermove', (e) => { if (mine.has(e.pointerId)) moved(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (mine.delete(e.pointerId)) ended(e); });
};
for (const b of document.querySelectorAll('button[data-b]')) finger(b, (e) => hold(+b.dataset.b, e.pointerId, true), (e) => hold(+b.dataset.b, e.pointerId, false));
for (const id of ['pad', 'face']) {                             /* up down left right, by where the finger is; between two: both */
  const z = $(id), at = { u: 0, b: 0, l: 0, r: 0 };
  for (const k in at) at[k] = +z.querySelector('.' + k).dataset.b;
  const set = (e, list) => { for (const k in at) hold(at[k], e.pointerId, list.includes(k)); };
  finger(z, (e) => {
    const r = z.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, ax = Math.abs(x), ay = Math.abs(y);
    if (Math.max(ax, ay) < 0.08) return;
    const h = x < 0 ? 'l' : 'r', v = y < 0 ? 'u' : 'b';
    set(e, Math.min(ax, ay) > Math.max(ax, ay) * 0.6 ? [h, v] : ax > ay ? [h] : [v]);
  }, (e) => set(e, []));
}
for (const id of ['lk', 'rk']) {
  const z = $(id), a = +z.dataset.x;
  let who = null;
  finger(z, (e) => {
    if (who !== null && who !== e.pointerId) return;
    who = e.pointerId;
    const r = z.getBoundingClientRect(), half = r.width * 0.36;
    let x = (e.clientX - r.left - r.width / 2) / half, y = -(e.clientY - r.top - r.height / 2) / half;
    const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    lean(a, x, y);
  }, (e) => { if (who === e.pointerId) { who = null; lean(a, 0, 0); } });
}
$('switch').onclick = () => { const on = $('switch').getAttribute('aria-pressed') !== 'true'; $('switch').setAttribute('aria-pressed', on); $('switch').classList.toggle('on', on); $('switch').textContent = on ? 'SW ↓' : 'SW ↑'; run?.x.web_event(SWITCH, 0, on ? 1 : 0); };

const KEY = { KeyW: 0, KeyS: 1, KeyA: 2, KeyD: 3, KeyL: 4, KeyK: 5, KeyI: 6, KeyJ: 7, KeyQ: 8, KeyO: 9, KeyE: 10, KeyU: 11, KeyZ: 12, KeyM: 13, Digit1: 14, Digit2: 15, Escape: 16, Digit3: 17, Digit4: 18, Home: 19 };
const LEAN = { KeyT: [0, 0, 1], KeyG: [0, 0, -1], KeyF: [0, -1, 0], KeyH: [0, 1, 0], ArrowUp: [2, 0, 1], ArrowDown: [2, 0, -1], ArrowLeft: [2, -1, 0], ArrowRight: [2, 1, 0] };
const keys = new Set();
function key(e, on) {
  if (e.ctrlKey || e.metaKey || e.altKey || !$('help').hidden) return;
  if (e.code in KEY) { e.preventDefault(); if (!e.repeat) hold(KEY[e.code], 'key', on); }
  if (e.code in LEAN) {
    e.preventDefault();
    if (on) keys.add(e.code); else keys.delete(e.code);
    const a = LEAN[e.code][0];
    let x = 0, y = 0;
    for (const k of keys) if (LEAN[k][0] === a) { x += LEAN[k][1]; y += LEAN[k][2]; }
    const d = Math.hypot(x, y) || 1;
    lean(a, x / d, y / d);
  }
}
addEventListener('keydown', (e) => key(e, true));
addEventListener('keyup', (e) => key(e, false));
addEventListener('blur', release);

const PADS = [5, 4, 7, 6, 8, 9, 10, 11, 14, 15, 12, 13, 0, 1, 2, 3, 16], tilt = [0, 0, 0, 0];
(function pads() {
  requestAnimationFrame(pads);
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!g) return;
  PADS.forEach((b, i) => { if (g.buttons[i]) hold(b, 'pad', g.buttons[i].pressed); });
  for (const a of [0, 2]) {
    const x = Math.round((g.axes[a] || 0) * 200) / 200, y = -Math.round((g.axes[a + 1] || 0) * 200) / 200, still = Math.hypot(x, y) < 0.06;
    const nx = still ? 0 : x, ny = still ? 0 : y;
    if (nx !== tilt[a] || ny !== tilt[a + 1]) { tilt[a] = nx; tilt[a + 1] = ny; lean(a, nx, ny); }
  }
})();

/* ---------------------------------------------------------------- the rest */
$('ask').onclick = () => { release(); $('help').hidden = false; };
$('back').onclick = () => { $('help').hidden = true; };
$('wav').onclick = () => $('files').click();
$('files').onchange = async (e) => {
  const list = [...e.target.files], to = about(chosen).files;
  for (const f of list) put(top_(to.to), f.name.replace(/[/\\]/g, '_'), new Uint8Array(await f.arrayBuffer()));
  e.target.value = '';
  if (list.length) { if (to.to === 'music') songs = true; else dirty = true; say(`已載入 ${list.length} 個檔案。${to.said}`); }
};
document.addEventListener('contextmenu', (e) => e.preventDefault());
const asked = new URLSearchParams(location.search).get('app');   /* ?app=rota opens with that one; so does the name it had before */
show((APPS.find((a) => a.id === asked) || APPS.find((a) => a.was === asked && asked) || about(chosen)).id);
await recall();
window.lilith = { get run() { return run; }, root };
