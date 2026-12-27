/* MOTY 2026 · datos y utilidades que comparten la web y la gala */
window.MOTY = (function () {
  "use strict";
  const C = window.CONFIG || {};
  const PUNTOS = [10, 7, 5, 3, 1];
  const DEMO = !!window.MOTY_DEMO;
  const venia = location.hash;                                       // si se llega desde el enlace del correo, aquí viene la sesión
  const sb = DEMO ? null : window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
    // Sin bloqueo entre pestañas: el de supabase-js se quedaba atascado y colgaba las peticiones
    auth: { lock: async (_n, _t, fn) => await fn() },
  });

  const S = {
    usuario: null, ficha: null, votos: {}, jurado: [{ plaza: 1, nombre: "Javier" }, { plaza: 2, nombre: "Nacho" }, { plaza: 3, nombre: "Rubén" }, { plaza: 4, nombre: "Moha" }],
    ajustes: { votacion_abierta: true, resultados_publicos: false, registro_abierto: true, categorias_reveladas: [], categorias_ocultas: [], peso_jurado: 60, min_publico: 5, gala_paso: 0 },
  };

  // ---------- utilidades ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n, d = 1) => Number(n || 0).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const ord = (i) => `${i + 1}.º`;
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const conLimite = (p, ms = 15000) => Promise.race([Promise.resolve(p), espera(ms).then(() => ({ data: null, error: { message: "el servidor no responde. Comprueba tu conexión y prueba otra vez" } }))]);

  // ---------- categorías ----------
  const todas = () => (window.MITICOS?.categorias || []).filter((c) => !c.oculta);
  const visibles = () => todas().filter((c) => !S.ajustes.categorias_ocultas.includes(c.id));
  const lista = (c) => !c.estado && (c.nominados || []).length >= (C.MIN_NOMINADOS || 3);        // con «estado» (En proceso) no se vota
  const votables = () => visibles().filter(lista);
  const categoria = (id) => todas().find((c) => c.id === id);
  const nominado = (cat, id) => (cat?.nominados || []).find((n) => n.id === id);
  const maxTop = (cat) => Math.min(5, cat.nominados.length);
  const revelada = (id) => S.ajustes.resultados_publicos || S.ajustes.categorias_reveladas.includes(id);

  // ---------- servidor ----------
  const correo = () => (S.usuario?.email || "").toLowerCase();
  const API = DEMO ? window.MOTY_DEMO(S) : {
    async sesion() {
      const { data: ses } = await sb.auth.getSession();
      S.usuario = ses?.session?.user || null; S.ficha = null;
      if (!S.usuario) return;
      const { data, error } = await conLimite(sb.rpc("mi_ficha"));
      if (error) throw new Error(error.message);
      const f = data?.[0];
      S.ficha = f && f.nombre ? f : f ? { ...f, pendiente: true } : null;
    },
    async ajustes() {
      const { data } = await conLimite(sb.from("ajustes").select("*").eq("id", 1).maybeSingle());
      if (data) S.ajustes = { ...S.ajustes, ...data };
      return !!data;
    },
    async nombresJurado() { const { data } = await conLimite(sb.rpc("nombres_jurado")); if (data?.length) S.jurado = data; },
    async misVotos() {
      if (!S.usuario) { S.votos = {}; return true; }
      const { data } = await conLimite(sb.from("votos").select("categoria, ranking"));
      if (!data) return false;
      S.votos = Object.fromEntries(data.map((r) => [r.categoria, r.ranking])); return true;
    },
    /** Un voto por categoría y definitivo: la base de datos solo deja insertarlo una vez. */
    async votar(cat, ranking) {
      const { error } = await conLimite(sb.from("votos").insert({ email: correo(), categoria: cat, ranking }));
      if (!error) { S.votos[cat] = ranking.slice(); return null; }
      await API.misVotos();                                          // ¿llegó aunque se cortara la conexión, o ya había votado en otro aparato?
      if (S.votos[cat]?.length) return S.votos[cat].join() === ranking.join() ? null : { message: "Ya habías votado en esta categoría. Vale tu primer voto." };
      return /row-level security/i.test(error.message) ? { message: "La votación de esta categoría está cerrada." } : { message: "Tu voto no se ha enviado: " + error.message + "." };
    },
    async vaciarVotos(cat) { const { error } = await conLimite(sb.rpc("vaciar_votos", { cat })); return error; },
    async resultados() { const { data } = await conLimite(sb.rpc("resultados")); return data || []; },
    async enVivo() { const { data, error } = await conLimite(sb.rpc("resultados_en_vivo")); if (error) throw new Error(error.message); return data || []; },
    async cambiarAjustes(c) { const { error } = await conLimite(sb.from("ajustes").update(c).eq("id", 1)); if (!error) S.ajustes = { ...S.ajustes, ...c }; return error; },
    async jurado() { const { data } = await conLimite(sb.from("jurado").select("plaza, nombre, email").order("plaza")); return data || []; },
    async guardarJurado(plaza, nombre, email) { const { error } = await conLimite(sb.rpc("guardar_jurado", { plaza_v: plaza, nombre_v: nombre, correo: email || "" })); return error; },
    async cuentas() { const { data } = await conLimite(sb.from("votantes").select("nombre, email, es_admin").order("nombre")); return data || []; },
    async quitarCuenta(email) { const { error } = await conLimite(sb.rpc("quitar_votante", { correo: email })); return error; },
    async unirme(nombre) { const { error } = await conLimite(sb.rpc("unirme", { nombre_v: nombre })); return error; },
    async puedeEntrar(c) { const { data, error } = await conLimite(sb.rpc("puede_entrar", { correo: c })); return !error && !!data; },
    async enlace(c) { const { error } = await conLimite(sb.auth.signInWithOtp({ email: c, options: { emailRedirectTo: location.origin + location.pathname } })); return error; },
    async google(token, nonce) { const { error } = await conLimite(sb.auth.signInWithIdToken({ provider: "google", token, nonce })); return error; },
    async salir() { await conLimite(sb.auth.signOut(), 5000); },
  };

  // ---------- recuento agrupado por categoría ----------
  /** qué parte de los votos puso a alguien el primero, con los mismos pesos que la nota (jurado y público) */
  function apoyo(f) {
    const j = +f.votos_jurado || 0, p = f.cuenta_publico ? +f.votos_publico || 0 : 0, pj = !j ? 0 : p ? S.ajustes.peso_jurado : 100;
    return (j ? pj * f.primeros_jurado / j : 0) + (p ? (100 - pj) * f.primeros_publico / p : 0);
  }
  function agrupar(filas) {
    const r = {};
    (filas || []).forEach((f) => { (r[f.categoria] = r[f.categoria] || []).push({ ...f, nota: +f.nota, nota_jurado: +f.nota_jurado, nota_publico: +f.nota_publico }); });
    for (const id in r) { const c = categoria(id); r[id] = r[id].filter((f) => c && nominado(c, f.nominado)).sort((a, b) => a.puesto - b.puesto || a.nominado.localeCompare(b.nominado));
      const l = r[id]; l.forEach((f) => { f.apoyo = apoyo(f); });
      const m = l.find((f) => f.apoyo > 50.001);                      // mayoría absoluta: gana directamente, sume lo que sume
      if (m) { const antes = m.puesto; m.mayoria = (+m.votos_jurado || 0) + (m.cuenta_publico ? +m.votos_publico || 0 : 0) > 2; m.pasa = l.some((f) => f.nota > m.nota + .005); l.forEach((f) => { if (f !== m && f.puesto <= antes) f.puesto++; }); m.puesto = 1; l.sort((a, b) => a.puesto - b.puesto); }
    }
    return r;
  }

  /** si dos empatan a nota pero uno queda por delante, se explica por qué */
  const empate = (f) => f[0]?.pasa ? "Otro suma más puntos, pero gana quien fue el primero para más de la mitad." : f.length > 1 && !f[0].mayoria && f[1].puesto > 1 && Math.abs(f[0].nota - f[1].nota) < .006
    ? f[0].primeros_jurado !== f[1].primeros_jurado ? "Empatan a nota. Gana quien tiene más primeros puestos del jurado." : "Empatan a nota y en primeros puestos del jurado. Gana el favorito del público." : "";

  return { C, S, API, DEMO, venia, PUNTOS, esc, num, ord, espera, todas, visibles, lista, votables, categoria, nominado, maxTop, revelada, correo, agrupar, empate };
})();
