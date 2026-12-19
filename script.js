// Paste your Calendly or Cal.com link between the quotes.
// Example: 'https://calendly.com/your-name/intro-call'
const BOOKING_URL = '';

/* ---------- Helpers ---------- */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const mix = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeBoth = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const noise = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const CLAY = '#dc7f60';

// People who turned animations off get a still page, and a button to switch it on
const store = { get: () => { try { return localStorage.getItem('motion'); } catch { return null; } }, on: () => { try { localStorage.setItem('motion', 'on'); } catch { /* private mode */ } } };
if (new URLSearchParams(location.search).has('motion')) store.on();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches && store.get() !== 'on';
document.documentElement.classList.toggle('calm', calm);
if (calm) {
  $('#motion').hidden = false;
  $('#motion').addEventListener('click', () => { store.on(); location.reload(); });
}

// Know what is on screen, so nothing runs when nobody can see it
const seen = new Map();
const eye = new IntersectionObserver((entries) => entries.forEach((entry) => seen.set(entry.target, entry.isIntersecting)), { rootMargin: '120px' });
const watch = (element) => { seen.set(element, false); eye.observe(element); };

// One clock drives every animation
const jobs = [];
const everyFrame = (element, run) => { if (element) { watch(element); jobs.push({ element, run }); } };
let before = performance.now();
function frame(now) {
  const step = Math.min(now - before, 60);
  before = now;
  jobs.forEach((job) => { if (seen.get(job.element)) job.run(now, step); });
  if (!calm) requestAnimationFrame(frame);
}
// Follows a moving target smoothly, whatever the screen's refresh rate
const follow = (value, target, step, speed = 9) => mix(value, target, 1 - Math.exp(-speed * step / 1000));

function sharp(canvas) {
  const pen = canvas.getContext('2d');
  const size = { w: 0, h: 0, pen };
  const fit = () => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    size.w = canvas.clientWidth;
    size.h = canvas.clientHeight;
    canvas.width = Math.round(size.w * scale);
    canvas.height = Math.round(size.h * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    size.changed?.();
  };
  fit();
  new ResizeObserver(fit).observe(canvas);
  return size;
}
const bar = (pen, x, y, w, h) => { pen.beginPath(); pen.roundRect(x, y - h / 2, w, h, w / 2); pen.fill(); };

/* ---------- Headline: a raw take, then the edit ---------- */
const headline = $('#headline');
const take = (() => {
  const parts = $$('.words [data-ms]').map((element) => ({ element, ms: +element.dataset.ms, cut: element.classList.contains('cut'), keep: 1 }));
  const total = parts.reduce((sum, part) => sum + part.ms, 0);
  const size = sharp($('#take'));
  const clock = $('#take-time');
  const buttons = $$('[data-take]');
  let head = -1; // where the playhead is, in milliseconds of raw take
  let run = 0;

  const length = () => parts.reduce((sum, part) => sum + part.ms * part.keep, 0);
  const label = (name) => buttons.forEach((button) => button.classList.toggle('on', button.dataset.take === name));

  function draw() {
    const { pen, w, h } = size;
    pen.clearRect(0, 0, w, h);
    let x = 0;
    let at = 0;
    parts.forEach((part, p) => {
      const bars = Math.max(3, Math.round(part.ms / total * w / 5));
      const pitch = part.ms / total * w * part.keep / bars;
      for (let i = 0; i < bars; i++) {
        if (pitch < .6) break;
        const u = (i + .5) / bars;
        const tall = (.16 + .84 * Math.sin(Math.PI * u) ** .7 * (.3 + .7 * noise(p * 40 + i))) * (part.cut ? .55 : 1);
        const played = head < 0 || head > at + part.ms * u;
        pen.globalAlpha = (played ? 1 : .28) * (part.cut ? part.keep : 1);
        pen.fillStyle = part.cut && played ? CLAY : '#ecedee';
        bar(pen, x + i * pitch, h / 2, Math.min(2.4, pitch * .6), tall * h * .94);
      }
      if (head >= at && head < at + part.ms) {
        pen.globalAlpha = 1;
        pen.fillStyle = '#fff';
        pen.fillRect(x + (head - at) / total * w * part.keep, 0, 1.5, h);
      }
      x += part.ms / total * w * part.keep;
      at += part.ms;
    });
    pen.globalAlpha = 1;
    clock.textContent = `${(length() / 1000).toFixed(1)} seconds`;
  }
  size.changed = draw;

  function speak(ms) {
    let at = 0;
    parts.forEach((part) => { part.element.classList.toggle('said', ms >= at); at += part.ms; });
  }
  function animate(ms, change) {
    const mine = run;
    return new Promise((done) => {
      const start = performance.now();
      const tick = (now) => {
        if (mine !== run) return;
        const t = clamp((now - start) / ms);
        change(t);
        draw();
        if (t < 1) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
  }
  async function play() {
    const mine = ++run;
    label('raw');
    headline.classList.remove('scrub');
    parts.forEach((part) => { part.keep = 1; part.element.classList.remove('said', 'struck', 'gone'); part.element.style.width = ''; });
    headline.classList.add('raw');
    await animate(total / 1.75, (t) => { head = t * total; speak(head); });
    head = -1;
    draw();
    await wait(260);
    if (mine === run) edit();
  }
  async function edit() {
    const mine = ++run;
    const cuts = parts.filter((part) => part.cut && part.keep > 0);
    if (!cuts.length) return;
    head = -1;
    speak(Infinity);
    for (const part of cuts) { part.element.classList.add('struck'); await wait(150); }
    await wait(330);
    if (mine !== run) return;
    label('cut');
    for (const part of cuts) part.element.style.width = `${part.element.getBoundingClientRect().width}px`;
    headline.getBoundingClientRect();
    cuts.forEach((part, i) => setTimeout(() => { if (mine === run) part.element.classList.add('gone'); }, i * 130));
    await animate(560 + (cuts.length - 1) * 130, (t) => {
      const ms = t * (560 + (cuts.length - 1) * 130);
      cuts.forEach((part, i) => { part.keep = 1 - easeBoth(clamp((ms - i * 130) / 560)); });
    });
  }
  function finish() { parts.forEach((part) => { if (part.cut) part.keep = 0; }); draw(); }

  buttons.forEach((button) => button.addEventListener('click', () => (button.dataset.take === 'raw' ? play() : edit())));

  if (!calm) { headline.classList.add('raw'); label('raw'); head = 0; draw(); }

  // Slide over the waveform to scrub through the words
  const strip = $('#take');
  strip.addEventListener('pointermove', (event) => {
    if (parts.some((part) => part.cut && part.keep > 0)) return;
    const x = event.offsetX / size.w * total;
    let at = 0;
    let shown = 0;
    let found = false;
    parts.forEach((part) => {
      const here = part.ms * part.keep;
      if (!found && here && x < shown + here) { head = at + (x - shown); found = true; }
      shown += here;
      at += part.ms;
    });
    if (!found) head = total;
    headline.classList.add('scrub');
    speak(head);
    draw();
  });
  strip.addEventListener('pointerleave', () => { if (headline.classList.contains('scrub')) { headline.classList.remove('scrub'); head = -1; draw(); } });
  return { play, finish };
})();
if (calm) take.finish();
else Promise.race([document.fonts.ready, wait(1500)]).then(() => wait(350)).then(take.play);

/* ---------- Reels: footage that cuts by itself ---------- */
// from and to are [zoom, sideways %, up or down %]
const SHOTS = {
  split: { image: 'media/podcast-split.jpg', from: [1, 0, 0], to: [1.06, 0, 0] },
  closer: { image: 'media/podcast-split.jpg', from: [1.5, -1, 11], to: [1.62, -1, 12] },
  camA: { image: 'media/podcast-cam-a.jpg', from: [1.02, 0, 0], to: [1.08, -1, 0] },
  camB: { image: 'media/podcast-cam-b.jpg', from: [1.07, 1, 0], to: [1.01, 0, 0] },
  host: { video: 'media/groww-host.mp4', poster: 'media/groww-host.jpg' },
  chart: { video: 'media/groww-chart.mp4' },
  title: { video: 'media/groww-title.mp4' },
};
const REELS = {
  hero: [['split', 2500], ['camB', 1500], ['camA', 1500], ['closer', 1100], ['host', 2100], ['title', 2650], ['chart', 1150]],
  podcast: [['split', 2600], ['camA', 1500], ['camB', 1700], ['closer', 1300]],
  groww: [['host', 2600], ['title', 2650], ['chart', 1150]],
};
$$('[data-reel]').forEach((box) => {
  const list = REELS[box.dataset.reel];
  const stage = document.createElement('div');
  stage.className = 'shots';
  const layers = list.map(([name]) => {
    const shot = SHOTS[name];
    const layer = document.createElement(shot.video ? 'video' : 'img');
    if (shot.video) {
      Object.assign(layer, { muted: true, playsInline: true, preload: 'none', poster: shot.poster || '' });
      layer.setAttribute('muted', '');
    } else layer.alt = '';
    layer.src = shot.video || shot.image;
    stage.append(layer);
    return layer;
  });
  const glow = document.createElement('canvas');
  glow.className = 'glow';
  glow.width = 112;
  glow.height = 72;
  const light = glow.getContext('2d');
  const tiny = Object.assign(document.createElement('canvas'), { width: 14, height: 9 }).getContext('2d');
  const middle = Object.assign(document.createElement('canvas'), { width: 40, height: 26 }).getContext('2d');
  // Shrinking the picture and enlarging it in steps gives a soft glow without a slow blur filter
  const shine = (picture, strength) => {
    tiny.globalAlpha = strength;
    tiny.drawImage(picture, 1.6, 1, 10.8, 7);
    [[middle, tiny.canvas], [light, middle.canvas]].forEach(([pen, from]) => {
      pen.imageSmoothingQuality = 'high';
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
      pen.drawImage(from, 0, 0, pen.canvas.width, pen.canvas.height);
    });
  };
  box.prepend(glow, stage);
  layers[0].classList.add('live');
  layers[0].addEventListener('load', () => shine(layers[0], 1), { once: true });
  if (calm) return;

  let now = 0;
  let spent = 0;
  let lastGlow = 0;
  let ready = false;
  everyFrame(box, (time, step) => {
    if (!ready) {
      ready = true;
      layers.forEach((layer) => { if (layer.load && layer.tagName === 'VIDEO') { layer.preload = 'auto'; layer.load(); } });
      if (layers[0].tagName === 'VIDEO') layers[0].play().catch(() => {});
    }
    spent += step;
    const [name, ms] = list[now];
    const next = (now + 1) % list.length;
    const upcoming = layers[next];
    // Hard cut, but never to a clip that has not loaded yet
    if (spent >= ms && (upcoming.tagName === 'IMG' ? upcoming.complete : upcoming.readyState > 1)) {
      const old = layers[now];
      old.classList.remove('live');
      if (old.tagName === 'VIDEO') { old.pause(); old.currentTime = 0; }
      now = next;
      spent = 0;
      layers[now].classList.add('live');
      if (layers[now].tagName === 'VIDEO') layers[now].play().catch(() => {});
      return;
    }
    const { from, to } = SHOTS[name];
    if (from) {
      const t = clamp(spent / ms, 0, 1.4);
      layers[now].style.transform = `scale(${mix(from[0], to[0], t)}) translate(${mix(from[1], to[1], t)}%, ${mix(from[2], to[2], t)}%)`;
    }
    if (time - lastGlow > 70) {
      lastGlow = time;
      try { shine(layers[now], .16); } catch { /* not loaded yet */ }
    }
  });
});

/* ---------- Scroll: the reel grows out of the first screen ---------- */
if (calm && $('#slot').offsetWidth) { $('#slot').append($('#reel')); $('.reel-wrap').hidden = true; }
if (!calm) {
  const hero = $('.hero');
  const reel = $('#reel');
  const wrap = $('.reel-wrap');
  const slot = $('#slot');
  const copy = $('.hero-copy');
  let grown = 0;
  const place = (now, step) => {
    if (!slot.offsetWidth) { reel.style.transform = ''; copy.style.opacity = ''; return; }
    grown = follow(grown, clamp(scrollY / (hero.offsetHeight * .72)), step, 14);
    const t = easeBoth(grown) * .6 + grown * .4;
    const a = slot.getBoundingClientRect();
    const b = wrap.getBoundingClientRect();
    const gut = parseFloat(getComputedStyle(wrap).paddingLeft);
    const scale = mix(a.width / (b.width - gut * 2), 1, t);
    reel.style.transform = `translate(${mix(a.left - b.left - gut, 0, t)}px, ${mix(a.top - b.top, 0, t)}px) scale(${scale})`;
    copy.style.opacity = clamp(1 - grown * 2.1);
  };
  place(0, 0);
  everyFrame(hero, place);
  addEventListener('resize', () => place(0, 60));

  // Frames open like a letterbox lifting
  $$('.open').forEach((box) => {
    let open = 0;
    everyFrame(box, (now, step) => {
      const { top } = box.getBoundingClientRect();
      open = follow(open, clamp((innerHeight - top) / (innerHeight * .62)), step, 8);
      box.style.setProperty('--slit', `${(40 * (1 - easeOut(open))).toFixed(2)}%`);
      const glow = $('.glow', box);
      if (glow) glow.style.opacity = open * .62;
    });
  });

  // Neighbouring pieces drift at different speeds
  if (innerWidth > 860) $$('[data-drift]').forEach((piece) => {
    let y = 0;
    everyFrame(piece, (now, step) => {
      const { top, height } = piece.getBoundingClientRect();
      const t = clamp((top - y + height / 2 - innerHeight / 2) / innerHeight, -1, 1);
      y = follow(y, t * +piece.dataset.drift * 1.6, step, 7);
      piece.style.transform = `translateY(${y.toFixed(1)}px)`;
    });
  });
}

/* ---------- Page turns light or dark with the section you are in ---------- */
const zones = $$('main [data-theme]');
const links = $$('.top nav a');
function zone() {
  const line = innerHeight * .55;
  const here = zones.find((section) => { const box = section.getBoundingClientRect(); return box.top <= line && box.bottom > line; });
  if (!here) return;
  document.body.classList.toggle('light', here.dataset.theme === 'light');
  links.forEach((link) => link.classList.toggle('here', link.hash === `#${here.id}`));
}
// Checking six times a second is plenty, and keeps scrolling light
let zoneDue = false;
addEventListener('scroll', () => {
  if (zoneDue) return;
  zoneDue = true;
  setTimeout(() => { zoneDue = false; zone(); }, 160);
}, { passive: true });
zone();

/* ---------- Text that rises into place ---------- */
if (!calm) {
  const rise = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('in'); rise.unobserve(entry.target); }
  }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach((block) => {
    let i = 0;
    const split = (node) => [...node.childNodes].forEach((child) => {
      if (child.nodeType !== 3) return split(child);
      const pieces = child.textContent.split(/(\s+)/).filter(Boolean).map((word) => {
        if (/^\s+$/.test(word)) return ' ';
        const clip = document.createElement('span');
        const inner = document.createElement('span');
        clip.className = 'clip';
        inner.style.setProperty('--i', i++);
        inner.textContent = word;
        clip.append(inner);
        return clip;
      });
      child.replaceWith(...pieces);
    });
    split(block);
    rise.observe(block);
  });

  // About: words light up as you read
  const story = $('#story');
  [...story.childNodes].forEach((node) => {
    if (node.nodeType !== 3) return;
    node.replaceWith(...node.textContent.split(/(\s+)/).filter(Boolean).map((word) => {
      if (/^\s+$/.test(word)) return ' ';
      const span = document.createElement('span');
      span.className = 't';
      span.textContent = word;
      return span;
    }));
  });
  const words = [...story.children];
  let read = 0;
  everyFrame(story, (now, step) => {
    const { top, height } = story.getBoundingClientRect();
    read = follow(read, clamp((innerHeight * .82 - top) / (height + innerHeight * .22)), step, 8);
    words.forEach((word, i) => word.style.setProperty('--o', clamp((read * (words.length + 8) - i) / 8).toFixed(3)));
  });
}

/* ---------- Results: 7,000 becomes 59,000, one dot per 100 people ---------- */
(() => {
  const canvas = $('#dots');
  const track = $('#track');
  const count = $('#count');
  const size = sharp(canvas);
  const ALL = 590;
  const START = 70;
  const mouse = { x: -999, y: -999 };
  canvas.addEventListener('pointermove', (event) => { mouse.x = event.offsetX; mouse.y = event.offsetY; });
  canvas.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  const dots = Array.from({ length: ALL }, (_, i) => ({ angle: i * 2.39996, ring: Math.sqrt(i + .5), dx: 0, dy: 0 }));
  let grown = calm ? 1 : 0;

  function draw(now = 0, step = 16) {
    const { pen, w, h } = size;
    if (!calm) {
      const box = track.getBoundingClientRect();
      const scrolled = clamp(-box.top / (box.height - innerHeight));
      grown = follow(grown, clamp((scrolled - .06) / .74), step, 7);
    }
    pen.clearRect(0, 0, w, h);
    const unit = Math.min(w, h) / 2 * .95 / Math.sqrt(ALL);
    const shown = START + (ALL - START) * grown;
    const landed = [new Path2D(), new Path2D()];
    dots.forEach((dot, i) => {
      const t = i < START ? 1 : easeOut(clamp((grown * (ALL - START + 150) - (i - START)) / 150));
      if (!t) return;
      const far = (1 - t) * Math.max(w, h) * .55;
      const wave = calm ? 0 : Math.sin(dot.ring * .55 - now / 620) * .1;
      const angle = dot.angle + (1 - t) * 1.6;
      const x = w / 2 + Math.cos(angle) * (dot.ring * unit + far);
      const y = h / 2 + Math.sin(angle) * (dot.ring * unit + far);
      const gap = Math.hypot(x - mouse.x, y - mouse.y);
      const push = gap < 90 ? (1 - gap / 90) * 26 : 0;
      dot.dx = follow(dot.dx, push * (x - mouse.x) / (gap || 1), step, 10);
      dot.dy = follow(dot.dy, push * (y - mouse.y) / (gap || 1), step, 10);
      const radius = unit * (.62 + wave) * mix(.4, 1, t);
      if (t === 1) {
        const path = landed[i < START ? 0 : 1];
        path.moveTo(x + dot.dx + radius, y + dot.dy);
        path.arc(x + dot.dx, y + dot.dy, radius, 0, 7);
        return;
      }
      pen.globalAlpha = t ** 6;
      pen.fillStyle = i < START ? '#141517' : '#b95f42';
      pen.beginPath();
      pen.arc(x + dot.dx, y + dot.dy, radius, 0, 7);
      pen.fill();
    });
    pen.globalAlpha = 1;
    ['#141517', '#b95f42'].forEach((colour, i) => { pen.fillStyle = colour; pen.fill(landed[i]); });
    count.textContent = (Math.round(shown) * 100).toLocaleString('en-US');
  }
  size.changed = () => draw();
  draw();
  if (!calm) everyFrame(canvas, draw);
})();

/* ---------- Pictures used while a video link is still missing ---------- */
const ART = {
  // Two people taking turns to speak
  voices({ pen, w, h }, now) {
    pen.fillStyle = '#1c1d20';
    pen.fillRect(0, 0, w, h);
    const turn = (Math.sin(now / 1900) + 1) / 2;
    [[.31, easeBoth(turn)], [.69, easeBoth(1 - turn)]].forEach(([at, loud], who) => {
      const r = Math.min(w * .115, h * .2);
      for (let i = 0; i < 60; i++) {
        const angle = i / 60 * Math.PI * 2;
        const beat = Math.abs(Math.sin(now / 130 + i * 1.7 + who * 9) * Math.sin(now / 310 + i * .6)) * noise(i + who * 80);
        pen.save();
        pen.translate(w * at, h * .46);
        pen.rotate(angle);
        pen.globalAlpha = mix(.25, 1, loud);
        pen.fillStyle = who ? '#ecedee' : CLAY;
        pen.beginPath();
        pen.roundRect(r, -1.1, 4 + beat * r * 1.15 * loud, 2.2, 1.1);
        pen.fill();
        pen.restore();
      }
    });
    pen.globalAlpha = 1;
  },
  // A slow drift over misty hills
  ridges({ pen, w, h }, now, shift) {
    const sky = pen.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#2a2c33');
    sky.addColorStop(.55, '#8a5a4b');
    sky.addColorStop(.8, '#dc9a78');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, w, h);
    const sun = pen.createRadialGradient(w * .66, h * .55, 0, w * .66, h * .55, h * .7);
    sun.addColorStop(0, '#ffe2c4');
    sun.addColorStop(.08, '#ffd3aebf');
    sun.addColorStop(.25, '#ffd3ae66');
    sun.addColorStop(.5, '#ffd3ae26');
    sun.addColorStop(.75, '#ffd3ae0a');
    sun.addColorStop(1, '#ffd3ae00');
    pen.fillStyle = sun;
    pen.fillRect(0, 0, w, h);
    ['#a8705c', '#7b5048', '#4d363a', '#2b2429', '#17161a'].forEach((colour, layer) => {
      const base = h * (.5 + layer * .105) - shift * (layer + 1) * 14;
      const move = now / 1000 * (3 + layer * 5) + layer * 900;
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) {
        const u = (x + move) / h;
        pen.lineTo(x, base - h * (.075 * Math.sin(u * 2.1 + layer) + .045 * Math.sin(u * 5.3 + layer * 2) + .016 * Math.sin(u * 13.7) + .007 * Math.sin(u * 31)));
      }
      pen.lineTo(w, h);
      pen.fill();
    });
  },
};
$$('[data-art]').forEach((box) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'art';
  box.prepend(canvas);
  const size = sharp(canvas);
  const draw = (now = 4000) => {
    const { top, height } = box.getBoundingClientRect();
    ART[box.dataset.art](size, now, clamp((innerHeight / 2 - top - height / 2) / innerHeight, -1, 1));
  };
  size.changed = () => draw();
  draw();
  if (!calm) everyFrame(box, draw);
});

/* ---------- Chess: Morphy's "Opera Game", Paris 1858 ---------- */
(() => {
  const board = $('#board');
  const wrap = $('#board-wrap');
  const MOVES = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
  const LOOK = { r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟' };
  const spot = (name) => [name.charCodeAt(0) - 97, 8 - name[1]];
  const trail = document.createElement('i');
  trail.className = 'trail';
  let men;

  const put = (man, x, y) => { man.x = x; man.y = y; man.element.style.setProperty('--x', x); man.element.style.setProperty('--y', y); };
  function setUp() {
    board.replaceChildren(trail);
    men = [];
    trail.style.opacity = 0;
    ['rnbqkbnr', 'pppppppp'].forEach((row, back) => [...row].forEach((kind, x) => {
      [[back, ''], [7 - back, ' white']].forEach(([y, side]) => {
        const element = document.createElement('span');
        element.className = `man${side}`;
        element.textContent = `${LOOK[kind]}\uFE0E`;
        board.append(element);
        const man = { element };
        put(man, x, y);
        men.push(man);
      });
    }));
  }
  function move(code) {
    const [x, y] = spot(code.slice(0, 2));
    const [x2, y2] = spot(code.slice(2));
    const man = men.find((m) => m.x === x && m.y === y);
    const taken = men.find((m) => m.x === x2 && m.y === y2);
    if (taken) { taken.element.classList.add('out'); taken.x = -9; }
    trail.style.opacity = '';
    trail.style.setProperty('--x', x2);
    trail.style.setProperty('--y', y2);
    man.element.style.zIndex = 5;
    setTimeout(() => { man.element.style.zIndex = ''; }, 950);
    put(man, x2, y2);
    if (code === 'e1c1') put(men.find((m) => m.x === 0 && m.y === 7), 3, 7); // castling
  }
  setUp();
  if (calm) { MOVES.slice(0, 18).forEach(move); return; }

  let turn = 0;
  let spent = 0;
  let spin = 0;
  const lean = { x: 0, y: 0 };
  wrap.addEventListener('pointermove', (event) => {
    const box = wrap.getBoundingClientRect();
    lean.x = (event.clientX - box.left) / box.width - .5;
    lean.y = (event.clientY - box.top) / box.height - .5;
  });
  wrap.addEventListener('pointerleave', () => { lean.x = lean.y = 0; });
  let tilt = 50;
  everyFrame(wrap, (now, step) => {
    const { top, height } = wrap.getBoundingClientRect();
    const t = clamp((top + height / 2) / innerHeight, -.2, 1.2);
    spin = follow(spin, -14 - t * 34 + lean.x * 16, step, 5);
    tilt = follow(tilt, 40 + t * 16 - lean.y * 12, step, 5);
    board.style.transform = `rotateX(${tilt.toFixed(2)}deg) rotateZ(${spin.toFixed(2)}deg)`;
    spent += step;
    if (spent < (turn === MOVES.length ? 4200 : 1350)) return;
    spent = 0;
    if (turn === MOVES.length) { turn = 0; setUp(); } else move(MOVES[turn++]);
  });
})();

/* ---------- Process: four passes over the same recording ---------- */
(() => {
  const canvas = $('#passes');
  const size = sharp(canvas);
  const steps = $$('.passes li');
  const load = (src) => Object.assign(new Image(), { src });
  const cams = ['media/podcast-cam-b.jpg', 'media/podcast-cam-c.jpg', 'media/podcast-cam-a.jpg'].map(load);
  const cover = (pen, image, x, y, w, h) => {
    if (!image.naturalWidth) return;
    const s = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = w / s;
    const ih = h / s;
    pen.drawImage(image, (image.naturalWidth - iw) / 2, (image.naturalHeight - ih) / 2, iw, ih, x, y, w, h);
  };
  const boxed = (pen, x, y, w, h, r, fill) => { pen.save(); pen.beginPath(); pen.roundRect(x, y, Math.max(w, 0), h, Math.min(r, Math.max(w, 0) / 2)); pen.clip(); fill(); pen.restore(); };

  const BLOCKS = [[9, 0], [2.4, 1], [12, 0], [3.2, 1], [8, 0], [2, 1], [13, 0], [2.6, 1], [9, 0], [3.4, 1], [7, 0]];
  const FULL = BLOCKS.reduce((sum, [long]) => sum + long, 0);

  const DRAW = [
    // 1. The cut: dead air turns clay, drops out, and the gaps close
    (pen, w, h, t) => {
      const u = t % 7;
      const pad = w * .06;
      const wide = w - pad * 2;
      const rows = [[h * .2, h * .27], [h * .51, h * .14], [h * .68, h * .14]];
      let x = pad;
      let cut = 0;
      BLOCKS.forEach(([long, junk], i) => {
        const marked = junk && u > .9 + cut * .28;
        const keep = junk ? 1 - easeBoth(clamp((u - 2.9 - cut * .16) / .55)) + easeBoth(clamp((u - 6.4) / .6)) : 1;
        if (junk) cut++;
        const span = long / FULL * wide * keep;
        rows.forEach(([y, tall], row) => boxed(pen, x + 1.5, y, span - 3, tall, 6, () => {
          pen.fillStyle = marked ? CLAY : '#2a2c30';
          pen.fillRect(x, y, span, tall);
          if (!row && !marked) { pen.globalAlpha = junk ? .4 : .95; cover(pen, cams[i % 3], x, y, long / FULL * wide, tall); pen.globalAlpha = 1; }
          if (row) {
            pen.fillStyle = marked ? '#141517' : '#c9ccd1';
            for (let b = 0; b * 5 < span; b++) bar(pen, x + 5 + b * 5, y + tall / 2, 2, tall * (junk ? .07 : .12 + .68 * noise(b + i * 30 + row * 500) * ((i >> 1) % 2 === row - 1 ? 1 : .25)));
          }
        }));
        x += span;
      });
      const head = pad + (t * .13 % 1) * (x - pad);
      pen.fillStyle = '#fff';
      pen.fillRect(head, h * .14, 1.5, h * .74);
      pen.beginPath();
      pen.roundRect(head - 5, h * .12, 11.5, 12, 3);
      pen.fill();
    },
    // 2. The cameras: the programme view follows the speaker
    (pen, w, h, t) => {
      const order = [0, 1, 0, 2, 1, 2];
      const speaker = (time) => order[((Math.floor(time / 1.5) % 6) + 6) % 6];
      const on = speaker(t);
      const pad = w * .045;
      const gap = w * .018;
      const big = (w - pad * 2 - gap) * .77;
      const bigH = Math.min(big * 9 / 16, h * .66);
      const small = w - pad * 2 - gap - big;
      const smallH = (bigH - gap * 2) / 3;
      boxed(pen, pad, pad, big, bigH, 8, () => {
        const zoom = 1 + (t % 1.5) * .025;
        cover(pen, cams[on], pad - big * (zoom - 1) / 2, pad - bigH * (zoom - 1) / 2, big * zoom, bigH * zoom);
      });
      cams.forEach((cam, i) => {
        const x = pad + big + gap;
        const y = pad + i * (smallH + gap);
        pen.globalAlpha = on === i ? 1 : .38;
        boxed(pen, x, y, small, smallH, 6, () => cover(pen, cam, x, y, small, smallH));
        pen.globalAlpha = 1;
        if (on === i) { pen.strokeStyle = CLAY; pen.lineWidth = 2.5; pen.beginPath(); pen.roundRect(x, y, small, smallH, 6); pen.stroke(); }
      });
      const top = pad + bigH + gap * 1.5;
      const lane = (h - top - pad * .8) / 3;
      const play = pad + (w - pad * 2) * .5;
      for (let i = 0; i < 3; i++) {
        for (let x = pad; x < w - pad; x += 6) {
          const time = t + (x - play) / (w * .16);
          const n = Math.floor(time * w * .16 / 6);
          const talking = speaker(time) === i;
          pen.globalAlpha = x < play ? 1 : .4;
          pen.fillStyle = talking ? '#ecedee' : '#4a4d53';
          bar(pen, x, top + lane * (i + .5), 2.4, talking ? lane * (.2 + .65 * noise(n + i * 99)) : 2.4);
        }
      }
      pen.globalAlpha = 1;
      pen.fillStyle = CLAY;
      pen.fillRect(play, top - 4, 2, h - top - pad * .5);
    },
    // 3. The sound: hiss and uneven voices on the right, clean speech behind the line
    (pen, w, h, t) => {
      const pad = w * .06;
      const line = pad + (w - pad * 2) * (.5 - .46 * Math.cos(t * .75));
      for (let i = 0, x = pad; x < w - pad; x += 7, i++) {
        const phrase = Math.max(0, Math.sin(i * .16) * .6 + Math.sin(i * .057 + 1) * .55);
        const voice = phrase * (.4 + .6 * noise(i));
        const loud = .35 + 1.1 * noise(Math.floor(i / 11) + 40);
        const hiss = .14 + .16 * noise(i * 3.1 + Math.floor(t * 18));
        const clean = clamp((line - x) / 46);
        const tall = mix(Math.min(1, voice * loud + hiss), clamp(voice * .78, .012, .8), clean);
        pen.fillStyle = clean > .5 ? '#ecedee' : '#6a6d74';
        bar(pen, x, h / 2, 3.2, Math.max(3.2, tall * h * .66));
      }
      pen.fillStyle = CLAY;
      pen.fillRect(line, h * .12, 2, h * .76);
    },
    // 4. The graphics: captions land with the voice
    (pen, w, h, t) => {
      const u = t % 4.4;
      cover(pen, cams[0], -w * .02, -h * .02, w * 1.04, h * 1.04);
      const shade = pen.createLinearGradient(0, h * .25, 0, h);
      shade.addColorStop(0, '#0e0f1000');
      shade.addColorStop(1, '#0e0f10f0');
      pen.fillStyle = shade;
      pen.fillRect(0, 0, w, h);
      const words = ['This', 'is', 'the', 'part', 'people', 'share.'];
      const type = w * .058;
      pen.font = `600 ${type}px "Mona Sans", sans-serif`;
      pen.textBaseline = 'middle';
      const space = type * .3;
      const widths = words.map((word) => pen.measureText(word).width);
      let x = (w - widths.reduce((a, b) => a + b, 0) - space * 5) / 2;
      const active = Math.min(5, Math.floor(u / .3));
      words.forEach((word, i) => {
        const age = clamp((u - i * .3) / .22);
        const y = h * .79;
        if (age > 0) {
          if (i === active && u < 2.6) { pen.fillStyle = CLAY; pen.beginPath(); pen.roundRect(x - type * .16, y - type * .66, widths[i] + type * .32, type * 1.26, type * .2); pen.fill(); }
          pen.globalAlpha = age;
          pen.fillStyle = i === active && u < 2.6 ? '#141517' : '#fff';
          pen.fillText(word, x, y + (1 - easeOut(age)) * type * .5);
          pen.globalAlpha = 1;
        }
        x += widths[i] + space;
      });
      pen.fillStyle = '#ffffff3d';
      pen.fillRect(w * .06, h * .92, w * .88, 2);
      pen.fillStyle = '#fff';
      pen.fillRect(w * .06, h * .92, w * .88 * u / 4.4, 2);
    },
  ];
  const weight = [1, 0, 0, 0];
  let born = 0;
  let current = 0;
  function draw(now = 0, step = 0) {
    const { pen, w, h } = size;
    if (!calm) {
      const line = innerHeight * (innerWidth > 860 ? .5 : .72);
      let near = 0;
      let best = Infinity;
      steps.forEach((item, i) => {
        const box = item.getBoundingClientRect();
        const gap = Math.abs(box.top + box.height / 2 - line);
        if (gap < best) { best = gap; near = i; }
      });
      if (near !== current) { current = near; born = now; }
      steps.forEach((item, i) => item.classList.toggle('now', i === current));
    }
    pen.clearRect(0, 0, w, h);
    const t = calm ? 3.9 : (now - born) / 1000;
    // New step wipes in from the left, like a cut on a timeline
    weight.forEach((_, i) => { weight[i] = i === current ? Math.min(1, weight[i] + step / 620) : 0; });
    const wipe = easeBoth(weight[current] || 1);
    pen.save();
    pen.beginPath();
    pen.rect(0, 0, calm ? w : w * wipe, h);
    pen.clip();
    DRAW[current](pen, w, h, t);
    pen.restore();
  }
  size.changed = () => draw(performance.now());
  cams.forEach((cam) => cam.addEventListener('load', () => draw(performance.now())));
  if (!calm) everyFrame(canvas, draw);
})();

/* ---------- Contact: a voice that reacts to you ---------- */
(() => {
  const section = $('#contact');
  const size = sharp($('#voice'));
  const mouse = { x: .7, live: 0, want: 0 };
  section.addEventListener('pointermove', (event) => { mouse.to = event.clientX / innerWidth; mouse.want = 1; });
  section.addEventListener('pointerleave', () => { mouse.want = 0; });
  const draw = (now = 2000, step = 16) => {
    const { pen, w, h } = size;
    mouse.x = follow(mouse.x, mouse.to ?? .7, step, 6);
    mouse.live = follow(mouse.live, mouse.want, step, 4);
    pen.clearRect(0, 0, w, h);
    for (let i = 0, x = 2; x < w; x += 9, i++) {
      const near = Math.exp(-(((x / w - mouse.x) * 7) ** 2)) * mix(.45, 1, mouse.live);
      const talk = Math.abs(Math.sin(now / 420 + i * .32) * Math.sin(now / 1300 + i * .07));
      const tall = .05 + talk * .2 + near * (.28 + .6 * Math.abs(Math.sin(now / 170 + i * 1.3)) * noise(i + 5));
      pen.globalAlpha = .2 + near * .8;
      pen.fillStyle = near > .34 ? CLAY : '#8b8e94';
      bar(pen, x, h * .52, 3.4, tall * h * .9);
    }
    pen.globalAlpha = 1;
  };
  size.changed = () => draw();
  draw();
  if (!calm) everyFrame($('#voice'), draw);
})();

/* ---------- Video player ---------- */
const theatre = $('#theatre');
const screen = $('.screen', theatre);
function openVideo(id, title, from) {
  const player = document.createElement('iframe');
  player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  player.title = title;
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  screen.replaceChildren(player);
  theatre.showModal();
  if (calm) return;
  const a = from.getBoundingClientRect();
  const b = screen.getBoundingClientRect();
  screen.animate([
    { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` },
    { transform: 'none' },
  ], { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)' });
}
theatre.addEventListener('close', () => screen.replaceChildren());
theatre.addEventListener('click', (event) => { if (event.target === theatre || event.target.closest('.close')) theatre.close(); });
$$('[data-video]').forEach((box) => {
  if (!box.dataset.video) return;
  if (box.tagName !== 'A') $('.todo', box)?.remove();
  box.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // let people open a new tab
    event.preventDefault();
    openVideo(box.dataset.video, $('h3', box.parentElement)?.textContent || 'Video', box);
  });
});

/* ---------- Pointer: play cursor and buttons that lean towards you ---------- */
if (finePointer) {
  $$('.btn').forEach((button) => button.addEventListener('pointermove', (event) => {
    button.style.setProperty('--mx', `${event.offsetX}px`);
    button.style.setProperty('--my', `${event.offsetY}px`);
  }));
  if (!calm) {
    $$('[data-magnet]').forEach((button) => {
      button.addEventListener('pointermove', (event) => {
        const box = button.getBoundingClientRect();
        button.style.transition = 'scale .3s';
        button.style.translate = `${(event.clientX - box.left - box.width / 2) * .16}px ${(event.clientY - box.top - box.height / 2) * .24}px`;
      });
      button.addEventListener('pointerleave', () => { button.style.transition = 'translate .6s cubic-bezier(.16, 1, .3, 1), scale .3s'; button.style.translate = '0 0'; });
    });
    const cursor = $('#cursor');
    const at = { x: 0, y: 0, tx: 0, ty: 0 };
    $$('[data-video]:not([data-video=""])').forEach((box) => {
      box.style.cursor = 'none';
      box.addEventListener('pointerenter', (event) => { Object.assign(at, { x: event.clientX, y: event.clientY }); cursor.classList.add('on'); });
      box.addEventListener('pointerleave', () => cursor.classList.remove('on'));
      box.addEventListener('pointermove', (event) => { at.tx = event.clientX; at.ty = event.clientY; });
      everyFrame(box, (now, step) => {
        at.x = follow(at.x, at.tx, step, 14);
        at.y = follow(at.y, at.ty, step, 14);
        cursor.style.transform = `translate(${at.x}px, ${at.y}px)`;
      });
    });
    addEventListener('scroll', () => { if (!$('[data-video]:hover')) cursor.classList.remove('on'); }, { passive: true });
  }
}

/* ---------- Contact details ---------- */
if (BOOKING_URL) {
  const book = $('#book');
  Object.assign(book, { href: BOOKING_URL, target: '_blank', rel: 'noopener', hidden: false });
}
$('#copy').addEventListener('click', async () => {
  const note = $('#copy em');
  try {
    await navigator.clipboard.writeText($('#address').textContent);
    note.textContent = 'Copied';
    setTimeout(() => { note.textContent = 'Copy'; }, 2000);
  } catch {
    getSelection().selectAllChildren($('#address'));
  }
});
$('#year').textContent = new Date().getFullYear();

requestAnimationFrame(frame);
