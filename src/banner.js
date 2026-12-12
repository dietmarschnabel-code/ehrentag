'use strict';

// The banner: bouncing rainbow pixel letters plus confetti (default text: MARTIN).
// The text is configurable (Banner.setText) and shrinks automatically when it is longer.
// Text that the built-in 5x7 font cannot show (Arabic, Cyrillic, Greek, Hindi, Chinese, Japanese, ...) is drawn with
// the system fonts, converted to a coarser pixel grid and animated the same way (see textBitmap).
// On 11 Nov the confetti gets denser (main.js calls Banner.setConfetti).

const DEFAULT_BANNER_TEXT = 'MARTIN';

// 5x7 pixel font. Lower-case input is upper-cased; accented letters fall back to their base letter.
const FONT = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['###..', '#..#.', '#...#', '#...#', '#...#', '#..#.', '###..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  Ä: ['.#.#.', '.###.', '#...#', '#####', '#...#', '#...#', '#...#'],
  Ö: ['.#.#.', '.###.', '#...#', '#...#', '#...#', '#...#', '.###.'],
  Ü: ['.#.#.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..#..'],
  ',': ['.....', '.....', '.....', '.....', '.....', '..#..', '.#...'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '♥': ['.#.#.', '#####', '#####', '#####', '.###.', '..#..', '.....'],
};

/** Pixel pattern for a character (never undefined). */
function glyphFor(ch) {
  if (FONT[ch]) return FONT[ch];
  const base = ch.normalize('NFD')[0]; // É -> E
  if (base && FONT[base]) return FONT[base];
  return FONT['?'];
}


/** True when every character can be drawn with the built-in 5x7 pixel font. */
function fitsPixelFont(str) {
  for (const ch of Array.from(str)) {
    if (FONT[ch]) continue;
    const base = ch.normalize('NFD')[0];
    if (!base || !FONT[base]) return false;
  }
  return true;
}

const BITMAP_ROWS = 14; // height of the pixel grid for non-Latin text

/**
 * Renders any text with the system fonts (the browser does the shaping, so Arabic letters join and Hindi
 * conjuncts work) and converts it to a grid of BITMAP_ROWS rows. Returns { cols, rows: ['#..#', ...] } or null.
 */
function textBitmap(str) {
  if (typeof document === 'undefined') return null;
  const S = 4; // supersampling per grid cell
  const H = BITMAP_ROWS * S;
  const family = 'system-ui, "Noto Sans", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans CJK SC", sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.direction = 'ltr';
  probe.font = '700 100px ' + family;
  let m = probe.measureText(str);
  const ascent0 = m.actualBoundingBoxAscent;
  const descent0 = m.actualBoundingBoxDescent;
  if (!(ascent0 + descent0 > 0)) return null;
  // font size: about 70 % of the grid height, but reduced when ascenders/descenders (Arabic, Hindi) need more room
  const size = Math.min(H * 0.7, (H * 0.96 * 100) / (ascent0 + descent0));
  const k = size / 100;
  const asc = ascent0 * k;
  const desc = descent0 * k;
  const left = m.actualBoundingBoxLeft * k;
  const W = Math.max(1, Math.ceil((m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * k) + 2);
  const cols = Math.ceil(W / S);
  const cv = document.createElement('canvas');
  cv.width = cols * S;
  cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.font = '700 ' + size + 'px ' + family;
  c.textAlign = 'left'; // absolute, so right-to-left text is placed correctly as well
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#000';
  c.fillText(str, left + 1, (H - (asc + desc)) / 2 + asc);
  const data = c.getImageData(0, 0, cv.width, H).data;
  const rows = [];
  for (let r = 0; r < BITMAP_ROWS; r++) {
    let line = '';
    for (let q = 0; q < cols; q++) {
      let a = 0;
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) a += data[(((r * S + y) * cv.width) + q * S + x) * 4 + 3];
      }
      line += a / (S * S * 255) >= 0.35 ? '#' : '.';
    }
    rows.push(line);
  }
  // drop empty columns on both sides
  let first = cols;
  let last = -1;
  for (let q = 0; q < cols; q++) {
    if (rows.some((line) => line[q] === '#')) {
      if (first === cols) first = q;
      last = q;
    }
  }
  if (last < first) return null;
  return { cols: last - first + 1, rows: rows.map((line) => line.slice(first, last + 1)) };
}

const Banner = (() => {
  const canvas = document.getElementById('banner');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LETTER_GAP = 1.3; // in pixel cells
  let text = DEFAULT_BANNER_TEXT;
  let bitmap = null; // set when the text needs the system fonts instead of the 5x7 pixel font
  let confetti = 90;
  let width = 0;
  let height = 0;

  // Deterministic pseudo-random number in 0..1
  function rnd(i, k) {
    let x = (Math.imul(i, 2654435761) + Math.imul(k, 0x9e3779b9)) >>> 0;
    x ^= x >>> 15;
    x = Math.imul(x, 0x2c1b3c6d) >>> 0;
    x ^= x >>> 12;
    x = Math.imul(x, 0x297a2d39) >>> 0;
    x ^= x >>> 15;
    return (x & 0xffff) / 65535;
  }

  function hue(h, l = 58) {
    return 'hsl(' + (((h % 1) + 1) % 1) * 360 + ' 85% ' + l + '%)';
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    width = r.width;
    height = r.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(ms) {
    if (!width || !height) return;
    const t = ms / 1000;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#140c28';
    ctx.fillRect(0, 0, width, height);

    // confetti
    const count = reduceMotion ? Math.round(confetti / 4) : confetti;
    const speedFactor = reduceMotion ? 0.2 : 1;
    for (let i = 0; i < count; i++) {
      const x0 = rnd(i, 1) * width;
      const speed = (25 + rnd(i, 2) * 60) * speedFactor;
      const y = (t * speed + rnd(i, 3) * height) % height;
      const x = Math.min(width - 3, Math.max(3, x0 + Math.sin(t * (1 + rnd(i, 4) * 2) * speedFactor + rnd(i, 5) * 6.28) * 12));
      const sz = 2.5 + rnd(i, 7) * 3.5;
      ctx.fillStyle = hue(rnd(i, 6), 62);
      if (rnd(i, 8) > 0.5) {
        ctx.beginPath();
        ctx.arc(x, y, sz * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(x - sz * 0.8, y - sz * 0.5, sz * 1.6, sz);
      }
    }

    if (bitmap) {
      drawBitmap(t);
      return;
    }

    // text: every letter is 5 pixel cells wide (a space 3), the cell size shrinks to fit the width
    const chars = Array.from(text);
    const advances = chars.map((c) => (c === ' ' ? 3 : 5));
    const totalCells = advances.reduce((a, b) => a + b, 0) + (chars.length - 1) * LETTER_GAP;
    const cell = Math.min(14, (width - 24) / totalCells);
    const px = cell * 0.84;
    const baseY = (height - 7 * cell) / 2;
    let cursor = (width - totalCells * cell) / 2;

    for (let li = 0; li < chars.length; li++) {
      const glyph = glyphFor(chars[li]);
      const bounce = reduceMotion ? 0 : Math.sin(t * 3 + li * 0.7) * cell * 0.6;
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] !== '#') continue;
          const h = t * 0.25 + (li * 5 + col) * 0.035 + row * 0.02;
          const px0 = cursor + col * cell;
          const py0 = baseY + row * cell + bounce;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(px0 + Math.min(2, cell / 4), py0 + Math.min(2, cell / 4), px, px);
          ctx.fillStyle = hue(h);
          ctx.fillRect(px0, py0, px, px);
        }
      }
      cursor += (advances[li] + LETTER_GAP) * cell;
    }
  }

  /** Non-Latin text: the whole line is one pixel grid; the wave runs across the columns. */
  function drawBitmap(t) {
    const cell = Math.min(14, (width - 24) / bitmap.cols, (height - 12) / BITMAP_ROWS);
    const px = cell * 0.84;
    const baseY = (height - BITMAP_ROWS * cell) / 2;
    const left = (width - bitmap.cols * cell) / 2;
    const sh = Math.min(2, cell / 4);
    for (let col = 0; col < bitmap.cols; col++) {
      const bounce = reduceMotion ? 0 : Math.sin(t * 3 + col * 0.16) * cell * 0.6;
      for (let row = 0; row < BITMAP_ROWS; row++) {
        if (bitmap.rows[row][col] !== '#') continue;
        const x = left + col * cell;
        const y = baseY + row * cell + bounce;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(x + sh, y + sh, px, px);
        ctx.fillStyle = hue(t * 0.25 + col * 0.02 + row * 0.01);
        ctx.fillRect(x, y, px, px);
      }
    }
  }

  function frame(ms) {
    if (!document.hidden && canvas.offsetParent !== null) {
      if (!width || !height) resize();
      draw(ms);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);

  return {
    setConfetti(n) {
      confetti = n;
    },
    /** Sets the banner text; empty falls back to the default. */
    setText(v) {
      const s = String(v === undefined || v === null ? '' : v).trim();
      text = (s || DEFAULT_BANNER_TEXT).toUpperCase();
      bitmap = fitsPixelFont(text) ? null : textBitmap(text);
    },
    resize,
    draw, // exposed for tests
  };
})();
