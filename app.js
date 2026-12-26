'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webClinometer.language';
const STORAGE_SCHEMA = 1;

// Global escape hatch: surface a low-key recovery bar on uncaught runtime errors.
function showCrashGuard() {
  const guard = el('crashGuard');
  if (guard) guard.hidden = false;
}
window.addEventListener('error', event => {
  if (event?.error || event?.message) showCrashGuard();
});
window.addEventListener('unhandledrejection', () => showCrashGuard());
el('crashReset')?.addEventListener('click', () => {
  try { localStorage.removeItem(storageKey); } catch {}
  location.reload();
});
el('crashReload')?.addEventListener('click', () => location.reload());

// Use direct storage getItem/setItem/removeItem calls so tools/history.mjs isolates archive keys.
function readSavedLanguage() {
  let raw;
  try { raw = localStorage.getItem(storageKey); } catch { return null; }
  if (!raw) return null;
  if (raw.trimStart().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.schemaVersion === STORAGE_SCHEMA) {
        return matchLanguage(parsed.language);
      }
      return null;
    } catch { return null; }
  }
  return matchLanguage(raw);
}
function writeSavedLanguage(lang) {
  try {
    if (lang) localStorage.setItem(storageKey, JSON.stringify({ schemaVersion: STORAGE_SCHEMA, language: lang }));
    else localStorage.removeItem(storageKey);
  } catch {}
}

const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || readSavedLanguage();
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function renderRich(node, text) {
  node.textContent = '';
  for (const part of String(text || '').split(/(\*\*[^*]+\*\*)/g)) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.append(strong);
    } else node.append(document.createTextNode(part));
  }
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code] || messages.en;
  const locale = matchLanguage(new URLSearchParams(location.search).get('lang')) || 'x-default';
  const alternate = document.querySelector('link[hreflang="' + locale + '"]');
  if (alternate) document.querySelector('link[rel="canonical"]').setAttribute('href', alternate.href);
  document.documentElement.lang = code;
  updateInstallName(code);
  const appTitle = el('appTitle');
  if (appTitle && typeof homeNames !== 'undefined' && homeNames[code]) appTitle.textContent = homeNames[code];
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
  if (el('value')) el('value').setAttribute('aria-label', t.unitToggle);
  if (el('moreApps')) el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-rich]')) renderRich(node, t[node.dataset.rich]);
  const toastNode = el('toast');
  if (toastNode?.dataset.text && t[toastNode.dataset.text]) toastNode.textContent = t[toastNode.dataset.text];
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  writeSavedLanguage(choice);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right &&
    event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) dialog.close();
});
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  const tag = target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
  if (event.key === '?' && !dialog.open) {
    event.preventDefault();
    dialog.showModal();
  }
});

const dial = el('dial');
const bubble = el('bubble');
const valueWrap = el('value');
const value = valueWrap.firstChild;
const unitNode = valueWrap.querySelector('span');
const demoModeBtn = el('demoMode');
const start = el('start');
const hold = el('hold');
const zero = el('zero');
const orientation = window.DeviceOrientationEvent;
const needsPermission = typeof orientation?.requestPermission === 'function';
const screenAngle = () => screen.orientation?.angle ?? window.orientation ?? 0;
const REF_CLEAR_MS = 1200;
let t, phase = 'waiting', kind = 'flat', held = false, reference = null, referenceKind = null;
let unit = 'deg';
let vector, target, frame, lastFrame, timer, clearRefTimer = 0;
let heldAngle, controlsKey;
let demo = [0,0,1];
let toastFade, toastClear;

function showToast(key) {
  const node = el('toast');
  if (!node || !t?.[key]) return;
  clearTimeout(toastFade);
  clearTimeout(toastClear);
  node.dataset.text = key;
  node.textContent = t[key];
  try { if (typeof node.showPopover === 'function' && !node.matches(':popover-open')) node.showPopover(); } catch {}
  node.classList.add('show');
  toastFade = setTimeout(() => {
    node.classList.remove('show');
    toastClear = setTimeout(() => {
      node.dataset.text = '';
      node.textContent = '';
      try { if (typeof node.hidePopover === 'function' && node.matches(':popover-open')) node.hidePopover(); } catch {}
    }, 240);
  }, 1800);
}

function clearRefWatch() {
  clearTimeout(clearRefTimer);
  clearRefTimer = 0;
}

function syncReferenceMode(next) {
  if (!reference) { clearRefWatch(); return; }
  if (next === referenceKind) {
    clearRefWatch();
  } else if (!clearRefTimer) {
    clearRefTimer = setTimeout(() => {
      clearRefTimer = 0;
      if (!reference || kind === referenceKind) return;
      reference = null;
      referenceKind = null;
      render();
      showToast('zeroCleared');
    }, REF_CLEAR_MS);
  }
}

function formatReading(degrees) {
  if (unit === 'pct') {
    if (degrees >= 89.4) return '>999';
    const pct = Math.tan(degrees * Math.PI / 180) * 100;
    return pct >= 999.5 ? '>999' : pct.toFixed(1);
  }
  return degrees.toFixed(1);
}

const installGuide = el('installGuide');
if (installGuide && /Android/i.test(navigator.userAgent || '')) {
  const androidBox = installGuide.querySelector('[data-platform="android"]');
  const appleBox = installGuide.querySelector('[data-platform="apple"]');
  if (androidBox && appleBox) appleBox.before(androidBox);
}

for (let i=0; i<120; i++) {
  const tick = document.createElementNS('http://www.w3.org/2000/svg','line');
  const major = i % 30 === 0;
  tick.setAttribute('x1',200);
  tick.setAttribute('x2',200);
  tick.setAttribute('y1',major ? 14 : i % 5 === 0 ? 17 : 23);
  tick.setAttribute('y2',32);
  tick.setAttribute('stroke', i === 0 ? '#ce6b36' : major ? '#394039' : i % 5 === 0 ? '#646960' : '#979a90');
  tick.setAttribute('stroke-width',major ? 4 : i % 5 === 0 ? 2 : 1.25);
  tick.setAttribute('transform','rotate('+i*3+' 200 200)');
  el('ticks').append(tick);
}

function label(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function render() {
  const simulated = phase === 'demo';
  const active = simulated || phase === 'live';
  const edge = kind !== 'flat';
  const angle = simulated ? 0 : held ? heldAngle : screenAngle();
  const activeRef = reference && kind === referenceKind ? reference : null;
  const reading = active && Level.read(simulated ? demo : vector, kind, activeRef, angle);
  const level = active && reading.degrees <= .3;
  const classes = [simulated && 'demo', !active && 'idle', held && 'locked',
    edge && 'edge', level && 'level'].filter(Boolean).join(' ');
  if (document.body.className !== classes) document.body.className = classes;
  const number = active ? formatReading(reading.degrees) : '–';
  if (value.data !== number) value.data = number;
  const sym = unit === 'pct' ? '%' : '°';
  if (unitNode.textContent !== sym) unitNode.textContent = sym;
  if (valueWrap.dataset.unit !== unit) valueWrap.dataset.unit = unit;
  dial.querySelector('.face').style.transform = reading.side ? 'rotate(90deg)' : '';
  if (active) {
    const shift = Level.travel(reading.degrees) * 100 / .19;
    bubble.style.transform = 'translate(' + (reading.side ? reading.dy : reading.dx)*shift +
      '%, ' + (reading.side ? 0 : reading.dy)*shift + '%)';
  }
  // Sensor frames only move the bubble and digits unless a control changes.
  const key = [document.documentElement.lang, phase, kind, held, !!reference, !!activeRef, level, unit].join('/');
  if (controlsKey === key) return;
  controlsKey = key;
  bubble.hidden = !active;
  const status = held ? 'locked' : activeRef ? (level ? 'aligned' : 'relative') : (level ? 'level' : 'tilt');
  label(el('state'), t[active ? status : phase]);
  label(el('note'), simulated ? t[held ? 'sim' : 'demo'] : active ? '' : t[phase+'Hint'] || '');
  if (demoModeBtn) {
    demoModeBtn.hidden = !simulated;
    demoModeBtn.disabled = held;
    label(demoModeBtn, t[edge ? 'simFlat' : 'simEdge']);
  }
  el('try').hidden = start.hidden = active || phase === 'waiting';
  label(start, t[phase === 'prompt' ? 'enable' : 'retry']);
  el('retry').hidden = !simulated;
  hold.hidden = zero.hidden = !start.hidden;
  hold.disabled = !active;
  zero.disabled = !active || held;
  hold.setAttribute('aria-pressed', String(held));
  zero.setAttribute('aria-pressed', String(!!reference));
  label(hold.querySelector('span'), t[held ? 'release' : 'hold']);
  label(zero.querySelector('span'), t[reference ? 'reset' : 'zero']);
  dial.tabIndex = simulated && !held ? 0 : -1;
  if (simulated) dial.setAttribute('aria-label',t.demo);
  else dial.removeAttribute('aria-label');
}

function changePhase(next) {
  clearTimeout(timer);
  clearRefWatch();
  cancelAnimationFrame(frame);
  frame = 0;
  lastFrame = undefined;
  vector = target = reference = referenceKind = null;
  kind = 'flat';
  demo = [0,0,1];
  held = false;
  phase = next;
  render();
}

function animate(now) {
  frame = 0;
  vector = Level.smooth(vector,target,now - lastFrame);
  lastFrame = now;
  const next = Level.mode(vector,kind);
  kind = next;
  syncReferenceMode(next);
  if (Math.hypot(...vector.map((n,i) => n - target[i])) < .00005) vector = target;
  else frame = requestAnimationFrame(animate);
  render();
}

function receive({beta,gamma}) {
  if (document.hidden || held) return;
  const sample = Level.up(beta,gamma);
  if (!sample) return;
  if (phase !== 'live') {
    clearTimeout(timer);
    if (phase !== 'waiting') { reference = referenceKind = null; clearRefWatch(); }
    phase = 'live';
  }
  if (!vector) {
    vector = sample;
    kind = Level.mode(vector,kind);
    syncReferenceMode(kind);
  }
  target = sample;
  if (!frame) frame = requestAnimationFrame(animate);
}

function listen(preserve = false) {
  const saved = reference, savedKind = referenceKind, previous = kind;
  changePhase('waiting');
  if (preserve) {
    reference = saved;
    referenceKind = savedKind;
    kind = previous;
  }
  window.addEventListener('deviceorientation', receive);
  timer = setTimeout(() => {
    if (needsPermission || preserve) changePhase('missing');
    else changePhase('demo');
  }, 1800);
}

async function connect() {
  dialog.close();
  if (needsPermission) {
    try {
      if (await orientation.requestPermission() !== 'granted') return changePhase('denied');
    } catch { return changePhase('denied'); }
  }
  listen();
}

el('try').onclick = () => {
  window.removeEventListener('deviceorientation', receive);
  changePhase('demo');
};
start.onclick = el('retry').onclick = connect;
zero.onclick = () => {
  clearRefWatch();
  if (reference) {
    reference = null;
    referenceKind = null;
  } else {
    reference = phase === 'demo' ? demo : vector;
    referenceKind = kind;
  }
  render();
};
hold.onclick = () => {
  held = !held;
  if (held) {
    clearRefWatch();
    heldAngle = screenAngle();
  }
  if (phase === 'live') {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!held) {
      listen(true);
      return;
    }
  }
  render();
};
function toggleUnit() {
  unit = unit === 'deg' ? 'pct' : 'deg';
  render();
}
valueWrap.addEventListener('click', toggleUnit);
valueWrap.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggleUnit();
  }
});
if (demoModeBtn) {
  demoModeBtn.onclick = () => {
    if (phase !== 'demo' || held) return;
    clearRefWatch();
    if (reference) {
      reference = null;
      referenceKind = null;
      showToast('zeroCleared');
    }
    kind = kind === 'flat' ? 'bottom' : 'flat';
    demo = kind === 'flat' ? [0,0,1] : [0,1,0];
    render();
  };
}
document.addEventListener('visibilitychange', () => {
  if (!held && !document.hidden && ['live','waiting'].includes(phase)) listen(true);
});
window.addEventListener('resize', render);
screen.orientation?.addEventListener('change', render);

// Without readings the dial is an explicitly labelled simulator.
function simulate(x,y) {
  if (kind !== 'flat') {
    const a = 3.5 * Math.atanh(Math.min(Math.abs(x) / .39, .99)) * Math.PI / 180 * Math.sign(x);
    demo = [Math.sin(a), Math.cos(a), 0];
    render();
    return;
  }
  const length = Math.hypot(x,y);
  const a = 3.5 * Math.atanh(Math.min(length / .39, .99)) * Math.PI / 180;
  const scale = Math.sin(a) / (length || 1);
  demo = [x * scale,-y * scale,Math.cos(a)];
  render();
}

function drag(event) {
  if (phase !== 'demo' || held || !dial.hasPointerCapture(event.pointerId)) return;
  const box = dial.querySelector('.vial').getBoundingClientRect();
  const x = (event.clientX-box.left)/box.width - .5;
  const y = (event.clientY-box.top)/box.height - .5;
  if (kind !== 'flat') {
    if (Math.abs(x) < .035) simulate(0,0);
    else simulate(x,0);
    return;
  }
  if (Math.hypot(x,y) < .035) simulate(0,0);
  else simulate(x,y);
}
dial.onpointerdown = event => {
  if (phase !== 'demo' || held || !event.isPrimary) return;
  dial.setPointerCapture(event.pointerId);
  drag(event);
};
dial.onpointermove = drag;
dial.onkeydown = event => {
  if (phase !== 'demo' || held) return;
  const delta = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],Home:[0,0]}[event.key];
  if (!delta) return;
  event.preventDefault();
  const {degrees,dx,dy} = Level.read(demo,kind,null,0);
  const r = event.key === 'Home' ? 0 : Level.travel(degrees);
  if (kind !== 'flat') simulate(dx*r + delta[0]*.025, 0);
  else simulate(dx*r + delta[0]*.025,dy*r + delta[1]*.025);
};

translate();
if (!orientation || new URLSearchParams(location.search).get('demo') === '1') changePhase('demo');
else if (needsPermission) changePhase('prompt');
else listen();
