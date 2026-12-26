/* El escenario de la gala con luces de verdad.
   Cada foco se renderizó por separado; aquí se suman en la tarjeta gráfica, así que se pueden encender, apagar y mover. */
window.Escenario = class {
  static MAX = 4;                                                    // luz máxima guardada en las imágenes
  constructor(lienzo, { base = "img/escena/", version = "1", foco = [.5, .4], orientacion = null } = {}) {
    Object.assign(this, { lienzo, base, version, foco, orientacion });
    this.G = ["a", "b", "c", "d", "e"]; this.w = [0, 0, 0, 0, 0]; this.anim = []; this.deriva = 0; this.px = .5; this.pxs = .5; this.listo = false; this.visible = true; this.t0 = performance.now();
    this.quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = this.gl = lienzo.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) throw new Error("sin webgl");
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this.p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;uniform vec2 k,o;varying vec2 v;void main(){v=(a*.5+.5)*k+o;gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D ta,tb,tc,td,te;uniform float w[5];uniform float t,z;
      vec3 d(sampler2D s){return pow(texture2D(s,v).rgb,vec3(2.4))*${this.constructor.MAX.toFixed(1)};}
      float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
      void main(){vec3 c=d(ta)*w[0]+d(tb)*w[1]+d(tc)*w[2]+d(td)*w[3]+d(te)*w[4];c*=.72*mix(1.,smoothstep(0.,.16,v.y),z);c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));c+=(r(gl_FragCoord.xy)-.5)*.018;gl_FragColor=vec4(c,1.);}`));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(p, "a"), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ["k", "o", "t", "z"].forEach((n) => { this.u[n] = gl.getUniformLocation(p, n); }); this.u.w = gl.getUniformLocation(p, "w[0]") || gl.getUniformLocation(p, "w");
    this.G.forEach((g, i) => gl.uniform1i(gl.getUniformLocation(p, "t" + g), i));
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(lienzo);
    this.io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; if (this.visible) this.pide(); }); this.io.observe(lienzo);
    lienzo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.listo = false; lienzo.style.opacity = 0; });
  }
  async cargar() {
    const o = this.orientacion || (innerWidth / innerHeight > 1 ? "h" : "v"); this.actual = o;
    const im = await Promise.all(this.G.map((g) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.decoding = "async"; i.src = `${this.base}${o}-${g}.webp?v=${this.version}`; })));
    if (this.muerto || this.actual !== o) return this;
    const gl = this.gl; this.iw = im[0].naturalWidth; this.ih = im[0].naturalHeight;
    im.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); });
    this.listo = true; this.medir(); return this;
  }
  medir() {
    const r = this.lienzo.getBoundingClientRect(); if (!r.width || !r.height) return;
    const o = this.orientacion || (innerWidth / innerHeight > 1 ? "h" : "v"); if (this.listo && o !== this.actual) { this.listo = false; this.cargar(); return; }
    const d = Math.min(devicePixelRatio || 1, r.width < 700 ? 2 : 1.5), W = Math.round(Math.min(r.width * d, 2400)), H = Math.round(r.height * W / r.width);
    if (this.lienzo.width !== W || this.lienzo.height !== H) { this.lienzo.width = W; this.lienzo.height = H; this.gl.viewport(0, 0, W, H); }
    if (this.iw) { const a = W / H, b = this.iw / this.ih, kx = Math.max(Math.min(1, a / b), this.actual === "h" ? .84 : .9), ky = kx * b / a;   // nunca se recortan las letras ni el trofeo: si falta alto, el suelo se funde a negro
      this.gl.uniform2f(this.u.k, kx, ky); this.gl.uniform2f(this.u.o, (1 - kx) * this.foco[0], ky > 1 ? 1 - ky : (1 - ky) * (1 - (this.actual === "v" ? 0 : this.foco[1]))); this.gl.uniform1f(this.u.z, ky > 1.001 ? 1 : 0); }
    this.pide();
  }
  /** luces([a,b,c,d,e], ms, retraso): lleva cada foco a su intensidad */
  luces(w, ms = 900, retraso = 0, golpe = false) {
    const t = performance.now() + (this.quieto ? 0 : retraso); w.forEach((v, i) => { if (v == null) return; this.anim = this.anim.filter((q) => q.i !== i || q.t < t); this.anim.push({ i, v, t, ms: this.quieto ? 1 : ms, golpe }); }); this.pide(); return this;
  }
  /** los focos se encienden uno a uno, como antes de empezar una gala */
  encender(w, ritmo = 1) {
    const orden = [[4, 0, 1100], [3, 620, 260], [0, 1020, 200], [1, 1290, 200], [2, 1720, 260]];
    orden.forEach(([i, r, ms]) => { const v = [null, null, null, null, null]; v[i] = w[i]; this.luces(v, ms, r * ritmo, i !== 4); }); return this;
  }
  seguir(el) { this.sig = (e) => { if (e.pointerType === "touch") return; const r = el.getBoundingClientRect(); this.px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); this.pide(); }; el.addEventListener("pointermove", this.sig, { passive: true }); return this; }
  pide() { if (!this.raf && this.listo && this.visible && !this.muerto) this.raf = requestAnimationFrame((t) => this.cuadro(t)); }
  cuadro(t) {
    this.raf = 0; if (!this.listo || this.muerto) return; let vivo = false;
    this.anim = this.anim.filter((q) => { if (t < q.t) return (vivo = true); if (q.d == null) q.d = this.w[q.i]; const k = Math.min(1, (t - q.t) / q.ms), e = 1 - Math.pow(1 - k, 3); let v = q.d + (q.v - q.d) * e; if (q.golpe && k < 1) v += q.v * .55 * Math.sin(k * Math.PI) * (1 - k) + (Math.random() < .25 ? -q.v * .35 * (1 - k) : 0); this.w[q.i] = Math.max(0, v); if (k < 1) vivo = true; return k < 1; });
    this.pxs += (this.px - this.pxs) * .06; if (Math.abs(this.px - this.pxs) > .002) vivo = true;
    const s = (t - this.t0) / 1000, w = this.w.slice();
    if (this.deriva && !this.quieto) { const k = this.deriva * Math.sin(s * .55), m = (this.pxs - .5) * 1.15; w[0] *= 1 - m - k * .30; w[1] *= 1 + m + k * .30; w[2] *= 1 + k * .05; w[4] *= 1 + this.deriva * .06 * Math.sin(s * .31 + 1); vivo = true; }
    const gl = this.gl; gl.uniform1fv(this.u.w, new Float32Array(w.map((x) => Math.max(0, x)))); gl.uniform1f(this.u.t, (s * 7) % 10); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vivo) this.pide();
  }
  quitar() { this.muerto = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
};
