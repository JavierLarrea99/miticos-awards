// =============================================================
//  CATEGORÍAS Y NOMINADOS
//  - Para quitar una categoría: bórrala o pon  oculta: true
//  - Para añadir: copia un bloque { ... } y cambia id, nombre y nominados
//  - Los "id" no se pueden repetir y NO se cambian una vez empiece la votación
//  - Una categoría con menos de MIN_NOMINADOS (config.js) se oculta sola
//
//  - fondo: el primer plano del escenario que lleva detrás (carpeta img/escena/p-*.webp)
//
//  Nominado de tipo clip:
//    { id: "c1", titulo: "Me ha mordido", video: "clips/clip-del-ano/c1.mp4",
//      poster: "clips/clip-del-ano/c1.jpg", juego: "Lethal Company", mes: "Marzo" }
//  Nominado de tipo juego:
//    { id: "lethal", titulo: "Lethal Company", imagen: "img/juegos/lethal-company.webp" }
//  Nominado de tipo personaje (imagen vertical 4:5, la ventanilla del tren):
//    { id: "paco", titulo: "Paco", imagen: "img/personajes/paco.webp", juego: "Farming Simulator 22" }
//  Nominado de tipo foto:
//    { id: "f1", titulo: "La primera noche", imagen: "img/fotos/f1.jpg", juego: "Minecraft", mes: "Marzo" }
// =============================================================
window.MITICOS = {
  categorias: [
    {
      id: "clip-del-ano",
      fondo: "letras",
      nombre: "Clip del año",
      descripcion: "El momento que lo resume todo. La categoría reina.",
      principal: true,
      tipo: "clip",
      nominados: [
        // EJEMPLOS sacados de tu vídeo de prueba: cámbialos por los nominados de verdad
        { id: "ej1", titulo: "¡Que me ha mordido!", video: "clips/ejemplo/clip1.mp4", poster: "clips/ejemplo/clip1.jpg", juego: "Lethal Company", mes: "Ejemplo" },
        { id: "ej2", titulo: "El caracol", video: "clips/ejemplo/clip2.mp4", poster: "clips/ejemplo/clip2.jpg", juego: "Lethal Company", mes: "Ejemplo" },
        { id: "ej3", titulo: "La salida de emergencia", video: "clips/ejemplo/clip3.mp4", poster: "clips/ejemplo/clip3.jpg", juego: "Lethal Company", mes: "Ejemplo" },
        { id: "ej4", titulo: "¿Qué era eso?", video: "clips/ejemplo/clip4.mp4", poster: "clips/ejemplo/clip4.jpg", juego: "Lethal Company", mes: "Ejemplo" },
      ],
    },
    {
      id: "juego-del-ano",
      fondo: "loco",
      nombre: "Juego del año",
      descripcion: "De todo lo que hemos jugado en 2026, ¿cuál ha sido el mejor?",
      tipo: "juego",
      nominados: [
        { id: "lethal-company", titulo: "Lethal Company", imagen: "img/juegos/lethal-company.webp" },
        { id: "farming-simulator-22", titulo: "Farming Simulator 22", imagen: "img/juegos/farming-simulator-22.webp" },
        { id: "modo-escolta", titulo: "Modo Escolta", imagen: "img/juegos/modo-escolta.webp" },
        { id: "repo", titulo: "R.E.P.O.", imagen: "img/juegos/repo.webp" },
        { id: "left-4-dead-2", titulo: "Left 4 Dead 2", imagen: "img/juegos/left-4-dead-2.webp" },
        { id: "minecraft", titulo: "Minecraft", imagen: "img/juegos/minecraft.webp" },
        { id: "sea-of-thieves", titulo: "Sea of Thieves", imagen: "img/juegos/sea-of-thieves.webp" },
        { id: "slapshot-rebound", titulo: "Slapshot: Rebound", imagen: "img/juegos/slapshot-rebound.webp" },
        { id: "sons-of-the-forest", titulo: "Sons of the Forest", imagen: "img/juegos/sons-of-the-forest.webp" },
        { id: "strikers-club", titulo: "Strikers Club", imagen: "img/juegos/strikers-club.webp" },
        { id: "rocket-league", titulo: "Rocket League", imagen: "img/juegos/rocket-league.webp" },
        { id: "final-paradox", titulo: "Final Paradox", imagen: "img/juegos/final-paradox.webp" },
        { id: "peak", titulo: "PEAK", imagen: "img/juegos/peak.webp", fondo: "#1f4a63" },
        { id: "hypixel", titulo: "Hypixel", imagen: "img/juegos/hypixel.webp" },
      ],
    },
    { id: "fail-0-iq", fondo: "espiral", nombre: "Mayor troleada / Fail 0 IQ", descripcion: "Cuando el cerebro se queda en el lobby.", tipo: "clip", nominados: [] },
    { id: "mejor-timing", fondo: "nacer", nombre: "Mejor timing", descripcion: "En el momento justo. Ni un segundo antes ni uno después.", tipo: "clip", nominados: [] },
    { id: "clip-mas-epico", fondo: "contra", nombre: "Clip más épico", descripcion: "Música de película y piel de gallina.", tipo: "clip", nominados: [] },
    { id: "mejor-jugada", fondo: "cisterna", nombre: "Mejor jugada del año", descripcion: "Habilidad pura (o suerte bien disimulada).", tipo: "clip", nominados: [] },
    { id: "mayor-susto", fondo: "telon", nombre: "Mayor susto", descripcion: "El grito que aún resuena en Discord.", tipo: "clip", nominados: [] },
    { id: "mayor-tilteo", fondo: "m", nombre: "Mayor tilteo", descripcion: "Cuando alguien perdió la paciencia (y el teclado).", tipo: "clip", nominados: [] },
    { id: "fuera-de-contexto", fondo: "o", nombre: "Mejor clip fuera de contexto", descripcion: "Mejor no preguntar.", tipo: "clip", nominados: [] },
    { id: "frase-meme", fondo: "ty", nombre: "Mejor frase meme del año", descripcion: "La frase que hemos repetido mil veces.", tipo: "clip", nominados: [] },
    { id: "personaje-del-ano", fondo: "placa", nombre: "Mejor personaje del año", descripcion: "Sin él, 2026 no habría sido lo mismo.", tipo: "personaje",
      nominados: [
        { id: "among-us", titulo: "Among Us", imagen: "img/personajes/among-us.webp", juego: "Left 4 Dead 2" },
        { id: "bonifacio", titulo: "Bonifacio", imagen: "img/personajes/bonifacio.webp", juego: "Sons of the Forest" },
        { id: "cara-de-gilipollas", titulo: "Cara de Gilipollas", imagen: "img/personajes/cara-de-gilipollas.webp", juego: "PEAK" },
        { id: "crazy-dave", titulo: "Crazy Dave", imagen: "img/personajes/crazy-dave.webp", juego: "Left 4 Dead 2" },
        { id: "doofenshmirtz", titulo: "Doofenshmirtz", imagen: "img/personajes/doofenshmirtz.webp", juego: "Left 4 Dead 2" },
        { id: "enrol-lahamaca", titulo: "Enrol LaHamaca", imagen: "img/personajes/enrol-lahamaca.webp", juego: "Sea of Thieves" },
        { id: "green-man", titulo: "Green Man", imagen: "img/personajes/green-man.webp", juego: "Farming Simulator 22" },
        { id: "paco", titulo: "Paco", imagen: "img/personajes/paco.webp", juego: "Farming Simulator 22" },
        { id: "peter-griffin", titulo: "Peter Griffin", imagen: "img/personajes/peter-griffin.webp", juego: "Left 4 Dead 2" },
        { id: "ruben74", titulo: "Ruben74", imagen: "img/personajes/ruben74.webp", juego: "Strikers Club" },
        { id: "kebabs", titulo: "Vende Kebabs", imagen: "img/personajes/kebabs.webp", juego: "Farming Simulator 22" },
      ],
    },
    { id: "foto-nostalgica", fondo: "suelo", nombre: "Mejor foto nostálgica del año", descripcion: "La que miraremos dentro de diez años.", tipo: "foto", nominados: [] },
  ],
};
