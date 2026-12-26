/* MOTY 2026 · la gala en directo */
(function () {
  "use strict";
  const { S, API, DEMO, esc, num, espera, votables, categoria, nominado, agrupar } = window.MOTY;
  const V = "11", $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lienzo = $("#lienzo"), hud = $("#hud"), plano = $("#plano"), velo = $("#velo"), foco = $("#foco");
  let pasos = [{ t: "intro" }]; const G = { paso: -1, admin: false, r: {}, sonido: true, ocupado: false, pendiente: null, propio: 0, arrancada: false, corta: null };
  const imagen = (c) => `img/escena/p-${c.fondo}.webp?v=${V}`;
  function escalar() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $("#escena").style.transform = `translate(-50%, -50%) scale(${k})`; }
  addEventListener("resize", escalar); escalar();

  // ================================================================ sonido
  const A = { c: null, b: {}, on: {} };
  async function sonido() {
    if (A.c) { A.c.resume(); return; } try { A.c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    A.sal = A.c.createGain(); A.sal.connect(A.c.destination);
    await Promise.all(["luces.mp3", "paso.mp3", "sobre.mp3", "ganador.mp3", "redoble.wav"].map(async (f) => { try { A.b[f.split(".")[0]] = await A.c.decodeAudioData(await (await fetch(`sonido/${f}?v=${V}`)).arrayBuffer()); } catch (e) { /* sin ese sonido */ } }));
  }
  function toca(n, { vol = 1, bucle = false, sube = 0 } = {}) {
    if (!A.c || !A.b[n]) return; para(n, .05); const s = A.c.createBufferSource(), g = A.c.createGain(), t = A.c.currentTime; s.buffer = A.b[n]; s.loop = bucle; g.gain.setValueAtTime(sube ? .04 : vol, t); if (sube) g.gain.linearRampToValueAtTime(vol, t + sube); s.connect(g).connect(A.sal); s.start(); A.on[n] = { s, g };
  }
  function para(n, d = .12) { const x = A.on[n]; if (!x) return; delete A.on[n]; const t = A.c.currentTime; x.g.gain.cancelScheduledValues(t); x.g.gain.setValueAtTime(x.g.gain.value, t); x.g.gain.linearRampToValueAtTime(0, t + d); x.s.stop(t + d + .02); }

  // ================================================================ luces y confeti
  let E = null; const TODO = [.42, .62, 1.25, 1.15, 1.3];
  function luces(w, ms = 1200, v = 0, lejos = false) { foco.classList.toggle("lejos", lejos); if (E?.listo) { E.deriva = w === TODO ? 1 : 0; E.luces(w, ms); } velo.style.opacity = v; foco.classList.add("ver"); plano.classList.remove("ver"); }
  function confeti() {
    const cv = $("#confeti"), x = cv.getContext("2d"), oro = [[245, 223, 178], [214, 170, 96], [176, 124, 52], [255, 244, 214], [150, 28, 44]];
    const P = Array.from({ length: 420 }, (_, i) => { const l = i % 3; return { x: l === 0 ? -20 : l === 1 ? 1940 : Math.random() * 1920, y: l < 2 ? 900 : -60 - Math.random() * 900, vx: l === 0 ? 14 + Math.random() * 26 : l === 1 ? -14 - Math.random() * 26 : (Math.random() - .5) * 3, vy: l < 2 ? -22 - Math.random() * 26 : 2 + Math.random() * 3, w: 9 + Math.random() * 13, h: 16 + Math.random() * 20, a: Math.random() * 6.3, va: (Math.random() - .5) * .16, g: Math.random() * 6.3, vg: .08 + Math.random() * .16, c: oro[i % 5 === 4 && i % 2 ? 4 : i % 4], z: .5 + Math.random() * .7 }; });
    const t0 = performance.now(), k = confeti.k = Math.random();
    (function f(t) {
      if (confeti.k !== k) return; const e = (t - t0) / 1000; x.clearRect(0, 0, 1920, 1080); if (e > 9) return;
      P.forEach((p) => { p.vy += .42 * p.z; p.vx *= .975; p.vy *= p.vy > 0 ? .955 : .985; p.x += p.vx + Math.sin(e * 2 + p.g) * 1.1; p.y += p.vy; p.a += p.va; p.g += p.vg; const s = Math.cos(p.g), l = .55 + .45 * Math.abs(s) + (Math.abs(s) > .93 ? .35 : 0); x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = Math.min(1, (9 - e) / 2); x.fillStyle = `rgb(${p.c.map((v) => Math.min(255, v * l) | 0)})`; x.fillRect(-p.w * p.z / 2, -p.h * p.z * Math.abs(s) / 2, p.w * p.z, Math.max(1.5, p.h * p.z * Math.abs(s))); x.restore(); });
      requestAnimationFrame(f);
    })(t0);
  }

  // ================================================================ escenas
  const deQue = (n) => [n.juego, n.mes && n.mes.toLowerCase()].filter(Boolean).join(", ");
  const trozo = (n) => n.video + (n.desde ? `#t=${n.desde}` : "");
  const media = (c, n, fuerte) => c.tipo === "juego" ? `<div class="m logo ${n.fondo ? "f" : ""}" ${n.fondo ? `style="--fondo:${esc(n.fondo)}"` : ""}><img src="${esc(n.imagen)}" alt=""></div>` : n.video && !fuerte && n.poster && c.nominados.length > 6 ? `<div class="m"><img src="${esc(n.poster)}" alt=""></div>` : n.video ? `<div class="m"><video src="${esc(fuerte ? n.video : trozo(n))}" ${n.poster ? `poster="${esc(n.poster)}"` : ""} ${fuerte ? "" : "muted loop autoplay"} playsinline preload="auto"></video></div>` : n.imagen ? `<div class="m ${c.tipo === "personaje" ? "alto" : "foto"}"><img src="${esc(n.imagen)}" alt=""></div>` : "";
  /** reparte n nominados en filas parejas y con el tamaño más grande que quepa en la pantalla */
  function parrilla(n, alto, tope) {
    const letra = (w) => w > 400 ? 34 : w > 290 ? 27 : w > 215 ? 23 : 20; let r = null;
    for (let filas = 1; filas <= Math.min(5, n); filas++) {
      const col = Math.ceil(n / filas), h = (846 - 26 * (filas - 1)) / filas, cabe = (w) => w * alto + letra(w) * 3.5 + 12 <= h; let w = Math.min(tope, Math.floor((1740 - 30 * (col - 1)) / col)); while (w > 120 && !cabe(w)) w -= 2;
      const nota = w * (.86 + .14 * (n - col * (filas - 1)) / col) * (1 - .02 * filas); if (!r || nota > r.nota) r = { nota, w, f: letra(w), ancho: col * w + (col - 1) * 30 };
    }
    return r;
  }
  const largo = (t, n = 17) => t.length > n ? "largo" : "";
  const ganadores = (id) => (G.r[id] || []).filter((f) => f.puesto === 1).map((f) => nominado(categoria(id), f.nominado));
  const H = {
    intro: () => `<div class="esc g-intro"><h1 class="sube" style="--d:2.6s">La gala de los Míticos</h1><p class="sube" style="--d:2.9s">Míticos Of The Year 2026</p></div>`,
    titulo: (p, c) => `<div class="esc g-titulo"><small class="ve" style="--d:.5s">${c.principal ? "La última, la más importante" : `Categoría ${p.n} de ${p.total}`}</small><h1 class="sube ${largo(c.nombre)}" style="--d:.25s">${esc(c.nombre)}</h1><p class="sube" style="--d:.55s">${esc(c.descripcion || "")}</p></div>`,
    nominados: (p, c) => { const n = c.nominados.length, cara = c.tipo === "personaje", { w, f, ancho } = parrilla(n, cara ? 5 / 4 : 9 / 16, cara ? 470 : 760);
      return `<div class="esc g-nom"><header><h1>${esc(c.nombre)}</h1><p>Los nominados</p></header><div class="rejilla ${cara ? "de-caras" : ""}" style="--w:${w}px;--f:${f}px;--a:${ancho + 2}px">${c.nominados.map((x, i) => `<div class="tarjeta sube" style="--d:${.15 + i * (n > 6 ? .06 : .12)}s">${media(c, x)}<div class="t">${esc(x.titulo)}${deQue(x) ? `<small>${esc(deQue(x))}</small>` : ""}</div></div>`).join("")}</div></div>`; },
    suspense: (p, c) => `<div class="esc g-sus"><p class="sube">Y el MOTY a</p><h1 class="sube ${largo(c.nombre, 20)}" style="--d:.2s">${esc(c.nombre)}</h1><p class="sube" style="--d:.55s">es para…</p><img src="img/sobre.webp?v=${V}" alt=""></div>`,
    ganador: (p, c) => { const g = ganadores(c.id); if (!g.length) return `<div class="esc g-gan sin"><div><h2>${esc(c.nombre)}</h2><h1>Nadie ha votado</h1></div></div>`; const m = media(c, g[0], true), n = G.r[c.id][0].nota;
      return `<div class="destello"></div><div class="esc g-gan ${m ? c.tipo === "personaje" ? "alto" : "" : "sin"}">${m ? `<div class="marco ${c.tipo === "personaje" ? "alto" : ""}">${m}</div>` : ""}<div><h2 class="ve" style="--d:.5s">${esc(c.nombre)}</h2><h1 class="sube" style="--d:.3s" data-cabe>${esc(g.map((x) => x.titulo).join(" y "))}</h1><p class="nota ve" style="--d:1s"><b data-cuenta="${n}">0</b>${g.length > 1 ? "empate" : "sobre 100"}</p>${G.r[c.id][0].mayoria ? `<p class="g-mayoria" style="--d:2.5s">Mayoría absoluta</p>` : ""}</div></div>`; },
    tabla: (p, c) => { const f = (G.r[c.id] || []).slice(0, 5), x = f[0]; if (!x) return `<div class="esc g-tab"><h1>${esc(c.nombre)}</h1><header><p>Nadie ha votado en esta categoría.</p></header></div>`; const pj = S.ajustes.peso_jurado;
      return `<div class="esc g-tab"><header><h1 class="sube">${esc(c.nombre)}</h1><p class="ve" style="--d:.4s">${x.cuenta_publico ? `<span><i class="c b-p"></i>Público, ${100 - pj} %, con ${x.votos_publico} votos</span><span><i class="c b-j"></i>Jurado, ${pj} %</span>` : `<span><i class="c b-j"></i>Decide el jurado: el público no llegó a ${S.ajustes.min_publico} votos</span>`}</p></header>
        <ol>${f.map((r, i) => `<li class="ve" style="--d:${.2 + i * .1}s"><span class="p">${r.puesto}</span><span class="n">${esc(nominado(c, r.nominado).titulo)}<span class="barra"><i class="b-p" data-w="${r.nota_publico}"></i><i class="b-j" data-w="${r.nota_jurado}"></i></span></span><span class="v" data-p="${r.nota_publico}" data-t="${r.nota}">0</span></li>`).join("")}</ol>${window.MOTY.empate(f) ? `<p class="empate ve" style="--d:3.6s">${window.MOTY.empate(f)}</p>` : ""}</div>`; },
    final: () => `<div class="esc g-fin"><h1 class="sube">Los ganadores</h1><ul>${[...new Set(pasos.filter((p) => p.cat).map((p) => p.cat))].map((id, i) => `<li class="sube" style="--d:${.4 + i * .14}s"><small>${esc(categoria(id).nombre)}</small><div class="t">${esc(ganadores(id).map((g) => g.titulo).join(" y ") || "Sin votos")}</div></li>`).join("")}</ul><p class="sube" style="--d:2.4s">Gracias por un año mítico. Nos vemos en 2027.</p></div>`,
  };
  function cuenta(el, a, b, ms = 1300) { const t0 = performance.now(); (function f(t) { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / ms); el.textContent = num(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); }
  function cabe(el) { let s = parseFloat(getComputedStyle(el).fontSize); while (s > 44 && (el.scrollWidth > el.clientWidth + 1 || el.offsetHeight > 470 || el.textContent.split(/\s+/).some((w) => { const m = cabe.x ||= document.createElement("canvas").getContext("2d"); m.font = `${s}px Anton`; return m.measureText(w.toUpperCase()).width > el.clientWidth; }))) { s -= 4; el.style.fontSize = s + "px"; } }

  // un nominado a pantalla completa, con su sonido
  function precarga(n) { if (n?.video) { const v = document.createElement("video"); v.preload = "auto"; v.muted = true; v.src = trozo(n); precarga.v = v; } else if (n?.imagen) new Image().src = n.imagen; }
  async function enGrande(c, n, max, entero) {
    const d = document.createElement("div"); const cara = c.tipo === "personaje"; d.className = "g-uno " + (cara ? "alto" : n.video ? "" : "foto"); d.innerHTML = `${n.video ? `<video src="${esc(entero ? n.video : trozo(n))}" playsinline preload="auto"></video>` : `<img src="${esc(n.imagen)}" alt="">`}<div><div class="t" ${cara ? "data-cabe" : ""}>${esc(n.titulo)}</div>${deQue(n) ? `<p>${esc(deQue(n))}</p>` : ""}</div>`; lienzo.append(d); if (cara) cabe($(".t", d));
    const v = $("video", d); if (v) { v.muted = !G.sonido; await Promise.race([v.play().catch(() => { v.muted = true; return v.play().catch(() => {}); }), espera(2500)]); } d.classList.add("ver");
    await Promise.race([espera(max), new Promise((r) => { G.corta = r; }), v ? new Promise((r) => { v.onended = r; }) : espera(max)]); G.corta = null;
    if (v) for (let i = 8; i >= 0 && v.isConnected; i--) { v.volume = i / 8; await espera(35); } d.classList.remove("ver"); setTimeout(() => d.remove(), 460);
  }

  // ================================================================ ir a un paso
  async function irA(i) {
    i = Math.max(0, Math.min(pasos.length - 1, i)); if (i === G.paso) return; if (G.ocupado) { G.pendiente = i; return; } G.ocupado = true; G.vez = (G.vez || 0) + 1; const vez = G.vez;
    const p = pasos[i], c = p.cat && categoria(p.cat), antes = pasos[G.paso]; G.corta?.();
    try {
      if (p.t === "ganador" || p.t === "tabla" || p.t === "final") { const q = async () => { G.r = agrupar(await API.resultados()); }; await q(); for (let k = 0; k < 5 && p.cat && !(G.r[p.cat] || []).length; k++) { await espera(600); await q(); } }
      if (p.t === "ganador" && antes?.t === "suspense") { para("redoble", .5); toca("sobre"); $(".g-sus")?.classList.add("abre"); await espera(900); } else { const v = $(".esc", lienzo); if (v) { v.classList.add("sale"); $$("video", lienzo).forEach((x) => x.pause()); await espera(360); } }
    } catch (e) { /* se sigue con lo que haya */ }
    G.paso = i; lienzo.innerHTML = H[p.t](p, c); G.ocupado = false; pintaHud(); if (p.t !== "suspense") para("redoble"); if (p.t !== "ganador" && p.t !== "tabla") para("ganador", 1.2);
    if (p.t === "intro") { luces([0, 0, 0, 0, 0], 1); if (E?.listo && G.arrancada) { E.encender(TODO); setTimeout(() => { if (G.vez === vez) E.deriva = 1; }, 3000); toca("luces"); } }
    else if (p.t === "titulo") { confeti.k = 0; $("#confeti").getContext("2d").clearRect(0, 0, 1920, 1080); plano.classList.remove("ver"); void plano.offsetWidth; plano.style.backgroundImage = `url(${imagen(c)})`; plano.classList.add("ver"); foco.classList.remove("ver"); velo.style.opacity = 0; toca("paso", { vol: .8 }); }
    else if (p.t === "nominados") {
      luces([.03, .04, .10, .15, .75], 900, .34, true); toca("paso", { vol: .7 });
      if (c.tipo !== "juego") { const g = $(".g-nom", lienzo); g.style.visibility = "hidden"; for (const [i, n] of c.nominados.entries()) { if (G.vez !== vez || G.salta === vez) break; if (!n.video && !n.imagen) continue; precarga(c.nominados[i + 1]); await enGrande(c, n, n.video ? (n.dura || 6.5) * 1000 : c.tipo === "personaje" ? 3300 : 4200); } if (G.vez !== vez) return siguiente(); g.style.visibility = ""; $$(".tarjeta", g).forEach((t) => { t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; }); G.salta = vez; } }
    else if (p.t === "suspense") { luces([0, 0, 1.35, .35, .10], 1500); toca("redoble", { vol: .85, bucle: true, sube: 7 }); }
    else if (p.t === "ganador") { luces([1.5, 1.9, 2.4, 2.2, 2.6], 60); setTimeout(() => { if (G.vez === vez) luces([.16, .24, .9, .7, 1.15], 1600, .30, true); }, 260); toca("ganador"); confeti(); $$("[data-cabe]", lienzo).forEach(cabe); setTimeout(() => $$("[data-cuenta]", lienzo).forEach((e) => cuenta(e, 0, +e.dataset.cuenta)), 1000); const v = $("video", lienzo); if (v) setTimeout(() => { v.muted = !G.sonido; v.volume = .9; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }, 3200); }
    else if (p.t === "tabla") { luces([.05, .07, .5, .35, .95], 1200, .46, true); toca("paso", { vol: .6 }); await espera(900); if (G.vez !== vez) return siguiente(); const hayP = $$(".b-p[data-w]", lienzo).some((x) => +x.dataset.w); if (hayP) { $$(".b-p[data-w]", lienzo).forEach((x) => { x.style.width = x.dataset.w + "%"; }); $$(".v", lienzo).forEach((x) => cuenta(x, 0, +x.dataset.p)); await espera(2100); if (G.vez !== vez) return siguiente(); } $$(".b-j[data-w]", lienzo).forEach((x) => { x.style.width = x.dataset.w + "%"; }); $$(".v", lienzo).forEach((x) => cuenta(x, hayP ? +x.dataset.p : 0, +x.dataset.t)); }
    else if (p.t === "final") { luces([.2, .3, .9, .8, 1.2], 2200, .42, true); toca("ganador", { vol: .7 }); confeti(); }
    siguiente();
  }
  function siguiente() { if (G.pendiente != null) { const i = G.pendiente; G.pendiente = null; irA(i); } }

  // ================================================================ mando: teclado aquí o el Panel en el móvil
  async function mover(d) {
    const i = Math.max(0, Math.min(pasos.length - 1, G.paso + d)); if (d > 0 && pasos[G.paso]?.t === "nominados" && G.corta && G.salta !== G.vez) { G.salta = G.vez; G.corta(); return; }   // primero, saltar a la rejilla
    if (G.admin && !DEMO) { G.propio = Date.now(); const c = { gala_paso: i }, p = pasos[i]; if (p.t === "ganador" && !S.ajustes.categorias_reveladas.includes(p.cat)) c.categorias_reveladas = [...S.ajustes.categorias_reveladas, p.cat]; await API.cambiarAjustes(c); }
    else if (DEMO) { const p = pasos[i]; if (p.t === "ganador") await API.cambiarAjustes({ categorias_reveladas: [...S.ajustes.categorias_reveladas, p.cat] }); }
    irA(i);
  }
  addEventListener("keydown", (e) => {
    if (!G.arrancada) { if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); arranca(); } return; } const k = e.key.toLowerCase();
    if (["arrowright", " ", "pagedown", "enter"].includes(k)) { e.preventDefault(); mover(1); } else if (["arrowleft", "pageup", "backspace"].includes(k)) { e.preventDefault(); mover(-1); }
    else if (k === "f") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } else if (k === "h") { hud.hidden = !hud.hidden; pintaHud(); }
    else if (k === "m") { G.sonido = !G.sonido; if (A.sal) A.sal.gain.value = G.sonido ? 1 : 0; $$("video", lienzo).forEach((v) => { if (!v.loop) v.muted = !G.sonido; }); pintaHud(); }
    else if (k === "escape") G.corta?.(); else if (/^[1-9]$/.test(k) && pasos[G.paso]?.t === "nominados" && !G.corta) { const c = categoria(pasos[G.paso].cat), n = c.nominados[+k - 1]; if (n && (n.video || n.imagen) && c.tipo !== "juego") enGrande(c, n, 18e4, true); }
  });
  function pintaHud() { if (hud.hidden) return; const p = pasos[G.paso] || {}; hud.innerHTML = `Paso ${G.paso + 1} de ${pasos.length}: <b>${esc(window.MOTY_PASO_NOMBRE[p.t] || "")}</b>${p.cat ? ", " + esc(categoria(p.cat).nombre) : ""}<br>${DEMO ? "Modo prueba" : G.admin ? "Mandas tú, aquí o desde el Panel en el móvil." : "Sigue al Panel de Javier."} Sonido ${G.sonido ? "encendido" : "apagado"}. Pulsa H para ocultar esto.`; }
  async function arranca() { if (G.arrancada) return; G.arrancada = true; $("#empezar").classList.add("fuera"); await sonido(); const i = Math.max(0, G.paso); G.paso = -1; irA(i); }
  $("#empezar").onclick = arranca;

  (async function () {
    try { E = new window.Escenario(foco, { version: V, foco: [.5, .3], orientacion: "h" }); await E.cargar(); } catch (e) { foco.remove(); }
    await API.ajustes(); await API.nombresJurado(); try { await API.sesion(); G.admin = !!S.ficha?.es_admin; } catch (e) { /* sin sesión: solo mira */ } pasos = window.MOTY_PASOS();
    const leer = async () => { if (Date.now() - G.propio < 2500) return; const n = S.ajustes.categorias_ocultas.join(); await API.ajustes(); if (S.ajustes.categorias_ocultas.join() !== n) pasos = window.MOTY_PASOS(); const i = S.ajustes.gala_paso ?? 0; if (i !== G.paso && G.arrancada) irA(i); };
    G.paso = DEMO ? 0 : S.ajustes.gala_paso || 0; if (!DEMO) setInterval(leer, 1000);
    addEventListener("beforeunload", () => E?.quitar());
  })();
})();
