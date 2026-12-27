# MOTY 2026, Míticos Of The Year

Web: https://javierlarrea99.github.io/miticos-awards/

## Cómo se decide

- Cada persona hace su top 5 en cada categoría: el 1.º da 10 puntos, el 2.º 7, el 3.º 5, el 4.º 3 y el 5.º 1.
- Para enviar el voto hay que completar el top. Así todos reparten los mismos puntos.
- Mayoría absoluta: si más de la mitad de los votos (con los pesos del jurado y del público) pone al mismo el primero, gana directamente aunque otro sume más puntos. Si nadie llega, deciden los puntos. Se calcula en `datos.js` (función `agrupar`).
- Cada persona ve a los nominados en un orden distinto, para que nadie gane por salir el primero.
- **Cada categoría va por separado**: se puede votar en unas y saltarse otras. Lo votado cuenta igual.
- **El voto es definitivo**: se repasa antes de enviarlo y después ya no se puede cambiar. Lo impide la propia base de datos, no solo la web.
- **Jurado, 60 %**: Javier, Nacho, Rubén y Moha, un 15 % cada uno. Si alguno no vota una categoría, su parte se reparte entre los demás.
- **Público, 40 %**: el resto de cuentas, si en esa categoría han votado al menos 5. Si no llegan, decide el jurado al 100 %.
- La nota va de 0 a 100: un 100 sería ser el 1.º de todo el mundo.
- Empates: gana quien tenga más primeros puestos del jurado; si siguen igual, el favorito del público; si aún empatan, se comparte el premio.

## El Panel (solo Javier)

- **Resultados en directo**: cómo va cada categoría. No se ve quién ha votado.
- **Cerrar votaciones**: botón rojo de arriba. Se pueden volver a abrir.
- **Jurado**: el correo de cada uno de los cuatro. Hasta que lo pongas, su voto cuenta como público.
- **Categorías**: encender o apagar cada una sin tocar el código (los votos no se borran) y dejar una a cero con «Borrar sus votos».
- **Clips**: todos los clips y fotos, una vez cada uno y con su número, para verlos seguidos.
- **Gala**: mando de la pantalla de la gala y sobres abiertos.
- **Cuentas**: quién se ha apuntado, y si se deja entrar a gente nueva.

## Cambiar nominados

Están en `nominados.js`. Clips en `clips/<categoria>/` (MP4 720p, menos de 25 MB) y fotos en `img/fotos/`. Los personajes van en `img/personajes/`, en vertical (800×1000), dentro de la ventanilla del tren.
Una categoría con menos de 3 nominados sale como «Próximamente» y no se puede votar.
Si le pones `estado: "En proceso"`, sale con ese texto y no se puede votar aunque ya tenga nominados (ahora: «Mayor susto» y «Mejor frase meme»). Para abrirla, quita el `estado`.
En los clips, `desde` y `dura` son el trozo (segundo de inicio y duración) que sale en la gala al presentar a los nominados. En la web se ve entero.
Si cambias los nominados de una categoría que ya tiene votos, borra sus votos desde Panel → Categorías para que todos puedan votar otra vez.

## La gala

1. En el PC que emite, abre `gala.html` con tu cuenta iniciada, haz clic en «Empezar la gala» y pulsa **F**.
2. En OBS: captura de esa ventana de Chrome, con su audio.
3. Avanza con la flecha derecha o desde el Panel en el móvil. En «Nominados» los clips salen uno a uno; la flecha salta a la vista de todos y las teclas del 1 al 9 ponen un clip entero.
4. Al llegar a «¡Ganador!» se abre el sobre y sale también en Resultados.

## Por dentro

- `supabase.sql` crea la base de datos y `actualizar-2.sql` añade el jurado, el reparto, el voto definitivo y los resultados en directo.
- `.github/workflows/despertador.yml` consulta la base de datos cuatro veces al día para que Supabase no la ponga en pausa por falta de uso.
- `privacidad.html` dice qué datos se guardan. Google la pide para dejar entrar a cualquiera con su cuenta.
- `config.js` lleva la dirección de Supabase y el ID de cliente de Google (los dos son públicos).
- `datos.js` habla con Supabase, `app.js` es la web, `gala.js` la gala y `escenario.js` las luces de la portada.
- Las imágenes del escenario, el trofeo y el sobre son renders 3D propios. Letras: Anton y Barlow (licencia OFL). Sonidos: muestras CC0.
- `supabase-js` 2.45.4 va incluido en `vendor/`.
