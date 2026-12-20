'use strict';
// Procedural pixel art: creatures, characters, tiles. Everything is drawn in code.
const Art = (() => {
  const OUT = '#140d22';
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const dk = (c, t = 0.3) => mix(c, '#1a1030', t);
  const lt = (c, t = 0.25) => mix(c, '#ffffff', t);

  class PX {
    constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; this.p[y * this.w + x] = c; return this; }
    get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.p[y * this.w + x]; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    ell(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const dx = (x - cx) / (rx + 0.5), dy = (y - cy) / (ry + 0.5);
          if (dx * dx + dy * dy <= 1) this.set(x, y, c);
        }
      return this;
    }
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        if (t <= 1) this.set(x, y, c); else this.ell(x, y, (t - 1) / 2, (t - 1) / 2, c);
      }
      return this;
    }
    path(pts, c, t = 1) { for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, t); return this; }
    poly(pts, c) {
      let y0 = Infinity, y1 = -Infinity;
      for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= y && y < by) || (by <= y && y < ay)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x <= Math.round(xs[k + 1]); x++) this.set(x, y, c);
        if (xs.length === 1) this.set(xs[0], y, c);
      }
      return this;
    }
    ring(cx, cy, r, c, skip) {
      for (let a = 0; a < Math.PI * 2; a += 0.04) { if (skip && skip(a)) continue; this.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); }
      return this;
    }
    shade() {
      const o = this.p.slice(), W = this.w, H = this.h;
      const g = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : o[y * W + x];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = o[y * W + x]; if (!c) continue;
        if (!g(x, y + 1) || !g(x + 1, y)) this.p[y * W + x] = dk(c, 0.34);
        else if (!g(x, y + 2) || !g(x + 2, y)) this.p[y * W + x] = dk(c, 0.15);
        else if (!g(x, y - 1) || !g(x - 1, y)) this.p[y * W + x] = lt(c, 0.25);
      }
      return this;
    }
    // draw a part on its own layer: shaded, with a dark seam where it overlaps what's below
    layer(fn, o = {}) {
      const L = new PX(this.w, this.h); fn(L); if (o.shade !== false) L.shade();
      for (let i = 0; i < L.p.length; i++) if (L.p[i]) this.p[i] = L.p[i];
      if (o.edge !== false) {
        const W = this.w;
        for (let y = 0; y < this.h; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x; if (L.p[i] || !this.p[i]) continue;
          if (L.get(x + 1, y) || L.get(x - 1, y) || L.get(x, y + 1) || L.get(x, y - 1)) this.p[i] = dk(this.p[i], 0.5);
        }
      }
      return this;
    }
    outline() {
      const o = this.p.slice(), W = this.w, H = this.h;
      const g = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : o[y * W + x];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (o[y * W + x]) continue;
        const n = g(x + 1, y) || g(x - 1, y) || g(x, y + 1) || g(x, y - 1);
        if (n) this.p[y * W + x] = mix(n, OUT, 0.8);
      }
      return this;
    }
    glitch(y0, y1, s) {
      for (let y = y0; y <= y1; y++) {
        const row = this.p.slice(y * this.w, (y + 1) * this.w), out = new Array(this.w).fill(null);
        row.forEach((c, x) => { const nx = x + s; if (nx >= 0 && nx < this.w) out[nx] = c; });
        out.forEach((c, x) => { this.p[y * this.w + x] = c; });
      }
      return this;
    }
    flip() { const n = new PX(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) n.p[y * this.w + x] = this.p[y * this.w + (this.w - 1 - x)]; return n; }
    silhouette(c) { const n = new PX(this.w, this.h); n.p = this.p.map(v => v ? c : null); return n; }
    canvas(s = 1) {
      const cv = document.createElement('canvas'); cv.width = this.w * s; cv.height = this.h * s;
      const x = cv.getContext('2d');
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const v = this.p[j * this.w + i]; if (v) { x.fillStyle = v; x.fillRect(i * s, j * s, s, s); } }
      return cv;
    }
    drawTo(ctx, ox, oy) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const v = this.p[j * this.w + i]; if (v) { ctx.fillStyle = v; ctx.fillRect(ox + i, oy + j, 1, 1); } } }
  }

  const INK = '#22182f';
  function eye(p, x, y, c = INK, hl = '#ffffff') { p.rect(x, y, 2, 2, c); p.set(x, y, hl); }

  // ---------- Creatures (32x32, facing left) ----------
  function kitsune(p, s) {
    const x3 = s === 2;
    const fur = x3 ? '#6450d8' : s ? '#8c74f0' : '#ab9cf7', belly = '#efe9ff', cab = x3 ? '#ffd34d' : '#3ee0c8', tip = '#f0fffd';
    const tails = x3 ? [[31, 2], [31, 8], [31, 14], [31, 20], [27, 0], [22, 0], [30, 26]] : s ? [[31, 4], [31, 11], [31, 18], [28, 1], [23, 1]] : [[29, 9], [30, 17], [26, 5]];
    if (x3) p.ring(10, 10, 9, '#5ef2d6', a => a < 3.3 || a > 6.1);
    const bx = s ? 24 : 22, by = s ? 20 : 22;
    p.layer(l => tails.forEach(([x, y]) => l.line(bx, by, x, y, cab, 2)));
    tails.forEach(([x, y]) => { p.rect(x - 1, y - 1, 2, 2, tip); });
    if (s) p.layer(l => { l.ell(19, 21, 8, 6, fur); l.rect(12, 23, 3, 8, fur); l.rect(22, 23, 3, 8, fur); });
    else p.layer(l => { l.ell(18, 22, 6, 5, fur); l.rect(13, 24, 3, 6, fur); l.rect(19, 24, 3, 6, fur); });
    if (s) p.layer(l => l.ell(13, 18, 4, 4, belly));
    const hx = s ? 10 : 11, hy = s ? 11 : 13, ear = s ? 10 : 9;
    p.layer(l => {
      l.ell(hx, hy, 5, 4, fur);
      l.poly([[hx - 5, hy - 2], [hx - 4, hy - ear], [hx - 1, hy - 3]], fur);
      l.poly([[hx, hy - 3], [hx + 3, hy - ear], [hx + 4, hy - 1]], fur);
      l.poly([[hx - 9, hy + 2], [hx - 3, hy - 1], [hx - 2, hy + 4]], fur);
    });
    p.line(hx - 4, hy - 4, hx - 4, hy - ear + 3, cab); p.line(hx + 2, hy - 4, hx + 3, hy - ear + 3, cab);
    p.ell(hx - 1, hy + 3, 2, 1, belly);
    eye(p, hx - 4, hy - 1, cab, '#ffffff');
    p.set(hx - 9, hy + 2, INK);
    p.set(hx, hy - 3, '#fff1a8'); p.set(hx + 1, hy - 2, '#fff1a8'); p.set(hx + 1, hy - 4, '#fff1a8');
    p.path(s ? [[15, 20], [20, 20], [20, 23], [25, 23]] : [[16, 19], [19, 19], [19, 22], [22, 22]], cab);
    p.set(s ? 25 : 22, s ? 23 : 22, tip);
    if (x3) { p.rect(7, 1, 1, 2, '#ffd34d'); p.rect(10, 0, 1, 2, '#ffd34d'); p.rect(13, 1, 1, 2, '#ffd34d'); p.rect(6, 3, 9, 1, '#ffd34d'); p.set(10, 3, '#ff5fa2'); }
    p.outline();
  }

  function phoenix(p, s) {
    const x3 = s === 2;
    const body = x3 ? '#ff5a1f' : s ? '#ff7a2e' : '#ff9a3c', chr = x3 ? '#ffd890' : '#c9d3dc', fl = '#ffd34d', fl2 = x3 ? '#ff3a6a' : '#ff5a3c';
    if (x3) { p.ring(12, 10, 11, '#fff4b0'); p.ring(12, 10, 10, '#ffb03a', a => a > 0.6 && a < 2.6); }
    if (s) {
      p.ring(12, 10, 9, '#ffe27a', a => a > 0.6 && a < 2.6);
      p.layer(l => l.poly([[15, 17], [29, 0], [31, 7], [27, 9], [31, 13], [23, 20]], chr));
      p.line(18, 16, 28, 3, dk(chr, 0.4)); p.line(20, 17, 29, 9, dk(chr, 0.4));
    }
    p.layer(l => { l.poly([[20, 18], [31, s ? 14 : 10], [27, 19], [31, 26], [20, 24]], fl2); });
    p.layer(l => { l.poly([[21, 19], [29, 15], [25, 20], [29, 24], [21, 23]], fl); }, { edge: false });
    p.line(14, 26, 13, 30, chr); p.line(18, 26, 19, 30, chr); p.rect(11, 30, 3, 1, chr); p.rect(18, 30, 3, 1, chr);
    p.layer(l => l.ell(16, 20, s ? 8 : 7, s ? 7 : 6, body));
    p.layer(l => l.ell(11, 11, 5, 5, body));
    p.layer(l => { l.poly([[8, 8], [7, 0], [11, 6]], fl2); l.poly([[11, 6], [15, 1], [14, 9]], fl); if (s) l.poly([[13, 8], [19, 3], [16, 10]], fl2); });
    p.layer(l => l.poly([[2, 12], [7, 9], [7, 14]], chr));
    p.layer(l => l.ell(19, 20, 5, 4, chr));
    p.line(16, 22, 23, 19, dk(chr, 0.35)); p.line(17, 19, 22, 17, lt(chr, 0.4));
    eye(p, 8, 10);
    p.ell(12, 23, 1, 1, fl);
    if (x3) { p.layer(l => l.poly([[4, 25], [12, 31], [1, 31]], fl2)); p.rect(15, 18, 2, 2, '#5ef2d6'); p.set(15, 18, '#ffffff'); }
    p.outline();
  }

  function dryad(p, s) {
    const leaf = s ? '#4fb85a' : '#6fd36a', bulb = '#a6e38a', root = '#8a6440', led = '#ffe14d', bark = '#7a5a40';
    if (!s) {
      p.layer(l => { l.poly([[15, 15], [3, 4], [6, 1], [12, 5]], leaf); l.poly([[17, 15], [29, 4], [26, 1], [20, 5]], leaf); });
      p.path([[15, 14], [10, 8], [11, 6], [7, 3]], led); p.path([[17, 14], [22, 8], [21, 6], [25, 3]], led);
      p.rect(15, 11, 2, 6, '#4e9a48');
      p.layer(l => { l.line(11, 26, 8, 30, root, 2); l.line(16, 27, 16, 31, root, 2); l.line(21, 26, 24, 30, root, 2); });
      p.layer(l => l.ell(16, 22, 7, 6, bulb));
      eye(p, 11, 20); eye(p, 18, 20);
      p.rect(14, 24, 3, 1, INK);
      p.set(9, 23, '#ff9fc8'); p.set(22, 23, '#ff9fc8');
    } else if (s === 2) {
      const lf = '#3a9a52', cab = '#5ef2d6';
      p.layer(l => { l.line(9, 26, 1, 31, root, 2); l.line(16, 27, 16, 31, root, 2); l.line(23, 26, 31, 31, root, 2); l.line(12, 27, 7, 31, root, 2); l.line(20, 27, 25, 31, root, 2); });
      p.path([[1, 31], [5, 29], [9, 26]], cab); p.path([[31, 31], [27, 29], [23, 26]], cab);
      p.layer(l => { l.rect(10, 12, 12, 16, bark); l.poly([[10, 15], [2, 9], [3, 7], [11, 12]], bark); l.poly([[21, 14], [30, 8], [30, 11], [22, 17]], bark); });
      p.layer(l => { l.ell(16, 7, 14, 7, lf); l.ell(4, 9, 4, 3, lf); l.ell(28, 9, 4, 3, lf); });
      // transmission pylon crown
      p.line(16, 0, 12, 6, '#e8f4ff'); p.line(16, 0, 20, 6, '#e8f4ff'); p.line(12, 3, 20, 3, '#e8f4ff'); p.line(13, 5, 19, 5, '#5ef2d6'); p.set(16, 0, '#ff5f6b');
      [[5, 5], [10, 3], [22, 3], [27, 5], [8, 9], [14, 8], [19, 8], [24, 9], [2, 9], [30, 9]].forEach(([x, y]) => p.set(x, y, led));
      p.rect(12, 17, 3, 2, cab); p.rect(17, 17, 3, 2, cab); p.set(12, 17, '#fff'); p.set(17, 17, '#fff');
      p.rect(13, 21, 6, 2, dk(bark, 0.5)); p.rect(14, 21, 1, 1, led); p.rect(17, 21, 1, 1, led);
      p.path([[11, 24], [14, 25], [18, 24], [21, 25]], cab);
    } else {
      p.layer(l => { l.line(9, 26, 3, 31, root, 2); l.line(16, 27, 16, 31, root, 2); l.line(22, 26, 29, 31, root, 2); });
      p.layer(l => { l.rect(11, 13, 10, 15, bark); l.poly([[11, 16], [4, 11], [5, 9], [12, 13]], bark); l.poly([[20, 15], [28, 10], [28, 13], [21, 18]], bark); });
      p.layer(l => { l.ell(16, 8, 13, 7, leaf); l.ell(5, 11, 5, 3, leaf); l.ell(27, 11, 5, 3, leaf); });
      [[6, 5], [12, 3], [19, 4], [25, 6], [9, 9], [16, 7], [22, 9], [3, 11], [28, 12]].forEach(([x, y]) => p.set(x, y, led));
      p.line(5, 14, 5, 18, '#3a3a4a'); p.rect(4, 18, 3, 2, led); p.line(27, 14, 27, 17, '#3a3a4a'); p.rect(26, 17, 3, 2, led);
      p.rect(12, 18, 3, 2, led); p.rect(17, 18, 3, 2, led); p.set(12, 18, '#fff'); p.set(17, 18, '#fff');
      p.rect(14, 22, 4, 2, dk(bark, 0.5));
      p.path([[13, 25], [15, 26], [17, 25], [19, 26]], dk(bark, 0.3));
    }
    p.outline();
  }

  function imp(p, s) {
    const col = s ? '#c63c78' : '#e8508e', belly = '#ffb3d1', horn = '#3b2a52', acc = '#b7a6ff';
    if (s) p.layer(l => { l.poly([[20, 14], [31, 4], [30, 12], [27, 11], [28, 18], [24, 16], [24, 21]], '#5a40a8'); l.poly([[10, 15], [1, 6], [2, 14], [5, 13], [4, 20], [8, 18]], '#5a40a8'); });
    p.layer(l => { l.line(20, 25, 27, 22, col); l.line(27, 22, 29, 16, col); });
    p.poly([[27, 15], [29, 11], [31, 16]], acc);
    p.layer(l => { l.ell(16, 24, s ? 6 : 5, s ? 5 : 4, col); l.rect(12, 27, 3, 4, col); l.rect(18, 27, 3, 4, col); });
    p.ell(16, 25, 2, 2, belly);
    p.layer(l => { l.ell(15, 13, s ? 9 : 8, 7, col); l.poly([[6, 12], [1, 9], [7, 15]], col); l.poly([[23, 11], [29, 8], [23, 15]], col); });
    p.layer(l => { l.poly([[8, 8], [5, 0], [11, 7]], horn); l.poly([[19, 7], [24, 0], [22, 9]], horn); });
    p.rect(9, 10, 4, 4, '#ffffff'); p.rect(17, 10, 4, 4, '#ffffff');
    p.rect(9, 11, 2, 2, s ? '#ffe14d' : INK); p.rect(17, 11, 2, 2, s ? '#ffe14d' : INK);
    p.line(9, 17, 21, 17, INK); p.line(10, 18, 20, 18, INK);
    [11, 14, 17].forEach(x => p.set(x, 18, '#ffffff'));
    p.set(15, 5, acc); p.set(16, 6, acc);
    p.outline();
    p.glitch(11, 12, s ? -2 : 2); p.glitch(23, 23, -2);
    p.rect(26, 12, 3, 1, '#5ef2d6'); p.rect(2, 21, 2, 1, '#ff4f8b'); p.rect(27, 26, 2, 1, '#5ef2d6');
  }

  function wisp(p, s) {
    if (s) return voltwraith(p);
    const flame = '#6fb7ff', core = '#fff4b0', wire = '#9aa6b8';
    p.layer(l => l.path([[16, 20], [19, 24], [14, 27], [17, 30], [22, 29]], wire, 2));
    p.rect(22, 28, 3, 2, '#c9d3dc'); p.set(25, 28, '#ffe14d'); p.set(25, 29, '#ffe14d');
    p.layer(l => { l.ell(16, 15, 8, 7, flame); l.poly([[8, 14], [11, 1], [15, 8], [20, 0], [24, 13]], flame); });
    p.layer(l => { l.ell(16, 16, 5, 4, core); l.poly([[12, 15], [14, 6], [17, 11], [20, 15]], core); }, { edge: false });
    p.rect(12, 15, 2, 3, '#2a3a6a'); p.rect(18, 15, 2, 3, '#2a3a6a');
    p.set(12, 15, '#ffffff'); p.set(18, 15, '#ffffff');
    p.outline();
    [[5, 7], [27, 5], [28, 18], [4, 20]].forEach(([x, y]) => { p.set(x, y, core); p.set(x - 1, y, flame); p.set(x + 1, y, flame); p.set(x, y - 1, flame); p.set(x, y + 1, flame); });
  }

  function voltwraith(p) {
    const flame = '#8c6cff', flame2 = '#6fb7ff', core = '#fff4b0', bolt = '#ffe14d';
    p.layer(l => { l.poly([[9, 20], [16, 31], [23, 20]], flame2); });
    p.layer(l => { l.ell(16, 14, 10, 8, flame); l.poly([[5, 14], [7, 0], [12, 7], [16, 0], [20, 7], [25, 0], [27, 14]], flame); });
    p.layer(l => { l.ell(16, 15, 6, 5, core); l.poly([[11, 14], [13, 5], [16, 10], [19, 5], [21, 14]], core); }, { edge: false });
    p.rect(11, 13, 3, 3, '#2a1a6a'); p.rect(18, 13, 3, 3, '#2a1a6a'); p.set(11, 13, '#ffffff'); p.set(18, 13, '#ffffff');
    p.path([[14, 18], [16, 19], [18, 18]], '#2a1a6a');
    p.outline();
    p.path([[2, 6], [5, 10], [3, 11], [6, 16]], bolt); p.path([[30, 8], [27, 12], [29, 13], [26, 19]], bolt);
    p.path([[4, 24], [7, 26], [5, 27], [8, 30]], bolt); p.path([[28, 23], [25, 26], [27, 27], [24, 30]], bolt);
  }
  function golem(p, s) {
    if (s) return colossus(p);
    const rack = '#8f9aa6', moss = '#5fae4e', led = '#7dff8a';
    p.layer(l => { l.rect(9, 25, 5, 6, rack); l.rect(18, 25, 5, 6, rack); });
    p.layer(l => { l.rect(2, 12, 5, 13, rack); l.rect(25, 12, 5, 13, rack); });
    p.layer(l => l.rect(7, 6, 18, 21, rack));
    p.rect(9, 8, 14, 3, '#232a36'); p.rect(11, 9, 3, 1, '#5ef2d6'); p.rect(18, 9, 3, 1, '#5ef2d6');
    [13, 17, 21].forEach((y, i) => { p.rect(9, y, 14, 2, '#3a4250'); p.set(10, y, led); p.set(12, y, i === 1 ? '#ffd34d' : led); p.set(21, y + 1, '#ff5f6b'); });
    p.layer(l => { l.ell(10, 6, 4, 2, moss); l.ell(17, 5, 5, 2, moss); l.ell(23, 6, 3, 2, moss); l.ell(4, 12, 2, 2, moss); l.ell(27, 12, 2, 2, moss); l.ell(22, 26, 2, 1, moss); });
    p.rect(8, 8, 1, 3, moss); p.rect(24, 8, 1, 4, moss); p.rect(4, 14, 1, 2, moss);
    p.set(16, 3, '#ff8fc8'); p.set(9, 4, '#fff0a0'); p.set(23, 4, '#ff8fc8');
    p.outline();
  }

  function colossus(p) {
    const rack = '#a7b2bf', moss = '#4f9e48', led = '#7dff8a', trunk = '#6b4a3a';
    p.layer(l => { l.rect(7, 25, 7, 7, rack); l.rect(18, 25, 7, 7, rack); });
    p.layer(l => { l.rect(0, 13, 6, 14, rack); l.rect(26, 13, 6, 14, rack); l.rect(0, 26, 6, 3, dk(rack, 0.3)); l.rect(26, 26, 6, 3, dk(rack, 0.3)); });
    p.layer(l => { l.rect(5, 10, 22, 18, rack); l.rect(3, 10, 26, 5, rack); });
    for (let x = 7; x < 26; x += 3) p.rect(x, 11, 1, 3, dk(rack, 0.35));
    p.rect(9, 16, 14, 3, '#232a36'); p.rect(11, 17, 3, 1, '#5ef2d6'); p.rect(18, 17, 3, 1, '#5ef2d6');
    [21, 24].forEach(y => { p.rect(8, y, 16, 2, '#3a4250'); p.set(9, y, led); p.set(11, y, '#ffd34d'); p.set(22, y + 1, '#ff5f6b'); });
    p.layer(l => l.rect(14, 4, 4, 7, trunk));
    p.layer(l => { l.ell(16, 4, 9, 4, moss); l.ell(3, 12, 3, 2, moss); l.ell(29, 12, 3, 2, moss); });
    p.set(12, 2, '#ff8fc8'); p.set(20, 3, '#fff0a0'); p.set(16, 1, '#ff8fc8'); p.set(9, 5, led); p.set(23, 5, led);
    p.outline();
  }
  function wyrm(p, s) {
    const body = s ? '#24b39a' : '#2fc7ad', fin = '#5b8fe0', code = '#c8fff4';
    const pt = t => [28 - t * 19, 27 - t * 14 + Math.sin(t * Math.PI * 2.2) * 3.5];
    if (s) {
      p.layer(l => l.poly([[13, 14], [22, 0], [31, 4], [26, 8], [30, 12], [19, 18]], fin));
      p.line(15, 14, 23, 2, dk(fin, 0.4)); p.line(17, 15, 27, 7, dk(fin, 0.4));
    }
    p.layer(l => { for (let i = 0; i <= 12; i += 2) { const [x, y] = pt(i / 12); l.poly([[x - 2, y - 2], [x + 1, y - 6], [x + 2, y - 2]], fin); } });
    p.layer(l => { for (let i = 0; i <= 50; i++) { const t = i / 50, [x, y] = pt(t), r = (s ? 4 : 3.3) - t * 1.2; l.ell(x, y, r, r, body); } });
    for (let i = 1; i <= 12; i++) { const [x, y] = pt(i / 13); p.rect(x - 1, y - (i % 2), i % 3 ? 2 : 1, 1, code); }
    if (s) p.layer(l => { l.rect(14, 22, 2, 5, body); l.rect(20, 24, 2, 5, body); });
    p.layer(l => { l.ell(8, 11, 5, 4, body); l.poly([[0, 13], [6, 9], [6, 15]], body); });
    p.layer(l => { l.poly([[9, 8], [14, 1], [13, 9]], fin); if (s) l.poly([[6, 8], [7, 1], [10, 8]], fin); });
    eye(p, 5, 10, '#ffe14d', '#ffffff');
    p.rect(1, 14, 4, 1, dk(body, 0.5));
    p.poly([[27, 27], [31, 23], [29, 28], [31, 29]], '#ffe14d');
    p.outline();
  }

  function moth(p, s) {
    const wing = s ? '#4146b0' : '#b7a6ff', body = '#efe3c2', pat = '#fff4b0', fluff = '#ffffff';
    p.layer(l => { l.ell(8, 12, 7, 8, wing); l.ell(24, 12, 7, 8, wing); });
    p.layer(l => { l.ell(10, 24, 5, 5, wing); l.ell(22, 24, 5, 5, wing); });
    if (s) {
      [[5, 8], [9, 8], [5, 12], [9, 12], [23, 8], [27, 8], [23, 12], [27, 12], [8, 23], [22, 23]].forEach(([x, y], i) => p.rect(x - 1, y - 1, 3, 3, ['#5ef2d6', '#ffe14d', '#ff8fc8'][i % 3]));
    } else {
      p.ell(7, 11, 2, 2, pat); p.ell(25, 11, 2, 2, pat); p.ell(26, 10, 2, 2, wing);
      p.line(3, 18, 11, 15, '#ffe14d'); p.line(29, 18, 21, 15, '#ffe14d');
    }
    p.layer(l => l.ell(16, 18, 3, 8, body));
    p.layer(l => l.ell(16, 9, 4, 3, fluff));
    eye(p, 13, 8, INK); eye(p, 18, 8, INK);
    p.line(14, 6, 10, 0, body); p.line(18, 6, 22, 0, body);
    p.set(9, 0, pat); p.set(23, 0, pat); p.set(11, 2, pat); p.set(21, 2, pat);
    [20, 23].forEach(y => p.rect(14, y, 5, 1, dk(body, 0.3)));
    p.outline();
  }

  function mandrake(p) {
    const tub = '#d9b48a', leaf = '#58b552', sick = '#ff4f8b';
    p.layer(l => { l.poly([[15, 10], [7, 0], [12, 10]], leaf); l.poly([[15, 10], [16, 0], [19, 10]], leaf); l.poly([[17, 11], [26, 2], [21, 12]], leaf); });
    p.set(7, 0, sick); p.set(8, 1, sick); p.set(16, 0, sick); p.set(26, 2, sick); p.set(25, 3, sick);
    p.layer(l => { l.line(10, 26, 6, 31, tub, 2); l.line(21, 26, 25, 31, tub, 2); l.line(9, 18, 2, 15, tub, 2); l.line(23, 18, 30, 15, tub, 2); });
    p.layer(l => l.ell(16, 19, 8, 9, tub));
    p.line(10, 15, 13, 17, INK); p.line(22, 15, 19, 17, INK);
    p.set(12, 17, sick); p.set(20, 17, sick);
    p.ell(16, 23, 3, 3, '#3a1530'); p.ell(16, 24, 1, 1, sick);
    [[10, 22], [22, 20], [19, 13], [11, 26]].forEach(([x, y]) => p.set(x, y, sick));
    p.outline();
    p.glitch(16, 17, 2); p.glitch(25, 25, -1);
    p.rect(27, 20, 2, 1, '#5ef2d6');
  }

  function kraken(p) {
    const head = '#5866d8', spot = '#ff4f8b', plug = '#c9d3dc';
    const ends = [];
    p.layer(l => {
      for (let k = 0; k < 5; k++) {
        const x0 = 7 + k * 4.5;
        for (let i = 0; i <= 30; i++) {
          const t = i / 30, x = x0 + Math.sin(t * 5 + k) * 2.5 + (k - 2) * t * 2, y = 15 + t * 14, r = 1.8 - t * 0.9;
          l.ell(x, y, r, r, head); if (i === 30) ends.push([x, y]);
        }
      }
    });
    ends.forEach(([x, y]) => p.rect(x - 1, y + 1, 3, 2, plug));
    p.layer(l => l.ell(16, 10, 10, 8, head));
    [[10, 4], [21, 5], [24, 10], [8, 9], [17, 3]].forEach(([x, y]) => p.rect(x, y, 2, 1, spot));
    p.path([[14, 2], [12, 5], [15, 5], [13, 8]], '#ffe14d');
    p.rect(8, 11, 5, 4, '#ffe14d'); p.rect(19, 11, 5, 4, '#ffe14d');
    p.rect(10, 11, 1, 4, INK); p.rect(21, 11, 1, 4, INK);
    p.outline();
  }

  function cerberus(p) {
    const steel = '#8e99ab', ear = '#5d6578', glow = '#c9a8ff';
    p.layer(l => l.line(27, 19, 31, 11, steel, 2));
    p.layer(l => { l.rect(12, 24, 3, 7, steel); l.rect(18, 25, 3, 6, steel); l.rect(24, 24, 3, 7, steel); });
    p.layer(l => l.ell(20, 20, 9, 6, steel));
    for (let y = 17; y <= 23; y += 3) { p.line(14, y, 27, y, dk(steel, 0.4)); for (let x = 16 + (y % 2) * 3; x < 27; x += 5) p.set(x, y + 1, dk(steel, 0.4)); }
    p.set(22, 19, '#fff1a8'); p.set(23, 18, '#fff1a8'); p.set(23, 20, '#fff1a8');
    const heads = [[20, 8], [14, 10], [8, 14]];
    heads.forEach(([x, y], i) => {
      p.layer(l => {
        l.ell(x, y, 4, 4, i === 2 ? lt(steel, 0.1) : steel);
        l.poly([[x - 3, y - 2], [x - 2, y - 7], [x, y - 3]], ear);
        l.poly([[x + 1, y - 3], [x + 3, y - 7], [x + 4, y - 1]], ear);
        l.poly([[x - 7, y + 2], [x - 2, y], [x - 2, y + 4]], steel);
      });
      p.rect(x - 3, y - 1, 2, 2, glow); p.set(x - 3, y - 1, '#ffffff');
      p.set(x - 7, y + 2, INK);
      p.rect(x - 6, y + 4, 4, 1, '#3a2240');
    });
    p.outline();
  }

  function ouroboros(p) {
    const a = '#2fc7ad', b = '#8a72f0';
    p.layer(l => {
      for (let ang = -1.9; ang < Math.PI * 2 - 2.5; ang += 0.04) {
        const t = (ang + 1.9) / (Math.PI * 2 - 0.6), r = 3.2 - t * 1.6;
        l.ell(16 + Math.cos(ang) * 11, 17 + Math.sin(ang) * 11, r, r, mix(a, b, t));
      }
    });
    for (let ang = -1.6; ang < 3.5; ang += 0.35) p.set(16 + Math.cos(ang) * 11, 17 + Math.sin(ang) * 11, '#e0fff9');
    p.layer(l => { l.ell(7, 8, 5, 4, a); l.poly([[2, 12], [6, 6], [10, 12]], a); });
    p.layer(l => { l.poly([[8, 5], [11, 0], [11, 6]], '#fff1a8'); l.poly([[4, 6], [3, 0], [7, 5]], '#fff1a8'); });
    eye(p, 5, 7, '#ff4f8b', '#ffffff');
    p.rect(3, 11, 6, 1, INK);
    p.ring(16, 18, 5, '#5ef2d6', ang => ang > 4.3 && ang < 5.1);
    p.line(16, 11, 16, 17, '#5ef2d6');
    p.outline();
  }


  // ---------- Phase 2 creatures ----------
  function cat(p, s) {
    const fur = s ? '#2a2540' : '#e8d070', fur2 = s ? '#4a4280' : '#c9a845', eyeC = s ? '#ffe14d' : '#5ef2d6', bolt = '#ffe14d';
    p.layer(l => l.path([[22, 27], [27, 25], [29, 19], [27, 14], [29, 10]], fur, 3));
    if (s) p.path([[29, 10], [27, 7], [30, 6], [28, 1]], bolt);
    p.layer(l => { l.ell(18, 23, 7, 6, fur); l.rect(12, 25, 4, 6, fur); l.rect(19, 27, 4, 4, fur); });
    p.layer(l => l.ell(14, 22, 3, 5, s ? fur2 : '#fff4d0'));
    p.layer(l => { l.ell(12, 13, 7, 6, fur); l.poly([[6, 10], [6, 2], [11, 8]], fur); l.poly([[13, 8], [18, 2], [18, 10]], fur); });
    p.set(7, 6, '#ff8fc8'); p.set(16, 6, '#ff8fc8');
    p.rect(8, 12, 2, 3, eyeC); p.rect(14, 12, 2, 3, eyeC); p.set(8, 12, '#ffffff'); p.set(14, 12, '#ffffff');
    if (s) { p.set(9, 13, INK); p.set(15, 13, INK); }
    p.set(11, 16, '#ff8fc8'); p.set(10, 17, INK); p.set(12, 17, INK);
    if (!s) [[17, 19], [20, 18], [23, 21]].forEach(([x, y]) => p.rect(x, y, 1, 3, fur2));
    else p.path([[16, 20], [19, 20], [19, 24], [22, 24]], '#ffe14d');
    p.outline();
    p.line(1, 15, 6, 16, eyeC); p.line(1, 18, 6, 17, eyeC); p.line(17, 16, 21, 15, eyeC);
    if (!s) { p.set(3, 4, '#5ef2d6'); p.set(26, 6, '#ffe14d'); } else { p.set(2, 5, bolt); p.set(4, 26, bolt); }
  }
  function scarab(p, s) {
    const shell = s ? '#3a6fd8' : '#4aa0b8', head = '#c9d3dc', gold = '#ffd34d', sun = '#ff9a3c';
    if (s) { p.layer(l => l.poly([[20, 13], [31, 3], [30, 13]], '#9fe8ff')); p.ring(9, 6, 6, gold); p.layer(l => l.ell(9, 6, 5, 5, sun)); }
    else p.layer(l => l.ell(5, 23, 5, 5, sun));
    p.layer(l => { [[13, 26], [18, 27], [23, 26]].forEach(([x, y]) => l.line(x, y, x - 2, 31, '#3a3f52', 2)); });
    p.layer(l => l.ell(19, 20, 10, 8, shell));
    p.line(19, 13, 19, 27, dk(shell, 0.45));
    p.path([[13, 17], [16, 17], [16, 21], [22, 21], [22, 24]], gold); p.set(22, 24, '#ffffff');
    const hy = s ? 15 : 17;
    p.layer(l => l.ell(10, hy, 4, 4, head));
    p.line(6, hy, 3, hy - 3, head); p.line(7, hy + 2, 4, hy + 4, head);
    eye(p, 8, hy - 1, '#ff5f6b', '#ffffff');
    if (!s) { p.ell(5, 23, 2, 2, '#ffd34d'); p.set(4, 22, '#ffffff'); }
    p.outline();
  }
  function djinn(p) {
    const skin = '#6fb7ff', lamp = '#ffd34d', smoke = '#9fd8ff';
    p.layer(l => { l.ell(16, 28, 8, 3, lamp); l.poly([[9, 28], [2, 24], [7, 28]], lamp); l.rect(14, 24, 4, 3, lamp); l.rect(23, 26, 3, 3, lamp); });
    p.rect(12, 28, 8, 1, '#c9a845'); p.set(16, 27, '#ff5fa2');
    p.layer(l => l.path([[16, 24], [19, 21], [15, 19], [17, 17]], smoke, 4));
    p.layer(l => l.ell(16, 13, 7, 5, skin));
    p.layer(l => l.rect(9, 13, 14, 3, dk(skin, 0.15)));
    p.layer(l => l.ell(16, 6, 5, 5, skin));
    p.layer(l => { l.ell(16, 2, 5, 2, '#ff5fa2'); });
    p.set(16, 2, '#5ef2d6'); p.set(16, 3, '#5ef2d6');
    p.rect(13, 6, 2, 1, '#fff4b0'); p.rect(18, 6, 2, 1, '#fff4b0'); p.rect(15, 9, 3, 1, INK);
    p.path([[14, 10], [16, 12], [18, 10]], '#d8e8ff');
    p.outline();
    [[4, 8], [27, 11], [26, 3], [5, 16]].forEach(([x, y]) => p.rect(x, y, 1, 2, '#5ef2d6'));
  }
  function gargoyle(p) {
    const st = '#8a8fa0', st2 = '#6a6f80', wing = '#5a5f72', eyeC = '#ff4f6b';
    p.layer(l => { l.poly([[18, 11], [31, 2], [30, 10], [27, 9], [28, 16], [22, 16]], wing); l.poly([[11, 11], [1, 3], [2, 11], [5, 10], [4, 17], [9, 15]], wing); });
    p.layer(l => l.rect(5, 29, 22, 3, st2));
    p.layer(l => { l.ell(16, 22, 8, 7, st); l.rect(9, 25, 5, 5, st); l.rect(19, 25, 5, 5, st); });
    p.layer(l => { l.ell(14, 12, 6, 5, st); l.poly([[9, 9], [8, 2], [12, 8]], st2); l.poly([[17, 8], [21, 2], [20, 10]], st2); });
    p.rect(9, 11, 4, 3, '#232a36'); p.set(10, 12, eyeC); p.set(11, 12, eyeC);
    p.rect(15, 11, 3, 3, '#232a36'); p.set(16, 12, eyeC);
    p.line(10, 15, 17, 15, INK); p.set(11, 16, '#ffffff'); p.set(16, 16, '#ffffff');
    p.path([[18, 19], [20, 21], [19, 24]], st2); p.path([[12, 20], [11, 23]], st2);
    p.ring(16, 23, 2, '#b7a6ff', a => a > 0.6 && a < 2.6);
    p.outline();
  }
  function pixie(p, s) {
    const skin = '#c8f4b8', wingC = s ? '#ff8fc8' : '#9fe8ff', wing2 = s ? '#b7a6ff' : '#5ef2d6', hair = s ? '#ffd34d' : '#72d66a';
    p.layer(l => { l.ell(s ? 23 : 21, s ? 9 : 12, s ? 7 : 5, s ? 8 : 6, wingC); l.ell(s ? 24 : 22, 21, s ? 6 : 4, s ? 5 : 4, wing2); }, { edge: false });
    p.line(17, 15, s ? 27 : 24, s ? 4 : 8, '#ffffff'); p.line(17, 17, s ? 27 : 24, s ? 22 : 21, '#ffffff');
    p.layer(l => { l.rect(13, 24, 2, s ? 7 : 6, skin); l.rect(16, 24, 2, s ? 7 : 6, skin); });
    p.layer(l => l.poly([[11, 17], [19, 17], [s ? 22 : 21, 26], [s ? 8 : 9, 26]], s ? '#3a9a52' : '#4fb85a'));
    p.path([[12, 21], [15, 21], [15, 24], [18, 24]], '#5ef2d6');
    p.layer(l => l.ell(14, 11, s ? 5 : 4, s ? 5 : 4, skin));
    p.layer(l => l.ell(15, 7, s ? 5 : 4, 3, hair));
    if (s) { p.rect(10, 2, 8, 2, '#ffd34d'); p.set(10, 1, '#ffd34d'); p.set(14, 0, '#ffd34d'); p.set(17, 1, '#ffd34d'); p.set(14, 2, '#ff5fa2'); }
    else { p.line(13, 5, 10, 1, '#5ef2d6'); p.set(10, 1, '#ffe14d'); }
    eye(p, 11, 11); eye(p, 15, 11);
    p.set(13, 14, '#ff8fc8');
    p.outline();
    [[4, 24], [6, 28], [3, 19], [7, 21]].forEach(([x, y], i) => p.rect(x, y, i % 2 ? 1 : 2, i % 2 ? 1 : 2, i % 2 ? '#ffe14d' : '#5ef2d6'));
  }
  function salamander(p, s) {
    const body = s ? '#e8452a' : '#ff7a3c', belly = '#ffd34d', plate = '#c9d3dc', code = '#5ef2d6';
    if (s) p.layer(l => { l.poly([[28, 19], [31, 6], [27, 11], [25, 3], [22, 14]], '#ffd34d'); l.poly([[10, 16], [13, 3], [16, 11], [20, 4], [21, 16]], '#ff5a3c'); });
    p.layer(l => l.path([[20, 24], [26, 25], [30, 22], [31, 17]], body, s ? 4 : 3));
    p.layer(l => { l.ell(16, 22, 9, s ? 6 : 5, body); l.rect(8, 25, 3, 6, body); l.rect(21, 25, 3, 6, body); });
    [[12, 17], [16, 16], [20, 17]].forEach(([x, y]) => p.rect(x, y, 2, 2, plate));
    p.layer(l => l.ell(7, 19, 6, s ? 5 : 4, body));
    eye(p, 4, 17, code, '#ffffff');
    p.rect(10, 26, 10, 1, belly);
    p.path([[12, 21], [15, 21], [15, 23], [19, 23]], code);
    p.line(2, 21, 6, 21, INK);
    p.outline();
    if (s) { p.set(30, 3, '#fff4b0'); p.set(24, 1, '#fff4b0'); }
  }
  function basilisk(p) {
    const sc = '#8a3fb0', sc2 = '#ffb03a', crest = '#ff4f8b';
    p.layer(l => l.path([[31, 28], [24, 30], [14, 29], [8, 26], [10, 22], [18, 21], [24, 18], [22, 12], [14, 11]], sc, 5));
    [[23, 30], [17, 29], [11, 26], [17, 22], [23, 18]].forEach(([x, y]) => p.rect(x, y, 2, 1, sc2));
    p.layer(l => { l.ell(10, 10, 6, 4, sc); l.poly([[4, 10], [0, 12], [5, 13]], sc); });
    p.layer(l => { l.poly([[9, 6], [11, 0], [13, 6]], crest); l.poly([[5, 7], [5, 1], [8, 6]], crest); l.poly([[13, 7], [18, 2], [16, 9]], crest); });
    p.rect(6, 9, 3, 2, '#ffe14d'); p.set(7, 9, '#ffffff');
    p.set(3, 13, '#ffffff');
    p.outline();
    p.line(0, 6, 4, 8, '#ffe14d'); p.line(0, 9, 4, 9, '#ffe14d');
  }
  function ifrit(p) {
    const fire = '#ff7a3c', fire2 = '#ffd34d', skin = '#ff5a3c';
    p.layer(l => l.poly([[10, 20], [22, 20], [19, 27], [16, 31], [13, 26]], fire));
    p.layer(l => l.poly([[12, 21], [20, 21], [17, 26], [16, 29], [14, 25]], fire2), { edge: false });
    p.layer(l => { l.path([[10, 13], [5, 10], [3, 5]], skin, 3); l.path([[22, 13], [27, 10], [29, 5]], skin, 3); });
    p.layer(l => l.ell(16, 15, 8, 6, skin));
    p.layer(l => l.ell(16, 7, 4, 4, skin));
    p.layer(l => l.poly([[12, 5], [13, 0], [16, 3], [19, 0], [20, 5]], fire2));
    p.rect(14, 7, 1, 1, '#ffffff'); p.rect(17, 7, 1, 1, '#ffffff'); p.rect(15, 9, 2, 1, INK);
    p.ring(16, 15, 2, '#5ef2d6');
    p.outline();
    p.ell(3, 4, 2, 2, '#ffe14d'); p.ell(29, 4, 2, 2, '#ffe14d');
    p.path([[0, 0], [2, 2], [0, 3]], '#fff4b0'); p.path([[31, 0], [30, 2], [31, 3]], '#fff4b0');
  }
  function hephaestus(p) {
    const chr = '#c9d3dc', chr2 = '#8f9aa6', magma = '#ff7a3c', glow = '#ffd34d';
    p.layer(l => { l.line(28, 27, 28, 7, '#6b4a3a', 2); l.rect(23, 1, 9, 7, chr2); });
    p.rect(24, 2, 7, 1, glow);
    p.layer(l => { l.rect(9, 24, 5, 8, chr2); l.rect(18, 24, 5, 8, chr2); });
    p.layer(l => l.poly([[6, 12], [26, 12], [23, 26], [9, 26]], chr));
    p.ell(16, 18, 3, 3, magma); p.ell(16, 18, 1, 1, glow);
    p.path([[9, 14], [12, 19], [10, 23]], magma); p.path([[23, 14], [21, 20]], magma);
    p.layer(l => { l.rect(2, 12, 5, 11, chr); l.rect(25, 12, 5, 9, chr); });
    p.layer(l => l.ell(4, 24, 3, 3, chr2));
    p.layer(l => l.rect(12, 4, 8, 8, chr));
    p.layer(l => l.poly([[11, 5], [13, 0], [16, 3], [19, 0], [21, 5]], magma));
    p.rect(12, 7, 8, 2, glow); p.set(13, 7, '#ffffff');
    p.rect(13, 10, 6, 2, magma);
    p.outline();
  }

  // ---------- Phase 3 creatures ----------
  function owl(p, s) {
    const f = s ? '#3a4a8a' : '#9ab4dc', f2 = s ? '#26326a' : '#7a94c0', belly = s ? '#c8d4ff' : '#eef4ff', eyeC = s ? '#ffe14d' : '#5ef2d6';
    if (s) p.layer(l => { l.poly([[18, 10], [31, 1], [31, 9], [28, 9], [30, 16], [22, 20]], f2); l.poly([[9, 12], [0, 6], [1, 13], [4, 13], [3, 20], [10, 20]], f2); });
    else p.layer(l => l.poly([[19, 14], [30, 8], [29, 15], [26, 15], [27, 21], [21, 23]], f2));
    p.layer(l => { l.ell(15, 20, s ? 8 : 7, s ? 9 : 8, f); l.rect(10, 27, 3, 4, '#ffb03a'); l.rect(18, 27, 3, 4, '#ffb03a'); });
    p.layer(l => l.ell(14, 21, 4, 6, belly));
    [[13, 18], [15, 21], [13, 24]].forEach(([x, y]) => p.path([[x - 1, y], [x, y + 1], [x + 1, y]], f2));
    p.layer(l => { l.ell(15, 10, 8, 6, f); l.poly([[8, 7], [7, 1], [12, 5]], f); l.poly([[18, 5], [23, 1], [22, 8]], f); });
    p.ell(11, 10, 3, 3, belly); p.ell(18, 10, 3, 3, belly);
    p.ell(11, 10, 1.5, 1.5, eyeC); p.ell(18, 10, 1.5, 1.5, eyeC); p.set(11, 10, INK); p.set(18, 10, INK); p.set(10, 9, '#ffffff'); p.set(17, 9, '#ffffff');
    p.poly([[13, 12], [16, 12], [14, 15]], '#ffb03a');
    if (s) { p.ring(15, 10, 11, '#ffe14d', a => a < 3.6 || a > 5.8); p.set(15, 0, '#ffffff'); }
    p.outline();
    if (!s) [[2, 4], [4, 26], [28, 3]].forEach(([x, y]) => { p.rect(x, y, 3, 1, '#ffffff'); p.set(x + 1, y - 1, '#ffffff'); });
    else [[1, 25], [29, 24], [5, 2]].forEach(([x, y]) => p.path([[x, y], [x + 1, y + 2], [x, y + 3]], '#ffe14d'));
  }
  function yeti(p) {
    const fur = '#eef2fa', fur2 = '#c8d2e4', face = '#7a9ab8', chr = '#8f9aa6';
    p.layer(l => { l.rect(8, 24, 6, 7, fur); l.rect(18, 24, 6, 7, fur); });
    p.layer(l => l.ell(16, 18, 10, 9, fur));
    p.layer(l => { l.rect(22, 12, 8, 14, chr); });
    for (let j = 14; j < 25; j += 3) { p.rect(23, j, 6, 2, '#3a3f52'); p.set(24, j, j % 2 ? '#5ef2d6' : '#7dff8a'); p.set(26, j, '#ffd34d'); }
    p.layer(l => l.path([[7, 14], [3, 20], [4, 26]], fur, 5));
    p.layer(l => l.ell(13, 9, 7, 6, fur));
    p.layer(l => l.ell(11, 10, 4, 3, face));
    eye(p, 9, 9, '#6fb7ff', '#ffffff'); eye(p, 13, 9, '#6fb7ff', '#ffffff');
    p.rect(10, 12, 4, 1, INK); p.set(10, 13, '#ffffff'); p.set(13, 13, '#ffffff');
    [[12, 18], [18, 21], [15, 25], [20, 16]].forEach(([x, y]) => p.rect(x, y, 2, 1, fur2));
    p.outline();
    [[2, 3], [28, 4], [30, 9], [1, 10]].forEach(([x, y]) => { p.set(x, y, '#ffffff'); p.set(x + 1, y + 1, '#c8e0ff'); });
  }
  function pegasus(p) {
    const body = '#fff4e0', mane = '#ffb03a', wing = '#ffe9a8', hoof = '#5ef2d6';
    p.layer(l => l.poly([[16, 13], [24, 0], [28, 3], [31, 1], [29, 9], [31, 12], [23, 16]], wing));
    p.line(17, 13, 27, 3, '#ffd34d'); p.line(19, 14, 30, 10, '#ffd34d');
    p.layer(l => l.path([[25, 18], [29, 20], [31, 26]], mane, 3));
    p.layer(l => { l.rect(10, 20, 3, 10, body); l.rect(14, 21, 3, 9, body); l.rect(20, 21, 3, 9, body); l.rect(24, 20, 3, 10, body); });
    [[10, 29], [14, 29], [20, 29], [24, 29]].forEach(([x, y]) => p.rect(x, y, 3, 2, hoof));
    p.layer(l => l.ell(18, 18, 10, 5, body));
    p.layer(l => l.poly([[8, 18], [12, 9], [16, 12], [13, 19]], body));
    p.layer(l => { l.ell(7, 9, 5, 3, body); l.poly([[9, 6], [11, 2], [12, 7]], body); });
    p.layer(l => l.path([[11, 5], [15, 9], [16, 14]], mane, 3));
    eye(p, 5, 8, '#6fb7ff', '#ffffff'); p.set(2, 10, INK);
    p.path([[14, 18], [18, 18], [18, 21], [22, 21]], '#5ef2d6'); p.set(22, 21, '#ffffff');
    p.outline();
    p.ring(9, 4, 3, '#ffd34d', a => a > 3.4);
  }
  function tengu(p) {
    const skin = '#e0303a', robe = '#3a3f8a', wing = '#2a2440', fan = '#72d66a';
    p.layer(l => { l.poly([[19, 10], [31, 3], [30, 12], [27, 11], [28, 19], [22, 21]], wing); });
    p.layer(l => { l.rect(11, 25, 3, 6, INK); l.rect(17, 25, 3, 6, INK); });
    p.layer(l => l.poly([[9, 13], [22, 13], [24, 27], [7, 27]], robe));
    p.rect(14, 13, 2, 14, '#ff5fa2'); p.path([[9, 22], [13, 22], [13, 25]], '#5ef2d6');
    p.layer(l => { l.poly([[0, 11], [6, 6], [8, 15], [3, 18]], fan); });
    p.line(1, 12, 6, 7, '#3a9a52'); p.line(3, 16, 7, 9, '#3a9a52'); p.set(2, 14, '#ff5fa2');
    p.layer(l => l.path([[10, 16], [7, 14]], robe, 3));
    p.layer(l => l.ell(15, 8, 5, 5, skin));
    p.layer(l => l.line(10, 8, 4, 9, skin, 2));
    p.layer(l => { l.rect(10, 1, 11, 3, INK); l.rect(13, 0, 5, 1, INK); });
    p.rect(12, 7, 2, 1, '#ffffff'); p.rect(16, 7, 2, 1, '#ffffff'); p.set(12, 7, '#ffe14d'); p.set(16, 7, '#ffe14d');
    p.line(11, 5, 14, 6, '#ffffff'); p.line(16, 6, 19, 5, '#ffffff');
    p.outline();
    [[26, 26], [29, 22], [24, 29]].forEach(([x, y]) => p.rect(x, y, 2, 1, '#ff4f8b'));
  }
  function qilin(p) {
    const sc = '#72d66a', sc2 = '#3a9a52', mane = '#ffd34d', hoof = '#c9d3dc', ant = '#5ef2d6';
    p.layer(l => l.path([[24, 18], [29, 15], [30, 9]], mane, 3));
    p.layer(l => { l.rect(9, 21, 3, 9, sc); l.rect(13, 22, 3, 8, sc); l.rect(19, 22, 3, 8, sc); l.rect(23, 21, 3, 9, sc); });
    [[9, 29], [13, 29], [19, 29], [23, 29]].forEach(([x, y]) => p.rect(x, y, 3, 2, hoof));
    p.layer(l => l.ell(17, 18, 9, 5, sc));
    for (let i = 11; i < 25; i += 3) p.path([[i, 17], [i + 1, 18], [i + 2, 17]], sc2);
    p.layer(l => l.poly([[8, 17], [11, 9], [15, 12], [13, 19]], sc));
    p.layer(l => l.path([[11, 7], [15, 11], [16, 15]], mane, 3));
    p.layer(l => { l.ell(7, 9, 5, 3, sc); });
    p.path([[7, 6], [6, 2], [4, 0]], ant); p.path([[6, 3], [8, 1]], ant); p.path([[10, 6], [11, 2], [10, 0]], ant); p.path([[11, 3], [13, 2]], ant);
    eye(p, 5, 8, '#ff5fa2', '#ffffff'); p.set(2, 10, INK);
    p.line(2, 11, 0, 13, mane); p.line(3, 11, 1, 14, mane);
    p.ell(17, 22, 2, 1, '#fff4b0');
    p.outline();
    [[3, 26], [29, 3], [1, 18]].forEach(([x, y]) => { p.set(x, y, '#ffd34d'); p.set(x + 1, y, '#5ef2d6'); });
  }
  function kappa(p, s) {
    const skin = s ? '#2f8a7a' : '#5fc8a0', shell = s ? '#3a4a6a' : '#6a8a4a', dish = s ? '#9fe8ff' : '#6fb7ff', chr = '#c9d3dc';
    p.layer(l => l.ell(20, 20, s ? 9 : 8, s ? 9 : 8, shell));
    if (s) { p.rect(13, 14, 14, 1, chr); p.rect(13, 20, 14, 1, chr); p.rect(13, 26, 14, 1, chr); p.set(19, 17, '#ff4f6b'); }
    else [[17, 15], [22, 17], [18, 22], [23, 23]].forEach(([x, y]) => p.rect(x, y, 3, 2, dk(shell, 0.3)));
    p.layer(l => { l.rect(9, 25, 3, 6, skin); l.rect(15, 26, 3, 5, skin); });
    p.layer(l => l.ell(12, 20, 5, 6, skin));
    p.layer(l => l.ell(12, 21, 3, 4, '#e8f0c8'));
    p.layer(l => l.path([[9, 18], [5, 22], [3, 21]], skin, 2));
    p.layer(l => l.ell(11, 9, 6, 5, skin));
    p.layer(l => l.poly([[4, 10], [1, 12], [5, 13]], '#ffd34d'));
    p.layer(l => { l.ell(11, 4, 5, 2, chr); });
    p.ell(11, 3, 3, 1, dish); p.set(10, 3, '#ffffff');
    if (s) { p.ring(11, 3, 5, '#5ef2d6', a => a < 3.1); }
    eye(p, 7, 8, s ? '#ffe14d' : INK, '#ffffff'); eye(p, 12, 8, s ? '#ffe14d' : INK, '#ffffff');
    p.path([[12, 21], [14, 21], [14, 24]], '#5ef2d6');
    p.outline();
    p.line(1, 20, 2, 18, dish); p.set(1, 24, dish);
  }
  function seal(p) {
    const body = '#8a9ab8', belly = '#d8e0f0', kelp = '#3a9a52', kelp2 = '#72d66a';
    p.layer(l => l.poly([[13, 10], [27, 12], [31, 24], [28, 30], [16, 30]], kelp));
    for (let j = 13; j < 29; j += 4) p.line(17, j, 28, j + 2, kelp2);
    p.layer(l => l.ell(15, 22, 10, 7, body));
    p.layer(l => l.ell(12, 24, 6, 4, belly));
    p.layer(l => { l.poly([[7, 25], [2, 30], [9, 29]], body); l.poly([[24, 27], [31, 31], [27, 26]], body); });
    p.layer(l => l.ell(10, 12, 7, 6, body));
    eye(p, 6, 11, INK, '#ffffff'); eye(p, 11, 11, INK, '#ffffff');
    p.ell(8, 15, 2, 1, belly); p.set(8, 14, INK);
    p.line(2, 14, 6, 15, '#ffffff'); p.line(2, 17, 6, 16, '#ffffff');
    p.path([[10, 24], [14, 24], [14, 27]], '#5ef2d6');
    p.outline();
    [[26, 5], [29, 8], [24, 2]].forEach(([x, y]) => p.ring(x, y, 1, '#9fe8ff'));
  }
  function bookwyrm(p, s) {
    const pg = s ? '#4a2a5a' : '#f0e6c8', pg2 = s ? '#2a1a3a' : '#c9b48a', ink = s ? '#ff4f8b' : '#3a2a5a', cov = s ? '#8a1f3a' : '#3a6fd8';
    p.layer(l => l.path([[30, 30], [24, 28], [26, 22], [21, 19], [22, 14], [16, 12]], pg, 5));
    for (const [x, y] of [[26, 28], [24, 23], [21, 18]]) p.rect(x - 1, y - 1, 3, 1, pg2);
    p.layer(l => { l.poly([[18, 16], [30, 6], [29, 14], [22, 20]], cov); });
    p.layer(l => l.poly([[19, 16], [28, 9], [27, 14], [22, 18]], pg), { edge: false });
    for (let k = 0; k < 3; k++) p.line(21 + k * 2, 15 - k, 26, 11 + k, pg2);
    p.layer(l => l.ell(11, 10, 7, 5, pg));
    p.layer(l => l.poly([[4, 10], [0, 13], [6, 14]], pg));
    p.layer(l => { l.poly([[10, 6], [12, 0], [14, 6]], cov); l.poly([[15, 7], [19, 2], [18, 9]], cov); });
    p.rect(6, 8, 3, 2, s ? '#ffe14d' : '#5ef2d6'); p.set(6, 8, '#ffffff');
    [[11, 11], [13, 9], [14, 12], [9, 13]].forEach(([x, y]) => p.rect(x, y, 2, 1, ink));
    p.set(1, 13, INK);
    if (s) { p.path([[20, 25], [17, 22], [19, 20]], '#ff4f8b'); p.ring(11, 10, 9, '#b7a6ff', a => a < 3.5 || a > 5.5); }
    p.outline();
    [[3, 24], [8, 28], [12, 22]].forEach(([x, y], i) => { p.rect(x, y, 3, 2, s ? '#3a2a4a' : '#ffffff'); p.rect(x, y, 3, 1, ink); });
  }
  function mimic(p) {
    const wood = '#8a5a3a', wood2 = '#6b4a3a', gold = '#ffd34d', tongue = '#ff4f8b';
    p.layer(l => l.rect(4, 18, 24, 12, wood));
    p.layer(l => l.poly([[4, 16], [28, 16], [30, 4], [8, 2]], wood));
    p.rect(4, 22, 24, 1, wood2); p.rect(4, 26, 24, 1, wood2);
    p.rect(4, 18, 24, 1, gold); p.rect(15, 20, 3, 4, gold); p.set(16, 22, INK);
    p.layer(l => l.poly([[6, 16], [27, 16], [28, 7], [8, 5]], '#3a1020'), { edge: false });
    for (let i = 7; i < 27; i += 3) { p.poly([[i, 16], [i + 2, 16], [i + 1, 13]], '#ffffff'); p.poly([[i + 1, 6], [i + 3, 6], [i + 2, 9]], '#ffffff'); }
    p.layer(l => l.path([[16, 15], [10, 18], [4, 20], [1, 24]], tongue, 3));
    eye(p, 11, 10, '#ffe14d', '#ffffff'); eye(p, 21, 10, '#ffe14d', '#ffffff');
    [[6, 29], [26, 29]].forEach(([x, y]) => p.rect(x, y, 2, 2, gold));
    p.outline();
    p.path([[25, 22], [27, 20]], '#5ef2d6');
  }
  function jelly(p) {
    const bell = '#b7a6ff', bell2 = '#8a74e0', led = ['#ff5fa2', '#5ef2d6', '#ffe14d'];
    p.layer(l => { for (let i = 0; i < 5; i++) l.path([[8 + i * 4, 15], [7 + i * 4 + (i % 2 ? 2 : -1), 22], [9 + i * 4, 28], [8 + i * 4 + (i % 2 ? -1 : 1), 31]], i % 2 ? '#ff8fc8' : '#9fe8ff', 2); }, { shade: false });
    for (let i = 0; i < 5; i++) p.set(9 + i * 4, 24 + (i % 2) * 3, led[i % 3]);
    p.layer(l => l.poly([[3, 15], [4, 8], [10, 2], [16, 1], [22, 2], [28, 8], [29, 15]], bell));
    p.layer(l => l.ell(16, 7, 7, 4, '#e8dcff'), { edge: false });
    p.rect(3, 14, 27, 2, bell2);
    for (let i = 5; i < 29; i += 4) p.set(i, 15, led[i % 3]);
    eye(p, 11, 9, INK, '#ffffff'); eye(p, 19, 9, INK, '#ffffff');
    p.path([[13, 12], [16, 13], [19, 12]], INK);
    p.outline();
  }
  function raijin(p) {
    const body = '#6fb7ff', body2 = '#3a6fd8', drum = '#e0303a', bolt = '#ffe14d';
    p.ring(16, 16, 14, '#3a6fd8');
    [0, 1, 2, 3, 4, 5].forEach(k => { const a = k * Math.PI / 3 + 0.3, x = 16 + Math.cos(a) * 14, y = 16 + Math.sin(a) * 14; p.layer(l => l.ell(x, y, 2.5, 2.5, drum)); p.set(x, y, bolt); });
    p.layer(l => { l.poly([[16, 14], [30, 8], [26, 16], [31, 20], [20, 20]], body2); l.poly([[12, 14], [2, 8], [6, 16], [1, 20], [12, 20]], body2); });
    p.layer(l => l.ell(16, 19, 5, 6, body));
    p.layer(l => l.ell(16, 10, 5, 5, body));
    p.layer(l => l.poly([[11, 12], [8, 14], [12, 15]], '#ffd34d'));
    p.layer(l => { l.poly([[12, 6], [10, 0], [15, 5]], body2); l.poly([[17, 5], [22, 0], [20, 7]], body2); });
    p.rect(12, 9, 3, 2, bolt); p.rect(17, 9, 3, 2, bolt); p.set(12, 9, '#ffffff'); p.set(17, 9, '#ffffff');
    p.path([[14, 17], [17, 20], [15, 21], [18, 25]], bolt);
    p.layer(l => { l.rect(12, 24, 3, 6, body); l.rect(17, 24, 3, 6, body); });
    p.outline();
  }
  function akash(p) {
    const bark = '#6b4a3a', bark2 = '#4a3328', leaf = '#72d66a', leaf2 = '#3a9a52', pg = '#f0e6c8', code = '#5ef2d6';
    p.layer(l => { l.path([[3, 31], [8, 27], [6, 22]], bark, 3); l.path([[29, 31], [25, 27], [27, 22]], bark, 3); });
    p.layer(l => l.path([[16, 30], [22, 26], [24, 20], [18, 16], [12, 18], [9, 12], [13, 7]], bark, 6));
    [[20, 27], [23, 21], [16, 17], [11, 15]].forEach(([x, y]) => p.rect(x, y, 2, 1, bark2));
    p.path([[19, 26], [22, 22], [19, 18]], code); p.path([[11, 16], [10, 12]], code);
    p.layer(l => { l.ell(16, 5, 10, 5, leaf); l.ell(24, 9, 6, 4, leaf); l.ell(7, 8, 5, 3, leaf); });
    [[10, 3], [18, 2], [24, 7], [14, 7], [6, 8], [27, 10]].forEach(([x, y]) => { p.rect(x, y, 3, 2, pg); p.set(x, y, leaf2); });
    p.layer(l => { l.ell(10, 10, 5, 4, bark); l.poly([[5, 10], [1, 12], [6, 13]], bark); });
    p.rect(7, 9, 2, 2, '#ffe14d'); p.set(7, 9, '#ffffff');
    p.set(2, 12, INK);
    p.outline();
    [[2, 2], [29, 2], [30, 18], [1, 18]].forEach(([x, y]) => p.rect(x, y, 2, 2, '#b7a6ff'));
  }
  function loopbackArt(p) {
    const ring = '#ff2a5a', ring2 = '#5ef2d6', dark = '#1a0a1e', eyeC = '#ff4f8b';
    // broken ouroboros ring of code segments
    for (let k = 0; k < 14; k++) {
      if (k === 3 || k === 9) continue;
      const a = k / 14 * Math.PI * 2, x = 16 + Math.cos(a) * 13, y = 16 + Math.sin(a) * 13;
      p.layer(l => l.rect(x - 2, y - 2, 4, 4, k % 3 === 0 ? ring2 : ring));
    }
    p.layer(l => { l.poly([[16, 3], [21, 9], [27, 16], [21, 23], [16, 29], [11, 23], [5, 16], [11, 9]], dark); });
    p.layer(l => l.ell(16, 16, 7, 5, '#ffffff'));
    p.ell(16, 16, 4, 4, eyeC); p.ell(16, 16, 2, 3, INK); p.set(14, 14, '#ffffff'); p.set(15, 14, '#ffffff');
    p.path([[16, 4], [16, 8]], ring); p.path([[16, 24], [16, 28]], ring); p.path([[6, 16], [9, 16]], ring2); p.path([[23, 16], [26, 16]], ring2);
    [[10, 10], [22, 10], [10, 22], [22, 22]].forEach(([x, y]) => p.set(x, y, '#ffe14d'));
    p.outline();
    p.glitch(6, 7, 2); p.glitch(25, 25, -2);
  }
  // An Echo: LOOPBACK's corrupted copy of a Mythcode
  function echoOf(id) {
    const p = creature(id);
    p.p = p.p.map((c, i) => {
      if (!c) return c;
      const [r, g, b] = rgb(c), l = 0.3 * r + 0.59 * g + 0.11 * b, y = Math.floor(i / p.w);
      const base = mix(hex(l * 0.75, l * 0.6, l * 0.95), '#ff4f8b', 0.28);
      return y % 4 === 0 ? mix(base, '#5ef2d6', 0.35) : base;
    });
    p.glitch(8, 9, -2); p.glitch(19, 20, 2); p.glitch(26, 26, -1);
    return p;
  }


  // ---------- Phase 7: Legacy Net Mythcodes ----------
  // Baku: tapir dream-eater (Moon/Code)
  function baku(p, s) {
    const body = ['#9a8ad8', '#6f5fc0', '#3a2f7a'][s], belly = '#efe6ff', star = '#ffe14d', cab = '#5ef2d6';
    if (s === 2) p.ring(16, 15, 14, '#b7a6ff', a => a > 0.3 && a < 2.8);
    p.layer(l => { l.ell(18, 20, s ? 10 : 8, s ? 7 : 6, body); l.rect(11, 24, 4, 7, body); l.rect(23, 24, 4, 7, body); if (s) { l.rect(16, 25, 3, 6, body); } });
    p.layer(l => l.ell(17, 21, 6, 3, belly));
    p.layer(l => { l.ell(9, 14, 6, 5, body); l.path([[4, 16], [2, 20], [3, 23], [5, 24]], body, 3); l.ell(12, 9, 2, 2, body); });
    p.set(5, 24, '#ff8fc8');
    eye(p, 7, 12, s === 2 ? star : cab, '#ffffff');
    for (let i = 0; i < 3 + s * 2; i++) { const x = 14 + i * 3, y = 15 + (i % 2) * 2; p.set(x, y, star); }
    p.path([[19, 18], [23, 18], [23, 21], [27, 21]], cab);
    if (s) { p.layer(l => l.ell(25, 11, 4, 3, '#d8d0ff'), { edge: false }); p.layer(l => l.ell(29, 7, 2, 2, '#d8d0ff'), { edge: false }); p.set(25, 11, star); }
    if (s === 2) { p.rect(8, 3, 1, 3, star); p.rect(11, 2, 1, 3, star); p.rect(14, 3, 1, 3, star); p.rect(7, 5, 9, 1, star); }
    p.outline();
  }
  // Griffin: eagle head, lion body (Storm/Chrome)
  function griffin(p, s) {
    const fur = ['#d8b070', '#c8964a', '#a8742a'][s], head = '#f4f0e8', wing = ['#8fa8c8', '#6f8fb8', '#c3ccd4'][s], beak = '#ffd34d', chrome = '#c3ccd4';
    p.layer(l => l.poly(s ? [[14, 14], [24, 0], [31, 2], [30, 10], [24, 16]] : [[15, 15], [22, 5], [27, 8], [24, 16]], wing));
    for (let i = 0; i < 3 + s; i++) p.line(17 + i * 2, 14, 22 + i * 3, 4 + i, chrome);
    p.layer(l => l.path([[24, 22], [29, 24], [31, 19]], fur, 2)); p.rect(29, 17, 2, 3, wing);
    p.layer(l => { l.ell(19, 21, s ? 9 : 7, s ? 6 : 5, fur); l.rect(11, 24, 3, 7, fur); l.rect(15, 25, 3, 6, fur); l.rect(22, 25, 3, 6, fur); l.rect(25, 24, 3, 7, fur); });
    p.layer(l => { l.ell(10, 13, s ? 6 : 5, s ? 6 : 5, head); l.poly([[13, 8], [16, 5], [15, 11]], head); });
    p.layer(l => l.poly([[5, 12], [1, 15], [5, 17]], beak)); p.set(2, 15, '#b8860b');
    eye(p, 7, 11, '#6fb7ff', '#ffffff');
    p.path([[13, 19], [17, 19], [17, 22], [21, 22]], '#6fb7ff');
    if (s === 2) { p.rect(6, 5, 8, 2, chrome); p.set(8, 4, '#6fb7ff'); p.set(12, 4, '#6fb7ff'); p.path([[3, 26], [6, 23]], '#6fb7ff'); }
    p.outline();
  }
  // Banshee: wailing spirit (Moon/Virus)
  function banshee(p, s) {
    const robe = s ? '#3a3a6a' : '#6a6aa0', hair = s ? '#e8e4f4' : '#b7a6ff', face = '#d8e8f4', glow = '#ff4f8b';
    p.layer(l => l.poly([[9, 12], [21, 12], [s ? 27 : 24, 30], [20, 27], [16, 31], [12, 27], [s ? 6 : 8, 30]], robe));
    p.layer(l => { l.ell(15, 10, 6, 7, hair); l.poly([[9, 9], [5, s ? 28 : 22], [11, 15]], hair); l.poly([[21, 9], [26, s ? 26 : 20], [19, 15]], hair); });
    p.layer(l => l.ell(14, 11, 4, 5, face));
    p.rect(11, 9, 2, 2, INK); p.rect(15, 9, 2, 2, INK); p.set(11, 9, glow); p.set(15, 9, glow);
    p.ell(13, 14, 1, 2, INK);
    for (let i = 0; i < (s ? 3 : 2); i++) p.ring(13, 14, 5 + i * 3, i % 2 ? '#ff4f8b' : '#b7a6ff', a => a < 2.4 || a > 4);
    p.path([[12, 20], [15, 20], [15, 24], [18, 24]], glow);
    p.outline();
  }
  // Minotaur: bull of the maze (Chrome/Sun)
  function minotaur(p, s) {
    const fur = ['#a8744a', '#8a5a3a', '#6a3a2a'][s], horn = '#fff4d0', metal = '#c3ccd4', ring = '#ffd34d', glow = '#ffb03a';
    const big = s > 0;
    p.layer(l => { l.rect(big ? 10 : 12, 22, 4, 9, fur); l.rect(big ? 18 : 17, 22, 4, 9, fur); });
    p.rect(big ? 10 : 12, 29, 4, 2, metal); p.rect(big ? 18 : 17, 29, 4, 2, metal);
    p.layer(l => { l.ell(16, 17, big ? 8 : 6, big ? 7 : 6, fur); l.rect(big ? 6 : 9, 14, 3, 8, fur); l.rect(big ? 23 : 21, 14, 3, 8, fur); });
    p.layer(l => l.rect(12, 18, 8, 4, metal)); p.path([[13, 20], [19, 20]], glow);
    if (s === 2) { p.layer(l => { l.rect(25, 2, 2, 22, '#5a4a4a'); l.poly([[22, 3], [31, 1], [31, 10], [22, 8]], metal); }); p.set(26, 5, glow); }
    p.layer(l => { l.ell(15, 9, 5, 5, fur); l.ell(13, 12, 4, 3, '#d8a878'); });
    p.layer(l => { l.path([[10, 7], [6, 6], [4, 2]], horn, 2); l.path([[20, 7], [24, 6], [26, 2]], horn, 2); });
    eye(p, 12, 8, glow, '#ffffff'); eye(p, 17, 8, glow, '#ffffff');
    p.ring(13, 13, 2, ring, a => a > 0.5 && a < 2.6);
    p.outline();
  }
  // Anansi: storyteller spider (Code/Virus)
  function spider(p, s) {
    const body = ['#4a3a6a', '#3a2a5a', '#2a1a4a'][s], mark = '#3ee0c8', mark2 = '#ff4f8b', legC = ['#6a5a8a', '#5a4a7a', '#4a3a6a'][s];
    if (s) { for (let i = 0; i < 4; i++) p.ring(16, 14, 5 + i * 4, i % 2 ? '#3a6a72' : '#8a80a8', a => (Math.floor(a * 3) % 2) === 0); }
    p.layer(l => { [[-1, 0], [1, 0]].forEach(([d]) => { for (let k = 0; k < 4; k++) { const y = 16 + k * 3; l.path([[16, y], [16 + d * 9, y - 5], [16 + d * (12 + k), y + 6 + k]], legC, 2); } }); });
    p.layer(l => l.ell(16, 21, s ? 7 : 6, s ? 6 : 5, body));
    p.layer(l => l.ell(16, 13, s ? 5 : 4, 4, body));
    p.path([[13, 19], [16, 22], [19, 19]], mark); p.set(16, 24, mark2);
    for (let i = 0; i < (s ? 6 : 4); i++) p.set(13 + (i % 3) * 3, 11 + Math.floor(i / 3) * 2, i < 2 ? mark2 : mark);
    if (s === 2) { p.rect(12, 6, 9, 2, '#ffd34d'); p.set(14, 5, mark2); p.set(18, 5, mark2); }
    p.outline();
  }
  // Tsukumogami: old tools that came alive (Chrome/Moon)
  function tsukumo(p, s) {
    const paper = '#f4e8c8', red = '#d83a4a', wood = '#8a5a3a', metal = '#c3ccd4', glow = '#b7a6ff';
    if (s === 0) { // umbrella with one eye, one leg
      p.layer(l => l.poly([[16, 2], [29, 14], [3, 14]], red));
      for (let i = 0; i < 4; i++) p.line(16, 3, 5 + i * 8, 14, '#a82a3a');
      p.layer(l => { l.rect(15, 14, 2, 12, wood); l.ell(16, 28, 3, 2, '#e8c8a0'); });
      p.rect(13, 7, 6, 4, paper); eye(p, 15, 8, INK, glow); p.path([[10, 12], [14, 12]], paper);
      p.ell(23, 12, 3, 1, '#ff8fc8');
    } else if (s === 1) { // paper lantern with a grin
      p.layer(l => { l.rect(12, 2, 8, 3, wood); l.ell(16, 16, 10, 11, paper); l.rect(12, 27, 8, 3, wood); });
      for (let y = 9; y < 26; y += 4) p.line(7, y, 25, y, '#d8c8a0');
      p.rect(10, 12, 4, 3, INK); p.set(11, 13, glow); p.rect(18, 12, 4, 3, INK); p.set(19, 13, glow);
      p.layer(l => l.poly([[9, 19], [23, 19], [20, 24], [12, 24]], red));
      p.line(10, 19, 22, 19, '#ffffff'); p.ell(16, 4, 1, 1, '#ffd34d');
    } else { // a walking pile of old tools
      p.layer(l => { l.rect(9, 22, 4, 9, wood); l.rect(19, 22, 4, 9, wood); });
      p.layer(l => { l.rect(7, 12, 18, 12, metal); l.rect(4, 13, 3, 9, wood); l.rect(25, 13, 3, 9, wood); });
      p.rect(9, 15, 14, 6, '#2a2440'); for (let i = 0; i < 3; i++) p.rect(10 + i * 4, 16, 3, 4, i === 1 ? glow : '#5ef2d6');
      p.layer(l => { l.poly([[8, 12], [16, 3], [24, 12]], red); l.rect(15, 0, 2, 4, wood); });
      eye(p, 12, 8, INK, glow); eye(p, 18, 8, INK, glow);
      p.layer(l => l.ell(29, 6, 2, 4, paper)); p.set(29, 6, '#ffd34d');
    }
    p.outline();
  }
  // Kelpie: water horse with a kelp mane (Storm/Moon)
  function kelpie(p, s) {
    const body = s ? '#2a5a8a' : '#4a7aa8', mane = s ? '#2a8a6a' : '#4aa87a', water = '#9fe8ff', glow = '#b7a6ff';
    p.layer(l => l.path([[24, 20], [29, 22], [31, 28], [27, 30]], mane, 3));
    p.layer(l => { l.rect(10, 21, 3, 9, body); l.rect(14, 22, 3, 8, body); l.rect(20, 22, 3, 8, body); l.rect(24, 21, 3, 9, body); });
    [[10, 28], [14, 28], [20, 28], [24, 28]].forEach(([x, y]) => p.rect(x - 1, y + 1, 5, 2, water));
    p.layer(l => l.ell(18, 19, 10, 5, body));
    p.layer(l => l.poly([[7, 19], [11, 9], [15, 12], [12, 20]], body));
    p.layer(l => { l.ell(6, 9, 5, 3, body); l.poly([[8, 6], [10, 2], [11, 7]], body); });
    p.layer(l => l.path([[11, 5], [14, 9], [16, 14], [18, 15]], mane, 3));
    eye(p, 4, 8, glow, '#ffffff'); p.set(1, 10, INK);
    for (let i = 0; i < 4; i++) p.set(14 + i * 4, 23 - (i % 2), water);
    if (s) { p.ring(18, 19, 12, '#5ef2d6', a => a > 3.4 && a < 4.6); p.path([[13, 16], [18, 16], [18, 19], [22, 19]], glow); }
    p.outline();
  }
  // Leshy: forest guardian with antlers (Bloom/Virus)
  function leshy(p, s) {
    const bark = ['#7a5a3a', '#5a4030', '#3a2a22'][s], moss = ['#72d66a', '#4fb85a', '#2f8150'][s], glow = s === 2 ? '#ff4f8b' : '#ffe14d', ant = '#d8c8a0';
    const h = [0, 2, 4][s];
    p.layer(l => { l.rect(11, 23, 4, 8, bark); l.rect(18, 23, 4, 8, bark); l.path([[11, 30], [8, 31]], bark, 2); l.path([[22, 30], [25, 31]], bark, 2); });
    p.layer(l => { l.ell(16, 18 - h / 2, 7 + s, 7 + h / 2, bark); l.path([[10, 15], [5, 20], [4, 25]], bark, 2); l.path([[22, 15], [27, 20], [28, 25]], bark, 2); });
    p.layer(l => { l.ell(16, 14 - h, 7 + s, 4, moss); l.ell(12, 22, 2, 2, moss); });
    p.layer(l => l.ell(15, 9 - h, 5, 5, bark));
    p.layer(l => { l.path([[12, 6 - h], [9, 2 - h], [6, 2 - h]], ant, 1); l.path([[10, 3 - h], [9, 0]], ant); l.path([[18, 6 - h], [21, 2 - h], [24, 2 - h]], ant); l.path([[22, 3 - h], [23, 0]], ant); if (s) { l.path([[7, 2 - h], [4, 0]], ant); l.path([[24, 2 - h], [27, 0]], ant); } }, { shade: false });
    p.rect(12, 8 - h, 2, 2, glow); p.rect(17, 8 - h, 2, 2, glow);
    for (let i = 0; i < 3 + s; i++) p.set(11 + i * 3, 19 - h / 2 + (i % 2) * 3, s === 2 ? '#ff4f8b' : '#5ef2d6');
    if (s === 2) p.glitch(20, 21, 2);
    p.outline();
  }
  // Thunderbird: storm eagle (Storm/Sun)
  function thunderbird(p, s) {
    const body = s ? '#2a3a7a' : '#4a5aa8', wing = s ? '#1a2a5a' : '#6f8fc8', gold = '#ffd34d', bolt = '#ffe14d', beak = '#ffb03a';
    p.layer(l => { l.poly(s ? [[14, 12], [2, 0], [4, 9], [0, 12], [12, 20]] : [[14, 14], [5, 6], [6, 13], [12, 19]], wing); l.poly(s ? [[18, 12], [31, 1], [29, 10], [31, 14], [20, 20]] : [[18, 14], [27, 7], [26, 14], [20, 19]], wing); });
    if (s) { p.path([[4, 3], [8, 8], [6, 9], [10, 14]], bolt); p.path([[28, 3], [24, 8], [26, 9], [22, 14]], bolt); }
    p.layer(l => { l.ell(16, 19, s ? 6 : 5, s ? 7 : 6, body); l.poly([[13, 25], [16, 31], [19, 25]], wing); });
    p.layer(l => l.ell(15, 10, s ? 5 : 4, 4, body));
    p.layer(l => l.poly([[11, 10], [7, 12], [11, 13]], beak));
    eye(p, 13, 8, gold, '#ffffff');
    p.path([[14, 16], [17, 19], [15, 21], [18, 24]], bolt);
    if (s) { p.rect(12, 4, 7, 2, gold); p.set(13, 3, '#ff5fa2'); p.set(17, 3, '#ff5fa2'); }
    p.layer(l => { l.rect(13, 25, 2, 3, beak); l.rect(17, 25, 2, 3, beak); });
    p.outline();
  }
  // Sphinx: riddling lion (Code/Sun)
  function sphinx(p, s) {
    const fur = s ? '#e8b860' : '#f0d090', head = '#3ee0c8', gold = '#ffd34d', blue = '#2a5aa8', face = '#d8a878';
    if (s) p.layer(l => l.poly([[18, 14], [28, 2], [31, 6], [26, 16]], '#f4e8c8'));
    p.layer(l => l.path([[24, 24], [29, 22], [30, 16]], fur, 2)); p.rect(29, 14, 2, 3, blue);
    p.layer(l => { l.ell(19, 23, s ? 9 : 7, 5, fur); l.rect(6, 26, s ? 12 : 10, 4, fur); l.rect(22, 26, 5, 4, fur); });
    p.layer(l => { l.poly([[5, 8], [14, 8], [16, 20], [3, 20]], head); });
    for (let y = 10; y < 20; y += 3) p.line(4, y, 15, y, blue);
    p.layer(l => l.ell(9, 12, 4, 5, face));
    eye(p, 6, 11, INK, gold); eye(p, 10, 11, INK, gold);
    p.rect(8, 15, 2, 1, INK);
    p.rect(5, 6, 10, 2, gold); if (s) { p.set(9, 4, gold); p.set(9, 5, gold); p.set(9, 3, '#ff5fa2'); }
    p.path([[17, 21], [21, 21], [21, 24], [25, 24]], head);
    p.outline();
  }
  // Wendigo: antlered skull, all hunger (Virus/Moon)
  function wendigo(p, s) {
    const body = s ? '#2a2236' : '#4a4256', bone = '#e8e0d0', glow = '#ff4f8b', ant = '#a89880';
    p.layer(l => { l.rect(11, 22, 3, 9, body); l.rect(18, 22, 3, 9, body); l.path([[9, 13], [4, 20], [3, s ? 28 : 24]], body, 2); l.path([[23, 13], [28, 20], [29, s ? 28 : 24]], body, 2); });
    p.layer(l => l.poly([[10, 11], [22, 11], [21, 24], [11, 24]], body));
    for (let y = 14; y < 22; y += 2) p.line(12, y, 20, y, '#3a3246');
    p.layer(l => l.ell(16, 8, 5, 5, bone));
    p.layer(l => { l.path([[12, 5], [8, 1], [5, 2]], ant); l.path([[9, 2], [8, 0]], ant); l.path([[20, 5], [24, 1], [27, 2]], ant); l.path([[23, 2], [24, 0]], ant); if (s) { l.path([[6, 2], [3, 0]], ant); l.path([[26, 2], [29, 0]], ant); } }, { shade: false });
    p.rect(13, 7, 2, 2, INK); p.rect(17, 7, 2, 2, INK); p.set(13, 7, glow); p.set(18, 7, glow);
    p.line(14, 11, 18, 11, INK); p.set(15, 12, bone); p.set(17, 12, bone);
    if (s) { p.glitch(17, 18, 2); p.glitch(25, 25, -1); p.set(2, 28, glow); p.set(29, 28, glow); }
    p.outline();
  }
  // Wardroid: ROOTKEEPER's white sentinel (Chrome/Code)
  function wardroid(p) {
    const white = '#f4f0f8', grey = '#c8c4d4', glow = '#5ef2d6';
    p.layer(l => { l.rect(10, 22, 4, 9, grey); l.rect(18, 22, 4, 9, grey); });
    p.layer(l => { l.poly([[7, 12], [25, 12], [23, 24], [9, 24]], white); l.rect(3, 13, 4, 11, grey); l.rect(25, 13, 4, 11, grey); });
    p.layer(l => l.poly([[2, 8], [7, 12], [7, 25], [2, 22]], '#e0dcec'));
    p.ring(16, 18, 3, glow); p.set(16, 18, '#ffffff');
    p.layer(l => l.rect(11, 3, 10, 8, white));
    p.rect(12, 6, 8, 2, '#2a2440'); p.rect(13, 6, 6, 2, glow);
    p.rect(15, 0, 2, 3, grey); p.set(15, 0, glow);
    p.outline();
  }
  // Chimerax: the Syndicate's stitched chimera (Virus/Chrome)
  function chimera(p) {
    const lion = '#c8964a', goat = '#e8e0d0', snake = '#4fb85a', stitch = '#ff4f8b', metal = '#c3ccd4';
    p.layer(l => l.path([[24, 22], [29, 18], [31, 12], [28, 9]], snake, 3)); p.layer(l => l.ell(27, 8, 3, 2, snake)); p.set(26, 7, '#ffe14d');
    p.layer(l => { l.ell(18, 21, 9, 6, lion); l.rect(10, 24, 4, 7, lion); l.rect(15, 25, 3, 6, metal); l.rect(21, 25, 3, 6, lion); l.rect(24, 24, 3, 7, metal); });
    p.layer(l => { l.ell(19, 12, 4, 4, goat); l.path([[18, 9], [20, 4], [24, 3]], '#a89880', 2); });
    eye(p, 18, 11, INK, '#ffe14d');
    p.layer(l => { l.ell(9, 15, 6, 6, '#a8742a'); l.ell(8, 16, 4, 4, lion); });
    eye(p, 5, 14, INK, '#ffffff'); p.set(3, 18, INK); p.line(4, 19, 7, 19, '#ffffff');
    for (let y = 14; y < 28; y += 2) { p.set(14, y, stitch); p.set(13, y + 1, stitch); }
    for (let x = 19; x < 25; x += 2) p.set(x, 17, stitch);
    p.outline();
  }
  // ---------- Phase 8 ----------
  // Leviathan: plated sea serpent (Storm/Code)
  function leviathan(p, s) {
    const body = ['#3a7ab0', '#2a5a92', '#1c3a70'][s], belly = '#9fd8e8', chrome = '#c3ccd4', glow = '#5ef2d6';
    p.layer(l => l.path([[31, 29], [24, 30], [16, 29], [10, 24], [12, 18], [18, 15], [22, 11], [20, 7]], body, 4 + s));
    p.path([[26, 31], [18, 31], [12, 27]], belly);
    [[24, 28], [17, 27], [11, 22], [15, 16], [21, 12]].forEach(([x, y]) => { p.rect(x, y, 2, 2, chrome); p.set(x, y, '#ffffff'); });
    if (s) [[27, 26], [20, 25], [13, 19], [19, 13]].forEach(([x, y]) => p.layer(l => l.poly([[x, y], [x + 2, y - 4 - s], [x + 3, y]], chrome)));
    p.layer(l => { l.ell(14, 7, 6, 3.5, body); l.poly([[9, 8], [3, 9], [3, 10], [10, 10]], body); });
    p.layer(l => l.poly([[16, 4], [20, 0], [19, 5]], glow), { shade: false });
    eye(p, 11, 6, INK, glow); p.line(4, 9, 9, 9, '#ffffff');
    if (s === 2) p.ring(16, 18, 13, glow, a => a < 3.6 || a > 5.2);
    p.outline();
  }
  // Fenrir: chained wolf (Moon/Chrome)
  function fenrir(p, s) {
    const fur = s ? '#3a3a5a' : '#6a6a8a', mane = s ? '#b7a6ff' : '#9a9ab8', chain = '#c3ccd4', glow = s ? '#ff4f8b' : '#5ef2d6';
    p.layer(l => l.path([[25, 18], [29, 14], [31, 9]], fur, 3));
    p.layer(l => { l.rect(10, 22, 3, 9, fur); l.rect(15, 23, 3, 8, fur); l.rect(21, 23, 3, 8, fur); l.rect(25, 22, 3, 9, fur); });
    p.layer(l => l.ell(18, 19, 10, 6, fur));
    p.layer(l => { l.ell(11, 15, 6, 6, mane); });
    p.layer(l => { l.ell(8, 11, 5, 4, fur); l.poly([[5, 12], [0, 14], [1, 15], [6, 15]], fur); l.poly([[8, 7], [9, 2], [11, 7]], fur); l.poly([[11, 7], [13, 3], [14, 8]], fur); });
    eye(p, 5, 10, INK, glow); p.set(0, 14, INK); p.line(2, 15, 5, 15, '#ffffff');
    for (let x = 6; x < 18; x += 2) { p.set(x, 18 + (x % 4 ? 0 : 1), chain); }
    p.path([[6, 18], [3, 24], [4, 29]], chain); p.ring(4, 30, 1.5, chain);
    if (s) { p.ring(9, 11, 8, '#b7a6ff', a => a < 3.3 || a > 4.9); p.path([[16, 21], [20, 21], [20, 18], [24, 18]], glow); }
    p.outline();
  }
  // Umibozu: a huge dark head rising out of a data sea (Storm/Virus)
  function umibozu(p, s) {
    const skin = s ? '#1a1430' : '#2a2850', wave = '#3a74c4', foam = '#9fe8ff', glow = s ? '#ff4f8b' : '#ffe14d';
    const r = s ? 12 : 9;
    p.layer(l => { l.ell(16, 26 - r + 6, r, r + 2, skin); });
    eye(p, 11, 17 - r + 6, glow, '#ffffff'); eye(p, 19, 17 - r + 6, glow, '#ffffff');
    if (s) { p.rect(11, 22, 10, 1, '#ff4f8b'); for (let x = 12; x < 21; x += 2) p.set(x, 23, '#ffffff'); }
    p.layer(l => { l.ell(16, 29, 15, 3, wave); });
    for (let x = 2; x < 31; x += 5) { p.rect(x, 27, 3, 1, foam); }
    if (s) { p.layer(l => { l.path([[4, 26], [1, 18], [3, 14]], skin, 2); l.path([[28, 26], [31, 18], [29, 14]], skin, 2); }); }
    p.outline();
  }
  // Bunyip: swamp beast with tusks and a reed mane (Bloom/Storm)
  function bunyip(p, s) {
    const fur = s ? '#3a5a3a' : '#5a7a4a', mane = s ? '#2f8150' : '#72d66a', tusk = '#f4f0e0', water = '#3a74c4';
    p.layer(l => { l.rect(11, 24, 4, 7, fur); l.rect(22, 24, 4, 7, fur); });
    p.layer(l => l.ell(19, 21, 10 + s, 6 + s, fur));
    p.layer(l => { for (let i = 0; i < 6; i++) l.path([[14 + i * 3, 16 - s], [13 + i * 3, 10 - s - (i % 2) * 2]], mane, 2); }, { shade: false });
    p.layer(l => { l.ell(9, 18, 6 + s, 5, fur); l.ell(4, 20, 3, 3, fur); });
    eye(p, 6, 16, INK, '#ffe14d');
    p.path([[3, 21], [2, 25]], tusk, 2); if (s) p.path([[6, 22], [6, 26]], tusk, 2);
    p.layer(l => l.ell(18, 30, 13, 2, water), { shade: false });
    p.outline();
  }
  // Gashadokuro: a giant skeleton with neon nerves (Chrome/Moon)
  function gashadokuro(p, s) {
    const bone = s ? '#e8e4f0' : '#d8d0c0', dark = '#2a2440', glow = s ? '#b7a6ff' : '#5ef2d6';
    p.layer(l => { l.rect(12, 22, 3, 9, bone); l.rect(18, 22, 3, 9, bone); });
    p.layer(l => { l.rect(13, 13, 7, 10, dark); for (let y = 14; y < 22; y += 2) l.rect(11, y, 11, 1, bone); l.rect(16, 12, 1, 11, bone); });
    p.layer(l => { l.path([[11, 14], [6, 20], [4, 26]], bone, 2); l.path([[22, 14], [27, 20], [28, 25]], bone, 2); });
    p.layer(l => { l.ell(16, 7, 7 + s, 6, bone); l.rect(12, 11, 9, 3, bone); });
    p.rect(12, 6, 3, 3, dark); p.rect(18, 6, 3, 3, dark); p.set(13, 7, glow); p.set(19, 7, glow);
    for (let x = 13; x < 21; x += 2) p.set(x, 12, dark);
    p.path([[16, 13], [16, 22]], glow); p.path([[4, 26], [3, 29]], glow);
    if (s) { p.ring(16, 7, 10, glow, a => a > 0.4 && a < 2.7); p.path([[28, 25], [30, 30]], glow); }
    p.outline();
  }
  // Chupacabra: spined drainer with glowing quills (Pulse/Virus)
  function chupacabra(p, s) {
    const skin = s ? '#4a3a5a' : '#6a5a6a', spine = s ? '#ffe14d' : '#ff4f8b', eyec = '#ff2a5a';
    p.layer(l => { l.path([[12, 22], [10, 30], [7, 31]], skin, 2); l.path([[22, 22], [24, 30], [27, 31]], skin, 2); });
    p.layer(l => { l.ell(17, 19, 8, 5 + s, skin); l.path([[24, 20], [30, 24]], skin, 2); });
    p.layer(l => { for (let i = 0; i < 5 + s; i++) l.poly([[11 + i * 3, 15], [12 + i * 3, 8 - (i % 2) * 2 - s], [14 + i * 3, 15]], spine); }, { shade: false });
    p.layer(l => { l.ell(8, 14, 5, 4, skin); l.poly([[6, 11], [7, 5], [9, 11]], skin); l.poly([[4, 15], [1, 17], [5, 17]], skin); });
    eye(p, 5, 13, eyec, '#ffffff'); p.set(2, 17, '#ffffff'); p.set(4, 17, '#ffffff');
    p.layer(l => { l.path([[13, 20], [9, 25], [6, 24]], skin, 2); });
    p.outline();
  }
  // Tanuki: a round shapeshifter with a leaf and a sake-bottle drive (Bloom/Code)
  function tanuki(p, s) {
    const fur = '#a8784a', mask = '#3a2a22', belly = '#e8d0a8', leaf = '#72d66a', glow = '#5ef2d6';
    const g = s ? 2 : 0;
    p.layer(l => l.ell(25, 24, 5, 4, fur));
    p.layer(l => { l.rect(11, 26, 4, 5, mask); l.rect(18, 26, 4, 5, mask); });
    p.layer(l => l.ell(16, 21, 8 + g, 8 + g, fur));
    p.ell(16, 23, 5 + g, 5 + g, belly);
    p.layer(l => { l.ell(14, 10, 6, 5, fur); l.ell(9, 6, 2, 2, mask); l.ell(19, 6, 2, 2, mask); });
    p.rect(10, 9, 9, 3, mask); eye(p, 11, 9, '#ffffff', INK); eye(p, 16, 9, '#ffffff', INK); p.set(14, 12, INK);
    p.layer(l => l.poly([[12, 4], [15, 0], [18, 3], [15, 5]], leaf), { shade: false });
    if (s) { p.layer(l => { l.rect(3, 18, 5, 9, '#6fb7ff'); l.rect(4, 15, 3, 3, '#6fb7ff'); }); p.rect(4, 21, 3, 1, glow); p.path([[12, 22], [16, 22], [16, 25], [20, 25]], glow); }
    p.outline();
  }
  // Roc: colossal sun-bird with burning pinions (Sun/Storm)
  function roc(p, s) {
    const feather = s ? '#c84a2a' : '#d8843a', wing = s ? '#ffb03a' : '#ffd34d', beak = '#ffe14d', glow = '#ffffff';
    p.layer(l => l.poly([[18, 14], [31, 4 - s * 2], [30, 12], [26, 20]], wing));
    p.layer(l => { l.path([[15, 24], [14, 30]], beak, 2); l.path([[19, 24], [20, 30]], beak, 2); l.path([[11, 30], [17, 31]], beak); });
    p.layer(l => { l.ell(17, 18, 7, 7, feather); l.poly([[22, 20], [29, 28], [24, 24]], feather); });
    p.layer(l => l.poly([[14, 14], [2, 6 - s * 2], [5, 14], [12, 20]], wing));
    p.layer(l => l.ell(12, 9, 5, 4, feather));
    p.layer(l => l.poly([[8, 9], [3, 11], [8, 12]], beak));
    eye(p, 10, 8, INK, glow);
    if (s) { p.layer(l => { l.poly([[12, 5], [13, 0], [15, 5]], '#ff7a3c'); l.poly([[15, 5], [17, 1], [17, 6]], '#ff7a3c'); }, { shade: false }); p.ring(17, 18, 11, '#ffe14d', a => a < 3.8 || a > 5.6); }
    p.outline();
  }
  // Talos: a bronze automaton wired with pulse veins (Chrome/Pulse)
  function talos(p, s) {
    const bronze = s ? '#c8803a' : '#a8704a', dark = '#5a3a2a', vein = '#ffe14d';
    const big = s ? 1 : 0;
    p.layer(l => { l.rect(10 - big, 22, 5, 9, bronze); l.rect(18 + big, 22, 5, 9, bronze); });
    p.layer(l => { l.rect(9 - big, 11, 15 + big * 2, 12, bronze); l.rect(4 - big, 12, 5, 11, bronze); l.rect(24 + big, 12, 5, 11, bronze); });
    p.layer(l => { l.rect(12, 3, 9, 8, bronze); l.poly([[11, 4], [16, 0], [22, 4]], s ? '#ff7a3c' : bronze); });
    p.rect(13, 6, 7, 2, dark); p.rect(14, 6, 2, 2, vein); p.rect(18, 6, 2, 2, vein);
    p.path([[16, 12], [16, 16], [12, 16], [12, 20]], vein); p.path([[16, 16], [21, 16], [21, 21]], vein); p.ring(16, 16, 1.5, '#ffffff');
    p.path([[6, 14], [6, 22]], vein); p.path([[26, 14], [26, 22]], vein);
    if (s) { p.path([[12, 26], [12, 30]], vein); p.path([[20, 26], [20, 30]], vein); }
    p.outline();
  }
  // Homunculite: a vat-grown little being in a cracked flask (Virus/Bloom)
  function homunculus(p) {
    const glass = '#9fe8ff', fluid = '#72d66a', skin = '#e8a8c8', dark = '#3a2a4a';
    p.layer(l => { l.ell(16, 21, 10, 10, glass); l.rect(13, 4, 6, 8, glass); }, { shade: false });
    p.ell(16, 23, 9, 7, fluid);
    p.layer(l => { l.ell(16, 20, 4, 5, skin); l.ell(16, 13, 4, 4, skin); l.path([[12, 19], [9, 22]], skin, 2); l.path([[20, 19], [23, 22]], skin, 2); });
    eye(p, 14, 12, dark, '#ff4f8b'); eye(p, 17, 12, dark, '#ff4f8b');
    p.rect(12, 2, 8, 2, '#8a96a8'); p.path([[22, 15], [24, 19], [23, 23]], '#ffffff');
    for (let i = 0; i < 4; i++) p.set(9 + i * 4, 27 - (i % 2) * 3, '#ffffff');
    p.outline();
  }
  // Naga: a serpent-bodied guardian with a cobra hood (Bloom/Moon)
  function naga(p, s) {
    const scale = s ? '#2f6e5a' : '#4f9e6f', hood = s ? '#5a2f73' : '#72d66a', skin = '#c8a888', gold = '#ffd34d';
    p.layer(l => l.path([[30, 30], [22, 30], [14, 29], [20, 25], [24, 22]], scale, 4));
    p.layer(l => { l.rect(13, 12, 7, 12, scale); });
    p.layer(l => l.ell(16, 9, 8 + s, 7, hood));
    p.layer(l => { l.ell(16, 9, 4, 4, skin); });
    eye(p, 13, 8, INK, gold); eye(p, 17, 8, INK, gold); p.line(14, 12, 18, 12, '#ff4f8b');
    p.layer(l => { l.path([[13, 15], [8, 19], [6, 16]], skin, 2); l.path([[20, 15], [25, 19], [27, 16]], skin, 2); });
    p.rect(14, 3, 5, 1, gold); p.set(16, 2, gold);
    if (s) { p.ring(16, 9, 11, '#b7a6ff', a => a > 0.2 && a < 2.9); p.set(6, 15, gold); p.set(27, 15, gold); }
    p.outline();
  }
  // Hydra: a many-headed process that forks when cut (Virus/Storm)
  function hydra(p, s) {
    const scale = s ? '#3a6a4a' : '#5a8a5a', belly = '#c8d8a0', glow = '#ff4f8b';
    p.layer(l => { l.rect(11, 25, 4, 6, scale); l.rect(20, 25, 4, 6, scale); l.path([[25, 25], [30, 28], [31, 31]], scale, 2); });
    p.layer(l => l.ell(18, 23, 9, 6, scale));
    p.ell(17, 25, 5, 3, belly);
    const heads = s ? [[6, 6], [13, 3], [20, 4], [27, 8], [3, 14]] : [[8, 8], [16, 5], [24, 8]];
    heads.forEach(([x, y]) => {
      p.layer(l => { l.path([[17, 19], [x + 2, y + 4]], scale, 2); l.ell(x, y, 3, 2, scale); l.poly([[x - 3, y], [x - 5, y + 1], [x - 2, y + 2]], scale); });
      p.set(x - 1, y - 1, glow);
    });
    p.outline();
  }
  // Isonade: an abyssal lantern-fish that hunts with light (Pulse/Moon)
  function isonade(p) {
    const body = '#1a2a4a', fin = '#2a4a7a', lure = '#ffe14d', teeth = '#ffffff';
    p.layer(l => l.poly([[24, 16], [31, 9], [31, 23]], fin));
    p.layer(l => l.ell(15, 16, 11, 8, body));
    p.layer(l => { l.poly([[14, 9], [18, 4], [20, 10]], fin); l.poly([[14, 23], [18, 28], [20, 22]], fin); });
    p.path([[10, 9], [8, 3], [3, 2], [2, 6]], '#4a6a9a'); p.ring(2, 7, 2, lure); p.set(2, 7, '#ffffff'); p.set(1, 6, lure);
    p.rect(4, 17, 9, 3, '#0a0a1a'); for (let x = 4; x < 13; x += 2) { p.set(x, 17, teeth); p.set(x + 1, 19, teeth); }
    eye(p, 9, 12, '#5ef2d6', '#ffffff');
    for (let i = 0; i < 4; i++) p.set(15 + i * 3, 20 - (i % 2), '#5ef2d6');
    p.outline();
  }
  // Nue: monkey face, tanuki body, tiger legs, snake tail, in a storm cloud (Pulse/Storm)
  function nue(p) {
    const fur = '#a87848', tiger = '#ffb03a', stripe = '#3a2a22', cloud = '#5a5878', snake = '#4fb85a', bolt = '#ffe14d';
    p.layer(l => l.ell(16, 27, 14, 4, cloud), { shade: false });
    p.layer(l => l.path([[24, 20], [29, 15], [30, 9], [27, 7]], snake, 2)); p.set(26, 6, '#ff4f8b');
    p.layer(l => { l.rect(10, 22, 4, 6, tiger); l.rect(20, 22, 4, 6, tiger); });
    p.set(11, 24, stripe); p.set(12, 26, stripe); p.set(21, 24, stripe); p.set(22, 26, stripe);
    p.layer(l => l.ell(17, 18, 8, 6, fur));
    p.layer(l => { l.ell(9, 12, 5, 5, '#c84a3a'); l.ell(8, 13, 3, 3, '#e8b090'); });
    eye(p, 6, 11, INK, '#ffffff'); eye(p, 9, 11, INK, '#ffffff'); p.line(7, 15, 9, 15, INK);
    p.path([[2, 22], [5, 26], [3, 27], [6, 31]], bolt); p.path([[29, 24], [27, 28], [30, 29]], bolt);
    p.outline();
  }
  // Hollowling / Hollowgnaw / Hollowmaw: things that came through the door hungry (Virus/Moon)
  function hollow(p, s) {
    const void_ = '#0a0612', rim = ['#3a1a4a', '#4a1a3a', '#5a0a2a'][s], teeth = '#f4f0e0', glow = '#ff2a5a', cyan = '#5ef2d6';
    if (s === 2) {
      p.layer(l => { l.ell(16, 18, 15, 13, rim); });
      p.ell(16, 19, 11, 9, void_);
      for (let a = 0; a < Math.PI * 2; a += 0.5) { const x = 16 + Math.cos(a) * 10, y = 19 + Math.sin(a) * 8; p.layer(l => l.poly([[x, y], [16 + Math.cos(a) * 7, 19 + Math.sin(a) * 5.5], [x + Math.cos(a + 1.6) * 2, y + Math.sin(a + 1.6) * 2]], teeth), { shade: false }); }
      [[5, 6], [26, 5], [3, 15], [29, 14], [16, 3]].forEach(([x, y]) => { p.rect(x, y, 2, 2, glow); p.set(x, y, '#ffffff'); });
      p.ring(16, 19, 3, cyan); p.set(16, 19, '#ffffff');
      p.layer(l => { l.path([[4, 26], [1, 31]], rim, 2); l.path([[28, 26], [31, 31]], rim, 2); l.path([[10, 30], [9, 31]], rim, 2); l.path([[22, 30], [23, 31]], rim, 2); });
      p.outline(); return;
    }
    const r = s ? 9 : 7;
    p.layer(l => { l.ell(16, 30 - r, r + 2, r, rim); for (let i = -2; i <= 2; i++) l.path([[16 + i * (r / 2), 28], [16 + i * (r / 2) + i, 31]], rim, 2); });
    p.ell(16, 30 - r + 1, r - 1, r - 3, void_);
    for (let x = 16 - r + 2; x < 16 + r - 1; x += 2) { p.set(x, 30 - r - r + 4, teeth); p.set(x + 1, 30 - 2, teeth); }
    eye(p, 12, 30 - r * 2 + 1, glow, '#ffffff'); eye(p, 19, 30 - r * 2 + 1, glow, '#ffffff');
    if (s) { eye(p, 16, 30 - r * 2 - 1, glow, '#ffffff'); p.layer(l => { l.path([[6, 18], [2, 12], [4, 8]], rim, 2); l.path([[26, 18], [30, 12], [28, 8]], rim, 2); }); }
    p.outline();
  }
  // ---------- Phase 9 ----------
  // Anubis: jackal judge with a scale of light (Moon/Code)
  function anubis(p, s) {
    const fur = s ? '#1a1a2a' : '#2a2a3a', gold = '#ffd34d', cloth = '#3a74c4', glow = '#5ef2d6';
    if (s) { p.layer(l => { l.rect(11, 22, 4, 9, fur); l.rect(18, 22, 4, 9, fur); }); p.layer(l => { l.rect(10, 12, 13, 11, fur); l.rect(9, 18, 15, 5, cloth); }); p.rect(9, 18, 15, 1, gold); p.rect(9, 22, 15, 1, gold);
      p.layer(l => { l.path([[22, 14], [27, 18], [28, 10]], fur, 2); }); p.line(28, 4, 28, 10, gold); p.line(25, 6, 31, 6, gold); p.ring(25, 8, 1.5, glow); p.ring(31, 8, 1.5, glow); }
    else { p.layer(l => { l.rect(12, 24, 3, 7, fur); l.rect(20, 24, 3, 7, fur); l.path([[24, 22], [29, 18], [30, 14]], fur, 2); }); p.layer(l => l.ell(17, 21, 8, 5, fur)); p.rect(10, 18, 6, 2, gold); }
    const hy = s ? 7 : 12;
    p.layer(l => { l.ell(12, hy, 5, 4, fur); l.poly([[9, hy + 1], [2, hy + 3], [3, hy + 4], [9, hy + 3]], fur); l.poly([[11, hy - 3], [12, hy - 10], [14, hy - 3]], fur); l.poly([[14, hy - 3], [16, hy - 9], [17, hy - 2]], fur); });
    p.set(12, hy - 7, gold); p.set(15, hy - 6, gold);
    eye(p, 9, hy - 1, gold, '#ffffff'); p.line(10, hy + 3, 16, hy + 3, gold);
    p.outline();
  }
  // Quetzalcoatl: feathered sky serpent (Sun/Storm)
  function quetzal(p, s) {
    const body = s ? '#2fb86a' : '#5ad68a', feather = ['#ff4f8b', '#ffd34d', '#3a74c4', '#5ef2d6'], belly = '#f4e8a0';
    p.layer(l => l.path(s ? [[31, 26], [24, 30], [16, 26], [20, 18], [27, 14], [24, 7], [14, 6]] : [[30, 26], [22, 29], [15, 25], [18, 18], [14, 12]], body, 3 + s));
    const fs = s ? [[24, 30], [16, 26], [20, 18], [27, 14], [24, 7]] : [[22, 29], [15, 25], [18, 18]];
    fs.forEach(([x, y], i) => p.layer(l => l.poly([[x, y - 1], [x + 2, y - 6], [x + 4, y - 1]], feather[i % 4]), { shade: false }));
    const hx = s ? 10 : 11, hy = s ? 6 : 11;
    p.layer(l => { l.ell(hx, hy, 4, 3, body); l.poly([[hx - 3, hy], [hx - 8, hy + 1], [hx - 3, hy + 2]], body); });
    p.layer(l => { for (let i = 0; i < (s ? 5 : 3); i++) l.poly([[hx + 1, hy - 2], [hx - 2 + i * 3, hy - 8 - (i % 2) * 2], [hx + 1 + i * 2, hy - 2]], feather[i % 4]); }, { shade: false });
    eye(p, hx - 2, hy - 1, INK, '#ffe14d'); p.line(hx - 7, hy + 1, hx - 3, hy + 1, belly);
    if (s) { p.layer(l => { l.poly([[18, 16], [8, 12], [6, 20]], feather[3]); l.poly([[18, 16], [11, 20], [10, 26]], feather[2]); }, { shade: false }); }
    p.outline();
  }
  // Yatagarasu: three-legged sun crow (Sun/Pulse)
  function yatagarasu(p, s) {
    const black = s ? '#141022' : '#2a2440', sun = '#ffb03a', glow = '#ffe14d';
    if (s) p.layer(l => l.ell(18, 12, 12, 12, '#ff7a3c'), { shade: false });
    if (s) p.ell(18, 12, 10, 10, sun);
    p.layer(l => { [12, 16, 20].forEach(x => l.path([[x, 22], [x - 1, 29], [x - 3, 30]], sun)); });
    p.layer(l => l.ell(17, 18, 7 + s, 6 + s, black));
    p.layer(l => l.poly(s ? [[18, 14], [31, 6], [30, 20], [22, 22]] : [[18, 15], [28, 12], [26, 21]], black));
    p.layer(l => { l.ell(10, 11, 4 + s, 4, black); l.poly([[7, 11], [1, 13], [7, 14]], glow); });
    eye(p, 8, 10, glow, '#ffffff');
    p.layer(l => l.poly([[22, 20], [30, 26], [24, 24]], black));
    p.outline();
  }
  // Jormungandr: chrome world serpent biting its tail (Storm/Chrome)
  function jormungandr(p, s) {
    const scale = s ? '#2a4a6a' : '#3a6a8a', chrome = '#c3ccd4', glow = '#5ef2d6', belly = '#9fd8e8';
    const r = s ? 11 : 8, cy = s ? 17 : 19, pts = [];
    for (let a = 3.5; a <= 3.5 + 5.6; a += 0.25) pts.push([16 + Math.cos(a) * r, cy + Math.sin(a) * r]);
    p.layer(l => l.path(pts, scale, 4 + s));
    p.path(pts.slice(4, -4).map(([x, y]) => [16 + (x - 16) * 0.8, cy + (y - cy) * 0.8]), belly);
    pts.forEach(([x, y], i) => { if (i % 3 === 1) p.set(Math.round(x), Math.round(y - 1), chrome); });
    const hx = 16 - r, hy = cy;
    p.layer(l => { l.ell(hx + 1, hy - 1, 4 + s, 3 + s, scale); l.poly([[hx - 2, hy - 2], [hx - 5, hy], [hx, hy + 2]], scale); });
    eye(p, hx, hy - 2, INK, glow); p.set(hx - 4, hy, '#ffffff'); p.set(hx - 2, hy + 1, '#ffffff');
    if (s) { p.layer(l => { l.poly([[hx + 2, hy - 3], [hx + 5, hy - 8], [hx + 4, hy - 2]], chrome); l.poly([[hx + 4, hy - 2], [hx + 8, hy - 6], [hx + 6, hy - 1]], chrome); }); p.ring(16, cy, 3, glow); p.set(16, cy, '#ffffff'); }
    p.outline();
  }
  // Baba Yaga's hut: a cabin on chicken legs (Chrome/Moon)
  function yaga(p, s) {
    const wood = s ? '#4a3a3a' : '#6a4a3a', roof = s ? '#2a1a2a' : '#3a2a2a', leg = '#ffb03a', win = '#ffe14d';
    p.layer(l => { l.path([[12, 18], [10, 24], [13, 28], [10, 31]], leg, 2); l.path([[20, 18], [22, 24], [19, 28], [22, 31]], leg, 2); l.path([[10, 31], [7, 31]], leg); l.path([[22, 31], [25, 31]], leg); });
    p.layer(l => { l.rect(7 - s, 9 - s, 18 + s * 2, 11 + s, wood); for (let y = 10 - s; y < 20; y += 2) l.line(7 - s, y, 24 + s, y, dk(wood, 0.2)); });
    p.layer(l => l.poly([[5 - s, 10 - s], [16, 1 - s], [27 + s, 10 - s]], roof));
    p.rect(9, 12, 4, 4, win); p.set(11, 13, INK); p.rect(19, 12, 4, 4, win); p.set(21, 13, INK);
    p.rect(14, 15, 4, 5, '#1a1020');
    if (s) { p.rect(22, 0, 2, 5, '#5a5878'); p.set(23, 0, '#ff4f8b'); p.ring(16, 6, 1.5, '#ff4f8b'); for (let x = 7; x < 26; x += 3) p.set(x, 20, '#f4f0e0'); }
    p.outline();
  }
  // Mothman: red-eyed moth that haunts antennas (Pulse/Moon)
  function mothman(p, s) {
    const wing = s ? '#3a3046' : '#6a5a7a', body = s ? '#1a1420' : '#3a3046', eyec = '#ff2a5a', dust = '#b7a6ff';
    p.layer(l => { l.poly([[16, 12], [1, 3 - s], [3, 20 + s * 2], [14, 20]], wing); l.poly([[17, 12], [31, 3 - s], [29, 20 + s * 2], [18, 20]], wing); }, { shade: false });
    for (const [x, y] of [[6, 9], [26, 9], [7, 15], [25, 15]]) p.ring(x, y, 1.5 + s * 0.5, dust);
    p.layer(l => { l.ell(16, 18, 3 + s, 8 + s, body); l.rect(14, 26, 1, 5, body); l.rect(18, 26, 1, 5, body); });
    p.layer(l => l.ell(16, 8, 4 + s, 4, body));
    p.path([[14, 5], [11, 0]], body); p.path([[18, 5], [21, 0]], body);
    p.rect(13, 7, 2 + s, 2, eyec); p.rect(18 - s, 7, 2 + s, 2, eyec); p.set(13, 7, '#ffffff'); p.set(19, 7, '#ffffff');
    p.outline();
  }
  // Sleipnir: eight-legged storm horse (Storm/Chrome)
  function sleipnir(p, s) {
    const coat = s ? '#c8ccd8' : '#9aa0b8', mane = s ? '#5ef2d6' : '#6fb7ff', hoof = '#3a3a5a';
    p.layer(l => { for (let i = 0; i < (s ? 8 : 4); i++) { const x = 10 + i * (s ? 2.2 : 4); l.path([[x, 21], [x - 1, 30]], coat, 2); l.set(Math.round(x - 1), 30, hoof); } });
    p.layer(l => { l.ell(18, 18, 10, 5, coat); l.path([[27, 16], [31, 21]], mane, 2); });
    p.layer(l => { l.poly([[11, 16], [7, 6], [10, 5], [14, 14]], coat); l.ell(6, 6, 4, 3, coat); l.poly([[3, 6], [0, 8], [3, 9]], coat); });
    p.layer(l => { for (let i = 0; i < 4; i++) l.path([[9 + i, 4 + i * 2], [12 + i * 2, 3 + i * 2]], mane, 2); }, { shade: false });
    eye(p, 5, 5, INK, '#ffffff'); p.set(7, 2, coat); p.set(8, 1, coat);
    if (s) { p.path([[24, 12], [27, 8], [25, 8], [28, 3]], '#ffe14d'); }
    p.outline();
  }
  // Ammit: croc head, lion mane, hippo body; devours hearts (Virus/Sun)
  function ammit(p, s) {
    const croc = '#4a8a4a', mane = s ? '#ff7a3c' : '#c8964a', hippo = s ? '#8a5a6a' : '#a87a7a', teeth = '#ffffff';
    p.layer(l => { l.rect(13, 24, 5, 7, hippo); l.rect(22, 24, 5, 7, hippo); });
    p.layer(l => l.ell(20, 21, 10, 6 + s, hippo));
    p.layer(l => l.ell(11, 14, 6 + s, 7 + s, mane));
    p.layer(l => { l.rect(1 - s, 11, 11, 4, croc); l.rect(1 - s, 15, 10, 2, croc); l.ell(10, 12, 4, 3, croc); });
    for (let x = 2; x < 10; x += 2) { p.set(x, 15, teeth); }
    eye(p, 9, 10, '#ffe14d', '#ffffff');
    if (s) { p.ring(22, 18, 2, '#ff2a5a'); p.set(22, 18, '#ff2a5a'); p.layer(l => l.path([[29, 20], [31, 14], [29, 12]], hippo, 2)); }
    p.outline();
  }
  // Cockatrice: rooster-serpent with a petrifying glare (Virus/Chrome)
  function cockatrice(p, s) {
    const feather = s ? '#e8e0d0' : '#d8c8a8', comb = '#ff2a5a', tail = s ? '#4fb85a' : '#3a8a4a', beak = '#ffb03a';
    p.layer(l => l.path([[22, 22], [28, 26], [31, 20], [28, 14]], tail, 2 + s)); p.set(28, 13, '#ff4f8b');
    p.layer(l => { l.path([[14, 23], [13, 30]], beak); l.path([[19, 23], [20, 30]], beak); });
    p.layer(l => l.ell(17, 19, 7, 5 + s, feather));
    p.layer(l => l.poly([[18, 16], [27, 12], [25, 21]], dk(feather, 0.15)));
    p.layer(l => { l.ell(10, 11, 4, 4, feather); l.poly([[7, 10], [3, 12], [7, 13]], beak); l.poly([[9, 7], [10, 4], [11, 6], [12, 3], [13, 7]], comb); });
    eye(p, 8, 10, s ? '#5ef2d6' : INK, '#ffffff'); p.set(8, 14, comb);
    if (s) { p.ring(8, 10, 4, '#5ef2d6', a => a > 1 && a < 5.3); }
    p.outline();
  }
  // Pixiu: winged lion that hoards gold (Sun/Chrome)
  function pixiu(p, s) {
    const fur = s ? '#ffd34d' : '#e8c070', mane = s ? '#ff7a3c' : '#c8964a', gold = '#ffe14d', jade = '#4fb85a';
    p.layer(l => { l.rect(11, 23, 4, 8, fur); l.rect(21, 23, 4, 8, fur); });
    p.layer(l => l.ell(18, 20, 9, 5 + s, fur));
    p.layer(l => l.poly([[19, 16], [29 + s, 8 - s * 2], [26, 18]], s ? gold : '#f4e0a0'), { shade: false });
    p.layer(l => { l.ell(10, 13, 6, 6, mane); l.ell(9, 14, 4, 4, fur); l.poly([[10, 8], [12, 2 - s], [13, 8]], jade); });
    eye(p, 7, 13, INK, '#ffffff'); p.line(6, 17, 9, 17, INK);
    p.ring(26, 28, 2, gold); p.set(26, 28, INK); if (s) { p.ring(30, 29, 1.5, gold); p.ring(4, 28, 2, gold); p.set(4, 28, INK); }
    p.outline();
  }
  // Manticore: lion with a man's grin and a scorpion tail (Virus/Moon)
  function manticore(p, s) {
    const fur = s ? '#8a3a3a' : '#b8684a', mane = s ? '#3a1a2a' : '#6a3a2a', sting = '#b7a6ff';
    p.layer(l => l.path([[24, 18], [28, 12], [27, 5], [22, 3]], fur, 2 + s)); p.layer(l => l.poly([[22, 1], [18, 4], [23, 5]], sting)); if (s) p.set(20, 3, '#ff2a5a');
    p.layer(l => { l.rect(11, 23, 4, 8, fur); l.rect(21, 23, 4, 8, fur); });
    p.layer(l => l.ell(18, 20, 9, 5, fur));
    p.layer(l => { l.ell(10, 14, 7, 7, mane); l.ell(9, 15, 4, 5, '#e0b090'); });
    eye(p, 7, 13, '#ffe14d', '#ffffff'); eye(p, 11, 13, '#ffe14d', '#ffffff');
    p.rect(7, 18, 5, 1, INK); for (let x = 7; x < 12; x += 1) p.set(x, 18, x % 2 ? '#ffffff' : INK);
    if (s) { p.layer(l => l.poly([[18, 16], [26, 10], [27, 18]], '#5a2a3a')); }
    p.outline();
  }
  // Tikbalang: a tall horse-headed trickster of the crossroads (Storm/Moon)
  function tikbalang(p) {
    const skin = '#4a3a3a', mane = '#2a2440', glow = '#b7a6ff';
    p.layer(l => { l.path([[13, 20], [11, 26], [14, 31]], skin, 2); l.path([[19, 20], [21, 26], [18, 31]], skin, 2); });
    p.layer(l => { l.rect(12, 11, 8, 10, skin); l.path([[12, 12], [7, 18], [8, 24]], skin, 2); l.path([[20, 12], [25, 18], [24, 24]], skin, 2); });
    p.layer(l => { l.ell(13, 6, 4, 3, skin); l.poly([[10, 6], [3, 9], [4, 11], [11, 9]], skin); });
    p.layer(l => { for (let i = 0; i < 5; i++) l.path([[15 + i, 3 + i * 2], [19 + i, 3 + i * 2]], mane, 2); }, { shade: false });
    eye(p, 10, 5, glow, '#ffffff'); p.set(4, 10, INK);
    p.path([[26, 4], [28, 8], [26, 9], [29, 13]], '#ffe14d');
    p.outline();
  }
  // Nekomata: a two-tailed cat ghost with wisps on its tails (Moon/Pulse)
  function nekomata(p) {
    const fur = '#e8e4f0', patch = '#3a3046', wisp = '#5ef2d6';
    p.layer(l => { l.path([[23, 22], [27, 14], [25, 6]], fur, 2); l.path([[24, 23], [30, 18], [31, 10]], fur, 2); });
    p.ring(25, 4, 2, wisp); p.ring(31, 8, 1.5, wisp);
    p.layer(l => { l.rect(11, 24, 3, 7, fur); l.rect(20, 24, 3, 7, fur); });
    p.layer(l => l.ell(17, 21, 8, 5, fur)); p.ell(19, 19, 3, 2, patch);
    p.layer(l => { l.ell(10, 14, 5, 5, fur); l.poly([[6, 11], [6, 5], [10, 10]], fur); l.poly([[11, 10], [14, 5], [14, 11]], patch); });
    eye(p, 7, 13, '#ffe14d', '#ffffff'); eye(p, 11, 13, '#ffe14d', '#ffffff'); p.set(9, 16, '#ff8fc8');
    p.outline();
  }
  // Janusgate: the Door's two-faced guardian, half dawn and half dusk (Code/Moon)
  function janus(p) {
    const stone = '#c8c4d4', dawn = '#ffd34d', dusk = '#7a5fc8', glow = '#5ef2d6', dark = '#1a1430';
    p.layer(l => { l.rect(4, 4, 6, 27, stone); l.rect(22, 4, 6, 27, stone); l.rect(4, 1, 24, 5, stone); });
    p.rect(10, 6, 12, 25, dark);
    for (let y = 8; y < 30; y += 3) { p.set(12 + (y % 2), y, glow); p.set(19 - (y % 2), y + 1, glow); }
    p.layer(l => { l.ell(11, 15, 5, 6, dawn); l.ell(21, 15, 5, 6, dusk); });
    eye(p, 8, 13, INK, '#ffffff'); p.line(7, 18, 10, 18, INK);
    eye(p, 23, 13, glow, '#ffffff'); p.line(22, 18, 25, 18, glow);
    p.rect(15, 9, 2, 13, stone); p.ring(16, 26, 2, glow); p.set(16, 26, '#ffffff');
    p.rect(7, 2, 2, 2, dawn); p.rect(23, 2, 2, 2, dusk);
    p.outline();
  }
  // ROOTKEEPER: the Architect's backup, a figure of pale light with a halo of logs (Code/Sun)
  function rootkeeperMon(p) {
    const light = '#e8f8ff', pale = '#9fe8ff', gold = '#ffd34d', glow = '#5ef2d6';
    p.layer(l => l.ring(16, 11, 9, gold, a => a > 1.2 && a < 1.95), { shade: false });
    p.layer(l => l.poly([[10, 14], [22, 14], [27, 31], [5, 31]], pale));
    p.layer(l => l.poly([[12, 14], [20, 14], [22, 31], [10, 31]], light));
    for (let y = 18; y < 31; y += 3) p.line(12, y, 20, y, glow);
    p.layer(l => { l.path([[10, 16], [3, 22], [2, 27]], pale, 2); l.path([[22, 16], [29, 22], [30, 27]], pale, 2); });
    p.layer(l => l.ell(16, 9, 4, 5, light));
    p.rect(13, 8, 6, 1, '#2a2440'); p.set(14, 8, glow); p.set(17, 8, glow);
    [[2, 28], [30, 28], [16, 1]].forEach(([x, y]) => { p.rect(x - 1, y - 1, 2, 2, gold); });
    p.outline();
  }
  // ---------- Side quests ----------
  // Unicode: a unicorn with a prism horn and a mane of character glyphs (Code/Sun)
  function unicorn(p) {
    const body = '#f4f0ff', shade = '#c9c1e8', hoof = '#ffd34d', rainbow = ['#ff4f8b', '#ffb03a', '#ffe14d', '#72d66a', '#5ef2d6', '#6fb7ff', '#b7a6ff'];
    p.layer(l => l.path([[25, 17], [29, 19], [31, 25]], '#b7a6ff', 3));
    p.layer(l => { l.rect(10, 21, 3, 9, body); l.rect(14, 22, 3, 8, shade); l.rect(20, 22, 3, 8, shade); l.rect(24, 21, 3, 9, body); });
    [[10, 29], [14, 29], [20, 29], [24, 29]].forEach(([x, y]) => p.rect(x, y, 3, 2, hoof));
    p.layer(l => l.ell(18, 18, 10, 5, body));
    p.layer(l => l.poly([[8, 18], [12, 9], [16, 12], [13, 19]], body));
    p.layer(l => { l.ell(7, 10, 5, 3, body); l.poly([[9, 7], [11, 3], [12, 8]], body); });
    for (let i = 0; i < 7; i++) p.layer(l => l.rect(11 + i, 6 + i, 3, 2, rainbow[i]), { shade: false });
    for (let i = 0; i < 6; i++) p.set(6 - i * 0.5 | 0, 6 - i, rainbow[i]);
    p.line(6, 6, 3, 0, '#ffffff'); p.set(3, 0, '#ffe14d');
    eye(p, 5, 9, '#5ef2d6', '#ffffff'); p.set(2, 11, INK);
    p.path([[15, 17], [19, 17], [19, 20], [23, 20]], '#5ef2d6'); p.set(23, 20, '#ffffff');
    p.outline();
    [[1, 3], [5, 1], [0, 7]].forEach(([x, y], i) => p.set(x, y, rainbow[i * 2]));
  }
  // Kodabit / Kodasol: tree spirits with a sun in the branches (Bloom/Sun)
  function kodama(p, s) {
    const pale = '#eef4e0', shade = '#b8c8a8', leaf = '#4fb85a', leaf2 = '#2f8a4a', bark = '#7a5a3a', sun = '#ffd34d', glow = '#fff4b0';
    if (!s) {
      p.layer(l => { l.rect(13, 22, 2, 8, pale); l.rect(18, 22, 2, 8, pale); });
      p.layer(l => l.ell(16, 19, 4, 5, pale));
      p.layer(l => { l.path([[12, 18], [8, 21]], pale, 2); l.path([[20, 18], [24, 21]], pale, 2); });
      p.layer(l => l.ell(16, 10, 7, 7, pale));
      p.rect(12, 9, 2, 2, INK); p.rect(19, 9, 2, 2, INK); p.rect(15, 13, 3, 2, INK);
      p.layer(l => { l.ell(10, 3, 3, 2, leaf); l.ell(22, 4, 3, 2, leaf2); }, { shade: false });
      p.line(11, 4, 13, 6, leaf2); p.line(21, 5, 19, 6, leaf2);
      p.ring(26, 24, 2, sun); p.set(26, 24, glow);
      p.outline(); return;
    }
    p.layer(l => l.ell(16, 10, 14, 9, leaf2));
    p.layer(l => { l.ell(9, 9, 7, 6, leaf); l.ell(23, 8, 7, 6, leaf); l.ell(16, 5, 7, 5, leaf); });
    p.layer(l => l.ell(16, 8, 4, 4, sun), { shade: false }); p.ring(16, 8, 5, glow, a => a > 3.4 || a < 0.3);
    p.layer(l => l.poly([[11, 16], [21, 16], [23, 31], [9, 31]], bark));
    p.line(13, 18, 13, 30, '#5a3a22'); p.line(19, 18, 20, 30, '#5a3a22');
    p.layer(l => l.ell(16, 21, 4, 4, pale));
    p.rect(14, 20, 1, 2, INK); p.rect(18, 20, 1, 2, INK); p.rect(15, 23, 3, 1, INK);
    p.layer(l => { l.path([[10, 28], [5, 31]], bark, 2); l.path([[22, 28], [27, 31]], bark, 2); });
    p.outline();
  }
  // Rahubit / Rahusk: the bodiless eclipse demon (Moon/Sun)
  function rahu(p, s) {
    const skin = s ? '#2a2a6a' : '#3a3a8a', hair = '#140f2a', fang = '#f4f0e0', sun = '#ffb03a', core = '#ffe14d', red = '#ff4f8b', gold = '#ffd34d';
    const cy = s ? 13 : 15, r = s ? 11 : 8;
    if (s) p.layer(l => { l.path([[10, 24], [6, 29], [10, 31]], '#4a3a8a', 3); l.path([[22, 24], [27, 28], [24, 31]], '#4a3a8a', 3); });
    p.layer(l => l.ell(16, cy - r + 2, r + 1, 4, hair));
    p.layer(l => l.ell(16, cy, r, r - 1, skin));
    if (s) { p.layer(l => { l.poly([[8, 4], [10, -1], [12, 4]], gold); l.poly([[14, 3], [16, -2], [18, 3]], gold); l.poly([[20, 4], [22, -1], [24, 4]], gold); }, { shade: false }); }
    eye(p, 11, cy - 3, red, '#ffffff'); eye(p, 19, cy - 3, red, '#ffffff');
    p.line(10, cy - 5, 13, cy - 4, hair); p.line(22, cy - 5, 19, cy - 4, hair);
    p.layer(l => l.ell(16, cy + 4, s ? 6 : 4, s ? 4 : 3, '#140a12'), { shade: false });
    p.layer(l => l.ell(16, cy + 4, s ? 3 : 2, s ? 3 : 2, sun), { shade: false }); p.set(16, cy + 4, core);
    for (let x = 16 - (s ? 5 : 3); x <= 16 + (s ? 5 : 3); x += 2) p.set(x, cy + 1, fang);
    p.outline();
    if (s) p.ring(16, cy + 4, 6, core, a => a > 0.3 && a < 2.8);
  }
  // Ymirror: the first Mythcode, a sleeping chrome giant whose skin reflects the world (Code/Chrome)
  function ymirror(p) {
    const chrome = '#c9d3dc', dark = '#6a7488', sky = '#9fe8ff', land = '#72d66a', glow = '#5ef2d6', frost = '#e8f8ff';
    p.layer(l => { l.rect(8, 22, 6, 9, chrome); l.rect(18, 22, 6, 9, chrome); });
    p.layer(l => l.poly([[6, 10], [26, 10], [28, 24], [4, 24]], chrome));
    p.rect(9, 13, 14, 4, sky); p.rect(9, 17, 14, 3, land); p.line(9, 17, 22, 17, '#3a9a52');
    p.set(12, 14, '#ffffff'); p.set(19, 15, '#ffffff'); p.rect(15, 18, 2, 2, '#ffd34d');
    p.layer(l => { l.path([[6, 11], [2, 18], [3, 25]], chrome, 4); l.path([[26, 11], [30, 18], [29, 25]], chrome, 4); });
    p.layer(l => l.ell(16, 7, 6, 4, chrome));
    p.rect(12, 6, 3, 1, glow); p.rect(18, 6, 3, 1, glow);
    p.line(13, 9, 19, 9, dark);
    p.layer(l => { l.poly([[9, 4], [10, 0], [13, 3]], frost); l.poly([[19, 3], [22, 0], [23, 4]], frost); l.poly([[14, 2], [16, 0], [18, 2]], frost); }, { shade: false });
    [[3, 26], [29, 26], [10, 31], [22, 31]].forEach(([x, y]) => p.rect(x - 1, y - 1, 2, 2, frost));
    p.line(6, 24, 26, 24, dark);
    p.outline();
  }
  const CREATURES = {
    anubit: p => anubis(p, 0), anubyte: p => anubis(p, 1), quetzbit: p => quetzal(p, 0), quetzalcode: p => quetzal(p, 1),
    yatabit: p => yatagarasu(p, 0), yatagate: p => yatagarasu(p, 1), jormbit: p => jormungandr(p, 0), jormungate: p => jormungandr(p, 1),
    yagahut: p => yaga(p, 0), yagafort: p => yaga(p, 1), mothbit: p => mothman(p, 0), mothmanix: p => mothman(p, 1),
    sleipbit: p => sleipnir(p, 0), sleipnode: p => sleipnir(p, 1), ammitot: p => ammit(p, 0), ammitron: p => ammit(p, 1),
    cockabit: p => cockatrice(p, 0), cockatrix: p => cockatrice(p, 1), pixibit: p => pixiu(p, 0), pixiuvault: p => pixiu(p, 1),
    mantibit: p => manticore(p, 0), manticode: p => manticore(p, 1), tikbalink: tikbalang, nekomatrix: nekomata, janusgate: janus, rootkeeper: rootkeeperMon,
    levibit: p => leviathan(p, 0), leviathread: p => leviathan(p, 1), leviacore: p => leviathan(p, 2),
    fenribit: p => fenrir(p, 0), fenrisync: p => fenrir(p, 1), umibit: p => umibozu(p, 0), umibozen: p => umibozu(p, 1),
    bunyipup: p => bunyip(p, 0), bunyiprime: p => bunyip(p, 1), gashabit: p => gashadokuro(p, 0), gashadoku: p => gashadokuro(p, 1),
    chupabit: p => chupacabra(p, 0), chupacabyte: p => chupacabra(p, 1), tanukode: p => tanuki(p, 0), tanukash: p => tanuki(p, 1),
    rocling: p => roc(p, 0), rocstorm: p => roc(p, 1), talostep: p => talos(p, 0), talostron: p => talos(p, 1), homunculite: homunculus,
    nagabit: p => naga(p, 0), nagaroot: p => naga(p, 1), hydrabit: p => hydra(p, 0), hydragon: p => hydra(p, 1), isonade: isonade, nuebolt: nue,
    hollowling: p => hollow(p, 0), hollowgnaw: p => hollow(p, 1), hollowmaw: p => hollow(p, 2),
    kitsunode: p => kitsune(p, 0), kyubyte: p => kitsune(p, 1), kitsunexus: p => kitsune(p, 2),
    phoenixel: p => phoenix(p, 0), helioframe: p => phoenix(p, 1), heliarch: p => phoenix(p, 2),
    dryadio: p => dryad(p, 0), yggdrasync: p => dryad(p, 1), eldergrid: p => dryad(p, 2),
    voltwraith: p => wisp(p, 1), colossync: p => golem(p, 1),
    glitchimp: p => imp(p, 0), gremlinux: p => imp(p, 1),
    wispwire: p => wisp(p, 0), golemframe: p => golem(p, 0),
    wyrmware: p => wyrm(p, 0), dracodex: p => wyrm(p, 1),
    lumoth: p => moth(p, 0), lunarray: p => moth(p, 1),
    mandrabyte: mandrake, krakenet: kraken, cerberwall: cerberus, ouroboot: ouroboros,
    staticat: p => cat(p, 0), ohmen: p => cat(p, 1), scarabyte: p => scarab(p, 0), khepricore: p => scarab(p, 1),
    djinnix: djinn, gargoylink: gargoyle, pixsprite: p => pixie(p, 0), oberonix: p => pixie(p, 1),
    salamandroid: p => salamander(p, 0), infernode: p => salamander(p, 1), basiliskernel: basilisk, ifritron: ifrit,
    hephaestack: hephaestus,
    cirrowl: p => owl(p, 0), stratowl: p => owl(p, 1), yetinet: yeti, pegasync: pegasus, tenguard: tengu, qilink: qilin,
    kappacitor: p => kappa(p, 0), kappatron: p => kappa(p, 1), sealkie: seal, bookwyrm: p => bookwyrm(p, 0), grimwyrm: p => bookwyrm(p, 1),
    mimicache: mimic, medusync: jelly, raijinet: raijin, akashroot: akash, loopback: loopbackArt,
    bakubit: p => baku(p, 0), bakudream: p => baku(p, 1), bakunox: p => baku(p, 2),
    gryphlet: p => griffin(p, 0), gryphware: p => griffin(p, 1), gryphonix: p => griffin(p, 2),
    wailbit: p => banshee(p, 0), banshriek: p => banshee(p, 1),
    minibull: p => minotaur(p, 0), minotaurbo: p => minotaur(p, 1), labyrinthor: p => minotaur(p, 2),
    spindlebyte: p => spider(p, 0), anansinet: p => spider(p, 1), webmatron: p => spider(p, 2),
    kasabyte: p => tsukumo(p, 0), chochinode: p => tsukumo(p, 1), tsukumogear: p => tsukumo(p, 2),
    kelpix: p => kelpie(p, 0), kelpiewave: p => kelpie(p, 1),
    leshling: p => leshy(p, 0), leshygrove: p => leshy(p, 1), leshyroot: p => leshy(p, 2),
    thunderchick: p => thunderbird(p, 0), thunderbyrd: p => thunderbird(p, 1),
    riddlecat: p => sphinx(p, 0), sphinxcode: p => sphinx(p, 1),
    wendibyte: p => wendigo(p, 0), wendigrim: p => wendigo(p, 1),
    wardroid, chimerax: chimera,
    unicode: unicorn, ymirror,
    kodabit: p => kodama(p, 0), kodasol: p => kodama(p, 1), rahubit: p => rahu(p, 0), rahusk: p => rahu(p, 1),
  };

  // ---------- People (16x16) ----------
  const LOOKS = {
    player:   { hood: '#ef5b4c', coat: '#2b2440', skin: '#f3c9a8', visor: '#5ef2d6', trim: '#5ef2d6' },
    elder:    { hood: '#ece6f5', coat: '#7a5fc8', skin: '#e8bfa0', visor: null, trim: '#ffd34d', beard: '#ffffff' },
    merchant: { hood: '#ff9a3c', coat: '#6b4a3a', skin: '#c99272', visor: '#ffd34d', trim: '#ffd34d', pack: '#8f6d4b' },
    pip:      { hood: '#8a90a8', coat: '#4a5068', skin: '#9fe8ff', visor: '#5ef2d6', trim: '#ffd34d' },
    kid:      { hood: '#72d66a', coat: '#3a5fa8', skin: '#f3c9a8', visor: null, trim: '#ffe14d' },
    juno:     { hood: '#ff5fa2', coat: '#2e3b5e', skin: '#b98262', visor: '#6fb7ff', trim: '#ff5fa2' },
    sol:      { hood: '#ffd34d', coat: '#3d2f5e', skin: '#f0c8a4', visor: '#ffffff', trim: '#ffd34d' },
    fisher:   { hood: '#6fb7ff', coat: '#4a5a3a', skin: '#d8a682', visor: null, trim: '#c9d3dc' },
    monk:     { hood: '#b7a6ff', coat: '#2a2f45', skin: '#e2b08e', visor: '#b7a6ff', trim: '#5ef2d6' },
    kade:     { hood: '#d8402f', coat: '#1e1a26', skin: '#e0b090', visor: null, trim: '#ffd34d' },
    mira:     { hood: '#5ef2d6', coat: '#6a5aa8', skin: '#8a5a3c', visor: null, trim: '#ff8fc8' },
    loopback: { hood: '#140a1a', coat: '#2a0a1e', skin: '#3a1030', visor: '#ff2a5a', trim: '#5ef2d6' },
    vega:     { hood: '#f4f0ff', coat: '#3a2a6a', skin: '#e8bfa0', visor: '#ffd34d', trim: '#ffd34d' },
    echo:     { hood: '#4a4a5a', coat: '#26222f', skin: '#b8a8b8', visor: '#ff4f8b', trim: '#ff4f8b' },
    warden:   { hood: '#e8eef6', coat: '#8a96a8', skin: '#c9d3dc', visor: '#5ef2d6', trim: '#5ef2d6' },
    prime:    { hood: '#ffffff', coat: '#3a4a66', skin: '#c9d3dc', visor: '#ffd34d', trim: '#ffd34d' },
    rootkeeper:{ hood: '#d8f6ff', coat: '#5ab8d8', skin: '#e8fbff', visor: '#ffffff', trim: '#ffffff' },
    sable:    { hood: '#3a2a4a', coat: '#141018', skin: '#d8a682', visor: '#ffd34d', trim: '#ffd34d' },
    syndicate:{ hood: '#5a5660', coat: '#2a2630', skin: '#c99272', visor: '#ffb03a', trim: '#ffb03a' },
    hollowed: { hood: '#1a0e1e', coat: '#2a0a1a', skin: '#d8c8d8', visor: '#ff2a5a', trim: '#5ef2d6' },
    unbound:  { hood: '#8a6aa8', coat: '#3a2f4a', skin: '#c8a0e0', visor: null, trim: '#ff4f8b' },
    coder:    { hood: '#1f2a3a', coat: '#141a26', skin: '#d8a682', visor: '#7dff8a', trim: '#7dff8a', hat: 'cap', hatc: '#3ee0c8' },
  };
  function person(o, dir, f) {
    const p = new PX(16, 16), side = dir === 'left' || dir === 'right', lc = '#231d33';
    if (side) { p.rect(6 - f, 13, 2, 3, lc); p.rect(8 + f, 13, 2, 3, lc); }
    else { p.rect(5, 13, 2, f ? 2 : 3, lc); p.rect(9, 13, 2, f ? 3 : 2, lc); }
    if (o.pack && dir !== 'down') p.layer(l => l.rect(side ? 9 : 4, 8, side ? 4 : 8, 5, o.pack));
    p.layer(l => side ? l.rect(5, 8, 6, 6, o.coat) : l.rect(4, 8, 8, 6, o.coat));
    if (dir === 'down') p.rect(7, 9, 2, 4, o.trim); else if (side) p.rect(5, 10, 6, 1, o.trim); else p.rect(6, 10, 4, 1, o.trim);
    p.layer(l => l.ell(7.5, 5, 4.5, 4.5, o.hood));
    if (dir === 'down') { p.rect(5, 4, 6, 4, o.skin); if (o.visor) p.rect(5, 5, 6, 2, o.visor); else { p.set(6, 5, INK); p.set(9, 5, INK); } }
    if (side) { p.rect(3, 4, 4, 4, o.skin); if (o.visor) p.rect(3, 5, 3, 2, o.visor); else p.set(4, 5, INK); }
    if (o.beard && dir === 'down') { p.rect(5, 7, 6, 3, o.beard); p.rect(6, 10, 4, 1, o.beard); }
    if (o.beard && side) { p.rect(3, 7, 3, 3, o.beard); }
    if (dir === 'up') p.set(7, 2, lt(o.hood, 0.3));
    // outfit extras: stripes, scarf, cape and hats
    if (o.stripe) { const xs = side ? [5, 6] : [4, 8]; for (const y of [9, 12]) p.rect(xs[0], y, xs[1] === 6 ? 6 : 8, 1, o.stripe); if (dir === 'down') p.rect(7, 9, 2, 4, o.trim); }
    if (o.cape) {
      if (dir === 'up') { p.rect(4, 8, 8, 6, o.cape); p.rect(4, 13, 8, 1, dk(o.cape, 0.25)); }
      else if (side) p.rect(10, 8, 2, 6, o.cape);
      else { p.rect(3, 8, 1, 6, o.cape); p.rect(12, 8, 1, 6, o.cape); }
    }
    if (o.scarf) { if (side) { p.rect(5, 8, 6, 1, o.scarf); p.rect(10, 9, 2, 1, o.scarf); } else { p.rect(5, 8, 6, 1, o.scarf); if (dir === 'down') p.rect(9, 9, 1, 2, o.scarf); } }
    const hc = o.hatc || '#ffd34d';
    if (o.hat === 'cap') { p.rect(4, 1, 8, 2, hc); if (dir === 'down') p.rect(4, 3, 8, 1, dk(hc, 0.3)); else if (side) p.rect(1, 3, 4, 1, dk(hc, 0.3)); }
    if (o.hat === 'top') { p.rect(5, 0, 6, 2, hc); p.rect(3, 2, 10, 1, dk(hc, 0.25)); p.rect(5, 1, 6, 1, o.trim); }
    if (o.hat === 'tricorn') { p.rect(3, 1, 10, 2, hc); p.set(2, 2, hc); p.set(13, 2, hc); p.rect(7, 0, 2, 1, hc); p.rect(4, 2, 8, 1, o.trim); }
    if (o.hat === 'crown') { p.rect(4, 1, 8, 1, hc); p.set(4, 0, hc); p.set(7, 0, hc); p.set(8, 0, hc); p.set(11, 0, hc); if (!side) p.set(7, 1, '#ff5fa2'); }
    if (o.hat === 'horns') { p.set(3, 0, hc); p.set(4, 1, hc); p.set(12, 0, hc); p.set(11, 1, hc); }
    if (o.hat === 'ears') { p.rect(3, 0, 2, 2, hc); p.rect(11, 0, 2, 2, hc); p.set(3, 2, hc); p.set(12, 2, hc); if (!side) { p.set(4, 1, lt(hc, 0.4)); p.set(11, 1, lt(hc, 0.4)); } }
    if (o.hat === 'halo') { p.rect(5, 0, 6, 1, hc); }
    p.outline();
    if (o.hat === 'halo') { for (let x = 5; x < 11; x++) p.set(x, 0, hc); }
    return dir === 'right' ? p.flip() : p;
  }

  function terminal(screen, icon) {
    const p = new PX(16, 16);
    p.layer(l => { l.rect(2, 11, 12, 5, '#3a3f52'); l.rect(3, 1, 10, 11, '#4a5068'); });
    p.rect(4, 2, 8, 6, screen);
    icon(p);
    p.set(5, 9, '#ffe14d'); p.set(7, 9, '#5ef2d6'); p.rect(9, 9, 2, 1, '#8a90a8');
    p.outline();
    return p;
  }
  // ---------- Phase 6: home furniture and the house ----------
  function furniture(kind) {
    if (kind === 'bed') {
      const p = new PX(16, 24);
      p.layer(l => { l.rect(1, 2, 14, 21, '#6b4a3a'); });
      p.rect(2, 3, 12, 6, '#ece6f5'); p.rect(3, 4, 10, 4, '#ffffff');
      p.rect(2, 9, 12, 13, '#5ef2d6'); p.rect(2, 9, 12, 2, '#9fe8ff'); for (let j = 13; j < 22; j += 4) p.rect(2, j, 12, 1, '#3ac0a8');
      return p.outline();
    }
    if (kind === 'splicer') {
      const p = new PX(20, 28);
      p.layer(l => { l.rect(2, 22, 16, 6, '#3a3f52'); l.ell(9.5, 13, 7, 10, '#2a2f42'); });
      p.ell(9.5, 13, 5, 8, '#1a5a5a'); p.ell(9.5, 13, 4, 7, '#2a8a7a');
      p.path([[7, 7], [12, 10], [7, 13], [12, 16], [7, 19]], '#5ef2d6'); p.path([[12, 7], [7, 10], [12, 13], [7, 16], [12, 19]], '#ff5fa2');
      p.set(8, 8, '#ffffff'); p.rect(4, 24, 3, 2, '#ffd34d'); p.rect(13, 24, 3, 2, '#ff5fa2'); p.rect(8, 24, 4, 1, '#5ef2d6');
      return p.outline();
    }
    if (kind === 'holo') { // Glitch City's holo-fountain: a floating data crystal over the pool
      const p = new PX(24, 40);
      p.layer(l => l.poly([[12, 2], [20, 14], [12, 30], [4, 14]], '#5ef2d6'));
      p.poly([[12, 4], [17, 14], [12, 26], [12, 4]], '#c8fff4'); p.path([[12, 2], [12, 30]], '#3ac0a8');
      p.rect(9, 34, 6, 6, '#2a2840'); p.rect(10, 33, 4, 1, '#ff5fa2');
      for (let j = 31; j < 34; j++) p.set(12, j, '#ff8fc8');
      return p.outline();
    }
    if (kind === 'sign') {
      const p = new PX(16, 18);
      p.layer(l => { l.rect(7, 10, 2, 8, '#6b4a3a'); l.rect(1, 2, 14, 9, '#a07a52'); });
      p.rect(2, 3, 12, 1, '#c89a6a'); for (let j = 5; j < 10; j += 2) p.rect(3, j, 9 - (j % 3), 1, '#6b4a3a');
      return p.outline();
    }
    if (kind === 'sign_holo') {
      const p = new PX(16, 18);
      p.layer(l => { l.rect(7, 11, 2, 7, '#4a4866'); l.rect(1, 1, 14, 10, '#1a1830'); });
      p.rect(2, 2, 12, 8, '#123a5e'); p.rect(2, 2, 12, 1, '#5ef2d6'); for (let j = 4; j < 10; j += 2) p.rect(3, j, 8 - (j % 3), 1, '#5ef2d6');
      p.set(12, 8, '#ff5fa2');
      return p.outline();
    }
    if (kind === 'gift') return terminal('#ff8fc8', p => { p.rect(6, 4, 5, 4, '#ffd34d'); p.rect(8, 4, 1, 4, '#ff5fa2'); p.rect(6, 3, 5, 1, '#ff5fa2'); });
    if (kind === 'pylon') {
      const p = new PX(16, 28);
      p.layer(l => { l.rect(4, 22, 8, 6, '#5a6476'); l.rect(6, 4, 4, 19, '#8a96a8'); });
      p.rect(7, 5, 2, 17, '#c9d3dc');
      p.layer(l => l.poly([[3, 4], [8, 0], [13, 4], [8, 7]], '#c9d3dc'));
      p.rect(7, 3, 2, 2, '#ffffff'); for (let j = 8; j < 22; j += 4) p.rect(5, j, 6, 1, '#4a5466');
      return p.outline();
    }
    if (kind === 'vault') {
      const p = new PX(16, 20);
      p.layer(l => l.rect(0, 2, 16, 18, '#5a4a40'));
      p.rect(1, 3, 14, 16, '#3a2c26'); p.ring(8, 11, 5, '#ffb03a'); p.ring(8, 11, 3, '#8a6a40'); p.rect(7, 10, 2, 2, '#ffd34d');
      p.rect(13, 9, 2, 4, '#c9d3dc'); p.rect(1, 3, 14, 1, '#7a6a5a');
      return p.outline();
    }
    if (kind === 'trophies') {
      const p = new PX(16, 24);
      p.layer(l => { l.rect(1, 1, 14, 22, '#6b4a3a'); });
      p.rect(2, 2, 12, 20, '#3a2a22'); for (const j of [8, 15, 21]) p.rect(2, j, 12, 1, '#8a6450');
      p.rect(4, 4, 3, 3, '#ffd34d'); p.rect(5, 7, 1, 1, '#c9a04a'); p.rect(9, 5, 3, 2, '#5ef2d6'); p.rect(4, 12, 2, 3, '#ff5fa2'); p.rect(9, 11, 3, 4, '#b7a6ff'); p.rect(5, 18, 6, 3, '#9fe8ff');
      return p.outline();
    }
    if (kind === 'house') {
      const p = new PX(64, 48);
      p.layer(l => l.rect(4, 18, 56, 30, '#c9b28a'));
      for (let j = 22; j < 48; j += 5) p.rect(4, j, 56, 1, '#b09870');
      p.layer(l => l.poly([[0, 22], [12, 2], [52, 2], [64, 22]], '#7a3a5a'));
      for (let j = 6; j < 22; j += 4) p.rect(4, j, 56, 1, '#5e2c46');
      p.rect(28, 0, 6, 8, '#5a4a4a'); p.rect(28, 0, 6, 1, '#3a2f2f');
      p.rect(17, 31, 14, 17, '#5a3d30'); p.rect(19, 33, 10, 15, '#7a5440'); p.set(27, 41, '#ffd34d');
      p.rect(40, 26, 12, 10, '#3a2f4a'); p.rect(41, 27, 10, 8, '#ffd34d'); p.rect(46, 27, 1, 8, '#3a2f4a'); p.rect(41, 31, 10, 1, '#3a2f4a');
      p.rect(8, 26, 8, 8, '#3a2f4a'); p.rect(9, 27, 6, 6, '#9fe8ff');
      p.rect(37, 38, 2, 2, '#5ef2d6');
      return p.outline();
    }
  }
  // ---------- Phase 5: follower minis, spots, emotes ----------
  const lum = c => { const [r, g, b] = rgb(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
  // 32x32 creature -> 16x16 overworld follower
  function mini(id) {
    const src = creature(id), p = new PX(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const cs = [src.get(2 * x, 2 * y), src.get(2 * x + 1, 2 * y), src.get(2 * x, 2 * y + 1), src.get(2 * x + 1, 2 * y + 1)].filter(Boolean);
      if (cs.length < 2) continue;
      const bright = cs.filter(c => lum(c) > 45), pool = bright.length ? bright : cs, cnt = {};
      pool.forEach(c => { cnt[c] = (cnt[c] || 0) + 1; });
      p.set(x, y, Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || lum(b) - lum(a))[0]);
    }
    p.outline();
    return p;
  }
  function spot(kind, on) {
    const p = new PX(16, 16);
    if (kind === 'glyph') {
      p.layer(l => l.poly([[3, 15], [4, 3], [8, 1], [12, 3], [13, 15]], '#6a6f80'));
      p.path([[6, 5], [10, 5], [10, 8], [6, 8], [6, 11], [10, 11]], on ? '#5ef2d6' : '#9fe8ff'); p.set(8, 13, on ? '#ffffff' : '#b7a6ff');
    } else if (kind === 'terminal') {
      p.layer(l => { l.rect(3, 11, 10, 5, '#3a3f52'); l.rect(4, 2, 8, 10, '#4a5068'); });
      p.rect(5, 3, 6, 5, on ? '#5ef2d6' : '#1a1d29'); if (on) { p.rect(6, 4, 3, 1, '#ffffff'); p.rect(6, 6, 4, 1, '#ffffff'); } else p.set(9, 4, '#3a3f52');
      p.set(6, 10, on ? '#7dff8a' : '#ff5f6b');
    } else if (kind === 'brazier') {
      p.layer(l => { l.rect(7, 9, 2, 6, '#5a4a4a'); l.rect(4, 14, 8, 2, '#5a4a4a'); l.poly([[2, 6], [14, 6], [11, 10], [5, 10]], '#8a7a6a'); });
      if (on) { p.poly([[4, 6], [6, 1], [8, 4], [10, 0], [12, 6]], '#ff7a3c'); p.poly([[6, 6], [8, 2], [10, 6]], '#ffe14d'); }
      else { p.rect(4, 5, 8, 1, '#4a4a4a'); p.set(6, 5, '#6a6a6a'); }
    } else if (kind === 'seed') {
      p.layer(l => l.ell(8, 12, 6, 3, '#6b4a3a'));
      if (on) { p.line(8, 11, 8, 4, '#3a9a52'); p.line(8, 8, 5, 5, '#3a9a52'); p.line(8, 7, 11, 4, '#3a9a52'); [[5, 4], [11, 3], [8, 3]].forEach(([x, y]) => { p.rect(x - 1, y - 1, 2, 2, '#ff5fa2'); p.set(x - 1, y - 1, '#ffd0e8'); }); }
      else { [[5, 11], [8, 12], [11, 11]].forEach(([x, y]) => { p.set(x, y - 1, '#72d66a'); p.set(x, y - 2, '#3a9a52'); }); }
    }
    p.outline();
    return p;
  }
  function emote(kind) {
    const p = new PX(11, 11);
    p.rect(1, 0, 9, 9, '#ffffff'); p.rect(0, 1, 11, 7, '#ffffff'); p.rect(4, 9, 2, 1, '#ffffff'); p.set(4, 10, '#ffffff');
    const c = { heart: '#ff4f8b', note: '#6a5aa8', bang: '#e0303a', dots: '#4a4a5a', zz: '#3a6fd8', q: '#3a9a52' }[kind];
    if (kind === 'heart') { p.rect(3, 3, 2, 2, c); p.rect(6, 3, 2, 2, c); p.rect(3, 4, 5, 2, c); p.rect(4, 6, 3, 1, c); p.set(5, 7, c); }
    if (kind === 'note') { p.rect(6, 2, 1, 5, c); p.rect(6, 2, 2, 1, c); p.rect(4, 5, 3, 2, c); }
    if (kind === 'bang') { p.rect(5, 2, 1, 4, c); p.set(5, 7, c); }
    if (kind === 'dots') { p.set(3, 5, c); p.set(5, 5, c); p.set(7, 5, c); }
    if (kind === 'zz') { p.rect(3, 2, 4, 1, c); p.set(5, 3, c); p.set(4, 4, c); p.rect(3, 5, 4, 1, c); p.set(8, 6, c); }
    if (kind === 'q') { p.rect(4, 2, 3, 1, c); p.set(7, 3, c); p.set(6, 4, c); p.set(5, 5, c); p.set(5, 7, c); }
    p.outline();
    return p;
  }
  function buildPlayer(scene) {
    const o = Object.assign({}, LOOKS.player, typeof playerLook === 'function' && G.state ? playerLook() : {});
    for (const d of ['down', 'up', 'left', 'right']) for (const f of [0, 1]) {
      const k = `p_player_${d}_${f}`, cv = person(o, d, f).canvas(), t = scene.textures.exists(k) && scene.textures.get(k);
      // redraw in place so sprites already using the texture stay valid
      if (t && t.context) { t.context.clearRect(0, 0, t.width, t.height); t.context.drawImage(cv, 0, 0); t.refresh(); }
      else { if (t) scene.textures.remove(k); scene.textures.addCanvas(k, cv); }
    }
  }
  function cache() {
    const p = new PX(16, 16);
    p.layer(l => { l.poly([[8, 2], [14, 5], [14, 12], [8, 15], [2, 12], [2, 5]], '#3a3f6a'); });
    p.poly([[8, 2], [14, 5], [8, 8], [2, 5]], '#5ef2d6');
    p.rect(3, 7, 4, 5, '#2a2f52'); p.rect(9, 7, 4, 5, '#24284a');
    p.set(5, 9, '#ffd34d'); p.set(11, 9, '#ff5fa2'); p.set(8, 4, '#ffffff');
    p.outline();
    return p;
  }
  function core() {
    const p = new PX(10, 10);
    p.ell(4.5, 4.5, 4, 4, '#2a2440');
    p.ell(4.5, 4.5, 4, 4, null);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const dx = x - 4.5, dy = y - 4.5; if (dx * dx + dy * dy <= 18) p.set(x, y, y < 4 ? '#5ef2d6' : y < 6 ? '#1a1226' : '#b7a6ff'); }
    p.rect(3, 4, 4, 2, '#ffffff'); p.rect(4, 4, 2, 2, '#ff5fa2');
    p.set(3, 1, '#e0fff9');
    return p;
  }

  // ---------- Tiles ----------
  const THEMES = {
    grove:  { g: '#4f9e5f', g2: '#468f55', g3: '#62b371', path: '#d6c08e', path2: '#c2a874', tree: '#2e7050', trunk: '#6b4a3a', circ: '#5ef2d6', tall: '#2f8150', tall2: '#225f3b', water: '#2b5fa8', water2: '#3a74c4', bits: '#9fe8ff' },
    marsh:  { g: '#5d7e6c', g2: '#537262', g3: '#6c8f7b', path: '#8f6d4b', path2: '#73573a', tree: '#4b4f66', trunk: '#4a3f55', circ: '#ff5fa2', tall: '#4a7448', tall2: '#36553a', water: '#1d3b63', water2: '#2a5288', bits: '#6ef0dc' },
    wastes: { g: '#b89a72', g2: '#a68860', g3: '#c9ad86', path: '#6e6a72', path2: '#5a5660', tree: '#6a5a52', trunk: '#4a3f3a', circ: '#ff5fa2', tall: '#8a7a5a', tall2: '#6e6046', water: '#4a4560', water2: '#5e5878', bits: '#d8d2c4' },
    city:   { g: '#3c3a52', g2: '#34324a', g3: '#48465f', path: '#2a2838', path2: '#ffd34d', tree: '#262338', trunk: '#1c1a2a', circ: '#5ef2d6', tall: '#2f6e4a', tall2: '#24563a', water: '#123a5e', water2: '#1d4f7a', bits: '#5ef2d6' },
    volcano:{ g: '#3a2c2c', g2: '#2f2424', g3: '#4a3838', path: '#5a4a4a', path2: '#463838', tree: '#241c1e', trunk: '#3a2a2a', circ: '#ff7a3c', tall: '#5a3a30', tall2: '#42281f', water: '#e0451f', water2: '#ffb03a', bits: '#fff4b0' },
    peaks:  { g: '#dfe8f4', g2: '#cdd9ea', g3: '#f2f6fc', path: '#9aa6b8', path2: '#8290a4', tree: '#3f6f7a', trunk: '#5a4a4a', circ: '#6fb7ff', tall: '#7fa8b8', tall2: '#5f8898', water: '#bcd4f0', water2: '#ffffff', bits: '#6fb7ff' },
    archive:{ g: '#1f4a52', g2: '#1a4048', g3: '#27565f', path: '#7a3a4a', path2: '#5e2c3a', tree: '#3a2a22', trunk: '#2a1e18', circ: '#5ef2d6', tall: '#2f6e5a', tall2: '#1f5444', water: '#0a2a4a', water2: '#123a5e', bits: '#5ef2d6' },
    kernel: { g: '#2e1834', g2: '#24122a', g3: '#3e2446', path: '#3a0a1a', path2: '#ff2a5a', tree: '#0a0a12', trunk: '#1a0a14', circ: '#ff2a5a', tall: '#3a1030', tall2: '#260a20', water: '#050208', water2: '#120614', bits: '#5ef2d6' },
    home:   { g: '#7a5440', g2: '#6a4636', g3: '#8a6450', path: '#a8746a', path2: '#7a3a5a', tree: '#3a2f4a', trunk: '#2a2236', circ: '#5ef2d6', tall: '#4f9e5f', tall2: '#3f8050', water: '#2b5fa8', water2: '#3a74c4', bits: '#9fe8ff' },
    fields: { g: '#a8936c', g2: '#9a8560', g3: '#b8a37c', path: '#7a6a52', path2: '#6a5a44', tree: '#6a5a40', trunk: '#4a3a2a', circ: '#d8c08a', tall: '#8a7a50', tall2: '#6e6040', water: '#5a6a6a', water2: '#7a8a84', bits: '#e8dcc0' },
    bazaar: { g: '#4a3a3a', g2: '#3e3030', g3: '#5a4646', path: '#2e2626', path2: '#ffb03a', tree: '#241c20', trunk: '#3a2a2a', circ: '#ffb03a', tall: '#5a4a3a', tall2: '#40342a', water: '#1d3b63', water2: '#2a5288', bits: '#ffd34d' },
    woods:  { g: '#2a3a34', g2: '#22302a', g3: '#34463e', path: '#4a3a4a', path2: '#3a2c3a', tree: '#1e3a32', trunk: '#3a2a3a', circ: '#ff4f8b', tall: '#3a2a4a', tall2: '#2a1e38', water: '#1a1430', water2: '#2b2440', bits: '#ff4f8b' },
    nullshore:{ g: '#d8d0b8', g2: '#c8bea4', g3: '#e8e2d0', path: '#a89c84', path2: '#8a7e68', tree: '#5a6a7a', trunk: '#3a4a5a', circ: '#5ef2d6', tall: '#8a9a7a', tall2: '#6a7a5e', water: '#2a3a4e', water2: '#4a6a86', bits: '#9fe8ff' },
    foundry:{ g: '#3a2a24', g2: '#30221e', g3: '#4a3830', path: '#5a4a40', path2: '#ffb03a', tree: '#2a1e1a', trunk: '#1a1210', circ: '#ffb03a', tall: '#4a3a30', tall2: '#3a2c24', water: '#d8501f', water2: '#ffb03a', bits: '#fff0b0' },
    hollow: { g: '#1e0e18', g2: '#180a14', g3: '#2a1222', path: '#4a1028', path2: '#ff2a5a', tree: '#3a1428', trunk: '#2a0a1a', circ: '#ff2a5a', tall: '#2a0e2a', tall2: '#1a0620', water: '#000000', water2: '#2a0618', bits: '#5ef2d6' },
    threshold:{ g: '#34326a', g2: '#2a2858', g3: '#44428a', path: '#4a4a96', path2: '#9fe8ff', tree: '#06061a', trunk: '#14122e', circ: '#ffd34d', tall: '#2a2a5a', tall2: '#1e1e48', water: '#04040e', water2: '#2a2a6a', bits: '#ffffff' },
    door:   { g: '#e8e4f0', g2: '#d0cce0', g3: '#f8f6fc', path: '#e8c870', path2: '#c9a04a', tree: '#ffffff', trunk: '#a8a0c0', circ: '#ffd34d', tall: '#d8d0e8', tall2: '#c0b8d8', water: '#1a1430', water2: '#ffd34d', bits: '#ffd34d' },
    staticsea:{ g: '#4a4a54', g2: '#3a3a44', g3: '#6a6a74', path: '#8a8a94', path2: '#6a6a74', tree: '#2a2a32', trunk: '#1a1a22', circ: '#ff4f8b', tall: '#5e5e6e', tall2: '#44444e', water: '#16161e', water2: '#9a9aa8', bits: '#ff4f8b' },
    center: { g: '#e4ecf2', g2: '#d4dee8', g3: '#c0ccd8', path: '#a8746a', path2: '#ff8fc8', tree: '#3a2f4a', trunk: '#2a2236', circ: '#5ef2d6', tall: '#4f9e5f', tall2: '#3f8050', water: '#2b5fa8', water2: '#3a74c4', bits: '#9fe8ff',
      room: { face: '#eef4f8', top: '#2a3a4a', top2: '#3a4e62', trim: '#ff5fa2', low: '#c8d6e2', seam: '#b0c0d0', win: '#5ef2d6', win2: '#c8fff4', frame: '#ff5fa2', rug: '#ffc8e0', rugEdge: '#ff5fa2', tiles: true } },
    mart:   { g: '#ece2cc', g2: '#ddd2ba', g3: '#c8bca2', path: '#a8746a', path2: '#3a8ad8', tree: '#3a2f4a', trunk: '#2a2236', circ: '#5ef2d6', tall: '#4f9e5f', tall2: '#3f8050', water: '#2b5fa8', water2: '#3a74c4', bits: '#9fe8ff',
      room: { face: '#d8e6f6', top: '#24344a', top2: '#34486a', trim: '#ffd34d', low: '#3a8ad8', seam: '#2a6ab0', win: '#9fe8ff', win2: '#ffffff', frame: '#ffd34d', rug: '#3a8ad8', rugEdge: '#ffd34d', tiles: true } },
    citadel:{ g: '#c9d3dc', g2: '#b4c0cc', g3: '#e2e8f0', path: '#8a96a8', path2: '#5ef2d6', tree: '#e8eef6', trunk: '#6a7688', circ: '#5ef2d6', tall: '#9ab0c8', tall2: '#7a90a8', water: '#0a1a2a', water2: '#5ef2d6', bits: '#5ef2d6' },
    shrine: { g: '#3d3654', g2: '#322c46', g3: '#4a4266', path: '#c9a04a', path2: '#9c7a34', tree: '#262b3a', trunk: '#2b3042', circ: '#5ef2d6', tall: '#5a2f73', tall2: '#40215a', water: '#0d0b1a', water2: '#1a1533', bits: '#b7a6ff' },
  };
  function rnd(x, y, k = 0) { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  function groundTile(T, theme, x, y) {
    const p = new PX(16, 16); p.rect(0, 0, 16, 16, T.g);
    if (theme === 'shrine' || theme === 'city' || theme === 'archive' || theme === 'kernel' || theme === 'citadel' || theme === 'bazaar' || theme === 'foundry' || theme === 'door') {
      p.rect(0, 15, 16, 1, T.g2); p.rect(15, 0, 1, 16, T.g2); p.rect(0, 0, 16, 1, T.g3); p.rect(0, 0, 1, 16, T.g3);
      if (rnd(x, y, 9) < 0.2) { p.path([[3, 8], [8, 8], [8, 4], [12, 4]], mix(T.g, T.circ, 0.35)); p.set(12, 4, mix(T.g, T.circ, 0.7)); }
    } else {
      for (let i = 0; i < 7; i++) { const a = Math.floor(rnd(x, y, i) * 15), b = Math.floor(rnd(x, y, i + 20) * 15); p.set(a, b, T.g2); p.set(a, b + 1, T.g2); }
      for (let i = 0; i < 4; i++) p.set(Math.floor(rnd(x, y, i + 40) * 16), Math.floor(rnd(x, y, i + 50) * 16), T.g3);
    }
    return p;
  }
  let CUR_ROWS = null;
  function homeTile(T, ch, x, y) {
    const p = new PX(16, 16), at = (a, b) => (CUR_ROWS && CUR_ROWS[b] || '')[a];
    const P = Object.assign({ face: '#4a3d5e', top: '#2a2236', top2: '#3a2f4a', trim: '#5ef2d6', low: '#3a2f4a', seam: '#2e2540', win: '#2b5fa8', win2: '#9fe8ff', frame: '#6a4636', rug: T.path2, rugEdge: '#ffd34d', tiles: false }, T.room || {});
    if (ch === '#') {
      if (at(x, y + 1) && at(x, y + 1) !== '#') { // wall face
        p.rect(0, 0, 16, 16, P.face); p.rect(0, 0, 16, 3, P.top); p.rect(0, 9, 16, 1, P.trim); p.rect(0, 10, 16, 6, P.low);
        for (let i = 1; i < 16; i += 5) p.rect(i, 11, 1, 5, P.seam);
        if ((x * 7 + y) % 5 === 0) { p.rect(5, 3, 6, 5, P.win); p.rect(6, 4, 4, 3, P.win2); p.rect(5, 3, 6, 1, P.frame); }
      } else { p.rect(0, 0, 16, 16, P.top); p.rect(0, 0, 16, 1, P.top2); if ((x + y) % 3 === 0) p.set(7, 8, P.top2); }
      return p;
    }
    if (ch === ',') {
      p.rect(0, 0, 16, 16, P.rug);
      const L = at(x - 1, y) !== ',', R = at(x + 1, y) !== ',', U = at(x, y - 1) !== ',', D = at(x, y + 1) !== ',';
      if (L) p.rect(0, 0, 2, 16, P.rugEdge); if (R) p.rect(14, 0, 2, 16, P.rugEdge); if (U) p.rect(0, 0, 16, 2, P.rugEdge); if (D) p.rect(0, 14, 16, 2, P.rugEdge);
      if ((x + y) % 2 === 0) { p.set(7, 7, '#ff8fc8'); p.set(8, 8, '#ff8fc8'); p.set(7, 8, '#5ef2d6'); p.set(8, 7, '#5ef2d6'); }
      return p;
    }
    if (ch === 'g') {
      p.rect(0, 0, 16, 16, '#4f9e5f');
      for (let i = 0; i < 6; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 30) * 16), i < 4 ? '#62b371' : rnd(x, y, i + 50) < 0.5 ? '#ff8fc8' : '#fff0a0');
      return p;
    }
    // floor: planks, or tiles in public buildings (also under objects, props and the doormat)
    if (P.tiles) { p.rect(0, 0, 16, 16, (x + y) % 2 ? T.g : T.g2); p.rect(0, 15, 16, 1, T.g3); p.rect(15, 0, 1, 16, T.g3); p.set(3, 3, lt(T.g, 0.3)); }
    else { p.rect(0, 0, 16, 16, T.g); for (let j = 0; j < 16; j += 4) { p.rect(0, j, 16, 1, T.g2); p.set((x * 5 + j * 3) % 16, j + 2, T.g2); p.set((x * 5 + j * 3 + 8) % 16, j + 1, T.g2); } }
    if (/[0-9]/.test(ch)) { p.rect(2, 3, 12, 11, '#5a3d30'); p.rect(3, 4, 10, 9, '#a8746a'); for (let i = 4; i < 13; i += 2) p.rect(i, 5, 1, 7, '#8a5a4a'); }
    if (ch === '*') { // shelf of goods
      p.layer(l => l.rect(1, 1, 14, 14, '#6a5a7a'));
      for (const sy of [2, 8]) { p.rect(2, sy + 5, 12, 1, '#4a3a5a'); for (let i = 2; i < 14; i += 3) p.rect(i, sy, 2, 5, ['#ff5fa2', '#5ef2d6', '#ffd34d', '#b7a6ff', '#72d66a'][Math.floor(rnd(x + i, y + sy, 4) * 5)]); }
    }
    if (ch === '+') { p.layer(l => l.rect(0, 4, 16, 11, '#c8b89a')); p.rect(0, 4, 16, 2, '#f0e4c8'); }
    if (ch === '!') { p.layer(l => { l.rect(5, 10, 6, 5, '#a8604a'); l.ell(8, 6, 5, 5, '#3f8a5c'); }); p.set(6, 4, '#72d66a'); p.set(10, 6, '#72d66a'); }
    return p;
  }
  function rawTile(theme, ch, x, y) {
    const T = THEMES[theme];
    if (theme === 'home' || T.room) return homeTile(T, ch, x, y);
    if (ch === '#') {
      if (theme === 'city') {
        const p = new PX(16, 16); p.rect(0, 0, 16, 16, T.tree);
        p.rect(0, 0, 16, 1, '#3a3552'); p.rect(0, 15, 16, 1, '#17152a');
        for (let j = 3; j < 14; j += 5) for (let i = 2; i < 14; i += 5) {
          const r = rnd(x, y, i * 7 + j), c = r < 0.45 ? '#ffd34d' : r < 0.6 ? '#5ef2d6' : r < 0.7 ? '#ff5fa2' : '#1a1830';
          p.rect(i, j, 3, 3, c); if (r < 0.7) p.set(i, j, lt(c, 0.5));
        }
        return p;
      }
      if (theme === 'volcano') {
        const p = groundTile(T, theme, x, y);
        p.layer(l => l.poly([[1, 15], [3, 4], [8, 1], [13, 3], [15, 15]], T.tree));
        p.path([[5, 14], [7, 9], [6, 6]], '#ff7a3c'); if (rnd(x, y, 4) < 0.5) p.path([[11, 13], [10, 8]], '#ffb03a');
        p.set(8, 3, '#4a3a3a');
        p.outline();
        const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
      }
      if (theme === 'wastes') {
        const p = groundTile(T, theme, x, y);
        if (rnd(x, y, 6) < 0.5) {
          p.layer(l => { l.rect(1, 4, 14, 11, '#5e5660'); });
          p.rect(3, 6, 10, 6, rnd(x, y, 8) < 0.3 ? '#3a6a7a' : '#2a2630');
          p.set(4, 7, '#9fe8ff'); if (rnd(x, y, 9) < 0.5) p.path([[5, 8], [8, 10], [10, 8]], '#c9d3dc');
          p.rect(11, 13, 2, 1, '#ff5f6b');
        } else p.layer(l => l.poly([[0, 15], [2, 5], [7, 2], [12, 4], [15, 9], [15, 15]], '#8a6a50'));
        p.outline();
        const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
      }
      if (theme === 'nullshore') {
        const p = groundTile(T, theme, x, y);
        p.layer(l => l.poly([[0, 15], [1, 7], [5, 3], [11, 4], [15, 9], [15, 15]], rnd(x, y, 1) < 0.5 ? '#6a7a8a' : '#5a6a7a'));
        p.path([[4, 6], [7, 4], [11, 5]], '#8a9aaa');
        if (rnd(x, y, 2) < 0.5) { p.rect(5 + Math.floor(rnd(x, y, 3) * 5), 8, 2, 4, '#ff8fc8'); p.set(6 + Math.floor(rnd(x, y, 3) * 5), 7, '#ff8fc8'); }
        if (rnd(x, y, 4) < 0.3) p.set(10, 11, '#5ef2d6');
        p.outline();
        const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
      }
      if (theme === 'foundry') {
        const p = new PX(16, 16), r = rnd(x, y, 1);
        p.rect(0, 0, 16, 16, '#2a1e1a'); p.rect(0, 0, 16, 1, '#4a3830'); p.rect(0, 15, 16, 1, '#120a08');
        if (r < 0.4) { p.rect(2, 2, 12, 12, '#4a3a32'); p.ring(8, 8, 4, '#6a5a4a'); p.rect(7, 7, 2, 2, '#ffb03a'); }
        else if (r < 0.7) { for (let j = 2; j < 15; j += 3) p.rect(1, j, 14, 1, '#3a2c26'); p.rect(3, 4, 2, 2, rnd(x, y, 5) < 0.5 ? '#ff7a3c' : '#5ef2d6'); }
        else { p.rect(6, 0, 4, 16, '#5a4a40'); p.rect(7, 0, 1, 16, '#7a6a5a'); for (let j = 1; j < 16; j += 4) p.rect(5, j, 6, 1, '#3a2c26'); }
        return p;
      }
      if (theme === 'hollow') {
        const p = new PX(16, 16);
        p.rect(0, 0, 16, 16, '#2a0a1a');
        for (let i = 0; i < 5; i++) { const cx = rnd(x, y, i) * 16, cy = rnd(x, y, i + 9) * 16; p.ell(cx, cy, 3 + rnd(x, y, i + 3) * 3, 2.5, '#3a1428'); }
        p.path([[0, Math.floor(rnd(x, y, 20) * 16)], [8, Math.floor(rnd(x, y, 21) * 16)], [15, Math.floor(rnd(x, y, 22) * 16)]], '#5a1030');
        if (rnd(x, y, 30) < 0.25) { const ex = 3 + Math.floor(rnd(x, y, 31) * 9), ey = 3 + Math.floor(rnd(x, y, 32) * 9); p.rect(ex, ey, 2, 2, '#ff2a5a'); p.set(ex, ey, '#ffffff'); }
        if (rnd(x, y, 40) < 0.15) p.set(Math.floor(rnd(x, y, 41) * 16), Math.floor(rnd(x, y, 42) * 16), '#5ef2d6');
        return p;
      }
      if (theme === 'threshold') {
        const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#04040e');
        for (let i = 0; i < 4; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 7) * 16), rnd(x, y, i + 3) < 0.3 ? '#ffd34d' : '#9a9ac8');
        if (rnd(x, y, 12) < 0.18) { p.rect(5, 2, 6, 13, '#2a2a5a'); p.rect(5, 2, 6, 1, '#4a4a8a'); p.rect(7, 5, 2, 6, '#5ef2d6'); p.rect(5, 14, 6, 1, '#14122e'); }
        return p;
      }
      if (theme === 'door') {
        const p = new PX(16, 16), face = (CUR_ROWS && CUR_ROWS[y + 1] || '')[x] !== '#';
        p.rect(0, 0, 16, 16, face ? '#d8d0e8' : '#6a6288'); p.rect(0, 0, 16, 1, face ? '#f8f6fc' : '#7a729a'); p.rect(0, 15, 16, 1, face ? '#8a82a6' : '#4a4268');
        if (face) { p.rect(2, 2, 3, 12, '#f4f0fa'); p.rect(11, 2, 3, 12, '#f4f0fa'); p.rect(0, 13, 16, 1, '#ffd34d'); if (rnd(x, y, 3) < 0.4) p.rect(7, 5, 2, 4, '#ffd34d'); }
        else if (rnd(x, y, 4) < 0.3) p.set(8, 8, '#ffd34d');
        return p;
      }
      if (theme === 'staticsea') {
        const p = new PX(16, 16);
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const r = rnd(x * 16 + i, y * 16 + j, 5 + FRAME); p.set(i, j, r < 0.33 ? '#1a1a22' : r < 0.66 ? '#4a4a54' : r < 0.97 ? '#8a8a94' : '#ff4f8b'); }
        p.rect(0, 0, 16, 1, '#c8c8d0'); p.rect(0, 15, 16, 1, '#0a0a10');
        return p;
      }
      if (theme === 'citadel') {
        const p = new PX(16, 16), face = (CUR_ROWS && CUR_ROWS[y + 1] || '')[x] !== '#';
        p.rect(0, 0, 16, 16, face ? '#9aa6b8' : '#6a7688'); p.rect(0, 0, 16, 1, face ? '#c9d3dc' : '#8a96a8'); p.rect(0, 15, 16, 1, '#4a5466');
        p.rect(0, 7, 16, 1, face ? '#7a8698' : '#5a6476'); p.rect((y % 2) * 8 + 3, 0, 1, 7, face ? '#7a8698' : '#5a6476'); p.rect(((y + 1) % 2) * 8 + 3, 8, 1, 7, face ? '#7a8698' : '#5a6476');
        if (face) { p.rect(0, 11, 16, 1, '#5ef2d6'); if (rnd(x, y, 3) < 0.3) p.rect(6, 3, 4, 2, '#5ef2d6'); }
        return p;
      }
      if (theme === 'bazaar') {
        const p = new PX(16, 16), r = rnd(x, y, 2), aw = ['#d8402f', '#ffb03a', '#5ef2d6', '#b7a6ff'][Math.floor(rnd(x, y, 5) * 4)];
        p.rect(0, 0, 16, 16, '#2a2028'); p.rect(0, 0, 16, 1, '#3a2e36');
        if (r < 0.55) { p.rect(0, 2, 16, 5, aw); for (let i = 0; i < 16; i += 4) p.rect(i, 2, 2, 5, lt(aw, 0.35)); p.rect(0, 7, 16, 1, dk(aw, 0.4));
          p.rect(2, 10, 12, 5, '#4a3a2a'); p.set(4, 11, '#ffd34d'); p.set(8, 12, '#5ef2d6'); p.set(11, 11, '#ff5fa2'); }
        else { for (let j = 2; j < 15; j += 4) for (let i = 1; i < 15; i += 5) p.rect(i, j, 3, 2, rnd(x, y, i + j * 3) < 0.4 ? '#ffd34d' : '#1a1418'); }
        return p;
      }
      if (theme === 'woods') {
        const p = groundTile(T, theme, x, y);
        p.rect(3, 14, 11, 2, mix(T.g, '#000', 0.3));
        p.layer(l => l.rect(7, 10, 3, 5, T.trunk));
        p.layer(l => { l.ell(8, 7, 7, 6.5, T.tree); });
        if (rnd(x, y, 4) < 0.6) { const gx = Math.floor(rnd(x, y, 5) * 9) + 2, gy = Math.floor(rnd(x, y, 6) * 6) + 2; p.rect(gx, gy, 4, 2, rnd(x, y, 7) < 0.5 ? '#ff4f8b' : '#5ef2d6'); p.rect(gx + 2, gy + 2, 3, 1, '#2a1e38'); }
        p.outline();
        const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
      }
      if (theme === 'kernel') {
        const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#07040a');
        p.rect(1, 1, 14, 14, T.trunk); p.rect(1, 1, 14, 1, '#3a1430');
        for (let j = 3; j < 15; j += 3) { p.rect(2, j, 12, 2, '#0a0510'); if (rnd(x, y, j) < 0.6) p.set(3, j, rnd(x, y, j + 3) < 0.7 ? '#ff2a5a' : '#5ef2d6'); if (rnd(x, y, j + 8) < 0.3) p.set(12, j + 1, '#ff2a5a'); }
        return p;
      }
      if (theme === 'archive') {
        const p = new PX(16, 16); p.rect(0, 0, 16, 16, T.trunk);
        p.rect(0, 0, 16, 1, '#4a3a2e'); p.rect(0, 7, 16, 1, '#4a3a2e'); p.rect(0, 15, 16, 1, '#160f0c');
        const bc = ['#8a1f3a', '#3a6fd8', '#3a9a52', '#c9a04a', '#6a5aa8', '#5ef2d6'];
        for (const sy of [1, 8]) { let bx = 1; while (bx < 15) { const w = 1 + Math.floor(rnd(x, y, bx + sy * 3) * 2), h = 5 + Math.floor(rnd(x, y, bx + sy) * 2), c = bc[Math.floor(rnd(x, y, bx * 5 + sy) * bc.length)];
          p.rect(bx, sy + 6 - h, w, h, c); p.set(bx, sy + 6 - h + 1, lt(c, 0.4)); bx += w + (rnd(x, y, bx + 40) < 0.2 ? 1 : 0); } }
        return p;
      }
      if (theme === 'peaks') {
        const p = groundTile(T, theme, x, y);
        if (rnd(x, y, 6) < 0.55) {
          p.layer(l => l.poly([[8, 0], [14, 11], [11, 11], [15, 15], [1, 15], [5, 11], [2, 11]], T.tree));
          p.poly([[8, 0], [11, 5], [9, 4], [7, 6], [5, 5]], '#ffffff'); p.rect(4, 10, 3, 1, '#ffffff'); p.rect(10, 10, 3, 1, '#ffffff');
          p.rect(7, 15, 2, 1, T.trunk);
        } else {
          p.layer(l => l.poly([[0, 15], [2, 6], [6, 2], [11, 3], [15, 8], [15, 15]], '#8a96a8'));
          p.poly([[3, 6], [6, 2], [11, 3], [13, 6], [8, 5]], '#ffffff'); p.path([[5, 9], [8, 12]], '#6a7688');
        }
        p.outline();
        const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
      }
      if (theme === 'shrine') {
        const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#1a1d29');
        p.rect(1, 1, 14, 14, T.tree);
        for (let j = 3; j < 15; j += 3) { p.rect(2, j, 12, 2, '#151824'); if (rnd(x, y, j) < 0.7) p.set(3, j, ['#7dff8a', '#5ef2d6', '#ffd34d', '#ff5f6b'][Math.floor(rnd(x, y, j + 5) * 4)]); if (rnd(x, y, j + 9) < 0.4) p.set(5, j, '#5ef2d6'); }
        p.rect(1, 1, 14, 1, '#3a4056');
        return p;
      }
      const p = groundTile(T, theme, x, y);
      if (theme === 'marsh') {
        p.layer(l => { l.rect(7, 4, 3, 12, T.trunk); l.line(8, 7, 3, 2, T.trunk); l.line(9, 6, 13, 1, T.trunk); l.line(8, 10, 13, 7, T.trunk); });
        p.set(3, 2, T.circ); p.set(13, 1, T.circ); p.set(13, 7, '#ffe14d');
        p.rect(5, 15, 7, 1, mix(T.g, '#000', 0.3));
      } else {
        p.rect(3, 14, 11, 2, mix(T.g, '#000', 0.3));
        p.layer(l => l.rect(7, 10, 3, 5, T.trunk));
        p.layer(l => { l.ell(8, 7, 7, 6.5, T.tree); });
        p.path([[4, 6], [7, 6], [7, 9], [10, 9]], mix(T.tree, T.circ, 0.6)); p.set(10, 9, T.circ); p.set(4, 6, T.circ);
        if (rnd(x, y, 3) < 0.5) p.set(11, 4, '#ff8fc8');
      }
      p.outline();
      // outline may poke outside tile edges; keep ground under it
      const g = groundTile(T, theme, x, y); g.p = g.p.map((c, i) => p.p[i] || c); return g;
    }
    if (ch === '~') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, T.water);
      if (theme === 'volcano') {
        for (let i = 0; i < 4; i++) { const bx = Math.floor(rnd(x, y, i + FRAME * 11) * 13), by = Math.floor(rnd(x, y, i + 4 + FRAME * 11) * 14); p.rect(bx, by, 3, 2, T.water2); p.set(bx + 1, by, T.bits); }
        p.rect(Math.floor(rnd(x, y, 9) * 10), Math.floor(rnd(x, y, 10) * 15), 6, 1, '#b8301a');
        return p;
      }
      if (theme === 'wastes') {
        for (let i = 0; i < 26; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 30) * 16), rnd(x, y, i + 60) < 0.5 ? T.water2 : rnd(x, y, i + 90) < 0.3 ? T.bits : '#3a3550');
        return p;
      }
      if (theme === 'kernel') { for (let i = 0; i < 4; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 7) * 16), rnd(x, y, i + 3) < 0.5 ? '#ff2a5a' : '#3a1030'); return p; }
      if (theme === 'peaks') {
        p.rect(0, 0, 16, 16, '#a8c4e8');
        for (let i = 0; i < 3; i++) { const bx = Math.floor(rnd(x, y, i) * 10) - 2, by = Math.floor(rnd(x, y, i + 4) * 13); p.ell(bx + 4, by + 1, 4, 1.5, rnd(x, y, i + 8) < 0.5 ? '#ffffff' : '#e2ecf8'); }
        return p;
      }
      if (theme === 'archive') {
        p.rect(0, 0, 16, 16, '#0a1a24');
        p.rect(1, 2, 14, 12, '#2a1e18'); p.rect(1, 13, 14, 1, '#160f0c');
        for (let i = 2; i < 14; i += 2) p.rect(i, 4, 1, 8, ['#8a1f3a', '#3a6fd8', '#c9a04a'][Math.floor(rnd(x, y, i) * 3)]);
        return p;
      }
      if (theme === 'shrine') { for (let i = 0; i < 3; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 7) * 16), rnd(x, y, i + 3) < 0.5 ? T.bits : '#ffffff'); return p; }
      for (let j = 2; j < 16; j += 5) { const o = (Math.floor(rnd(x, y, j) * 8) + FRAME * 2 + (j % 3)) % 12; p.rect(o, j, 5, 1, T.water2); }
      if (rnd(x, y, 1 + FRAME) < 0.35) { const bx = 2 + Math.floor(rnd(x, y, 2 + FRAME) * 10), by = 2 + Math.floor(rnd(x, y, 4 + FRAME) * 11); p.rect(bx, by, 3, 1, lt(T.water2, 0.45)); p.set(bx + 1, by, '#ffffff'); }
      return p;
    }
    if (ch === '^' && theme === 'peaks') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#7fb0e6');
      for (let j = 0; j < 16; j += 4) p.rect(0, j, 16, 2, '#8cbaee');
      for (let i = 0; i < 2; i++) { const bx = Math.floor(rnd(x, y, i) * 12), by = Math.floor(rnd(x, y, i + 5) * 14); p.ell(bx + 2, by + 1, 3, 1, '#e8f2ff'); }
      if (rnd(x, y, 9) < 0.15) p.path([[8, 2], [6, 6], [9, 7], [7, 12]], '#ffe14d');
      return p;
    }
    if (ch === '^') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#07060f');
      for (let i = 0; i < 3; i++) { const yy = Math.floor(rnd(x, y, i) * 14) + 1, xx = Math.floor(rnd(x, y, i + 5) * 10); p.rect(xx, yy, 5, 1, '#2a2350'); p.set(xx + 5, yy - 1, '#2a2350'); }
      if (rnd(x, y, 9) < 0.4) p.set(Math.floor(rnd(x, y, 10) * 16), Math.floor(rnd(x, y, 11) * 16), '#b7a6ff');
      return p;
    }
    if (ch === 'w') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#0d2a4a');
      for (let j = 1; j < 16; j += 4) { const o = (Math.floor(rnd(x, y, j) * 9) + FRAME * 2) % 11; p.rect(o, j, 6, 1, '#16416e'); }
      for (let i = 0; i < 3; i++) { const bx = Math.floor(rnd(x, y, i + 20) * 13), by = Math.floor(rnd(x, y, i + 30) * 12) + 2, one = rnd(x, y, i + 40) < 0.5;
        if (one) p.rect(bx + 1, by, 1, 3, '#3ee0c8'); else { p.rect(bx, by, 3, 3, '#3ee0c8'); p.set(bx + 1, by + 1, '#0d2a4a'); } }
      return p;
    }
    if (ch === '%') {
      const p = groundTile(T, theme, x, y);
      p.layer(l => { l.rect(1, 1, 14, 15, '#2b2440'); });
      p.rect(2, 2, 12, 12, '#1a1430');
      p.path([[4, 4], [11, 4], [11, 11], [4, 11], [4, 6], [9, 6], [9, 9], [6, 9]], '#ff5fa2');
      p.set(7, 7, '#ffffff'); p.rect(2, 14, 12, 1, '#5ef2d6');
      return p;
    }
    if (ch === ';') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, T.tall);
      for (let i = 0; i < 9; i++) { const bx = Math.floor(rnd(x, y, i) * 15) + (FRAME === 1 && i % 2 ? 1 : 0), by = Math.floor(rnd(x, y, i + 30) * 12) + 3; p.rect(bx, by - 3, 1, 3, T.tall2); p.set(bx + 1, by - 2, lt(T.tall, 0.25)); }
      for (let i = 0; i < 6; i++) { const bx = Math.floor(rnd(x, y, i + 120) * 15), by = Math.floor(rnd(x, y, i + 130) * 12) + 4; p.rect(bx, by - 2, 1, 2, lt(T.tall, 0.3)); p.set(bx, by - 3, lt(T.tall, 0.5)); }
      const gc = [T.circ, '#ff5fa2', '#5ef2d6', '#ffe14d'];
      for (let i = 0; i < 3; i++) if (rnd(x, y, i + 60) < 0.6) p.rect(Math.floor(rnd(x, y, i + 70) * 14), Math.floor(rnd(x, y, i + 80) * 15), 2, 1, gc[Math.floor(rnd(x, y, i + 90) * 4)]);
      return p;
    }
    if (/[0-9]/.test(ch) && WARP_LOOK[ch] === 'hatch') {
      const p = new PX(16, 16); p.rect(0, 0, 16, 16, '#1a1430'); p.rect(1, 1, 14, 14, '#2b2440');
      p.ring(8, 8, 5, '#ff2a5a'); p.set(5, 5, '#ff7a3c'); p.set(11, 5, '#6fb7ff'); p.set(8, 12, '#72d66a'); p.rect(7, 7, 2, 2, '#5ef2d6');
      return p;
    }
    if (/[0-9]/.test(ch) && WARP_LOOK[ch] === 'dive') {
      const p = rawTile(theme, 'w', x, y);
      p.ring(8, 8, 6, '#5ef2d6'); p.ring(8, 8, 3.5, '#9fe8ff'); p.rect(7, 7, 2, 2, '#ffffff');
      return p;
    }
    if (ch === '=' || /[0-9]/.test(ch)) {
      const p = new PX(16, 16);
      if (theme === 'shrine') { p.rect(0, 0, 16, 16, T.path); p.rect(0, 0, 16, 1, T.path2); p.rect(0, 15, 16, 1, T.path2); p.set(7, 7, lt(T.path, 0.4)); p.set(8, 8, lt(T.path, 0.4)); return p; }
      p.rect(0, 0, 16, 16, T.path);
      if (theme === 'marsh') { for (let j = 3; j < 16; j += 4) p.rect(0, j, 16, 1, T.path2); p.set(3, 1, T.path2); p.set(11, 6, T.path2); return p; }
      if (theme === 'kernel') { p.rect(0, 0, 16, 16, T.path); p.rect(7, 0, 2, 16, T.path2); p.rect(7, (x * 5 + y * 3) % 16, 2, 2, '#ffffff'); p.rect(0, 0, 1, 16, '#24060f'); p.rect(15, 0, 1, 16, '#24060f'); return p; }
      if (theme === 'city') { p.rect(0, 0, 16, 1, '#22202e'); if ((x + y) % 2 === 0) p.rect(6, 7, 4, 2, T.path2); return p; }
      if (theme === 'wastes') { for (let i = 0; i < 5; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 9) * 16), T.path2); if (rnd(x, y, 3) < 0.3) p.path([[2, 3], [5, 6], [4, 9]], '#4a4650'); return p; }
      if (theme === 'volcano') { p.rect(0, 0, 16, 16, T.path); for (let i = 0; i < 4; i++) p.rect(Math.floor(rnd(x, y, i) * 12), Math.floor(rnd(x, y, i + 9) * 14), 4, 1, T.path2); return p; }
      for (let i = 0; i < 6; i++) p.set(Math.floor(rnd(x, y, i) * 16), Math.floor(rnd(x, y, i + 9) * 16), T.path2);
      return p;
    }
    const p = groundTile(T, theme, x, y);
    if (ch === ',') {
      const fc = ['#ff8fc8', '#fff0a0', '#8fe9ff'];
      for (let i = 0; i < 3; i++) { const fx = 2 + Math.floor(rnd(x, y, i + 100) * 12), fy = 2 + Math.floor(rnd(x, y, i + 110) * 12), c = fc[i]; p.set(fx, fy, c); p.set(fx - 1, fy, c); p.set(fx + 1, fy, c); p.set(fx, fy - 1, c); p.set(fx, fy + 1, c); p.set(fx, fy, '#ffffff'); }
    }
    return p;
  }
  // ================= map revision: smooth edges, props, buildings, animation =================
  // FRAME is the animation frame being baked (0-2); tiles that animate read it
  let FRAME = 0, CUR_MAP = null;
  const TECH = new Set(['shrine', 'city', 'archive', 'kernel', 'citadel', 'bazaar', 'foundry', 'door']);
  const isDigit = c => c >= '0' && c <= '9';
  // what an object's own tile looks like: path between path tiles, otherwise ground
  function underAt(x, y) {
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (CUR_ROWS[y + b] || '')[x + a]);
    return n.filter(c => c === '=' || c === '_' || isDigit(c || '')).length >= 2 ? '=' : '.';
  }
  // effective tile char (objects read as what is under them; outside the map is wall)
  function chAt(x, y) {
    const r = CUR_ROWS && CUR_ROWS[y]; if (!r || x < 0 || x >= r.length) return '#';
    const c = r[x]; return CUR_MAP && CUR_MAP.objs[c] ? underAt(x, y) : c;
  }
  const doorAt = (x, y) => CUR_MAP && (CUR_MAP.buildings || []).some(b => x === b.x + b.door && y === b.y + b.h - 1);
  // a 16x16 inside-test for a tile that belongs to a set: open sides are inset, outer corners rounded,
  // inner corners notched. jit roughens the open edges (continuous across tiles: keyed by world pixel)
  function blob(x, y, inSet, inset, rad, jit = 0) {
    const n = (dx, dy) => inSet(chAt(x + dx, y + dy), x + dx, y + dy);
    const N = n(0, -1), S = n(0, 1), E = n(1, 0), Wd = n(-1, 0), NE = n(1, -1), NW = n(-1, -1), SE = n(1, 1), SW = n(-1, 1);
    const J = (k, a, b) => jit ? Math.floor(rnd(a, b, k) * (jit + 1)) : 0;
    const corner = (qx, qy, a, b, d) => {
      if (!a && !b) { const c = inset + rad; if (qx + 0.5 < c && qy + 0.5 < c && Math.hypot(c - qx - 0.5, c - qy - 0.5) > rad + 0.2) return false; }
      else if (a && b && !d && inset > 0) { if (Math.hypot(qx + 0.5, qy + 0.5) < inset + 0.6) return false; }
      return true;
    };
    const f = (px, py) => {
      if (px < 0) return Wd && py >= 0 && py <= 15; if (px > 15) return E && py >= 0 && py <= 15;
      if (py < 0) return N; if (py > 15) return S;
      const X = x * 16 + px, Y = y * 16 + py;
      if (!N && py < inset + J(31, X, y * 16)) return false;
      if (!S && 15 - py < inset + J(32, X, y * 16 + 15)) return false;
      if (!Wd && px < inset + J(33, x * 16, Y)) return false;
      if (!E && 15 - px < inset + J(34, x * 16 + 15, Y)) return false;
      return corner(px, py, N, Wd, NW) && corner(15 - px, py, N, E, NE) && corner(px, 15 - py, S, Wd, SW) && corner(15 - px, 15 - py, S, E, SE);
    };
    f.sides = { N, S, E, W: Wd };
    return f;
  }
  // put fill where the mask is inside, base elsewhere; edge = inside pixels touching outside, rim = outside pixels touching inside
  function compose(base, fill, m, edge, rim) {
    const p = new PX(16, 16);
    for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
      const ins = m(px, py), touch = (a, b) => m(px + a, py + b) !== ins;
      const border = touch(1, 0) || touch(-1, 0) || touch(0, 1) || touch(0, -1);
      let c;
      if (ins) c = border && edge ? (typeof edge === 'function' ? edge(px, py) : edge) : fill.get(px, py);
      else c = border && rim ? rim : base.get(px, py);
      p.set(px, py, c);
    }
    return p;
  }
  const LIQUID_EDGE = {
    volcano: ['#ffb03a', '#5a1a10'], wastes: ['#8a84a8', '#7a6448'], shrine: ['#3a3466', '#1a1626'], kernel: ['#3a1030', '#0a0408'],
    peaks: ['#ffffff', '#9aa6b8'], threshold: ['#2a2a6a', '#0a0a1e'], staticsea: ['#c8c8d0', '#2a2a32'], hollow: ['#5a1030', '#0a0206'],
    foundry: ['#ffe08a', '#3a1a10'], door: ['#ffd34d', '#8a82a6'], city: ['#5ef2d6', '#1c1a2a'],
  };
  function liquid(theme, x, y) {
    const T = THEMES[theme], m = blob(x, y, c => c === '~' || c === '_', 2, 4);
    const base = theme === 'city' ? rawTile(theme, '=', x, y) : groundTile(T, theme, x, y);
    const [edge, rim] = LIQUID_EDGE[theme] || [mix(T.water2, '#ffffff', 0.45), mix(T.g, '#000000', 0.28)];
    const f = rawTile(theme, '~', x, y);
    // the bank casts a little shade on the water below it
    if (!['volcano', 'staticsea', 'kernel', 'threshold', 'hollow'].includes(theme)) for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) if (m(px, py) && (!m(px, py - 2) || !m(px, py - 3))) f.set(px, py, dk(f.get(px, py) || T.water, 0.22));
    return compose(base, f, m, edge, rim);
  }
  // natural dirt paths blend into the ground
  function softPath(theme, ch, x, y) {
    const T = THEMES[theme], m = blob(x, y, c => c === '=' || c === '_' || isDigit(c), 2, 4, 1);
    return compose(groundTile(T, theme, x, y), rawTile(theme, ch, x, y), m, dk(T.path, 0.12), mix(T.g, T.path, 0.35));
  }
  // static grass with ragged edges
  function softGrass(theme, x, y) {
    const T = THEMES[theme], m = blob(x, y, c => c === ';', 1, 3, 2);
    const base = groundTile(T, theme, x, y);
    return compose(base, rawTile(theme, ';', x, y), m, T.tall2, mix(base.get(8, 8), '#000000', 0.22));
  }
  // continuous leafy canopy for forest walls (grove); scalloped edges, trunks along open bottoms
  function forest(theme, x, y, opt = {}) {
    const T = THEMES[theme], g = groundTile(T, theme, x, y), p = new PX(16, 16);
    const inF = c => c === '#';
    const n = (dx, dy) => inF(chAt(x + dx, y + dy));
    const N = n(0, -1), S = n(0, 1), E = n(1, 0), Wd = n(-1, 0), NE = n(1, -1), NW = n(-1, -1), SE = n(1, 1), SW = n(-1, 1);
    // scallop: a row of round leaf clumps along an open edge
    const sc = (v, w = 7, r = 3.4) => { const u = ((v % w) + w) % w - (w - 1) / 2; return r - Math.sqrt(Math.max(0, r * r - u * u)); };
    const inside = (px, py) => {
      if (px < 0) return Wd && py >= 0 && py < 16; if (px > 15) return E && py >= 0 && py < 16; if (py < 0) return N; if (py > 15) return S;
      const X = x * 16 + px, Y = y * 16 + py;
      const top = N ? -1 : 0.5 + sc(X), bot = S ? 16 : 10.5 - sc(X + 3), left = Wd ? -1 : 0.5 + sc(Y + 2), right = E ? 16 : 14.5 - sc(Y + 5);
      if (py < top || py > bot || px < left || px > right) return false;
      const oc = (qx, qy, a, b, r) => !(!a && !b && qx < r && qy < r && Math.hypot(r - qx - 0.5, r - qy - 0.5) > r);
      if (!oc(px, py, N, Wd, 6) || !oc(15 - px, py, N, E, 6) || !oc(px, 10 - py, S, Wd, 5) || !oc(15 - px, 10 - py, S, E, 5)) return false;
      const ic = (qx, qy, a, b, d) => !(a && b && !d && Math.hypot(qx + 0.5, qy + 0.5) < 4.5);
      return ic(px, py, N, Wd, NW) && ic(15 - px, py, N, E, NE) && ic(px, 15 - py, S, Wd, SW) && ic(15 - px, 15 - py, S, E, SE);
    };
    const lite = lt(T.tree, 0.24), lite2 = lt(T.tree, 0.42), dark = dk(T.tree, 0.3), deep = dk(T.tree, 0.45), line = dk(T.tree, 0.62);
    for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
      const X = x * 16 + px, Y = y * 16 + py;
      if (!inside(px, py)) {
        let c = g.get(px, py);
        if (!S) { // trunks under the canopy, with a soft shadow on the ground
          const tx = (((X + 2) % 10) + 10) % 10, above = k => inside(px, py - k);
          const under = above(1) || above(2) || above(3) || above(4);
          if (under && tx >= 3 && tx <= 5 && py <= 15) c = tx === 3 ? lt(T.trunk, 0.15) : tx === 4 ? T.trunk : dk(T.trunk, 0.3);
          else if (opt.drip && (tx === 7 || tx === 0) && (above(1) || above(2) || (above(3) && rnd(X, 0, 71) < 0.5)) && !(rnd(X, 0, 72) < 0.3)) c = (py + FRAME) % 5 === 0 && rnd(X, 0, 73) < 0.4 ? opt.glow : opt.drip;
          else if (under || above(5)) c = mix(c, '#000000', above(1) || above(2) ? 0.34 : 0.2);
        }
        p.set(px, py, c); continue;
      }
      // leaf clumps with jittered centres: lit top-left crescent, dark lower-right, deep gaps between
      const cs = 7, cx = Math.floor(X / cs), oy = (cx % 2) * 3, cy = Math.floor((Y + oy) / cs);
      const jx = (rnd(cx, cy, 61) - 0.5) * 2, jy = (rnd(cx, cy, 62) - 0.5) * 2;
      const dx = X - (cx * cs + 3 + jx), dy = Y + oy - (cy * cs + 3 + jy), d = Math.hypot(dx, dy);
      let c = d > 3.9 ? deep : d > 3.1 ? dark : (dx + dy < -2.2 && d < 2.8) ? (d < 1.4 ? lite2 : lite) : (dx + dy > 2 ? dark : T.tree);
      if (opt.snow && dy < -0.6 && d < 3.4 && dx + dy < 1.5) c = dy < -1.8 ? '#ffffff' : opt.snow;
      if (rnd(X, Y, 91) < (opt.glints || 0.005)) c = T.circ;
      const edgeHere = !inside(px + 1, py) || !inside(px - 1, py) || !inside(px, py - 1) || !inside(px, py + 1);
      p.set(px, py, edgeHere ? line : c);
    }
    return p;
  }
  // rocky cliffs (volcano basalt, wastes monitor dunes): a raised top, with a face wherever the ground is below
  const CLIFF = {
    volcano: { top: '#5a4446', top2: '#6a5252', spec: '#7e6262', face: '#2e2022', face2: '#22171a', line: '#120a0c', glow: '#ff7a3c', glow2: '#ffd36a' },
    nullshore: { top: '#bfb59c', top2: '#cdc4ac', spec: '#e2dccb', face: '#8a8070', face2: '#766c5e', line: '#4a4438', glow: '#5ef2d6', glow2: '#9fe8ff' },
    hollow: { top: '#3a1a2c', top2: '#4a2236', spec: '#5a2a42', face: '#24101c', face2: '#1a0a14', line: '#0a0208', glow: '#ff2a5a', glow2: '#ff8fc8' },
    staticsea: { top: '#5a5a66', top2: '#6a6a76', spec: '#8a8a96', face: '#34343e', face2: '#2a2a32', line: '#121218', glow: '#ff4f8b', glow2: '#ffffff' },
    threshold: { top: '#1a1a44', top2: '#22224e', spec: '#ffffff', face: '#0e0e2a', face2: '#0a0a20', line: '#04040e', glow: '#ffd34d', glow2: '#9fe8ff' },
    wastes: { top: '#c9ad86', top2: '#d6bc96', spec: '#a68860', face: '#8a7052', face2: '#74603f', line: '#4a3a2a', glow: '#5ef2d6', glow2: '#ff8fc8' },
  };
  function cliff(theme, x, y) {
    const C = CLIFF[theme], T = THEMES[theme], g = groundTile(T, theme, x, y), p = new PX(16, 16);
    const m = blob(x, y, c => c === '#', 1, 4, 1), S = m.sides.S, FH = 6;
    for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
      const X = x * 16 + px, Y = y * 16 + py;
      if (!m(px, py)) { // shadow at the cliff foot
        p.set(px, py, m(px, py - 1) || m(px, py - 2) ? mix(g.get(px, py), '#000000', 0.3) : g.get(px, py)); continue;
      }
      let faceDepth = 99; if (!S) for (let k = 1; k <= FH; k++) if (!m(px, py + k)) { faceDepth = k; break; }
      const edge = !m(px + 1, py) || !m(px - 1, py) || !m(px, py - 1) || !m(px, py + 1);
      let c;
      if (faceDepth <= FH) {
        c = (X % 5 === 0) ? C.face2 : C.face; if ((Y + (X >> 2)) % 4 === 0) c = C.face2;
        if (faceDepth === FH) c = C.line;
        if ((theme === 'volcano' || theme === 'hollow') && rnd(X >> 2, y, 5) < 0.12 && X % 4 === 1) c = (FRAME === 1 && faceDepth % 2) ? C.glow2 : C.glow;
      } else {
        const n = rnd(X >> 2, Y >> 1, 11);
        c = n < 0.18 ? C.top2 : n > 0.9 ? C.spec : C.top;
        if (theme === 'wastes' && (Y + Math.round(2 * Math.sin(X / 5))) % 6 === 0) c = C.spec; // wind ripples
        if ((theme === 'volcano' || theme === 'hollow' || theme === 'staticsea') && ((X * 7 + Y * 3) % 23 === 0 || (X * 5 - Y * 2) % 29 === 0)) c = C.face; // cracks
        if (theme === 'threshold') c = rnd(X, Y, 12) < 0.012 ? (FRAME === 1 && rnd(X, Y, 13) < 0.5 ? C.glow : C.spec) : (n < 0.2 ? C.top2 : C.top); // starfield
        if (theme === 'staticsea' && rnd(X, Y, 14 + FRAME) < 0.03) c = C.spec; // static snow
      }
      p.set(px, py, edge ? C.line : c);
    }
    if (theme === 'wastes' && rnd(x, y, 21) < 0.22) { // a half-buried monitor on the dune top
      const ox = 3 + Math.floor(rnd(x, y, 22) * 6), oy = 2 + Math.floor(rnd(x, y, 23) * 3), ok = (a, b) => m(a, b) && m(a, b + 7) && m(a + 7, b) && m(a + 7, b + 7);
      if (ok(ox - 1, oy - 1) && ok(ox + 1, oy + 1)) {
        const on = rnd(x, y, 24) < 0.5, scr = on ? (FRAME === 2 ? C.glow2 : C.glow) : '#3a3640';
        p.rect(ox, oy, 7, 5, '#5a5660'); p.rect(ox + 1, oy + 1, 5, 3, scr); p.rect(ox, oy + 5, 7, 1, C.face);
        if (on) for (let i = 0; i < 5; i += 2) p.set(ox + 1 + i, oy + 1 + ((i + FRAME) % 3), lt(scr, 0.5));
      }
    }
    return p;
  }
  // shrine walls: server racks with blinking status lights where they face the hall
  const RACK = {
    shrine: { base: '#1c1a2c', lip: '#3a3458', unit: '#2a2640', top: '#4a4270', slot: '#141220', slot2: '#221e36', dark: '#0d0b1a', leds: ['#5ef2d6', '#b7a6ff', '#ff5fa2'], amber: '#ffd34d', roof: '#262238', grid: '#2e2a44' },
    kernel: { base: '#0e0610', lip: '#3a1030', unit: '#1a0a18', top: '#4a1438', slot: '#060208', slot2: '#140812', dark: '#030104', leds: ['#ff2a5a', '#ff2a5a', '#5ef2d6'], amber: '#ff8fc8', roof: '#140a14', grid: '#1e0e1c' },
    citadel: { base: '#b4c0cc', lip: '#e8eef6', unit: '#d0dae4', top: '#f4f8fc', slot: '#9aa8b8', slot2: '#c0ccd8', dark: '#7a8898', leds: ['#5ef2d6', '#5ef2d6', '#9fe8ff'], amber: '#5ef2d6', roof: '#dce4ec', grid: '#c8d2dc' },
    foundry: { base: '#2a1e1a', lip: '#5a4030', unit: '#3a2a22', top: '#6a4a34', slot: '#1a1210', slot2: '#2a1e18', dark: '#100a08', leds: ['#ffb03a', '#ff7a3c', '#ffe08a'], amber: '#ff7a3c', roof: '#30241e', grid: '#3a2c24' },
    archive: { base: '#2a1e18', lip: '#5a4030', unit: '#3a2a22', top: '#6a4e38', slot: '#1a1210', slot2: '#2a1e18', dark: '#100a08', books: ['#7a3a4a', '#2f6e5a', '#c9a04a', '#3a5a8a', '#8a5a9a', '#5ef2d6'], roof: '#1f3a40', grid: '#27484e' },
  };
  function racks(theme, x, y) {
    const R = RACK[theme] || RACK.shrine;
    const p = new PX(16, 16), sol = c => c === '#' || c === '@';
    const S = sol(chAt(x, y + 1)), N = sol(chAt(x, y - 1)), E = sol(chAt(x + 1, y)), Wd = sol(chAt(x - 1, y));
    if (!S) {
      p.rect(0, 0, 16, 16, R.base); if (!N) p.rect(0, 0, 16, 2, R.lip);
      for (let u = 0; u < 2; u++) {
        const ux = 1 + u * 8; p.rect(ux, 1, 6, 15, R.unit); p.rect(ux, 1, 6, 1, R.top); p.rect(ux, 1, 1, 15, R.lip);
        for (let j = 0; j < 4; j++) {
          const sy = 3 + j * 3, r = rnd(x * 2 + u, y * 4 + j, 9);
          p.rect(ux + 1, sy, 5, 2, R.slot); p.rect(ux + 1, sy, 5, 1, R.slot2);
          const blink = rnd(x * 2 + u, y * 4 + j, 10 + FRAME) < 0.5;
          if (R.books) { for (let k = 0; k < 5; k++) { const bc = R.books[Math.floor(rnd(x * 9 + u * 5 + k, y * 4 + j, 15) * R.books.length)]; p.rect(ux + 1 + k, sy - (rnd(x + k, y + j, 16) < 0.3 ? 0 : 1), 1, 2 + (rnd(x + k, y + j, 16) < 0.3 ? 0 : 1), bc); } }
          else { p.set(ux + 4, sy, blink ? R.leds[r < 0.5 ? 0 : r < 0.8 ? 1 : 2] : R.unit);
          p.set(ux + 2, sy + 1, r < 0.3 && FRAME !== 1 ? R.amber : R.base); }
        }
      }
      p.rect(0, 15, 16, 1, R.dark);
      return p;
    }
    p.rect(0, 0, 16, 16, R.roof);
    for (let j = 0; j < 16; j += 4) p.rect(0, j, 16, 1, R.grid);
    for (let i = 0; i < 16; i += 8) p.rect(i, 0, 1, 16, R.grid);
    if (!N) p.rect(0, 0, 16, 2, R.top); if (!Wd) p.rect(0, 0, 2, 16, R.lip); if (!E) p.rect(14, 0, 2, 16, R.slot);
    const r = rnd(x, y, 3);
    if (r < 0.15) { p.rect(5, 5, 6, 6, R.slot); p.ring(8, 8, 2, R.lip); p.set(8, 8, R.books ? R.top : FRAME === 1 ? (R.leds || [])[1] : R.lip); }
    else if (r < 0.25) { p.rect(2, 7, 12, 2, R.slot); p.set(3 + ((x + FRAME * 3) % 10), 7, R.books ? R.top : R.leds[0]); }
    return p;
  }
  // city blocks: rooftops, with lit facades where the street is below
  function cityBlock(theme, x, y) {
    const p = new PX(16, 16), sol = c => c === '#' || c === '@';
    const S = sol(chAt(x, y + 1)), N = sol(chAt(x, y - 1)), E = sol(chAt(x + 1, y)), Wd = sol(chAt(x - 1, y));
    if (!S) {
      p.rect(0, 0, 16, 16, '#2e2b44'); p.rect(0, 0, 16, 2, '#46425f'); p.rect(0, 15, 16, 1, '#17152a');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const wx = 2 + i * 5, wy = 4 + j * 5, r = rnd(x * 3 + i, y * 2 + j, 7), flick = rnd(x * 3 + i, y * 2 + j, 8) < 0.15 && FRAME === 1;
        const lit = (r < 0.6) !== flick, col = r < 0.3 ? '#ffd34d' : r < 0.45 ? '#5ef2d6' : r < 0.6 ? '#ff8fc8' : '#1a1830';
        p.rect(wx, wy, 3, 3, lit ? col : '#1a1830'); if (lit) p.set(wx, wy, lt(col, 0.5));
      }
      return p;
    }
    p.rect(0, 0, 16, 16, '#24223a');
    for (let j = 3; j < 16; j += 6) p.rect(0, j, 16, 1, '#201e33');
    if (!N) p.rect(0, 0, 16, 2, '#4a4766'); if (!Wd) p.rect(0, 0, 2, 16, '#3e3b58'); if (!E) p.rect(14, 0, 2, 16, '#1a1830');
    const r = rnd(x, y, 3);
    if (r < 0.12) { p.rect(4, 5, 8, 6, '#5a5878'); p.rect(4, 5, 8, 1, '#7a789a'); p.ring(8, 8, 2, '#2a2840'); p.set(8, 8, '#9a98b8'); }
    else if (r < 0.18) { p.rect(7, 3, 1, 9, '#7a789a'); p.rect(5, 4, 5, 1, '#7a789a'); p.set(7, 2, FRAME === 1 ? '#ff5fa2' : '#ff2a5a'); }
    else if (r < 0.23) { p.ell(8, 8, 4, 3, '#3a6a7a'); p.ell(8, 7, 3, 2, '#5a8a9a'); }
    else if (r < 0.3) for (let i = 3; i < 13; i += 3) p.rect(i, 6, 2, 5, '#1a1830');
    return p;
  }
  // small props: * blocker, + fence/railing, ! lamp base (lamp head drawn tall in the overlay pass), " ground detail
  function prop(theme, ch, x, y) {
    const T = THEMES[theme], g = TECH.has(theme) ? rawTile(theme, '.', x, y) : groundTile(T, theme, x, y);
    const p = new PX(16, 16), r = rnd(x, y, 17);
    if (ch === '"') {
      if (theme === 'city') {
        if (r < 0.35) { p.ell(8, 9, 4, 3, '#22202e'); p.ell(8, 9, 3, 2, '#2e2c3c'); p.rect(5, 9, 7, 1, '#22202e'); }
        else if (r < 0.7) p.path([[2, 3], [6, 7], [5, 11], [9, 14]], '#2a2838');
        else { p.ell(9, 10, 4, 2, '#1d4f7a'); p.set(8, 9, '#5ef2d6'); }
      } else {
        for (let i = 0; i < 3; i++) { const fx = 3 + Math.floor(rnd(x, y, i + 3) * 10), fy = 4 + Math.floor(rnd(x, y, i + 6) * 9);
          if (r < 0.4) { p.rect(fx, fy, 2, 1, '#8a8a8a'); p.set(fx, fy - 1, '#b0b0b0'); }
          else if (r < 0.75) { p.set(fx, fy, lt(T.g, 0.35)); p.set(fx - 1, fy + 1, lt(T.g, 0.35)); p.set(fx + 1, fy + 1, lt(T.g, 0.35)); }
          else { p.rect(fx, fy, 1, 2, '#e8e0d0'); p.rect(fx - 1, fy - 1, 3, 1, i ? '#ff5f6b' : '#c8604a'); } }
      }
      for (let i = 0; i < 256; i++) if (!p.p[i]) p.p[i] = g.p[i];
      return p;
    }
    if (ch === '+') {
      const f = c => c === '+';
      const L = f(chAt(x - 1, y)), R = f(chAt(x + 1, y)), U = f(chAt(x, y - 1)), D = f(chAt(x, y + 1));
      const wood = theme === 'city' ? '#6a789a' : '#8a6a4a', woodL = theme === 'city' ? '#9fe8ff' : '#b08a62';
      p.layer(l => {
        if (L || R || (!U && !D)) { l.rect(L ? 0 : 6, 5, (L ? 8 : 2) + (R ? 8 : 2), 2, wood); l.rect(L ? 0 : 6, 10, (L ? 8 : 2) + (R ? 8 : 2), 2, wood); }
        if (U || D) { l.rect(6, U ? 0 : 6, 3, (U ? 8 : 2) + (D ? 8 : 2), wood); }
        l.rect(6, 3, 4, 11, wood);
      });
      p.rect(7, 3, 2, 1, woodL);
      if (theme === 'city') p.set(7, 3, FRAME === 2 ? '#ff5fa2' : '#5ef2d6');
      for (let i = 0; i < 256; i++) if (!p.p[i]) p.p[i] = g.p[i];
      return p;
    }
    if (ch === '!') { // lamp base: the post continues up into the overlay
      p.layer(l => { l.rect(5, 11, 6, 4, theme === 'city' ? '#3a3850' : '#6a4a3a'); l.rect(7, 0, 2, 12, theme === 'city' ? '#4a4866' : '#7a5a44'); });
      p.rect(3, 14, 10, 2, mix(g.get(8, 15), '#000000', 0.3));
      for (let i = 0; i < 256; i++) if (!p.p[i]) p.p[i] = g.p[i];
      return p;
    }
    // '*': bushes and rocks in nature, planters and crates in the city
    p.rect(2, 13, 12, 3, mix(g.get(8, 14), '#000000', 0.28));
    if (theme === 'city') {
      if (r < 0.55) { p.layer(l => { l.rect(2, 8, 12, 7, '#4a4866'); }); p.rect(3, 8, 10, 1, '#6a688a'); p.layer(l => l.ell(8, 6, 6, 4, '#2f8a5a')); p.set(6, 4, '#5ad68a'); p.set(10, 6, '#ff8fc8'); }
      else if (r < 0.8) { p.layer(l => l.rect(2, 4, 12, 11, '#7a5a3a')); p.rect(2, 9, 12, 1, '#5a3a22'); p.path([[3, 5], [13, 14]], '#5a3a22'); }
      else { p.layer(l => l.rect(4, 3, 8, 12, '#3a6a5a')); p.rect(4, 3, 8, 2, '#5a8a7a'); p.rect(6, 7, 4, 1, '#ffd34d'); }
    } else if (r < 0.55 && ['grove', 'marsh', 'woods', 'home', 'fields'].includes(theme)) {
      p.layer(l => { l.ell(8, 9, 7, 5.5, dk(T.tree, -0.05)); l.ell(5, 7, 3.5, 3, T.tree); l.ell(11, 7, 3.5, 3, T.tree); });
      p.set(5, 6, lt(T.tree, 0.3)); p.set(10, 6, lt(T.tree, 0.3));
      if (rnd(x, y, 18) < 0.5) { p.set(6, 10, '#ff5f6b'); p.set(10, 9, '#ff5f6b'); p.set(8, 11, '#ff5f6b'); } else p.set(8, 8, T.circ);
    } else {
      const rc = mix(T.g, '#7a7a8a', 0.6);
      p.layer(l => l.poly([[1, 14], [2, 7], [6, 3], [11, 4], [15, 9], [14, 14]], rc));
      p.path([[4, 7], [7, 5], [10, 6]], lt(rc, 0.3)); if (r > 0.85) p.set(9, 9, T.circ);
    }
    p.outline();
    for (let i = 0; i < 256; i++) if (!p.p[i]) p.p[i] = g.p[i];
    return p;
  }
  // bridges over water: planks across the direction of travel
  function bridge(theme, x, y) {
    const T = THEMES[theme], w = c => c === '~' || c === '_' || c === 'w';
    const across = w(chAt(x - 1, y)) && w(chAt(x + 1, y)) ? 'v' : 'h'; // v: walk north-south
    const wk = [chAt(x - 1, y), chAt(x + 1, y), chAt(x, y - 1), chAt(x, y + 1)].includes('w') ? 'w' : '~';
    const p = rawTile(theme, wk, x, y), metal = TECH.has(theme);
    const plank = metal ? '#5a5878' : '#a07a52', seam = metal ? '#3a3850' : '#6a4a32', rail = metal ? '#9fe8ff' : '#7a5236';
    if (across === 'v') {
      p.rect(2, 0, 12, 16, plank); for (let j = 0; j < 16; j += 4) p.rect(2, j, 12, 1, seam);
      p.rect(1, 0, 2, 16, rail); p.rect(13, 0, 2, 16, rail); if (y % 2 === 0) { p.rect(1, 7, 2, 3, dk(rail, 0.3)); p.rect(13, 7, 2, 3, dk(rail, 0.3)); }
    } else {
      p.rect(0, 2, 16, 12, plank); for (let i = 0; i < 16; i += 4) p.rect(i, 2, 1, 12, seam);
      p.rect(0, 1, 16, 2, rail); p.rect(0, 13, 16, 2, rail);
    }
    return p;
  }
  // ---------- buildings: drawn over their footprint ('@' tiles; the door is a warp digit or '@') ----------
  const BSTYLE = {
    house:  { roof: '#c8604a', roof2: '#a84a3a', wall: '#e8dcc0', wall2: '#c8b89a', trim: '#6b4a3a', win: '#9fe8ff', door: '#7a5236' },
    center: { roof: '#ff5fa2', roof2: '#d84a88', wall: '#eef2f8', wall2: '#c8d2e0', trim: '#5ef2d6', win: '#9fe8ff', door: '#2a3a4a', icon: 'cross' },
    mart:   { roof: '#3a8ad8', roof2: '#2a6ab0', wall: '#eef2f8', wall2: '#c8d2e0', trim: '#ffd34d', win: '#9fe8ff', door: '#2a3a4a', icon: 'bag' },
    arena:  { roof: '#6a4ab8', roof2: '#52389a', wall: '#d8d0e8', wall2: '#b0a8c8', trim: '#ffd34d', win: '#ffd34d', door: '#2a1e3a', icon: 'star' },
    lift:   { roof: '#4a6a8a', roof2: '#3a5470', wall: '#c9d3dc', wall2: '#9aa6b8', trim: '#6fb7ff', win: '#9fe8ff', door: '#1a2a3a', icon: 'cloud' },
    block:  { roof: '#3a3654', roof2: '#2e2a46', wall: '#4a4666', wall2: '#3a3654', trim: '#ff5fa2', win: '#ffd34d', door: '#1a1830' },
    block2: { roof: '#2e4a5a', roof2: '#243c4a', wall: '#3a5666', wall2: '#2e4654', trim: '#5ef2d6', win: '#5ef2d6', door: '#1a1830' },
  };
  function buildingArt(b) {
    const s = Object.assign({}, BSTYLE[b.style] || BSTYLE.house, b.color ? { roof: b.color, roof2: dk(b.color, 0.18) } : {}, b.wallColor ? { wall: b.wallColor, wall2: dk(b.wallColor, 0.15) } : {}), Wp = b.w * 16, Hp = b.h * 16, p = new PX(Wp, Hp);
    const roofH = b.roof != null ? b.roof * 16 : Math.max(16, Math.round(b.h * 0.45) * 16), dx = b.door != null ? b.door * 16 : -99;
    // walls
    p.rect(1, roofH - 2, Wp - 2, Hp - roofH + 2, s.wall); p.rect(1, Hp - 4, Wp - 2, 4, s.wall2); p.rect(1, roofH - 2, Wp - 2, 2, dk(s.wall, 0.25));
    for (let i = 8; i < Wp; i += 16) if (Math.abs(i - (dx + 8)) > 10 && Hp - roofH >= 20) {
      const lit = b.style.startsWith('block') ? rnd(b.x * 16 + i, b.y, FRAME === 1 ? 4 : 3) < 0.7 : true, wy = roofH + 3;
      p.rect(i - 4, wy, 8, 7, s.trim); p.rect(i - 3, wy + 1, 6, 5, lit ? s.win : '#1a1830'); p.rect(i - 3, wy + 1, 2, 2, lit ? lt(s.win, 0.5) : '#2a2840');
      if (Hp - roofH >= 36) { p.rect(i - 4, wy + 13, 8, 7, s.trim); p.rect(i - 3, wy + 14, 6, 5, lit ? s.win : '#1a1830'); }
    }
    // door
    if (dx >= 0) {
      const open = !!b.open;
      p.rect(dx + 2, Hp - 15, 12, 15, s.trim); p.rect(dx + 3, Hp - 14, 10, 14, open ? '#0e0c18' : s.door);
      if (open) { p.rect(dx + 3, Hp - 14, 10, 2, '#2a2840'); if (b.style !== 'house') { p.rect(dx + 3, Hp - 14, 1, 14, '#9fe8ff'); p.rect(dx + 12, Hp - 14, 1, 14, '#9fe8ff'); } }
      else p.set(dx + 11, Hp - 7, '#ffd34d');
    }
    // roof
    if (b.style === 'house') {
      for (let j = 0; j < roofH; j++) { const inset = Math.max(0, Math.round((roofH - j) * 0.25) - 1); p.rect(inset, j, Wp - inset * 2, 1, j % 4 === 3 ? s.roof2 : s.roof); }
      p.rect(0, roofH - 3, Wp, 3, dk(s.roof, 0.35));
      p.rect(Wp - 14, 0, 6, 10, '#8a6a5a'); p.rect(Wp - 15, 0, 8, 2, '#6a4a3a');
    } else {
      p.rect(0, 2, Wp, roofH - 2, s.roof); for (let j = 6; j < roofH - 3; j += 5) p.rect(2, j, Wp - 4, 1, s.roof2);
      p.rect(0, 2, Wp, 2, lt(s.roof, 0.3)); p.rect(0, roofH - 4, Wp, 4, dk(s.roof, 0.35)); p.rect(0, roofH - 4, Wp, 1, s.trim);
      if (b.style === 'block' || b.style === 'block2') { for (let i = 6; i < Wp - 8; i += 22) { p.rect(i, 6, 8, 6, '#5a5878'); p.rect(i, 6, 8, 1, '#7a789a'); } }
    }
    // sign over the door
    if (s.icon && dx >= 0) {
      const cx = dx + 8, cy = roofH - 9; p.rect(cx - 7, cy - 6, 14, 12, '#ffffff'); p.rect(cx - 6, cy - 5, 12, 10, s.roof2);
      const c = FRAME === 1 ? lt(s.trim, 0.4) : '#ffffff';
      if (s.icon === 'cross') { p.rect(cx - 1, cy - 4, 3, 9, c); p.rect(cx - 4, cy - 1, 9, 3, c); }
      if (s.icon === 'bag') { p.rect(cx - 3, cy - 1, 7, 5, c); p.ring(cx, cy - 2, 2, c); }
      if (s.icon === 'star') p.poly([[cx, cy - 4], [cx + 1, cy - 1], [cx + 4, cy - 1], [cx + 2, cy + 1], [cx + 3, cy + 4], [cx, cy + 2], [cx - 3, cy + 4], [cx - 2, cy + 1], [cx - 4, cy - 1], [cx - 1, cy - 1]], c);
      if (s.icon === 'cloud') { p.rect(cx - 4, cy, 9, 3, c); p.rect(cx - 2, cy - 2, 5, 2, c); }
    }
    if (b.style === 'arena') { for (let i = 10; i < Wp - 8; i += 24) if (Math.abs(i + 2 - (dx + 8)) > 12) { p.rect(i, roofH, 5, Hp - roofH - 2, '#f4f0fa'); p.rect(i, roofH, 5, 2, s.trim); } }
    if (b.style === 'lift') { p.rect(Wp / 2 - 1, 0, 2, roofH, '#2a2840'); p.rect(Wp / 2 - 4, 0, 8, 4, '#6fb7ff'); }
    return p.outline();
  }
  // tall things drawn after all tiles: lamp heads, then buildings
  function overlays(ctx, M) {
    M.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '!' || M.theme === 'home' || THEMES[M.theme].room) return;
      const city = M.theme === 'city' || TECH.has(M.theme), q = new PX(16, 16), glow = FRAME === 1 ? 0.25 : FRAME === 2 ? 0.1 : 0;
      const bulb = city ? (rnd(x, y, 2) < 0.5 ? '#ff5fa2' : '#5ef2d6') : '#9fe8ff';
      q.layer(l => { l.rect(7, 6, 2, 10, city ? '#4a4866' : '#7a5a44'); l.rect(4, 3, 8, 4, city ? '#3a3850' : '#5a4030'); });
      q.rect(5, 6, 6, 2, lt(bulb, glow)); q.set(6, 6, '#ffffff');
      blit(ctx.img, q.outline(), x * 16, (y - 1) * 16);
    }));
    for (const b of M.buildings || []) blit(ctx.img, buildingArt(b), b.x * 16, b.y * 16);
  }
  function tile(theme, ch, x, y) {
    const T = THEMES[theme];
    if (theme === 'home' || T.room) return rawTile(theme, ch, x, y);
    if (ch === '@') return groundTile(T, theme, x, y);
    if (ch === '~' && theme !== 'archive') return liquid(theme, x, y);
    if (ch === '_') return bridge(theme, x, y);
    if (ch === ';') return softGrass(theme, x, y);
    if ((ch === '=' || (isDigit(ch) && !WARP_LOOK[ch])) && !TECH.has(theme)) return softPath(theme, ch, x, y);
    if (ch === '#' && theme === 'grove') return forest(theme, x, y);
    if (ch === '#' && theme === 'marsh') return forest(theme, x, y, { drip: '#3e6a4e', glow: '#ff5fa2', glints: 0.012 });
    if (ch === '#' && theme === 'peaks') return forest(theme, x, y, { snow: '#e6eef8', glints: 0 });
    if (ch === '#' && CLIFF[theme]) return cliff(theme, x, y);
    if (ch === '#' && RACK[theme]) return racks(theme, x, y);
    if (ch === '#' && theme === 'woods') return forest(theme, x, y, { drip: '#3a2a4a', glow: '#ff4f8b', glints: 0.02 });
    if (ch === '#' && theme === 'fields') return forest(theme, x, y, { glints: 0 });
    if (ch === '#' && theme === 'city') return cityBlock(theme, x, y);
    if ('*+!"'.includes(ch)) return prop(theme, ch, x, y);
    return rawTile(theme, ch, x, y);
  }
  let WARP_LOOK = {};
  const RGB = new Map();
  const rgbOf = c => { let v = RGB.get(c); if (!v) { const h = c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c; v = rgb(h); RGB.set(c, v); } return v; };
  function blit(img, p, ox, oy) {
    const d = img.data, W = img.width, H = img.height;
    for (let j = 0; j < p.h; j++) { const y = oy + j; if (y < 0 || y >= H) continue;
      for (let i = 0; i < p.w; i++) { const v = p.p[j * p.w + i], x = ox + i; if (!v || x < 0 || x >= W) continue;
        const [r, g, b] = rgbOf(v), k = (y * W + x) * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255; } }
  }
  function mapCanvas(id, frame = 0) {
    const M = MAPS[id], W = M.rows[0].length, H = M.rows.length;
    WARP_LOOK = {}; for (const [k, w] of Object.entries(M.warps || {})) WARP_LOOK[k] = w.look;
    const cv = document.createElement('canvas'); cv.width = W * 16; cv.height = H * 16;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(W * 16, H * 16);
    CUR_ROWS = M.rows; CUR_MAP = M; FRAME = frame;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = M.rows[y][x], d = M.objs[ch]; blit(img, tile(M.theme, d ? underAt(x, y) : ch, x, y), x * 16, y * 16); }
    overlays({ drawTo: null, img }, M);
    ctx.putImageData(img, 0, 0);
    FRAME = 0; CUR_MAP = null;
    return cv;
  }
  // animation frames 1 and 2 of a map, made the first time the map is entered
  function mapFrames(scene, id) {
    const keys = ['map_' + id];
    for (const f of [1, 2]) { const k = `map_${id}_f${f}`; if (!scene.textures.exists(k)) scene.textures.addCanvas(k, mapCanvas(id, f)); keys.push(k); }
    return keys;
  }

  function creature(id) { const p = new PX(32, 32); CREATURES[id](p); return p; }

  // ---------- Phase 6: Glitched variants and Splices, drawn on demand ----------
  const toHsl = c => { let [r, g, b] = rgb(c).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l]; };
  const fromHsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return hex(f(0) * 255, f(8) * 255, f(4) * 255); };
  const idHash = id => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  // a Glitched variant: hues rotated, with a scanline shimmer and a few stray pixels
  // side-quest variant: every coloured pixel takes the variant's hue, with a little sparkle
  function variantOf(p, V) {
    const q = new PX(p.w, p.h);
    q.p = p.p.map(c => {
      if (!c) return c;
      const [, sa, l] = toHsl(c); if (sa < 0.08 && (l < 0.15 || l > 0.9)) return c;
      return fromHsl(V.hue, Math.min(1, sa * 0.9 + 0.2), Math.min(0.85, l * 1.05 + 0.04));
    });
    [[3, 4], [27, 6], [5, 24], [28, 27]].forEach(([x, y]) => { q.set(x, y, '#ffffff'); q.set(x + 1, y, '#fff4b0'); });
    return q;
  }
  function glitchedOf(p, id) {
    const rot = 0.3 + (idHash(id) % 40) / 100, q = new PX(p.w, p.h);
    q.p = p.p.map((c, i) => {
      if (!c) return c;
      const [h, sa, l] = toHsl(c); if (sa < 0.08 && (l < 0.15 || l > 0.9)) return c;
      let n = fromHsl((h + rot) % 1, Math.min(1, sa * 1.15 + 0.05), l);
      if (Math.floor(i / p.w) % 6 === 0) n = mix(n, '#ffffff', 0.18);
      return n;
    });
    q.glitch(12, 12, 1); q.glitch(21, 21, -1);
    const R = idHash(id + 'g');
    for (let k = 0; k < 5; k++) { const x = (R >> (k * 3)) % p.w, y = (R >> (k * 2 + 1)) % p.h; if (q.get(x, y)) q.set(x, y, k % 2 ? '#5ef2d6' : '#ff5fa2'); }
    return q;
  }
  // ranked palette of a sprite (ignoring near-black outline colours)
  function palette(p) { const cnt = {}; p.p.forEach(c => { if (c && lum(c) > 40) cnt[c] = (cnt[c] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); }
  // a Splice: the body of a, recoloured with b's palette, with b's crest grafted on and a code seam
  function spliceArt(a, b) {
    const A = creature(a), B = creature(b), pa = palette(A), pb = palette(B), map = {};
    pa.forEach((c, i) => { const t = pb[i % Math.max(1, Math.min(pb.length, 4))] || c, [h, s] = toHsl(t), [, s0, l] = toHsl(c); map[c] = fromHsl(h, Math.max(s, s0 * 0.5), l); });
    const p = new PX(32, 32); p.p = A.p.map(c => c ? (map[c] || c) : null);
    // top of b that sticks out past a's silhouette: ears, horns, crests, wings
    let top = 32; for (let y = 0; y < 32 && top === 32; y++) for (let x = 0; x < 32; x++) if (A.get(x, y)) { top = y; break; }
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const c = B.get(x, y); if (!c || p.get(x, y)) continue;
      const near = [[0, 1], [0, 2], [0, 3], [1, 0], [-1, 0], [1, 1], [-1, 1]].some(([dx, dy]) => A.get(x + dx, y + dy));
      if (y < 18 && (near || y < top + 2)) p.set(x, y, c);
    }
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (p.get(x, y) && !p.get(x, y + 1) && !p.get(x, y - 1) && !p.get(x - 1, y) && !p.get(x + 1, y)) p.set(x, y, null);
    p.glitch(15, 15, 1); p.glitch(16, 16, -1);
    for (let x = 0; x < 32; x++) if (p.get(x, 16) && x % 3 === 0) p.set(x, 16, '#5ef2d6');
    p.outline();
    return p;
  }
  function baseArt(id) { if (id.startsWith('x_')) { const [, a, b] = id.split('_'); return spliceArt(a, b); } return creature(id); }
  function downsample(src) {
    const p = new PX(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const cs = [src.get(2 * x, 2 * y), src.get(2 * x + 1, 2 * y), src.get(2 * x, 2 * y + 1), src.get(2 * x + 1, 2 * y + 1)].filter(Boolean);
      if (cs.length < 2) continue;
      const bright = cs.filter(c => lum(c) > 45), pool = bright.length ? bright : cs, cnt = {};
      pool.forEach(c => { cnt[c] = (cnt[c] || 0) + 1; });
      p.set(x, y, Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || lum(b) - lum(a))[0]);
    }
    return p.outline();
  }
  // texture key for creature c (big sprite, or 'm' for the 16px overworld mini), created on first use
  function tex(c, kind = '') {
    const id = c.id, g = c.gl ? 'g' : '', v = c.var && typeof VARIANTS !== 'undefined' && VARIANTS[c.var] ? c.var : '';
    if (c.echo && !kind) return 'cre_' + id;
    const key = `cr${g}${v}${kind}_${id}`, T = game.textures;
    if (T.exists(key)) return key;
    let p = baseArt(id); if (g) p = glitchedOf(p, id); if (v) p = variantOf(p, VARIANTS[v]);
    if (kind === 'm') p = downsample(p);
    T.addCanvas(key, p.canvas());
    if (!kind && !T.exists('crs_' + id)) T.addCanvas('crs_' + id, p.silhouette('#2c2442').canvas());
    return key;
  }

  function build(scene) {
    const add = (k, cv) => { if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, cv); };
    for (const s of SPECIES) {
      const p = creature(s.id);
      add('cr_' + s.id, p.canvas());
      add('crs_' + s.id, p.silhouette('#2c2442').canvas());
      add('cre_' + s.id, echoOf(s.id).canvas());
      add('crm_' + s.id, mini(s.id).canvas());
    }
    const bang = new PX(8, 10); bang.rect(3, 0, 2, 6, '#ffd34d'); bang.rect(3, 8, 2, 2, '#ffd34d'); bang.outline(); add('bang', bang.canvas());
    for (const [k, o] of Object.entries(LOOKS)) for (const d of ['down', 'up', 'left', 'right']) for (const f of [0, 1]) add(`p_${k}_${d}_${f}`, person(o, d, f).canvas());
    add('heal', terminal('#5ef2d6', p => { p.rect(7, 3, 2, 4, '#ff5fa2'); p.rect(6, 4, 4, 2, '#ff5fa2'); }).canvas());
    add('cloud', terminal('#b7a6ff', p => { p.rect(6, 4, 5, 2, '#ffffff'); p.rect(7, 3, 2, 1, '#ffffff'); p.rect(5, 5, 7, 1, '#ffffff'); }).canvas());
    add('core', core().canvas());
    for (const k of ['bed', 'splicer', 'gift', 'trophies', 'house', 'pylon', 'vault', 'sign', 'sign_holo', 'holo']) add(k, furniture(k).canvas());
    add('cache', cache().canvas());
    for (const k of ['glyph', 'terminal', 'brazier', 'seed']) { add('spot_' + k, spot(k, false).canvas()); add('spot_' + k + '_on', spot(k, true).canvas()); }
    for (const k of ['heart', 'note', 'bang', 'dots', 'zz', 'q']) add('emo_' + k, emote(k).canvas());
    for (const th of Object.keys(THEMES)) add('ground_' + th, groundTile(THEMES[th], th, 3, 7).canvas());
    const px = new PX(2, 2); px.rect(0, 0, 2, 2, '#ffffff'); add('px', px.canvas());
    for (const id of Object.keys(MAPS)) add('map_' + id, mapCanvas(id));
  }

  return { PX, build, buildPlayer, mapFrames, mapCanvas, mini, spot, emote, creature, tex, spliceArt, glitchedOf, mix, dk, lt, THEMES, LOOKS, person };
})();
