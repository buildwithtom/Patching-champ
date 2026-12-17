import './style.css';
import { Game, tuning, type Action } from './game';
import { Aquarium, pumpArt, spot } from './art';
import { Sound } from './sound';
const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
function read(key: string) {
  try {
    return localStorage.getItem('champ.' + key);
  } catch {
    return null;
  }
}
function save(key: string, v: string) {
  try {
    localStorage.setItem('champ.' + key, v);
  } catch {
    /* Storage is optional. */
  }
}
const g = new Game(),
  art = new Aquarium(),
  sound = new Sound(read('mute') === '1');
const tank = get<HTMLCanvasElement>('tank'),
  machine = get<HTMLCanvasElement>('machine'),
  pump = get('pump'),
  command = get('command'),
  targets = get('targets');
const media = matchMedia('(prefers-reduced-motion: reduce)');
let owner: number | string | null = null,
  keyboard = false,
  last = performance.now(),
  anim = 0,
  oldPhase = '',
  oldPatches = 0,
  best = Number(read('best')) || 0;
function release() {
  g.release();
  owner = null;
}
function pause() {
  release();
  g.pause();
  sound.leak(0);
  ui();
}
function muteUI() {
  get('soundText').textContent = sound.muted ? 'Sound off' : 'Sound on';
  get('mute').setAttribute('aria-pressed', String(sound.muted));
  get('speaker').innerHTML =
    '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8h4l5-4v12l-5-4H2z"/><path d="' +
    (sound.muted ? 'm14 7 4 6m0-6-4 6' : 'M14 7q3 3 0 6m2-9q6 6 0 12') +
    '"/></svg>';
}
get('mute').onclick = () => {
  sound.unlock();
  sound.muted = !sound.muted;
  save('mute', sound.muted ? '1' : '0');
  muteUI();
};
muteUI();
command.onclick = () => {
  sound.unlock();
  release();
  if (g.phase === 'running') {
    pause();
    return;
  }
  if (g.phase === 'paused') g.phase = 'running';
  else {
    g.start();
    oldPatches = 0;
  }
  last = performance.now();
  ui();
};
function begin(action: NonNullable<Action>, id: string | number) {
  if (g.phase !== 'running' || owner !== null) return false;
  sound.unlock();
  owner = id;
  g.action = action;
  if (action.kind === 'patch') {
    g.selected = action.id;
    sound.tape();
  }
  return true;
}
function bind(el: HTMLElement, action: NonNullable<Action>) {
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    keyboard = false;
    if (begin(action, e.pointerId)) el.setPointerCapture(e.pointerId);
  };
  el.onlostpointercapture = (e) => {
    if (e.pointerId === owner) release();
  };
}
bind(pump, { kind: 'pump' });
for (const event of ['pointerup', 'pointercancel'])
  window.addEventListener(event, (e) => {
    if ((e as PointerEvent).pointerId === owner) release();
  });
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);
document.addEventListener('freeze', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('keydown', (e) => {
  if (g.phase !== 'running' || e.altKey || e.ctrlKey || e.metaKey) return;
  const active = g.active;
  if (e.code === 'Escape') {
    e.preventDefault();
    pause();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (owner !== null || !active.length) return;
    keyboard = true;
    const idx = active.findIndex((c) => c.id === g.selected);
    g.selected =
      active[
        (idx + (e.code === 'ArrowRight' ? 1 : -1) + active.length) %
          active.length
      ].id;
  }
  if (e.code === 'Space' || e.code === 'KeyP') {
    e.preventDefault();
    if (e.repeat) return;
    keyboard = true;
    if (e.code === 'KeyP') begin({ kind: 'pump' }, e.code);
    else if (g.selected >= 0) begin({ kind: 'patch', id: g.selected }, e.code);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === owner) {
    e.preventDefault();
    release();
  }
});
function waterText(p: number) {
  return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%';
}
function ui() {
  const pct = g.water * 100,
    over = g.phase === 'won' || g.phase === 'lost';
  const secs = Math.max(0, Math.ceil(tuning.duration - g.elapsed));
  get('time').textContent =
    secs === 60 ? '01:00' : '00:' + String(secs).padStart(2, '0');
  get('water').textContent = waterText(pct);
  let status = 'Ready to play';
  if (g.phase === 'running')
    status =
      g.emptyFor > 0
        ? 'Empty · rescue now'
        : g.water < tuning.redLine
          ? 'Low water'
          : g.action?.kind === 'pump'
            ? 'Refilling'
            : g.action?.kind === 'patch'
              ? 'Patching'
              : g.active.length
                ? g.active.length +
                  ' open ' +
                  (g.active.length === 1 ? 'crack' : 'cracks')
                : 'Glass sealed';
  if (g.phase === 'paused') status = 'Paused';
  if (over) status = g.phase === 'won' ? 'Tank saved' : 'Tank empty';
  get('status').textContent = status;
  get('lamp').style.background =
    g.water < tuning.redLine ? '#ff8c67' : '#c6df9f';
  if (oldPhase !== g.phase) {
    const won = g.phase === 'won';
    if (won) {
      best = Math.max(best, pct);
      save('best', String(best));
    }
    const text =
      g.phase === 'ready'
        ? 'Start game'
        : g.phase === 'paused'
          ? 'Resume'
          : over
            ? 'Play again'
            : 'Pause';
    get('commandText').textContent = text;
    get('playIcon').textContent = g.phase === 'running' ? 'Ⅱ' : '▶';
    get('smallTitle').textContent = won
      ? 'ALL THREE FISH SAVED'
      : g.phase === 'lost'
        ? 'RUN ENDED'
        : g.phase === 'paused'
          ? 'PAUSED'
          : 'HOW TO PLAY';
    get('message').textContent = won
      ? `${waterText(pct)} water · ${g.patches} patches · Best ${waterText(best)}`
      : g.phase === 'lost'
        ? `Survived ${Math.min(60, Math.floor(g.elapsed))}s · ${g.patches} patches`
        : g.phase === 'paused'
          ? 'Resume when you’re ready.'
          : 'Hold cracks to patch. Hold the pump to refill.';
    get('announce').textContent = over ? get('message').textContent : status;
    oldPhase = g.phase;
  }
  for (const el of Array.from(targets.children)) {
    if (
      g.phase !== 'running' ||
      !g.active.some((c) => String(c.id) === (el as HTMLElement).dataset.id)
    )
      el.remove();
  }
  if (g.phase === 'running')
    for (const c of g.active) {
      let el = targets.querySelector<HTMLButtonElement>(
        '[data-id="' + c.id + '"]',
      );
      if (!el) {
        el = document.createElement('button');
        el.className = 'target';
        el.dataset.id = String(c.id);
        el.setAttribute('aria-label', 'Patch crack ' + (c.id + 1));
        bind(el, { kind: 'patch', id: c.id });
        el.onfocus = () => {
          g.selected = c.id;
          keyboard = true;
        };
        targets.append(el);
      }
      el.dataset.state =
        c.age < tuning.warning ? 'warning' : g.flow(c) > 0 ? 'spraying' : 'dry';
      el.setAttribute(
        'aria-label',
        `Patch ${c.seam ? 'bottom seam' : 'crack'} ${c.id + 1}, ${el.dataset.state}`,
      );
      const p = spot(c, targets.clientWidth, targets.clientHeight);
      el.style.left = p.x + 'px';
      el.style.top = Math.min(p.y, targets.clientHeight - 27) + 'px';
    }
}
function frame(now: number) {
  const elapsed = Math.max(0, (now - last) / 1000),
    dt = Math.min(0.25, elapsed);
  last = now;
  for (
    let left = elapsed;
    g.phase === 'running' && left > 0.000001;
    left -= 1 / 60
  )
    g.step(Math.min(1 / 60, left));
  if (g.phase !== 'paused') anim += dt * (media.matches ? 0.3 : 1);
  if (oldPatches !== g.patches) {
    sound.tape(true);
    oldPatches = g.patches;
    get('announce').textContent = 'Crack sealed';
  }
  sound.leak(
    g.phase === 'running' ? g.active.reduce((s, c) => s + g.flow(c), 0) : 0,
  );
  ui();
  art.draw(
    tank,
    g,
    anim,
    g.phase === 'paused' ? 0 : dt,
    media.matches,
    keyboard,
  );
  pumpArt(machine, anim, g.action?.kind === 'pump');
  requestAnimationFrame(frame);
}
ui();
requestAnimationFrame(frame);
