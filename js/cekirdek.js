'use strict';
// Çekirdek yardımcılar: rastgelelik, gürültü, matris işlemleri, kayıt.
const BB = window.BB = window.BB || {};

BB.hash = function (s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

BB.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

BB.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
BB.lerp = (a, b, t) => a + (b - a) * t;
BB.smooth = (e0, e1, x) => { const t = BB.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
BB.acıFark = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// Yerel kayıt (tarayıcı izin vermezse sessizce bellekte kalır)
BB.depo = {
  _m: {},
  al(k, v) { try { const x = localStorage.getItem('bbt_' + k); return x == null ? v : JSON.parse(x); } catch (e) { return k in this._m ? this._m[k] : v; } },
  koy(k, v) { try { localStorage.setItem('bbt_' + k, JSON.stringify(v)); } catch (e) { this._m[k] = v; } }
};

// Değer gürültüsü (2B / 3B) ve fBm
BB.Gurultu = class {
  constructor(seed) {
    const r = BB.rng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint16Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
    this.v = new Float32Array(256);
    for (let i = 0; i < 256; i++) this.v[i] = r();
  }
  h2(x, y) { return this.v[this.p[this.p[x & 255] + (y & 255)]]; }
  n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = this.h2(xi, yi), b = this.h2(xi + 1, yi), c = this.h2(xi, yi + 1), d = this.h2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  f2(x, y, o) {
    let s = 0, a = 1, t = 0, f = 1;
    for (let i = 0; i < o; i++) { s += this.n2(x * f, y * f) * a; t += a; a *= 0.5; f *= 2.03; }
    return s / t;
  }
};

// 4x4 matris (sütun öncelikli, WebGL uyumlu)
const _tmp = new Float32Array(16);
BB.M = {
  yeni() { return BB.M.birim(new Float32Array(16)); },
  birim(o) { o.fill(0); o[0] = o[5] = o[10] = o[15] = 1; return o; },
  perspektif(o, fy, as, n, f) {
    const t = 1 / Math.tan(fy / 2); o.fill(0);
    o[0] = t / as; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  },
  bakis(o, ex, ey, ez, fx, fy, fz) {
    const zx = -fx, zy = -fy, zz = -fz;
    let xx = zz, xz = -zx; const l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const xy = 0;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
    return o;
  },
  carp(o, a, b) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      _tmp[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
    }
    o.set(_tmp); return o;
  },
  tasi(o, x, y, z) {
    for (let r = 0; r < 4; r++) o[12 + r] += o[r] * x + o[4 + r] * y + o[8 + r] * z;
    return o;
  },
  donY(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 4; r++) { const c0 = o[r], c2 = o[8 + r]; o[r] = c * c0 - s * c2; o[8 + r] = s * c0 + c * c2; }
    return o;
  },
  donX(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 4; r++) { const c1 = o[4 + r], c2 = o[8 + r]; o[4 + r] = c * c1 + s * c2; o[8 + r] = -s * c1 + c * c2; }
    return o;
  },
  donZ(o, a) {
    const c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 4; r++) { const c0 = o[r], c1 = o[4 + r]; o[r] = c * c0 + s * c1; o[4 + r] = -s * c0 + c * c1; }
    return o;
  },
  olcekle(o, x, y, z) {
    for (let r = 0; r < 4; r++) { o[r] *= x; o[4 + r] *= y; o[8 + r] *= z; }
    return o;
  }
};

// Görüş konisi (frustum) testi
BB.Koni = class {
  constructor() { this.p = new Float32Array(24); }
  guncelle(m) {
    const p = this.p;
    const set = (i, a, b, c, d) => { const l = Math.hypot(a, b, c); p[i] = a / l; p[i + 1] = b / l; p[i + 2] = c / l; p[i + 3] = d / l; };
    set(0, m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]);
    set(4, m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]);
    set(8, m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]);
    set(12, m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]);
    set(16, m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]);
    set(20, m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]);
  }
  kutu(x0, y0, z0, x1, y1, z1) {
    const p = this.p;
    for (let i = 0; i < 24; i += 4) {
      const a = p[i], b = p[i + 1], c = p[i + 2], d = p[i + 3];
      if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + d < 0) return false;
    }
    return true;
  }
};

// Işın – kutu kesişimi (slab yöntemi). Mesafe döner, yoksa -1.
BB.isinKutu = function (ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tmin = 0, tmax = 1e9;
  const ek = [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]];
  for (const [o, d, a, b] of ek) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return -1; continue; }
    let t1 = (a - o) / d, t2 = (b - o) / d;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmin;
};
