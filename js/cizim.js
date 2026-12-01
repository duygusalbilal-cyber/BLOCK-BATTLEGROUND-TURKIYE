'use strict';
// WebGL çizim katmanı: dünya parçaları, varlıklar (kutu modeller), parçacıklar.
(function () {
  const R = BB.R = {};

  const VS_D = `
attribute vec3 aPos; attribute vec2 aUV; attribute float aShade;
uniform mat4 uVP; uniform vec3 uEye; uniform float uTime;
varying vec2 vUV; varying float vShade; varying float vDist;
void main(){
  vUV=aUV; vShade=aShade;
  vec3 p=aPos;
  vDist=distance(p,uEye);
  gl_Position=uVP*vec4(p,1.0);
}`;
  const FS_D = `
precision mediump float;
uniform sampler2D uTex; uniform vec3 uFog; uniform float uFogNear,uFogFar,uLight,uAlpha;
varying vec2 vUV; varying float vShade; varying float vDist;
void main(){
  vec4 c=texture2D(uTex,vUV);
  if(c.a<0.1) discard;
  float f=clamp((vDist-uFogNear)/(uFogFar-uFogNear),0.0,1.0);
  vec3 col=c.rgb*vShade*uLight;
  gl_FragColor=vec4(mix(col,uFog,f), c.a*uAlpha);
}`;
  const VS_V = `
attribute vec3 aPos; attribute vec3 aNorm;
uniform mat4 uVP,uModel; uniform vec3 uEye;
varying vec3 vN; varying float vDist;
void main(){
  vec4 w=uModel*vec4(aPos,1.0);
  vN=(uModel*vec4(aNorm,0.0)).xyz;
  vDist=distance(w.xyz,uEye);
  gl_Position=uVP*w;
}`;
  const FS_V = `
precision mediump float;
uniform vec4 uColor; uniform vec3 uFog; uniform float uFogNear,uFogFar,uLight,uUnlit;
varying vec3 vN; varying float vDist;
void main(){
  float l=0.55+0.45*max(dot(normalize(vN),normalize(vec3(0.4,0.8,0.3))),0.0);
  l=mix(l*uLight,1.0,uUnlit);
  float f=clamp((vDist-uFogNear)/(uFogFar-uFogNear),0.0,1.0)*(1.0-uUnlit);
  gl_FragColor=vec4(mix(uColor.rgb*l,uFog,f),uColor.a);
}`;
  const VS_P = `
attribute vec3 aPos; attribute vec4 aCol; attribute float aSize;
uniform mat4 uVP; uniform float uScale;
varying vec4 vC;
void main(){
  vec4 p=uVP*vec4(aPos,1.0);
  gl_Position=p;
  gl_PointSize=clamp(aSize*uScale/max(p.w,0.1),1.0,64.0);
  vC=aCol;
}`;
  const FS_P = `
precision mediump float;
varying vec4 vC;
void main(){
  vec2 d=gl_PointCoord-0.5;
  if(dot(d,d)>0.25) discard;
  gl_FragColor=vC;
}`;

  const VS_G = `
attribute vec2 aPos; varying float vY;
uniform float uPitch, uTan;
void main(){ vY = sin(uPitch) + aPos.y * uTan * cos(uPitch); gl_Position = vec4(aPos, 0.999, 1.0); }`;
  const FS_G = `
precision mediump float; varying float vY;
uniform vec3 uUfuk, uTepe;
void main(){ float t = smoothstep(-0.05, 0.55, vY); gl_FragColor = vec4(mix(uUfuk, uTepe, t), 1.0); }`;
  function kureMesh(dil, kat) {
    const v = [];
    const P = (i, j) => { const t = j / kat * Math.PI, f = i / dil * Math.PI * 2; return [Math.sin(t) * Math.cos(f) * 0.5, Math.cos(t) * 0.5, Math.sin(t) * Math.sin(f) * 0.5]; };
    for (let j = 0; j < kat; j++) for (let i = 0; i < dil; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      for (const q of [a, c, b, a, d, c]) v.push(q[0], q[1], q[2], q[0] * 2, q[1] * 2, q[2] * 2);
    }
    return new Float32Array(v);
  }
  function kapaliSilindir(n) {
    const v = [];
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      const x0 = Math.cos(a0) * 0.5, z0 = Math.sin(a0) * 0.5, x1 = Math.cos(a1) * 0.5, z1 = Math.sin(a1) * 0.5;
      const nx = Math.cos((a0 + a1) / 2), nz = Math.sin((a0 + a1) / 2);
      for (const q of [[x1, -0.5, z1], [x0, -0.5, z0], [x0, 0.5, z0], [x1, -0.5, z1], [x0, 0.5, z0], [x1, 0.5, z1]]) v.push(q[0], q[1], q[2], nx, 0, nz);
      for (const q of [[0, 0.5, 0], [x1, 0.5, z1], [x0, 0.5, z0]]) v.push(q[0], q[1], q[2], 0, 1, 0);
      for (const q of [[0, -0.5, 0], [x0, -0.5, z0], [x1, -0.5, z1]]) v.push(q[0], q[1], q[2], 0, -1, 0);
    }
    return new Float32Array(v);
  }
  // Kama (üçgen prizma): kesit y-z düzleminde (alt-ön, alt-arka, üst-arka), x boyunca uzar
  function kamaMesh() {
    const v = [], A = [-0.5, -0.5], Bq = [-0.5, 0.5], C = [0.5, 0.5]; // [y, z]
    const tri = (p, q, r, n) => { for (const t of [p, q, r]) v.push(t[0], t[1], t[2], n[0], n[1], n[2]); };
    const P = (yz, x) => [x, yz[0], yz[1]];
    tri(P(A, 0.5), P(C, 0.5), P(Bq, 0.5), [1, 0, 0]); tri(P(A, -0.5), P(Bq, -0.5), P(C, -0.5), [-1, 0, 0]);
    const q = (a, b, c, d, n) => { tri(a, b, c, n); tri(a, c, d, n); };
    q(P(A, -0.5), P(A, 0.5), P(Bq, 0.5), P(Bq, -0.5), [0, -1, 0]);
    q(P(Bq, -0.5), P(Bq, 0.5), P(C, 0.5), P(C, -0.5), [0, 0, 1]);
    const l = Math.SQRT1_2; q(P(A, 0.5), P(A, -0.5), P(C, -0.5), P(C, 0.5), [0, l, -l]);
    return new Float32Array(v);
  }
  function derle(gl, tur, kaynak) {
    const s = gl.createShader(tur);
    gl.shaderSource(s, kaynak); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Gölgelendirici hatası: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, derle(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, derle(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program hatası: ' + gl.getProgramInfoLog(p));
    const o = { p, a: {}, u: {} };
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; o.a[n] = gl.getAttribLocation(p, n); }
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; o.u[n] = gl.getUniformLocation(p, n); }
    return o;
  }

  function kupMesh() {
    // birim küp (-0.5..0.5) konum + normal
    const F = [
      [[1, 0, 0], [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]]],
      [[-1, 0, 0], [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]]],
      [[0, 1, 0], [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]]],
      [[0, -1, 0], [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]]],
      [[0, 0, 1], [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]]],
      [[0, 0, -1], [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]]
    ];
    const v = [];
    for (const [n, c] of F) for (const i of [0, 1, 2, 0, 2, 3]) v.push(...c[i], ...n);
    return new Float32Array(v);
  }
  function silindirMesh(seg) {
    const v = [];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
      const q = [[x0, 0, z0], [x1, 0, z1], [x1, 1, z1], [x0, 1, z0]];
      for (const k of [0, 1, 2, 0, 2, 3]) v.push(...q[k], -q[k][0], 0, -q[k][2]);
    }
    return new Float32Array(v);
  }

  R.init = function (canvas) {
    const ayar = { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false };
    const gl = canvas.getContext('webgl', ayar) || canvas.getContext('experimental-webgl', ayar);
    if (!gl) throw new Error('Bu cihaz veya tarayıcı WebGL desteklemiyor.');
    R.gl = gl;
    R.pD = program(gl, VS_D, FS_D);
    R.pV = program(gl, VS_V, FS_V);
    R.pP = program(gl, VS_P, FS_P);
    R.pG = program(gl, VS_G, FS_G);
    R.gBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.gBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    R.sekiller = {};
    for (const [ad, veri] of [['kure', kureMesh(12, 8)], ['silindir', kapaliSilindir(12)], ['kama', kamaMesh()]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW); R.sekiller[ad] = { b, n: veri.length / 6 }; }
    const atlas = BB.atlasOlustur();
    R.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, R.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R.kup = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.kup); gl.bufferData(gl.ARRAY_BUFFER, kupMesh(), gl.STATIC_DRAW);
    const sil = silindirMesh(48);
    R.silSay = sil.length / 6;
    R.sil = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.sil); gl.bufferData(gl.ARRAY_BUFFER, sil, gl.STATIC_DRAW);
    R.pBuf = gl.createBuffer();
    R.pDizi = new Float32Array(8 * 4000);
    R.model = BB.M.yeni();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    R.gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    return gl;
  };

  // Parça (chunk) tamponlarını yükle
  R.parcaYukle = function (p, opak, saydam) {
    const gl = R.gl;
    if (!p.vbO) { p.vbO = gl.createBuffer(); p.vbT = gl.createBuffer(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, p.vbO); gl.bufferData(gl.ARRAY_BUFFER, opak, gl.STATIC_DRAW);
    p.nO = opak.length / 6;
    gl.bindBuffer(gl.ARRAY_BUFFER, p.vbT); gl.bufferData(gl.ARRAY_BUFFER, saydam, gl.STATIC_DRAW);
    p.nT = saydam.length / 6;
  };
  R.parcaSil = function (p) { if (p.vbO) { R.gl.deleteBuffer(p.vbO); R.gl.deleteBuffer(p.vbT); p.vbO = p.vbT = null; } };

  // Ortak sahne durumu
  R.sahne = { vp: BB.M.yeni(), eye: [0, 0, 0], sis: [0.6, 0.75, 0.9], sisYakin: 40, sisUzak: 90, isik: 1 };

  R.dunyaBasla = function (alpha) {
    const gl = R.gl, P = R.pD, s = R.sahne;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, s.vp);
    gl.uniform3fv(P.u.uEye, s.eye);
    gl.uniform3fv(P.u.uFog, s.sis);
    gl.uniform1f(P.u.uFogNear, s.sisYakin);
    gl.uniform1f(P.u.uFogFar, s.sisUzak);
    gl.uniform1f(P.u.uLight, s.isik);
    gl.uniform1f(P.u.uAlpha, alpha);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex);
    gl.uniform1i(P.u.uTex, 0);
    gl.enableVertexAttribArray(P.a.aPos); gl.enableVertexAttribArray(P.a.aUV); gl.enableVertexAttribArray(P.a.aShade);
  };
  R.parcaCiz = function (buf, n) {
    if (!n) return;
    const gl = R.gl, P = R.pD;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aUV, 2, gl.FLOAT, false, 24, 12);
    gl.vertexAttribPointer(P.a.aShade, 1, gl.FLOAT, false, 24, 20);
    gl.drawArrays(gl.TRIANGLES, 0, n);
  };
  R.dunyaBitir = function () {
    const gl = R.gl, P = R.pD;
    gl.disableVertexAttribArray(P.a.aUV); gl.disableVertexAttribArray(P.a.aShade);
  };

  // Varlık (kutu) çizimi
  R.varlikBasla = function (vp, eye, sisli) {
    const gl = R.gl, P = R.pV, s = R.sahne;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, vp || s.vp);
    gl.uniform3fv(P.u.uEye, eye || s.eye);
    gl.uniform3fv(P.u.uFog, s.sis);
    gl.uniform1f(P.u.uFogNear, sisli === false ? 1e5 : s.sisYakin);
    gl.uniform1f(P.u.uFogFar, sisli === false ? 2e5 : s.sisUzak);
    gl.uniform1f(P.u.uLight, s.isik);
    gl.uniform1f(P.u.uUnlit, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.kup);
    gl.enableVertexAttribArray(P.a.aPos); gl.enableVertexAttribArray(P.a.aNorm);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aNorm, 3, gl.FLOAT, false, 24, 12);
  };
  R.kutu = function (m, renk, unlit) {
    const gl = R.gl, P = R.pV;
    gl.uniformMatrix4fv(P.u.uModel, false, m);
    gl.uniform4fv(P.u.uColor, renk);
    if (unlit !== undefined) gl.uniform1f(P.u.uUnlit, unlit);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
  };
  // Küre / silindir çizimi (karakter ve silah modelleri için)
  R.sekil = function (ad, m, renk) {
    const gl = R.gl, P = R.pV, s = R.sekiller[ad];
    gl.bindBuffer(gl.ARRAY_BUFFER, s.b);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aNorm, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(P.u.uModel, false, m);
    gl.uniform4fv(P.u.uColor, renk);
    gl.drawArrays(gl.TRIANGLES, 0, s.n);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.kup);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aNorm, 3, gl.FLOAT, false, 24, 12);
  };
  // Gökyüzü renk geçişi (ufuk → tepe)
  R.gokyuzu = function (ufuk, tepe, pitch, tanYari) {
    const gl = R.gl, P = R.pG;
    gl.useProgram(P.p);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.uniform3fv(P.u.uUfuk, ufuk); gl.uniform3fv(P.u.uTepe, tepe);
    gl.uniform1f(P.u.uPitch, pitch); gl.uniform1f(P.u.uTan, tanYari);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.gBuf);
    gl.enableVertexAttribArray(P.a.aPos);
    gl.vertexAttribPointer(P.a.aPos, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  };
  R.varlikBitir = function () { R.gl.disableVertexAttribArray(R.pV.a.aNorm); };

  // Güvenli bölge duvarı
  R.silindir = function (cx, cz, r, h, renk) {
    const gl = R.gl, P = R.pV;
    const m = BB.M.birim(R.model);
    BB.M.tasi(m, cx, -5, cz); BB.M.olcekle(m, r, h, r);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.sil);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aNorm, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(P.u.uModel, false, m);
    gl.uniform4fv(P.u.uColor, renk);
    gl.uniform1f(P.u.uUnlit, 1);
    gl.drawArrays(gl.TRIANGLES, 0, R.silSay);
    gl.uniform1f(P.u.uUnlit, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.kup);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(P.a.aNorm, 3, gl.FLOAT, false, 24, 12);
  };

  // Parçacıklar: dizi [x,y,z,r,g,b,a,boyut]*n
  R.parcaciklar = function (n, olcek) {
    if (!n) return;
    const gl = R.gl, P = R.pP, s = R.sahne;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, s.vp);
    gl.uniform1f(P.u.uScale, olcek);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pBuf);
    gl.bufferData(gl.ARRAY_BUFFER, R.pDizi.subarray(0, n * 8), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(P.a.aPos); gl.enableVertexAttribArray(P.a.aCol); gl.enableVertexAttribArray(P.a.aSize);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(P.a.aCol, 4, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(P.a.aSize, 1, gl.FLOAT, false, 32, 28);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.disableVertexAttribArray(P.a.aCol); gl.disableVertexAttribArray(P.a.aSize);
  };

  // Renk yardımcıları
  R.hex = function (h, a) {
    const n = parseInt(h.slice(1), 16);
    return new Float32Array([(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a === undefined ? 1 : a]);
  };
})();
