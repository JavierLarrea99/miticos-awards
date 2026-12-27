/* MOTY 2026 · la web de votación */
(function () {
  "use strict";
  const { C, S, API, DEMO, PUNTOS, esc, num, ord, visibles, lista, votables, categoria, nominado, maxTop, revelada, correo, agrupar, empate } = window.MOTY;
  const V = "14";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $("#app");
  const foto = (n) => `img/escena/p-${n}.webp?v=${V}`;
  const icono = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${{
    subir: '<path d="M12 19V6M6 11.5 12 5.5l6 6"/>', bajar: '<path d="M12 5v13M6 12.5l6 6 6-6"/>', quitar: '<path d="m6.5 6.5 11 11m0-11-11 11"/>', ver: '<path class="lleno" d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8c-.7-.5-1.6 0-1.6.8Z"/>',
    hecho: '<path d="m5 12.8 4.4 4.4L19.5 7"/>', asa: '<path d="M9 6.5h.01M15 6.5h.01M9 12h.01M15 12h.01M9 17.500h.01M15 17.500h.01"/>', candado: '<path d="M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500M6 10.500h12v9H6zM12 14v2.500"/>', atras: '<path d="M19 12H5.500M11 6l-6 6 6 6"/>', delante: '<path d="M5 12h13.500M13 6l6 6-6 6"/>', ampliar: '<path d="M14.500 4.500h5v5M19.500 4.500l-6 6M9.500 19.500h-5v-5M4.500 19.500l6-6"/>',
  }[n]}</svg>`;
  const lista_ = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1];
  const plural = (n, u, v) => `${n} ${n === 1 ? u : v}`;
  const letras = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince"];
  const fecha = (f, hora = true) => new Date(f).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", ...(hora ? { hour: "2-digit", minute: "2-digit" } : {}) });
  const abierta = () => S.ajustes.votacion_abierta && !S.ajustes.resultados_publicos;
  const seVota = (c) => abierta() && !revelada(c.id) && lista(c);
  const hechas = () => votables().filter((c) => S.votos[c.id]?.length).length;
  const porVotar = (c) => seVota(c) && !S.votos[c.id]?.length;
  // los tops a medias se quedan en este aparato hasta que se envían
  const memoria = {}, cajon = () => "moty_top_" + correo();
  const borradores = () => { try { const t = localStorage.getItem(cajon()); if (t) return JSON.parse(t); } catch (e) { /* navegador sin permiso: vale la memoria */ } return memoria[cajon()] || {}; };
  const borrador = (c) => S.votos[c.id]?.length ? [] : (borradores()[c.id] || []).filter((x) => nominado(c, x)).slice(0, maxTop(c));
  function apunta(id, sel) { const b = { ...borradores() }; if (sel.length) b[id] = sel; else delete b[id]; memoria[cajon()] = b; try { localStorage.setItem(cajon(), JSON.stringify(b)); } catch (e) { /* igual que arriba */ } }
  const avisa = (m, mal) => { const t = $("#aviso"); t.textContent = m; t.classList.toggle("mal", !!mal); t.classList.add("ver"); clearTimeout(avisa.t); avisa.t = setTimeout(() => t.classList.remove("ver"), mal ? 5200 : 2800); };
  let limpiar = [];                                                  // lo que hay que parar al cambiar de página
  const alSalir = (f) => limpiar.push(f);

  // ================================================================ cabecera
  function cabecera(ruta) {
    $$("[data-nav]").forEach((a) => { const si = a.dataset.nav === ruta; a.classList.toggle("activo", si); if (si) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $$("[data-solo-admin]").forEach((a) => { a.hidden = !S.ficha?.es_admin; });
    const u = $("#usuario");
    if (!S.usuario) { u.innerHTML = '<a class="entrar-enlace" href="#/entrar">Entrar</a>'; return; }
    const n = S.ficha?.nombre || S.ficha?.nombre_jurado || correo().split("@")[0];
    u.innerHTML = `<details class="menu-usuario"><summary><span class="inicial" aria-hidden="true">${esc(n[0])}</span><span class="nombre">${esc(n)}</span></summary>
      <div class="menu-caja"><p><b>${esc(n)}</b><br><small>${esc(correo())}</small></p>
      ${S.ficha?.jurado ? `<p class="insignia">Eres del jurado. Tu voto pesa un ${num(S.ajustes.peso_jurado / 4, 0)} %.</p>` : ""}
      <button type="button" data-nombre>Cambiar mi nombre</button><button type="button" data-salir>Salir</button></div></details>`;
    $("[data-salir]", u).onclick = async () => { await API.salir(); S.usuario = S.ficha = null; S.votos = {}; location.hash = "#/"; pinta(); avisa("Has salido"); };
    $("[data-nombre]", u).onclick = () => { u.firstElementChild.open = false; vistaNombre(true); };
  }
  document.addEventListener("click", (e) => { const m = $(".menu-usuario[open]"); if (m && !m.contains(e.target)) m.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const m = $(".menu-usuario[open]"); if (m) { m.open = false; $("summary", m).focus(); } } });

  // ================================================================ portada
  let yaEncendido = false;
  const LUZ = [.42, .62, 1.25, 1.15, 1.3];
  function vistaInicio(irA) {
    const cs = visibles(), hay = votables(), n = hechas(), quedan = hay.length - n;
    const boton = !abierta() ? '<a class="billete" href="#/resultados">Ver los resultados</a>' : `<a class="billete" href="#/votar">${S.ficha && n ? (quedan ? "Seguir votando" : "Ver mis votos") : "Votar"}</a>`;
    const estado = !abierta() ? "La votación está cerrada." : S.ficha && n ? `Llevas ${n} de ${hay.length} categorías.` : C.FECHA_CIERRE ? `Puedes votar hasta el ${fecha(C.FECHA_CIERRE)}.` : "La votación está abierta.";
    app.innerHTML = `
      <section class="portada">
        <div class="portada-fija"></div><canvas class="portada-luz" aria-hidden="true"></canvas>
        <div class="portada-pie"><div class="portada-texto">
          <h1><span class="oculto">MOTY 2026, Míticos Of The Year. </span>Lo mejor del año lo decides tú</h1>
          <p>${cs.length ? `${(letras[cs.length] || cs.length)[0].toUpperCase()}${String(letras[cs.length] || cs.length).slice(1)} ${cs.length === 1 ? "categoría" : "categorías"}, un top 5 en cada una y una gala para abrir los sobres.` : "Las categorías se están preparando."}</p></div>
          <div class="portada-accion">${boton}<p>${estado} <a href="#/reglas">Cómo se decide</a></p></div></div>
      </section>
      <section class="programa" aria-labelledby="t-cat">
        <div class="programa-lista"><h2 id="t-cat">Las categorías</h2>
          <ul>${cs.map((c, i) => `<li>${filaPrograma(c, i)}</li>`).join("")}</ul></div>
        <figure class="programa-vista" aria-hidden="true">${cs.map((c, i) => `<div class="vista ${i ? "" : "ver"}" data-v="${esc(c.id)}">${vistaCat(c, i)}</div>`).join("")}</figure>
      </section>
      ${reglas()}`;
    // el escenario se enciende
    const lz = $(".portada-luz"), fija = $(".portada-fija"); let esc_ = null;
    const sinLuz = () => { if (!fija.isConnected || lz.classList.contains("ver") || fija.firstChild) return; const i = new Image(); i.alt = ""; i.onload = () => fija.classList.add("ver"); i.src = `img/escena/${innerWidth > innerHeight ? "h" : "v"}.webp?v=${V}`; fija.append(i); };
    const tarda = setTimeout(sinLuz, 4000); alSalir(() => clearTimeout(tarda));       // si la conexión es lenta, una foto fija
    try {
      esc_ = new window.Escenario(lz, { version: V, foco: [.5, .3] });
      esc_.cargar().then((e) => { if (e.muerto) return; lz.classList.add("ver"); e.seguir($(".portada")); if (yaEncendido) e.luces(LUZ, 1); else { e.encender(LUZ); yaEncendido = true; } setTimeout(() => { e.deriva = 1; e.pide(); }, 2600); }).catch(() => { lz.remove(); sinLuz(); });
      alSalir(() => esc_.quitar());
    } catch (e) { lz.remove(); sinLuz(); }
    // al pasar por una categoría se ve su imagen
    const ve = (id) => $$(".vista").forEach((v) => { const si = v.dataset.v === id; v.classList.toggle("ver", si); });
    $$(".fila[data-cat]").forEach((f) => { f.addEventListener("pointerenter", () => ve(f.dataset.cat)); f.addEventListener("focus", () => ve(f.dataset.cat)); });
    if (irA) requestAnimationFrame(() => $("#" + irA)?.scrollIntoView({ block: "start" }));
  }
  function filaPrograma(c) {
    const si = lista(c), v = si && S.votos[c.id];
    const dentro = `<img class="fila-foto" src="${foto(c.fondo)}" alt="" loading="lazy"><span class="fila-texto"><span class="fila-nombre">${esc(c.nombre)}</span><span class="fila-desc">${esc(c.descripcion || "")}</span></span>
      <span class="fila-estado ${v?.length ? "votada" : ""}">${v?.length ? icono("hecho") + "Votada" : si ? plural(c.nominados.length, "nominado", "nominados") : esc(c.estado || "Próximamente")}</span>`;
    return si ? `<a class="fila ${c.principal ? "principal" : ""}" data-cat="${esc(c.id)}" href="#/votar/${esc(c.id)}">${dentro}</a>` : `<div class="fila cerrada ${c.principal ? "principal" : ""}" data-cat="${esc(c.id)}">${dentro}</div>`;
  }
  function vistaCat(c, i) {
    const im = (c.nominados || []).map((n) => n.poster || (c.tipo !== "juego" && n.imagen)).filter(Boolean).slice(0, 4), l = i ? 'loading="lazy"' : "";
    if (c.tipo === "juego" && lista(c)) return `<img class="vista-fondo" src="${foto(c.fondo)}" alt="" ${l}><div class="vista-logos">${c.nominados.slice(0, 9).map((n) => `<span${n.fondo ? ` style="background:${esc(n.fondo)}"` : ""}><img src="${esc(n.imagen)}" alt="" ${l}></span>`).join("")}</div>`;
    if (c.tipo === "personaje" && lista(c)) { const q = c.nominados, filas = q.length > 8 ? 3 : q.length > 3 ? 2 : 1, m = Math.ceil(q.length / filas); return `<div class="vista-vagon" style="--r:${filas}">${Array.from({ length: filas }, (_, f) => `<div>${Array.from({ length: Math.max(m, 4) + f % 2 }, (_, k) => `<img src="${esc(k < m && q[f * m + k]?.imagen || `img/personajes/asiento.webp?v=${V}`)}" alt="" ${l}>`).join("")}</div>`).join("")}</div>`; }
    if (im.length >= 4 && !c.estado) return `<div class="vista-mosaico">${im.map((s) => `<img src="${esc(s)}" alt="" ${l}>`).join("")}</div>`;
    return `<img class="vista-fondo" src="${foto(c.fondo)}" alt="" ${l}>`;
  }
  function reglas() {
    const a = S.ajustes, pj = a.peso_jurado, cada = pj / S.jurado.length, solo = 100 / S.jurado.length;
    return `<section class="reglas" id="reglas" aria-labelledby="t-reg">
      <h2 id="t-reg">Así se decide</h2>
      <p class="entradilla">En cada categoría hay dos votos: el del jurado y el del público. Juntos suman el 100 %.</p>
      <div class="reparto" role="img" aria-label="Jurado ${pj} %: ${esc(lista_(S.jurado.map((j) => j.nombre)))}, un ${num(cada, 0)} % cada uno. Público ${100 - pj} %.">
        ${S.jurado.map((j) => `<div class="reparto-j" style="--p:${cada}"><b>${esc(j.nombre)}</b><span>${num(cada, cada % 1 ? 1 : 0)} %</span></div>`).join("")}
        <div class="reparto-p" style="--p:${100 - pj}"><b>El público</b><span>${100 - pj} %</span></div>
      </div>
      <p class="reparto-nota">Si en una categoría votan menos de ${a.min_publico} personas del público, decide solo el jurado, con un ${num(solo, 0)} % cada uno.</p>
      <div class="reglas-dos">
        <div><h3>Tu top 5 da puntos</h3><ol class="escalera">${PUNTOS.map((p, i) => `<li style="--p:${p}"><b>${p}</b><span>${ord(i)}</span></li>`).join("")}</ol></div>
        <div class="reglas-texto"><h3>Quién gana</h3>
          <p><b>Por mayoría absoluta</b>, si más de la mitad pone al mismo el primero. Gana directamente, aunque otro sume más puntos.</p>
          <p><b>Por puntos</b>, si nadie llega a la mitad. Si dos empatan, gana quien tenga más primeros puestos del jurado y, si siguen igual, el favorito del público.</p></div>
        <div class="reglas-texto"><h3>Antes de votar</h3>
          <p>Hay que completar el top para poder enviarlo. Así todos repartimos los mismos puntos.</p>
          <p>Entras con tu cuenta de Google o con tu correo. Cada cuenta vota una vez en cada categoría.</p>
          <p>Cada persona ve a los nominados en un orden distinto, para que nadie gane por salir el primero.</p>
          <p>Las categorías van por separado. Vota en las que quieras y sáltate las demás: lo que votes cuenta igual.</p>
          <p>Cuando envías un voto ya no se puede cambiar. Antes de enviarlo te enseñamos tu top para que lo repases.</p>
          <p>Tu voto es secreto. En la web no se ve lo que ha votado nadie, tampoco desde el panel del organizador.</p></div>
      </div></section>`;
  }

  // ================================================================ entrar
  const Google = {
    listo() { return !!C.GOOGLE_CLIENT_ID; },
    async boton(el) {
      await (Google.carga ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = () => { Google.carga = null; no(new Error("No se ha podido cargar Google. Si usas un bloqueador, desactívalo en esta página o entra con tu correo.")); }; document.head.append(s); }));
      const azar = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const huella = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(azar)))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const g = window.google.accounts.id;
      g.initialize({ client_id: C.GOOGLE_CLIENT_ID, nonce: huella, ux_mode: "popup", context: "signin", auto_select: false, itp_support: true, use_fedcm_for_button: true,
        callback: async (r) => { el.classList.add("ocupado"); const e = await API.google(r.credential, azar); el.classList.remove("ocupado"); if (e) return errorEn("#e-google", "Google no ha podido entrar: " + e.message); await trasEntrar(); } });
      el.innerHTML = ""; g.renderButton(el, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "left", locale: "es", width: Math.min(360, Math.round(el.getBoundingClientRect().width) || 320) });
    },
  };
  const errorEn = (s, m) => { const e = $(s); if (!e) return avisa(m, true); e.textContent = m || ""; e.hidden = !m; };
  async function trasEntrar() {
    await cargarSesion();
    if (S.usuario && !S.ficha?.nombre) {                             // primera vez: el nombre sale de Google o del puesto del jurado
      const m = S.usuario.user_metadata || {}, n = (S.ficha?.nombre_jurado || m.given_name || (m.full_name || m.name || "").split(" ")[0] || "").trim().slice(0, 24);
      if (n.length >= 2 && !(await API.unirme(n))) await cargarSesion();
    }
    if (S.ficha?.nombre) avisa(`Hola, ${S.ficha.nombre}`);
    const d = sessionStorage.getItem("moty_vuelve") || "#/votar"; sessionStorage.removeItem("moty_vuelve");
    if (location.hash === d) pinta(); else location.hash = d;
  }
  function vistaEntrar() {
    if (S.ficha?.nombre) { location.hash = "#/votar"; return; }
    if (S.usuario) return vistaNombre();
    const g = Google.listo() || DEMO;
    app.innerHTML = `<section class="puerta"><div class="puerta-foto" style="background-image:url(${foto("loco")})" aria-hidden="true"></div>
      <div class="puerta-caja"><h1>Entra para votar</h1>
        <p class="entradilla">Cada persona vota una vez en cada categoría. Tu voto es secreto.</p>
        ${g ? `<div class="google" id="g-boton">${DEMO ? '<button type="button" class="linea" id="g-demo">Continuar con Google</button>' : '<span class="cargando">Cargando Google</span>'}</div><p class="error" id="e-google" role="alert" hidden></p>` : ""}
        ${g ? '<details class="con-correo"><summary>Prefiero entrar con mi correo</summary>' : '<div class="con-correo">'}
          <form id="f-correo" novalidate><label for="correo">Tu correo</label>
            <div class="campo"><input id="correo" type="email" autocomplete="email" inputmode="email" required><button class="${g ? "linea" : "billete"}" type="submit">Enviarme un enlace</button></div>
            <p class="ayuda">Te llega un correo con un enlace. Lo pulsas y ya estás dentro.</p><p class="error" id="e-correo" role="alert" hidden></p></form>
          <div id="enviado" role="status" hidden><h2>Mira tu correo</h2><p>Hemos enviado un enlace a <b id="a-quien"></b>. Ábrelo en este mismo aparato y pulsa el enlace azul.</p>
            <p class="ayuda">Llega en inglés, con el asunto «Confirm your email address» o «Your sign-in link». Si no lo ves, busca en spam.</p><button type="button" class="enlace" id="otro">Usar otro correo</button></div>
        ${g ? "</details>" : "</div>"}
        <p class="ayuda">Se guardan tu correo, tu nombre y tus votos. <a href="privacidad.html">Privacidad</a></p>
      </div></section>`;
    if (DEMO) $("#g-demo").onclick = async () => { await API.google(); await trasEntrar(); };
    else if (g) Google.boton($("#g-boton")).catch((e) => { $("#g-boton").innerHTML = ""; errorEn("#e-google", e.message); $(".con-correo").open = true; });
    const f1 = $("#f-correo"), f2 = $("#enviado"); let quien = "";
    f1.onsubmit = async (ev) => {
      ev.preventDefault(); errorEn("#e-correo"); quien = $("#correo").value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(quien)) return errorEn("#e-correo", "Revisa el correo: le falta algo, como la @ o el .com.");
      const b = $("button", f1); b.disabled = true;
      if (!(await API.puedeEntrar(quien))) { b.disabled = false; return errorEn("#e-correo", "La inscripción está cerrada. Pídele a Javier que la abra."); }
      const e = await API.enlace(quien); b.disabled = false;
      if (e) return errorEn("#e-correo", e.status === 429 || /rate limit/i.test(e.message) ? "Se han pedido demasiados correos seguidos. Espera un rato o entra con Google." : "No se ha podido enviar el correo: " + e.message);
      $("#a-quien").textContent = quien; f1.hidden = true; f2.hidden = false; $("#otro").focus();
    };
    $("#otro").onclick = () => { f2.hidden = true; f1.hidden = false; $("#correo").focus(); };
  }
  function vistaNombre(cambio) {
    parar(); if (!cambio && !S.ajustes.registro_abierto && !S.ficha?.jurado) {
      app.innerHTML = `<section class="aviso-pagina"><h1>La inscripción está cerrada</h1><p>La cuenta ${esc(correo())} no está en la lista. Pídele a Javier que abra la inscripción y vuelve a entrar.</p><a class="linea" href="#/">Volver a la portada</a></section>`; return; }
    app.innerHTML = `<section class="puerta"><div class="puerta-foto" style="background-image:url(${foto("placa")})" aria-hidden="true"></div>
      <form class="puerta-caja" id="f-nombre" novalidate><h1>¿Cómo te llamas?</h1><p class="entradilla">Pon el nombre con el que te conocemos.</p>
        <label for="nombre">Nombre o apodo</label><div class="campo"><input id="nombre" type="text" maxlength="24" autocomplete="nickname" required value="${esc(S.ficha?.nombre || S.ficha?.nombre_jurado || "")}"><button class="billete" type="submit">${cambio ? "Guardar" : "Entrar a votar"}</button></div>
        <p class="error" id="e-nombre" role="alert" hidden></p></form></section>`;
    $("#nombre").focus();
    $("#f-nombre").onsubmit = async (ev) => { ev.preventDefault(); const n = $("#nombre").value.trim(); if (n.length < 2) return errorEn("#e-nombre", "Escribe al menos 2 letras."); const e = await API.unirme(n); if (e) return errorEn("#e-nombre", e.message); await cargarSesion(); avisa(cambio ? "Nombre cambiado" : `Hola, ${n}`); if (location.hash === "#/votar") pinta(); else location.hash = "#/votar"; };
  }
  const pideEntrar = () => { sessionStorage.setItem("moty_vuelve", location.hash); vistaEntrar(); };

  // ================================================================ mis votos
  function vistaVotar() {
    if (!S.ficha?.nombre) return pideEntrar();
    const cs = visibles(), hay = votables(), n = hechas(), medias = hay.filter((c) => porVotar(c) && borrador(c).length), sig = medias[0] || hay.find(porVotar);
    app.innerHTML = `<section class="papeletas">
      <header class="cabeza"><h1>Tus votos</h1>
        <p class="entradilla">${!abierta() ? "La votación está cerrada. Estos son los votos que enviaste." : !hay.length ? "Aún no hay nominados. Vuelve en unos días." : n === hay.length ? "Has votado en todas las categorías. Ya solo queda la gala." : `Llevas ${n} de ${hay.length}. Cada categoría cuenta por separado, así que puedes saltarte las que quieras.`}${medias.length ? ` <b class="sin-enviar">${medias.length === 1 ? "Tienes un top sin enviar: aún no cuenta." : `Tienes ${medias.length} tops sin enviar: aún no cuentan.`}</b>` : ""}</p>
        ${sig ? `<a class="billete" href="#/votar/${esc(sig.id)}">${medias.length ? "Terminar" : n ? "Seguir por" : "Empezar por"} ${esc(sig.nombre)}</a>` : ""}</header>
      ${hay.length ? `<div class="via" role="img" aria-label="${n} de ${hay.length} categorías votadas" style="--n:${hay.length};--k:${n}"><img src="img/tren.webp?v=${V}" alt=""><i></i>${hay.map((c, i) => `<span class="${i < n ? "pasada" : ""}"></span>`).join("")}</div>` : ""}
      <ul class="lista-votos">${cs.map((c) => {
        const si = lista(c), v = (si && S.votos[c.id] || []).map((id) => nominado(c, id)).filter(Boolean), media = si && abierta() && borrador(c).length, im = v[0] && (v[0].poster || v[0].imagen);
        const cuerpo = `<span class="lv-foto ${v[0] ? { juego: "logo", personaje: "cara" }[c.tipo] || "" : ""}" ${v[0]?.fondo ? `style="background:${esc(v[0].fondo)}"` : ""}><img src="${esc(im || foto(c.fondo))}" alt="" loading="lazy"></span>
          <span class="lv-texto"><span class="fila-nombre">${esc(c.nombre)}</span><span class="fila-desc">${v.length ? `Tu 1.º es <b>${esc(v[0].titulo)}</b>` : media ? "Tu top está a medias. Entra y envíalo para que cuente." : esc(c.descripcion || "")}</span></span>
          <span class="fila-estado ${v.length ? "votada" : media ? "sin-enviar" : ""}">${!si ? esc(c.estado || "Próximamente") : v.length ? icono("hecho") + "Votada" : !seVota(c) ? icono("candado") + "Cerrada" : media ? "Sin enviar" : "Sin votar"}</span>`;
        return `<li>${si ? `<a class="fila" href="#/votar/${esc(c.id)}">${cuerpo}</a>` : `<div class="fila cerrada">${cuerpo}</div>`}</li>`; }).join("")}</ul></section>`;
  }

  // ================================================================ una categoría
  function mediaDe(cat, n, donde) {
    if (cat.tipo === "juego") return `<span class="m-logo"${n.fondo ? ` style="background:${esc(n.fondo)}"` : ""}><img src="${esc(n.imagen)}" alt="" loading="lazy"></span>`;
    const src = n.poster || n.imagen; return src ? `<img ${cat.tipo === "personaje" ? 'class="m-cara" ' : ""}src="${esc(src)}" alt="" loading="lazy">` : `<img src="${foto(cat.fondo)}" alt="" loading="lazy">`;
  }
  const deQue = (n) => [n.juego, n.mes && n.mes.toLowerCase()].filter(Boolean).join(", ");
  /** cada persona ve a los nominados en un orden distinto (siempre el mismo para ella), para que nadie gane por salir el primero */
  function baraja(l, clave) {
    let h = 2166136261; for (const c of clave) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const azar = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, r = l.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r;
  }
  function vistaCategoria(id) {
    if (!S.ficha?.nombre) return pideEntrar();
    const cat = categoria(id), hay = votables(), idx = hay.findIndex((c) => c.id === id);
    if (!cat || idx < 0) { app.innerHTML = `<section class="aviso-pagina"><h1>${cat ? "Aún no se puede votar" : "Esa categoría no existe"}</h1><p>${cat ? `En cuanto estén los nominados de ${esc(cat.nombre)} podrás votar aquí.` : "Puede que se haya quitado de la lista."}</p><a class="linea" href="#/votar">Ver todas las categorías</a></section>`; return; }
    const orden = baraja(cat.nominados, correo() + id);
    const M = maxTop(cat); let votada = !!S.votos[id]?.length, puede = porVotar(cat), sel = votada ? S.votos[id].filter((x) => nominado(cat, x)).slice(0, M) : puede ? borrador(cat) : [];
    const ant = hay[idx - 1], pos = hay[idx + 1], tras = hay.slice(idx + 1).find(porVotar), sigue = tras ? "#/votar/" + tras.id : "#/votar";
    app.innerHTML = `<section class="categoria ${puede ? "" : "solo-leer"}">
      <header class="cabeza cat-cabeza"><img src="${foto(cat.fondo)}" alt="" aria-hidden="true"><div>
        <a class="volver" href="#/votar">${icono("atras")}Tus votos</a><h1>${esc(cat.nombre)}</h1><p class="entradilla">${esc(cat.descripcion || "")}</p></div>
        <nav aria-label="Otras categorías">${ant ? `<a href="#/votar/${esc(ant.id)}" aria-label="Anterior: ${esc(ant.nombre)}">${icono("atras")}</a>` : ""}<span>${idx + 1} de ${hay.length}</span>${pos ? `<a href="#/votar/${esc(pos.id)}" aria-label="Siguiente: ${esc(pos.nombre)}">${icono("delante")}</a>` : ""}</nav></header>
      <div class="mesa"><div class="nominados ${{ juego: "de-juegos", personaje: "de-personajes" }[cat.tipo] || ""}">${orden.map((n) => `
        <article class="nominado" data-n="${esc(n.id)}"><div class="n-media">
          ${cat.tipo === "juego" ? `<button type="button" class="n-ver" data-elige tabindex="-1" aria-hidden="true">${mediaDe(cat, n)}</button>` : `<button type="button" class="n-ver" data-abre aria-label="${n.video ? "Ver" : "Ampliar"} ${esc(n.titulo)}">${mediaDe(cat, n)}<span class="n-play">${icono(n.video ? "ver" : "ampliar")}</span></button>`}
          <span class="n-puesto" aria-hidden="true"></span></div>
          <div class="n-pie"><div><h2>${esc(n.titulo)}</h2>${deQue(n) ? `<p>${esc(deQue(n))}</p>` : ""}</div>${puede ? '<button type="button" class="elegir" data-elige></button>' : ""}</div></article>`).join("")}</div>
        <aside class="papeleta" aria-label="Tu top ${M}"></aside></div></section><dialog class="visor ${cat.tipo === "personaje" ? "alto" : ""}" aria-label="${cat.tipo === "clip" ? "Clip" : "Imagen"}"></dialog>`;
    const pap = $(".papeleta"), visor = $(".visor"); let estado = "", cae = false, desplegada = false;
    // ---- el top se prepara con calma y se envía una sola vez
    const cambia = (nuevo) => { if (!puede || estado === "enviando") return; sel = nuevo; estado = ""; apunta(id, sel); pintaTodo(); };
    const elige = (nid) => { if (!puede) return; const p = sel.indexOf(nid); if (p >= 0) return cambia(sel.filter((x) => x !== nid)); if (sel.length >= M) return avisa(`Tu top ${M} está completo. Quita uno para poner este.`); cambia([...sel, nid]); if (sel.length === M) avisa("Top completo. Ya puedes enviarlo."); };
    async function envia() {
      if (!puede || estado === "enviando" || sel.length < M) return;
      const si = await pregunta("¿Enviar tu voto?", "Cuando lo envíes ya no podrás cambiarlo.", "Enviar mi voto", { no: "Seguir eligiendo", html: `<ol class="p-resumen">${sel.map((x, i) => `<li><b>${i + 1}</b><span>${esc(nominado(cat, x).titulo)}</span><small>${plural(PUNTOS[i], "punto", "puntos")}</small></li>`).join("")}</ol>` });
      if (!si || !pap.isConnected) return;
      estado = "enviando"; pintaTodo(); const e = await API.votar(id, sel.slice()); votada = !!S.votos[id]?.length; if (votada) apunta(id, []);
      if (e) avisa(e.message, true); if (!pap.isConnected) { if (location.hash.startsWith("#/votar")) pinta(); return; }
      estado = votada ? "" : "error"; if (!votada) return pintaTodo();
      sel = S.votos[id].filter((x) => nominado(cat, x)).slice(0, M); puede = false; desplegada = false; cae = true; $(".categoria").classList.add("solo-leer"); $$(".elegir").forEach((b) => b.remove()); pintaTodo(); cae = false; $("footer a", pap).focus({ preventScroll: true });
      if (!e) avisa(`Voto enviado en ${cat.nombre}`);
    }
    function pintaEstado() { const e = $(".p-estado", pap); e.className = "p-estado " + (votada ? "guardado" : estado); e.innerHTML = votada ? '<span class="oculto">Voto enviado</span>' : estado === "enviando" ? "Enviando" : !puede ? "Votación cerrada" : estado === "error" ? "No se ha enviado" : sel.length ? "Sin enviar" : ""; }
    function pintaTodo() {
      $$(".nominado").forEach((el) => { const p = sel.indexOf(el.dataset.n), b = $(".elegir", el), n = nominado(cat, el.dataset.n); el.classList.toggle("elegido", p >= 0); $(".n-puesto", el).textContent = p >= 0 ? p + 1 : "";
        if (b) { b.textContent = p >= 0 ? "Quitar" : sel.length >= M ? "Top completo" : `Poner el ${ord(sel.length)}`; b.classList.toggle("puesto-si", p >= 0); b.setAttribute("aria-label", `${b.textContent}: ${n.titulo}`); b.setAttribute("aria-pressed", p >= 0); b.classList.toggle("lleno", p < 0 && sel.length >= M); } });
      pap.innerHTML = `<button type="button" class="p-tira" aria-expanded="${desplegada}" aria-label="${desplegada ? "Cerrar" : "Abrir"} tu top ${M}">${Array.from({ length: M }, (_, i) => { const n = nominado(cat, sel[i]); return `<span class="${n ? "" : "hueco"}">${n ? mediaDe(cat, n) : i + 1}</span>`; }).join("")}</button>
        <div class="p-dentro"><header><h2>Tu top ${M}</h2><p class="p-estado" role="status"></p>${votada ? sello(cae) : ""}</header>
        <ol>${Array.from({ length: M }, (_, i) => { const n = nominado(cat, sel[i]); return n ? `<li class="puesto" data-i="${i}">${puede ? `<span class="p-asa" aria-hidden="true">${icono("asa")}</span>` : ""}<b class="p-num">${i + 1}</b><span class="p-foto">${mediaDe(cat, n)}</span><span class="p-titulo">${esc(n.titulo)}<small>${plural(PUNTOS[i], "punto", "puntos")}</small></span>
            ${puede ? `<span class="p-botones"><button type="button" data-mueve="-1" aria-label="Subir ${esc(n.titulo)}" ${i ? "" : "disabled"}>${icono("subir")}</button><button type="button" data-mueve="1" aria-label="Bajar ${esc(n.titulo)}" ${i < sel.length - 1 ? "" : "disabled"}>${icono("bajar")}</button><button type="button" data-fuera aria-label="Quitar ${esc(n.titulo)}">${icono("quitar")}</button></span>` : ""}</li>`
          : votada ? "" : `<li class="puesto hueco"><b class="p-num">${i + 1}</b><span class="p-titulo">${puede ? `Elige tu ${ord(i)}` : "Vacío"}<small>${plural(PUNTOS[i], "punto", "puntos")}</small></span></li>`; }).join("")}</ol></div>
        <footer>${puede ? `<a class="linea oscura" href="${sigue}" aria-label="Saltar ${esc(cat.nombre)} y seguir${tras ? ` con ${esc(tras.nombre)}` : ""}">Saltar</a><button type="button" class="billete oscuro" data-envia ${sel.length === M && estado !== "enviando" ? "" : "disabled"}>Enviar mi voto</button><p class="p-nota">${sel.length < M ? `${sel.length ? `Te ${M - sel.length === 1 ? "falta uno" : `faltan ${M - sel.length}`}` : `Elige ${M}`} para poder enviarlo. Así todos repartimos los mismos puntos.` : "Cuenta solo para esta categoría. Una vez enviado, no se puede cambiar."}</p>`
          : `${votada ? `<span class="p-ok">${icono("hecho")}Votada</span>` : ""}<a class="billete oscuro" href="${sigue}">${tras ? `<span class="largo">Siguiente: ${esc(tras.nombre)}</span><span class="corto">Siguiente</span>` : "Ver mis votos"}</a>`}</footer>`;
      pap.classList.toggle("votada", votada); const en = $("[data-envia]", pap); if (en) en.onclick = envia;
      pap.classList.toggle("abierta", desplegada); pintaEstado(); $(".p-tira", pap).onclick = () => { desplegada = !desplegada; pintaTodo(); };
      $$("[data-mueve]", pap).forEach((b) => { b.onclick = () => { const i = +b.closest("li").dataset.i, j = i + +b.dataset.mueve, s = sel.slice(); [s[i], s[j]] = [s[j], s[i]]; cambia(s); $(`li[data-i="${j}"] [data-mueve="${b.dataset.mueve}"]:not(:disabled)`, pap)?.focus(); }; });
      $$("[data-fuera]", pap).forEach((b) => { b.onclick = () => cambia(sel.filter((_, k) => k !== +b.closest("li").dataset.i)); });
      if (puede) $$(".puesto[data-i] .p-asa", pap).forEach(arrastra);
    }
    // ---- arrastrar para ordenar
    function arrastra(asa) {
      asa.onpointerdown = (e) => {
        e.preventDefault(); const li = asa.closest("li"), ls = $$(".puesto[data-i]", pap), i = +li.dataset.i, alto = ls.length > 1 ? ls[1].offsetTop - ls[0].offsetTop : li.offsetHeight, y0 = e.clientY; let j = i; asa.setPointerCapture(e.pointerId); li.classList.add("volando");
        asa.onpointermove = (m) => { const d = Math.max(-i * alto, Math.min((ls.length - 1 - i) * alto, m.clientY - y0)); li.style.transform = `translateY(${d}px)`; j = Math.round(i + d / alto); ls.forEach((o, k) => { if (o !== li) o.style.transform = k > i && k <= j ? `translateY(${-alto}px)` : k < i && k >= j ? `translateY(${alto}px)` : ""; }); };
        asa.onpointerup = asa.onpointercancel = () => { asa.onpointermove = asa.onpointerup = asa.onpointercancel = null; if (j === i) return pintaTodo(); const s = sel.slice(); s.splice(j, 0, s.splice(i, 1)[0]); cambia(s); };
      };
    }
    $$("[data-elige]").forEach((b) => { b.onclick = () => elige(b.closest(".nominado").dataset.n); });
    // ---- ver el clip en grande
    const conMedia = orden.filter((n) => n.video || n.imagen); let viendo = 0;
    function abre(k) {
      viendo = (k + conMedia.length) % conMedia.length; const n = conMedia[viendo], p = sel.indexOf(n.id);
      visor.innerHTML = `<div class="visor-media">${n.video ? `<video src="${esc(n.video)}" ${n.poster ? `poster="${esc(n.poster)}"` : ""} controls autoplay playsinline></video>` : `<img src="${esc(n.imagen)}" alt="${esc(n.titulo)}">`}</div>
        <div class="visor-pie"><div><h2>${esc(n.titulo)}</h2>${deQue(n) ? `<p>${esc(deQue(n))}</p>` : ""}</div>
        <div class="visor-botones">${conMedia.length > 1 ? `<button type="button" class="redondo" data-otro="-1" aria-label="Anterior">${icono("atras")}</button><button type="button" class="redondo" data-otro="1" aria-label="Siguiente">${icono("delante")}</button>` : ""}
          ${puede ? `<button type="button" class="${p >= 0 ? "linea" : "billete"}" data-pon ${p < 0 && sel.length >= M ? "disabled" : ""}>${p >= 0 ? `Es tu ${ord(p)}. Quitar` : sel.length >= M ? "Top completo" : `Poner el ${ord(sel.length)}`}</button>` : votada && p >= 0 ? `<b class="visor-tuyo">Tu ${ord(p)}</b>` : ""}</div>
        <button type="button" class="redondo visor-cierra" aria-label="Cerrar">${icono("quitar")}</button></div>`;
      if (!visor.open) visor.showModal(); $(".visor-cierra", visor).onclick = () => visor.close(); $$("[data-otro]", visor).forEach((b) => { b.onclick = () => abre(viendo + +b.dataset.otro); }); const pon = $("[data-pon]", visor); if (pon) pon.onclick = () => { elige(n.id); const v = $("video", visor), t = v?.currentTime, par = v?.paused; abre(viendo); const w = $("video", visor); if (w && t) { w.currentTime = t; if (par) w.pause(); } };
      $("video", visor)?.play().catch(() => {});
    }
    visor.onclose = () => { visor.innerHTML = ""; }; visor.onclick = (e) => { if (e.target === visor) visor.close(); };
    visor.onkeydown = (e) => { if (e.target.tagName === "VIDEO") return; if (e.key === "ArrowRight") abre(viendo + 1); if (e.key === "ArrowLeft") abre(viendo - 1); };
    $$("[data-abre]").forEach((b) => { const n = nominado(cat, b.closest(".nominado").dataset.n); b.onclick = () => abre(conMedia.indexOf(n)); if (!n.video) return; let t = 0;
      b.onpointerenter = (e) => { if (e.pointerType !== "mouse") return; t = setTimeout(() => { const v = document.createElement("video"); v.src = n.video; v.muted = true; v.loop = true; v.playsInline = true; v.className = "n-previa"; v.oncanplay = () => v.classList.add("ver"); b.append(v); v.play().catch(() => {}); }, 260); };
      b.onpointerleave = () => { clearTimeout(t); $(".n-previa", b)?.remove(); }; });
    pintaTodo();
  }

  /** el sello que pone Paco, el revisor, cuando el voto llega */
  const sello = (cae) => `<svg class="sello ${cae ? "cae" : ""}" viewBox="0 0 220 220" aria-hidden="true"><defs>
      <path id="s-arriba" d="M34 110a76 76 0 0 1 152 0"/><path id="s-abajo" d="M22.500 110a87.500 87.500 0 0 0 175 0"/>
      <clipPath id="s-fuera"><path d="M0 0h220v80H0zM0 140h220v80H0z"/></clipPath>
      <filter id="s-tinta" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="4" result="g"/><feDisplacementMap in="SourceGraphic" in2="g" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5.500 4.320"/><feComposite in="d" operator="in"/></filter></defs>
    <g filter="url(#s-tinta)" fill="none" stroke="currentColor"><g clip-path="url(#s-fuera)"><circle cx="110" cy="110" r="103" stroke-width="6"/><circle cx="110" cy="110" r="65" stroke-width="3"/></g><path d="M5 80h210M5 140h210" stroke-width="5"/>
      <g fill="currentColor" stroke="none"><text class="s-aro"><textPath href="#s-arriba" startOffset="50%">PACO, REVISOR</textPath></text><text class="s-aro"><textPath href="#s-abajo" startOffset="50%">MOTY 2026</textPath></text><text class="s-voto" x="110" y="128">VOTADO</text></g></g></svg>`;

  // ================================================================ resultados
  const barra = (f) => `<span class="barra" aria-hidden="true"><i class="b-j" style="width:${Math.max(0, f.nota_jurado)}%"></i><i class="b-p" style="width:${Math.max(0, f.nota_publico)}%"></i></span>`;
  const pesoTexto = (f) => f.cuenta_publico ? `Jurado ${S.ajustes.peso_jurado} % y público ${100 - S.ajustes.peso_jurado} %, con ${plural(f.votos_publico, "voto", "votos")} del público.` : `Decidió el jurado: el público no llegó a ${S.ajustes.min_publico} votos.`;
  function tabla(cat, filas, desde = 0) { return `<ol class="tabla" start="${desde + 1}">${filas.slice(desde).map((f) => `<li><b class="t-p">${f.puesto}</b><span class="t-n">${esc(nominado(cat, f.nominado)?.titulo || f.nominado)}${barra(f)}</span><span class="t-v">${num(f.nota)}</span></li>`).join("")}</ol>`; }
  async function vistaResultados(datos) {
    const r = agrupar(datos || await API.resultados()), cs = votables(), ab = cs.filter((c) => revelada(c.id)), ce = cs.filter((c) => !revelada(c.id));
    if (!location.hash.startsWith("#/resultados")) return; const firma = JSON.stringify([ab.map((c) => c.id), ce.map((c) => c.id), r]); if (vistaResultados.f === firma && $(".resultados")) return; vistaResultados.f = firma;
    app.innerHTML = `<section class="resultados"><header class="cabeza ${ab.length ? "" : "con-sobre"}"><div><h1>${ab.length ? "Los ganadores" : "Los sobres siguen cerrados"}</h1>
        <p class="entradilla">${!ab.length ? `Se abren uno a uno durante la gala${C.FECHA_GALA ? `, el ${fecha(C.FECHA_GALA)}` : ""}. Esta página se actualiza sola.` : ce.length ? `${ce.length === 1 ? "Queda un sobre" : `Quedan ${ce.length} sobres`} por abrir.` : "La nota va de 0 a 100. Un 100 sería ser el primero de todo el mundo."}</p>
        ${ab.length ? '<p class="leyenda"><span><i class="b-j"></i>Jurado</span><span><i class="b-p"></i>Público</span></p>' : cs.some(porVotar) ? '<a class="billete" href="#/votar">Votar mientras tanto</a>' : ""}</div>${ab.length ? "" : `<img src="img/sobre.webp?v=${V}" alt="">`}</header>
      ${ab.sort((a, b) => !!b.principal - !!a.principal).map((c) => { const f = r[c.id] || []; if (!f.length) return `<article class="premio vacio"><h2>${esc(c.nombre)}</h2><p>Nadie votó en esta categoría.</p></article>`;
        const g = f.filter((x) => x.puesto === 1), n = nominado(c, g[0].nominado); return `<article class="premio ${c.principal ? "principal" : c.tipo === "personaje" ? "alto" : ""}"><div class="premio-media ${c.tipo === "juego" ? "logo" : ""}">${n.video ? `<video src="${esc(n.video)}" ${n.poster ? `poster="${esc(n.poster)}"` : ""} controls playsinline preload="none"></video>` : mediaDe(c, n)}</div>
          <div class="premio-texto"><h2>${esc(c.nombre)}</h2><p class="premio-ganador">${esc(g.map((x) => nominado(c, x.nominado).titulo).join(" y "))}</p><p class="premio-nota"><b>${num(g[0].nota)}</b>${g.length > 1 ? "Empate" : "sobre 100"}</p>${g[0].mayoria ? `<p class="mayoria">Mayoría absoluta <span>El primero para el ${num(g[0].apoyo, 0)} % de los votos</span></p>` : ""}${barra(g[0])}${f.length > g.length ? tabla(c, f, g.length) : ""}<p class="ayuda">${pesoTexto(g[0])} ${empate(f)}</p></div></article>`; }).join("")}
      ${ce.length ? `<ul class="sobres">${ce.map((c) => `<li><img src="img/sobre.webp?v=${V}" alt="" loading="lazy"><span>${esc(c.nombre)}</span></li>`).join("")}</ul>` : ""}${cs.length ? "" : '<p class="vacio-texto">Cuando haya nominados y votos, los ganadores saldrán aquí.</p>'}</section>`;
  }

  // ================================================================ panel de Javier
  const P = { pestana: "vivo", cat: null };
  function pregunta(titulo, texto, si, { peligro, no = "Cancelar", html = "" } = {}) {
    return new Promise((ok) => { const d = document.createElement("dialog"); d.className = "pregunta"; d.setAttribute("aria-label", titulo); d.innerHTML = `<h2>${esc(titulo)}</h2>${html}<p>${esc(texto)}</p><div><button type="button" class="linea oscura" value="no">${esc(no)}</button><button type="button" class="${peligro ? "peligro" : "billete oscuro"}" value="si">${esc(si)}</button></div>`; document.body.append(d); d.showModal(); d.onclick = (e) => { if (e.target.value) d.close(e.target.value); }; d.onclose = () => { d.remove(); ok(d.returnValue === "si"); }; });
  }
  const ajusta = async (c, bien) => { const e = await API.cambiarAjustes(c); avisa(e ? "No se ha podido cambiar: " + e.message : bien, !!e); if (!e) vistaPanel(); };
  async function vistaPanel(x) {
    parar(); if (!S.ficha?.es_admin) { app.innerHTML = '<section class="aviso-pagina"><h1>Esta página es del organizador</h1><p>Entra con la cuenta de Javier para ver el panel.</p><a class="linea" href="#/">Volver a la portada</a></section>'; return; }
    const a = S.ajustes, T = { vivo: "Resultados en directo", gala: "Gala", jurado: "Jurado", categorias: "Categorías", clips: "Clips", cuentas: "Cuentas" }; if (T[x]) P.pestana = x;
    app.innerHTML = `<section class="panel"><header class="cabeza panel-cabeza"><div><h1>Panel</h1><p class="entradilla">Solo lo ves tú.</p></div>
      <div class="cierre ${a.votacion_abierta ? "" : "cerrado"}"><p><b>${a.votacion_abierta ? "La votación está abierta" : "La votación está cerrada"}</b><span>${a.votacion_abierta ? "Al cerrarla, nadie más podrá votar." : "Ya no entran más votos. Puedes hacer la gala."}</span></p>
        ${a.votacion_abierta ? `<button type="button" class="peligro" id="cerrar">${icono("candado")}Cerrar votaciones</button>` : '<button type="button" class="linea" id="abrir">Volver a abrirlas</button>'}</div></header>
      <nav class="pestanas" aria-label="Apartados del panel">${Object.entries(T).map(([k, t]) => `<button type="button" data-p="${k}" ${P.pestana === k ? 'aria-current="true"' : ""}>${t}</button>`).join("")}</nav><div class="panel-cuerpo"></div></section>`; const pt = $(".pestanas"), pa = $("[aria-current]", pt); pt.scrollLeft = pa.offsetLeft - (pt.clientWidth - pa.offsetWidth) / 2;
    if ($("#cerrar")) $("#cerrar").onclick = async () => { if (await pregunta("¿Cerrar las votaciones?", "Nadie más podrá votar. Si te equivocas, puedes volver a abrirlas.", "Cerrar votaciones", { peligro: true })) ajusta({ votacion_abierta: false }, "Votaciones cerradas"); };
    if ($("#abrir")) $("#abrir").onclick = async () => { if (await pregunta("¿Volver a abrir las votaciones?", "Se podrá votar en las categorías que cada uno tenga pendientes. Los votos ya enviados no cambian.", "Abrir votaciones")) ajusta({ votacion_abierta: true }, "Votaciones abiertas"); };
    $$("[data-p]").forEach((b) => { b.onclick = () => { P.pestana = b.dataset.p; vistaPanel(); }; }); ({ vivo: panelVivo, gala: panelGala, jurado: panelJurado, categorias: panelCategorias, clips: panelClips, cuentas: panelCuentas })[P.pestana]($(".panel-cuerpo"));
  }
  function panelVivo(caja) {
    const cs = votables(); if (!cs.length) { caja.innerHTML = '<p class="vacio-texto">Aún no hay categorías con nominados.</p>'; return; } if (!cs.some((c) => c.id === P.cat)) P.cat = cs[0].id; let vivo = true, firma = "";
    caja.innerHTML = '<div class="vivo"><ul class="vivo-lista"></ul><div class="vivo-detalle"></div></div>'; alSalir(() => { vivo = false; });
    let r = {}; const pinta_ = () => {
      $(".vivo-lista", caja).innerHTML = cs.map((c) => { const f = r[c.id] || [], g = f.filter((x) => x.puesto === 1), n0 = f[0]; return `<li><button type="button" data-c="${esc(c.id)}" ${P.cat === c.id ? 'aria-current="true"' : ""}><span>${esc(c.nombre)}</span><small>${n0 && n0.nota > 0 ? `${esc(g.map((x) => nominado(c, x.nominado).titulo).join(" y "))}, ${num(n0.nota)}` : "Sin votos del jurado"}</small></button></li>`; }).join("");
      $$("[data-c]", caja).forEach((b) => { b.onclick = () => { P.cat = b.dataset.c; pinta_(); }; });
      const c = categoria(P.cat), f = r[P.cat] || [], n = f[0], nj = n?.votos_jurado || 0, np = n?.votos_publico || 0, min = S.ajustes.min_publico, resto = c.nominados.filter((x) => !f.some((y) => y.nominado === x.id));
      $(".vivo-detalle", caja).innerHTML = `<h2>${esc(c.nombre)}</h2><dl class="cuantos"><div><dt>Jurado</dt><dd>${nj} de ${S.jurado.length}</dd></div><div><dt>Público</dt><dd>${plural(np, "voto", "votos")}</dd></div><div><dt>Peso ahora</dt><dd>${!n ? "Sin votos" : n.cuenta_publico ? (nj ? `${S.ajustes.peso_jurado} % y ${100 - S.ajustes.peso_jurado} %` : "Solo público") : "Solo jurado"}</dd></div></dl>
        <p class="ayuda">${n?.cuenta_publico ? "El público ya cuenta." : `${np ? `Faltan ${min - np} ${min - np === 1 ? "voto" : "votos"} del público` : `Hacen falta ${min} votos del público`} para que cuente su ${100 - S.ajustes.peso_jurado} %.`}${nj > 0 && nj < S.jurado.length ? " La parte de quien falta del jurado se reparte entre los que han votado." : ""}</p>
        ${f.length ? '<p class="leyenda"><span><i class="b-j"></i>Jurado</span><span><i class="b-p"></i>Público</span></p>' + tabla(c, f) + (empate(f) ? `<p class="ayuda">${empate(f)}</p>` : "") : '<p class="vacio-texto">Nadie ha votado aún en esta categoría.</p>'}${resto.length && f.length ? `<p class="ayuda">Sin ningún voto: ${esc(lista_(resto.map((x) => x.titulo)))}.</p>` : ""}
        <p class="ayuda secreto">${icono("candado")}Se actualiza solo cada 4 segundos. No se muestra quién ha votado.</p>`; };
    (async function ciclo() { while (vivo) { if (!document.hidden) { try { const d = await API.enVivo(); if (!vivo) return; const x = JSON.stringify(d); if (x !== firma) { firma = x; r = agrupar(d); pinta_(); } } catch (e) { if (!firma) $(".vivo-detalle", caja).innerHTML = `<p class="error">No se han podido leer los resultados: ${esc(e.message)}</p>`; } } await window.MOTY.espera(4000); } })();
  }
  function panelGala(caja) {
    const a = S.ajustes, Q = window.MOTY_PASOS(), i = Math.min(a.gala_paso || 0, Q.length - 1), N = (x) => x ? window.MOTY_PASO_NOMBRE[x.t] + (x.cat ? `, ${categoria(x.cat).nombre}` : "") : "Fin";
    caja.innerHTML = `<div class="dos"><section><h2>Mando de la gala</h2><p>Abre la <a href="gala.html" target="_blank" rel="noopener">pantalla de la gala</a> en el PC que emite y pulsa F para verla a pantalla completa. Desde aquí la mandas con el móvil.</p>
        ${a.votacion_abierta ? '<p class="ojo">La votación sigue abierta. Ciérrala antes de empezar para que nadie vote a media gala.</p>' : ""}
        <div class="mando"><p><small>Ahora en pantalla, ${i + 1} de ${Q.length}</small><b>${esc(N(Q[i]))}</b><small>Después: ${esc(N(Q[i + 1]))}</small></p><div><button type="button" class="linea" data-g="-1" ${i ? "" : "disabled"}>Atrás</button><button type="button" class="billete" data-g="1" ${Q[i + 1] ? "" : "disabled"}>Siguiente</button></div>
        <button type="button" class="enlace" data-g="0">Volver a la portada</button></div></section>
      <section><h2>Sobres abiertos</h2><p>Al llegar a «¡Ganador!» el sobre se abre solo en Resultados. También puedes abrirlos a mano.</p><ul class="interruptores">${votables().map((c) => { const si = a.categorias_reveladas.includes(c.id); return `<li><label><span>${esc(c.nombre)}</span><input type="checkbox" role="switch" data-r="${esc(c.id)}" ${si ? "checked" : ""}></label></li>`; }).join("")}
        <li class="todos"><label><span>Enseñar todos los resultados</span><input type="checkbox" role="switch" id="publicos" ${a.resultados_publicos ? "checked" : ""}></label></li></ul></section></div>`;
    $$("[data-g]", caja).forEach((b) => { b.onclick = async () => { const d = +b.dataset.g, k = d ? Math.max(0, Math.min(Q.length - 1, i + d)) : 0, c = { gala_paso: k }, p = Q[k]; if (p.t === "ganador" && !a.categorias_reveladas.includes(p.cat)) c.categorias_reveladas = [...a.categorias_reveladas, p.cat]; const e = await API.cambiarAjustes(c); if (e) avisa("No se ha podido: " + e.message, true); vistaPanel(); }; });
    $$("[data-r]", caja).forEach((x) => { x.onchange = () => { const s = new Set(a.categorias_reveladas); x.checked ? s.add(x.dataset.r) : s.delete(x.dataset.r); ajusta({ categorias_reveladas: [...s] }, x.checked ? "Sobre abierto" : "Sobre cerrado"); }; });
    $("#publicos").onchange = async (e) => { if (e.target.checked && !(await pregunta("¿Enseñar todos los resultados?", "Cualquiera que entre en la web verá todos los ganadores.", "Enseñarlos"))) { e.target.checked = false; return; } ajusta({ resultados_publicos: e.target.checked }, e.target.checked ? "Resultados a la vista" : "Resultados ocultos"); };
  }
  async function panelJurado(caja) {
    caja.innerHTML = '<p class="cargando">Cargando</p>'; const [js, cu] = await Promise.all([API.jurado(), API.cuentas()]); if (!caja.isConnected) return; const nom = (e) => cu.find((c) => c.email === e)?.nombre;
    caja.innerHTML = `<h2>Los cuatro del jurado</h2><p>Escribe el correo con el que entra cada uno. En cuanto entre con esa cuenta, su voto pesará un ${num(S.ajustes.peso_jurado / 4, 0)} %. Nadie más ve estos correos.</p>
      <datalist id="correos">${cu.map((c) => `<option value="${esc(c.email)}">${esc(c.nombre)}</option>`).join("")}</datalist>
      <ul class="plazas">${js.map((j) => `<li><form data-plaza="${j.plaza}" novalidate><label><span>Nombre</span><input name="nombre" maxlength="24" value="${esc(j.nombre)}" required></label><label class="ancho"><span>Correo</span><input name="email" type="email" list="correos" autocomplete="off" value="${esc(j.email || "")}" placeholder="Sin asignar"></label><button type="submit" class="linea">Guardar</button>
        <p class="ayuda ${j.email ? (nom(j.email) ? "bien" : "") : "falta"}">${!j.email ? "Falta su correo: de momento su voto contaría como público." : nom(j.email) ? `Ya ha entrado, como ${esc(nom(j.email))}.` : "Aún no ha entrado en la web."}</p></form></li>`).join("")}</ul>`;
    $$("form[data-plaza]", caja).forEach((f) => { f.onsubmit = async (e) => { e.preventDefault(); const er = await API.guardarJurado(+f.dataset.plaza, f.nombre.value.trim(), f.email.value.trim()); if (er) return avisa(er.message, true); await API.nombresJurado(); await API.sesion(); avisa(`${f.nombre.value.trim()}: guardado`); vistaPanel(); }; });
  }
  async function panelCategorias(caja) {
    const o = S.ajustes.categorias_ocultas;
    const dibuja = (n) => {
      caja.innerHTML = `<h2>Qué categorías salen</h2><p>Apaga las que no quieras: desaparecen de la web y de la gala. Sus votos no se borran, así que puedes volver a encenderlas.</p>
        <ul class="interruptores una">${window.MOTY.todas().map((c) => `<li><label><span>${esc(c.nombre)}<small>${lista(c) ? plural(c.nominados.length, "nominado", "nominados") : `${plural((c.nominados || []).length, "nominado", "nominados")}, ${c.estado ? `${esc(c.estado.toLowerCase())}: no se puede votar` : `y hacen falta al menos ${C.MIN_NOMINADOS || 3} para votar`}`}</small></span><input type="checkbox" role="switch" data-o="${esc(c.id)}" ${o.includes(c.id) ? "" : "checked"}></label>${n[c.id] ? `<button type="button" class="enlace" data-vacia="${esc(c.id)}">Borrar ${n[c.id] === 1 ? "su voto" : `sus ${n[c.id]} votos`}</button>` : ""}</li>`).join("")}</ul>`;
      $$("[data-o]", caja).forEach((x) => { x.onchange = () => { const s = new Set(o); x.checked ? s.delete(x.dataset.o) : s.add(x.dataset.o); ajusta({ categorias_ocultas: [...s] }, x.checked ? "Categoría encendida" : "Categoría apagada"); }; });
      $$("[data-vacia]", caja).forEach((b) => { b.onclick = async () => { const c = categoria(b.dataset.vacia); if (!(await pregunta(`¿Borrar los votos de ${c.nombre}?`, "Se borran todos, también los del jurado, y cada uno podrá votar otra vez en esta categoría. Hazlo si cambias sus nominados. No se puede deshacer.", "Borrar los votos", { peligro: true }))) return; const e = await API.vaciarVotos(c.id); if (!e) delete S.votos[c.id]; avisa(e ? "No se han podido borrar: " + e.message : `${c.nombre} vuelve a estar a cero`, !!e); P.n = null; vistaPanel(); }; });
    };
    dibuja(P.n || {}); try { const n = {}; (await API.enVivo()).forEach((f) => { n[f.categoria] = f.votos_jurado + f.votos_publico; }); if (caja.isConnected && JSON.stringify(n) !== JSON.stringify(P.n)) { P.n = n; dibuja(n); } } catch (e) { /* sin recuento solo faltan los botones de borrar */ }
  }
  /** cada clip y cada foto una sola vez, por juegos y con su número: sirve para hablar de ellos («el 45») aunque estén en varias categorías */
  function numerados() {
    const clips = new Map(), fotos = new Map(), juegos = new Map(); let k = 0;
    (window.MITICOS?.categorias || []).forEach((c) => { const d = { clip: clips, foto: fotos }[c.tipo]; if (d) (c.nominados || []).forEach((n) => { if (!d.has(n.id)) d.set(n.id, { ...n, en: [] }); d.get(n.id).en.push(c.nombre); }); });
    clips.forEach((n) => juegos.set(n.juego, [...(juegos.get(n.juego) || []), n]));
    const g = [...juegos].sort((a, b) => b[1].length - a[1].length); if (fotos.size) g.push(["Fotos nostálgicas", [...fotos.values()]]);
    return g.map(([nombre, l]) => ({ nombre, l: l.map((n) => ({ ...n, k: ++k })) }));
  }
  function panelClips(caja) {
    const G = numerados(), todos = G.flatMap((g) => g.l); let viendo = 0;
    caja.innerHTML = `<h2>Todos los clips</h2><p>Cada uno con su número. Pulsa para verlo y pasa de uno a otro con las flechas.</p>
      <nav class="saltos" aria-label="Ir a un juego">${G.map((g, i) => `<button type="button" data-salto="${i}">${esc(g.nombre)}<small>${g.l.length > 1 ? `${g.l[0].k} a ${g.l[g.l.length - 1].k}` : g.l[0].k}</small></button>`).join("")}</nav>
      ${G.map((g) => `<section class="grupo"><h2>${esc(g.nombre)}</h2><div class="nominados de-lista">${g.l.map((n) => `<article class="nominado"><div class="n-media"><button type="button" class="n-ver" data-k="${n.k}" aria-label="${n.video ? "Ver" : "Ampliar"} el ${n.k}, ${esc(n.titulo)}"><img src="${esc(n.poster || n.imagen)}" alt="" loading="lazy"><span class="n-play">${icono(n.video ? "ver" : "ampliar")}</span></button><b class="n-num" aria-hidden="true">${n.k}</b></div><h3>${esc(n.titulo)}</h3></article>`).join("")}</div></section>`).join("")}<dialog class="visor" aria-label="Clip" tabindex="-1"></dialog>`;
    const visor = $(".visor", caja);
    function abre(i) {
      viendo = (i + todos.length) % todos.length; const n = todos[viendo];
      visor.innerHTML = `<div class="visor-media">${n.video ? `<video src="${esc(n.video)}" ${n.poster ? `poster="${esc(n.poster)}"` : ""} controls autoplay playsinline></video>` : `<img src="${esc(n.imagen)}" alt="${esc(n.titulo)}">`}</div>
        <div class="visor-pie"><b class="n-num">${n.k}</b><div><h2>${esc(n.titulo)}</h2><p>Sale en ${esc(lista_(n.en))}</p></div>
        <div class="visor-botones"><button type="button" class="redondo" data-otro="-1" aria-label="Anterior">${icono("atras")}</button><button type="button" class="redondo" data-otro="1" aria-label="Siguiente">${icono("delante")}</button></div>
        <button type="button" class="redondo visor-cierra" aria-label="Cerrar">${icono("quitar")}</button></div>`;
      if (!visor.open) visor.showModal(); $(".visor-cierra", visor).onclick = () => visor.close(); $$("[data-otro]", visor).forEach((b) => { b.onclick = () => { abre(viendo + +b.dataset.otro); $(`[data-otro="${b.dataset.otro}"]`, visor).focus(); }; });
      visor.focus({ preventScroll: true }); $("video", visor)?.play().catch(() => {});
    }
    visor.onclose = () => { visor.innerHTML = ""; const b = $(`[data-k="${todos[viendo].k}"]`, caja); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: "nearest" }); };
    visor.onclick = (e) => { if (e.target === visor) visor.close(); };
    visor.onkeydown = (e) => { if (e.target.tagName === "VIDEO") return; if (e.key === "ArrowRight") abre(viendo + 1); if (e.key === "ArrowLeft") abre(viendo - 1); };
    $$("[data-k]", caja).forEach((b) => { b.onclick = () => abre(+b.dataset.k - 1); });
    $$("[data-salto]", caja).forEach((b) => { b.onclick = () => $$(".grupo", caja)[+b.dataset.salto].scrollIntoView({ block: "start" }); });
  }
  async function panelCuentas(caja) {
    caja.innerHTML = '<p class="cargando">Cargando</p>'; const [cu, js] = await Promise.all([API.cuentas(), API.jurado()]); if (!caja.isConnected) return; const j = new Set(js.map((x) => x.email));
    caja.innerHTML = `<h2>${plural(cu.length, "cuenta", "cuentas")}</h2><p>Aquí no se ve quién ha votado. Si quitas una cuenta, se borran también sus votos.</p>
      <ul class="interruptores una"><li><label><span>Dejar que entre gente nueva<small>${S.ajustes.registro_abierto ? "Cualquiera con el enlace puede entrar y votar." : "Solo entran las cuentas de la lista y el jurado."}</small></span><input type="checkbox" role="switch" id="registro" ${S.ajustes.registro_abierto ? "checked" : ""}></label></li></ul>
      <ul class="cuentas">${cu.map((c) => `<li><span><b>${esc(c.nombre)}</b><small>${esc(c.email)}</small></span><em>${c.es_admin ? "Organizador" : j.has(c.email) ? "Jurado" : "Público"}</em>${c.email === correo() ? "" : `<button type="button" class="enlace" data-q="${esc(c.email)}" data-n="${esc(c.nombre)}">Quitar</button>`}</li>`).join("")}</ul>`;
    $("#registro").onchange = (e) => ajusta({ registro_abierto: e.target.checked }, e.target.checked ? "Inscripción abierta" : "Inscripción cerrada");
    $$("[data-q]", caja).forEach((b) => { b.onclick = async () => { if (!(await pregunta(`¿Quitar a ${b.dataset.n}?`, "Se borran su cuenta y sus votos. No se puede deshacer.", "Quitar", { peligro: true }))) return; const e = await API.quitarCuenta(b.dataset.q); avisa(e ? e.message : `${b.dataset.n} ya no está`, !!e); vistaPanel(); }; });
  }

  // ================================================================ moverse por la web
  function parar() { limpiar.splice(0).forEach((f) => { try { f(); } catch (e) { /* nada */ } }); }
  const NOMBRE = { "": "MOTY 2026", reglas: "Así se decide", votar: "Tus votos", resultados: "Resultados", panel: "Panel", entrar: "Entrar" };
  function pinta() {
    parar(); vistaResultados.f = ""; const [r = "", x] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent), ruta = r in NOMBRE ? r : r === "admin" ? "panel" : "";
    document.body.dataset.ruta = ruta === "votar" && x ? "categoria" : ruta || "inicio"; cabecera(ruta || "inicio"); document.title = ruta ? `${ruta === "votar" && x && categoria(x) ? categoria(x).nombre : NOMBRE[ruta]} | MOTY 2026` : "MOTY 2026, Míticos Of The Year";
    if (ruta !== "reglas") scrollTo(0, 0);
    ({ "": () => vistaInicio(), reglas: () => vistaInicio("reglas"), votar: () => x ? vistaCategoria(x) : vistaVotar(), resultados: () => { app.innerHTML = '<p class="cargando pagina">Cargando</p>'; vistaResultados(); }, panel: () => vistaPanel(x), entrar: vistaEntrar })[ruta]();
  }
  addEventListener("hashchange", () => { pinta(); app.focus({ preventScroll: true }); });
  async function cargarSesion() { await API.sesion(); await API.misVotos(); cabecera(document.body.dataset.ruta); }

  // cada poco se miran los ajustes: si Javier cierra o cambia algo, se nota sin recargar
  let ultimo = "";
  async function vigila() {
    if (document.hidden) return; const ok = await API.ajustes(); if (!ok) return; const a = S.ajustes, f = JSON.stringify([a.votacion_abierta, a.resultados_publicos, a.categorias_reveladas, a.categorias_ocultas, a.registro_abierto, a.peso_jurado, a.min_publico]);
    const cambio = ultimo && f !== ultimo; ultimo = f; const r = document.body.dataset.ruta; if (r === "resultados") vistaResultados(); else if (cambio && r !== "panel" && r !== "entrar" && !$("dialog[open]")) pinta();
  }
  addEventListener("scroll", () => document.body.classList.toggle("bajado", scrollY > 30), { passive: true });
  setInterval(vigila, 7000); document.addEventListener("visibilitychange", vigila);

  (async function () {
    try { const [hay] = await Promise.all([API.ajustes(), API.nombresJurado(), API.sesion()]); await API.misVotos(); if (!hay) throw 0; } catch (e) { avisa("La votación no responde. Prueba dentro de un rato y, si sigue igual, díselo a Javier.", true); }
    if (/access_token|error_description/.test(window.MOTY.venia)) { const m = decodeURIComponent((window.MOTY.venia.match(/error_description=([^&]+)/) || [])[1] || "").replace(/\+/g, " "); history.replaceState(null, "", location.pathname + "#/votar"); if (m) avisa("El enlace no ha funcionado: " + m, true); }
    ultimo = ""; await vigila(); pinta();
    if (S.usuario && !S.ficha?.nombre && location.hash.startsWith("#/votar")) trasEntrar();
  })();
})();
