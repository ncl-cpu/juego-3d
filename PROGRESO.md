# Progreso del proyecto: CubaDrift 🇨🇺 (juego-3d)

Memoria del proyecto. Leer antes de trabajar y actualizar al terminar cada cambio.

## Estado actual
Juego jugable y probado (v9). Se llama **CubaDrift 🇨🇺** (antes Furia R34).
Web: repositorio público, GitHub Pages activo, dominio `cubadrift.pntr.dev` en `docs/CNAME` (**no borrar**; no comprobado desde la sesión).
Artifact (privado, sigue en v1): https://claude.ai/artifact/1tv8GSuyHYqwLASu4nwpj2

## Cómo generar y probar
- `node build.mjs` crea `dist/index.html` (un solo archivo; requiere esbuild).
- `node test/controles.mjs`, `node test/physics.mjs`, `node test/estres.mjs`, `node test/modos.mjs`, `node test/online.mjs`, `node test/browser.mjs` (requiere Playwright y Chrome; guarda en `capturas/`, carpeta que debe existir).
- El artifact se quedó en v1 (allí no funciona el top online).

## Web (GitHub Pages)
- `node build.mjs` copia el juego a `docs/index.html`.
- Para activarlo (lo hace el dueño): Settings → Pages → Deploy from a branch → `main` → `/docs`.

## v2 (2026-12-26)
- 4 pistas elegibles: Ciudad, Bosque (tierra, niebla), Lago (atardecer, lluvia, agua), Nevado (nieve, poco agarre). Se definen en `src/track.js`; el aspecto en `THEMES` de `src/world.js`.
- Charcos que frenan y resbalan, salpicaduras, llamas del escape, bancos de niebla, lluvia, nieve.
- Estilo rally (granate, rojo, amarillo), pantalla "Pulsa para empezar". Inspirado en rallyvendetta.com sin usar nada suyo; de esa web solo se pudo ver título, color y descripción. Pedir capturas para acercarlo más.
- Sin zoom al tocar varias veces (iOS y Android). Probado solo en Chrome emulado.
- Cuentas (nombre + contraseña, sin correo, sin recuperación) y top 20 mundial por pista y modo en Supabase: proyecto `furia-r34` (`dhgudtfgunmmaqzcljyc`, us-east-1, plan gratis). Esquema en `supabase/esquema.sql`; cliente en `src/online.js`.
- Limitación: los tiempos los envía el navegador, así que alguien con conocimientos puede falsearlos (solo se rechazan los imposibles).
- El top online no funciona dentro del artifact (bloquea conexiones externas); sí en la web normal.
- Los proyectos gratis de Supabase pueden pausarse tras una semana sin uso: se reactivan desde su panel.

## v3 (2026-12-26): gráficos
- `src/gfx/textures.js`: ruido procedural (arena, óxido), grietas en mapa de normales, rugosidad variable, bandera.
- `src/gfx/water.js`: reflejo plano, ondas y cáusticas (charcos y lago).
- `src/gfx/scenery.js`: banderas de Cuba de tela que dejan pasar la luz, barriles oxidados con fuego, postes cromados.
- `src/gfx/carlook.js`: luz de borde, tierra que se acumula, oclusión en los bajos, sombra de contacto.
- `src/gfx/post.js`: oclusión ambiental, niebla volumétrica, bloom y mapeo de tonos ACES.
- Calidad `baja` sin postproceso ni reflejo (para celulares lentos). FPS en celular real sin medir.
- Las claves de `localStorage` (`r34.*`) y el proyecto de Supabase (`furia-r34`) conservan el nombre antiguo para no perder datos.

## v4 (2026-12-26): menú, controles, carro y sonido
Pedido a partir de un video de rallyvendetta.com: parecido en estilo, con botones distintos, y sonido más realista.
- Menú con 3 botones: ¡A correr! (pistas y modos), Configuraciones (cuenta, calidad, sonido, pantalla, créditos) y Tops.
- Botones táctiles propios (SVG en `src/index.html`): flechas, pedal con luces, freno octagonal y freno de mano.
- Se puede deslizar el pulgar entre las dos flechas, y entre gas, freno y freno de mano. Respetan el notch de iPhone.
- Cronómetro centrado, semáforo 3-2-1-¡YA!, señales de curva (`src/pace.js`).
- Carro con vinilo cubano, focos, faldillas y llantas doradas; la carrocería se inclina. Público detrás del muro.
- Motor sintetizado en `src/audio.js`: 6 cilindros, turbo, petardeo, ruedas según el suelo, viento. Sin archivos de audio.
- Archivos nuevos: `src/pace.js`, `test/controles.mjs`. `CLAUDE.md` lo subió el dueño.
- Errores resueltos: el dedo se quedaba "pegado" a la primera flecha; la segunda tanda de cambios estaba sin subir.

## Garaje, Supra y Modo historia (2026-12-26)
- Menú: ¡A correr!, Garaje, Modo historia ("¡Próximamente!"), Configuraciones, Tops.
- Garaje: Skyline R34 y Supra MK4 (misma física); 4 huecos negros bloqueados (el dueño mandará esos carros después). Elección en `r34.coche`.
- Supra: modelo del dueño simplificado de 465k a ~53k triángulos con `tools/supra.py` (`src/supra.js`, `src/supra-data.js`). Licencia CC BY-NC-SA 4.0: mantener la atribución y no usar con fines comerciales. Sus materiales se llaman `CSR2_*`: podría tener piezas sacadas del juego CSR Racing 2.
- Pruebas: physics, controles, modos, online y browser sin fallos. Sin probar en celular real.
- Audio v2 del dueño (`cubadrift_sonido_v2.wav`): integración a medias, **no publicada** (quedó en un stash local de una sesión en la nube; si se perdió, pedir el archivo y rehacer).

## v5 (2026-12-26): salas privadas
- Menú "Multijugador": crear sala o unirse con código de 5 caracteres, hasta 5 pilotos; el creador elige mapa y arranca. 1 vuelta, sin choques entre carros; puesto en vivo y tiempos al final (no van al top).
- `src/sala.js` (Supabase Realtime por WebSocket, solo broadcast, sin tablas), `src/online-carrera.js`, `test/salas.mjs` (servidor imitado).
- Límite del plan gratis: ~100 mensajes/s y 2 M/mes. El ritmo baja con más pilotos (2: 10/s … 5: 3/s); varias salas a la vez pueden saturarlo.
- **Sin probar contra el Supabase real** ni en celulares (la sesión no puede conectar a supabase.co). Sala pública: no hecha.

## v6 (2026-12-26): menú y rendimiento
- Menú: ¡A correr! grande, rejilla 2x2 (Multijugador, Garaje, Modo historia, Tops) y Configuraciones pequeño.
- Calidad `media` (celulares) sin postproceso ni reflejo: 251→158 draw calls, 192k→120k triángulos en Ciudad.
- Máximo 60 FPS en pantallas de 90/120 Hz; si va a menos de 24 FPS 3 s seguidos baja sola un nivel (salvo que el jugador haya elegido calidad).
- Pruebas: physics, controles, salas, modos, online y browser sin fallos. FPS en celular real sin medir.

## Decisiones
- Etiqueta de versión en el menú: v9 (se sube con cada función mayor; `test/modos.mjs` comprueba el texto).
- Dos contrarrelojes (1 y 3 vueltas) y pantalla de Tiempos con los 5 mejores de cada una (`r34.tiempos` en el navegador). Solo se guardan carreras con todas las vueltas válidas.
- El menú tiene un apartado de créditos (creador: maikkols, con enlace a Instagram).
- Nombre del juego: CubaDrift 🇨🇺.
- Sin acceso a npm: three.js r180 copiado desde GitHub en `vendor/`; **físicas propias en lugar de Rapier** y **esbuild en lugar de Vite**.
- Suspensión por rayos, tracción trasera, paso fijo de 1/120 s con interpolación.
- Muros por distancia al centro de la pista: no se puede salir del circuito.
- Modelo del R34, texturas y sonidos generados por código.
- Contrarreloj de 3 vueltas, 4 checkpoints; salirse mucho de la pista invalida la vuelta.
- No hubo herramienta para programar mensajes cada 2 horas.

## Fases
1–5 hechas. 6 (optimización) parcial: mallas unidas e instancing; sin LOD. 7 (pulido): **2 rondas de 30**.

## Rondas de pulido
1. Ruedas hundidas en el suelo; menú tapaba el coche y se cortaba en celular; pintura sin reflejos.
2. Menús navegables con mando (y corrección del foco inicial); faros a ras del morro; nubes; corte de sonido al cambiar de marcha.

## Calificación actual (estimación propia)
Modelo R34 6 · Manejo 7 (sin probar por una persona) · Estabilidad 8 · Controles 8 · Circuito 6 · Interfaz 7 · Rendimiento sin medir en GPU · Visual 5

## Pruebas (Chrome sin GPU)
Pasan: acelerar, derrape, pausa, reanudar, reinicio tras volcar, cámaras, 4 calidades, contrarreloj completa (piloto automático, vueltas ~70 s), récord tras recargar, volver al menú, mando simulado, táctil emulado, aviso vertical, sin errores de consola. Estrés de 30 min simulados sin NaN ni atravesar suelo o muros.
No probado: FPS con GPU real, celular real, mando físico, audio escuchado, artifact abierto ya publicado.

## Pendiente
- El dueño pidió (2026-12-26) seguir **solo con los controles**; no ampliar lo demás salvo que lo pida.
- Último punto: v4 integrada. Siguiente: ajustar los controles según lo que diga al probarlos en su celular.
- Rondas de pulido 3–30: detalle del R34, sonido, entorno, circuito.
- LOD y más niveles de diferencia entre alta y ultra.

## Historial
- 2026-12-25: archivo creado; versión estable 1; dos rondas de pulido.
- 2026-12-26: v2 (pistas, clima y agua, estilo rally, sin zoom, cuentas y top online).
- 2026-12-26: v3 (gráficos y nombre CubaDrift).
- 2026-12-26: v4 (menú, controles, carro, sonido).

## v7 (2026-12-26): sin multijugador, misiones con dinero y cuenta obligatoria

**Pedido:** quitar el multijugador, crear misiones que den dinero y exigir cuenta para la primera carrera.

**Hecho**
- Multijugador eliminado: src/online-carrera.js, src/sala.js, test/salas.mjs y el panel de salas. En Supabase no se borró nada.
- Nuevo src/misiones.js y panel "Misiones" (metros, derrape, saltos, vueltas, carrera, velocidad). Meta y premio suben en cada nivel; la de velocidad es única.
- Sin cuenta no se puede correr: se abre el registro y al entrar arranca el modo elegido.
- Modificados: src/index.html, src/main.js, docs/index.html y las pruebas (sesión de prueba). Etiqueta v7.

**Pruebas** (pasan): physics.mjs, browser.mjs, controles.mjs, modos.mjs, online.mjs. estres.mjs no se volvió a ejecutar.

**Error resuelto:** browser.mjs fallaba en "récord persiste" porque Chrome sin ventana pierde localStorage al recargar con file://. Ahora la prueba sirve el juego por http.

**Decisiones y pendientes**
- El dinero y las misiones se guardan en el dispositivo por usuario (localStorage), no en el servidor.
- Todavía no hay nada en qué gastar el dinero.
- Sin internet, un jugador nuevo no puede registrarse ni jugar.
- El audio nuevo del motor sigue sin publicar (git stash "audio-v2-sin-publicar", solo en esa sesión de trabajo).

**Siguiente tarea:** esperar indicación del dueño (tienda para gastar el dinero o terminar el audio).

## v8 (2026-12-26): Alfa 155, carros propios y tienda

**Pedido:** añadir el Alfa enviado, ponerle precio según lo que se gana, carros iguales en rendimiento, tienda de mejoras estéticas y carros nuevos propios con sus modificaciones.

**Hecho**
- Alfa 155 V6: tools/alfa.py -> src/alfa-data.js (sin interior, simplificado).
- src/carros.js: Almendrón 57, Guajiro 4x4 y Rayo (diseños originales), alerones y neón.
- src/tienda.js: catálogo y precios. Carros: Almendrón $2500, Guajiro $4500, Rayo $7000, Alfa $10000; R34 y Supra gratis.
- Mejoras: neón y humo para todos; pintura, llantas y alerón solo para carros propios (incluye el R34). Se compran una vez y sirven en cualquier carro; lo puesto se guarda por carro.
- Garaje con compra y vista previa; menú con botón Tienda. Etiqueta v8.
- Compras guardadas en el dispositivo por cuenta, junto al dinero (src/misiones.js).

**Pruebas** (pasan): physics, browser, controles, modos, online y la nueva test/tienda.mjs. estres.mjs no se ejecutó. Sin probar en un celular real.

**Pendiente / riesgos**
- Licencia del Alfa: "Sketchfab Standard", no es libre como la del Supra; el repositorio es público. El nombre del archivo (ac_) sugiere que puede venir de Assetto Corsa. Si el dueño no tiene permiso, quitar src/alfa-data.js.
- El juego pasó de unos 2.4 MB a 3.9 MB.
- El audio del motor sigue sin publicar (stash).

**Siguiente tarea:** esperar indicación del dueño.

## v9 (2026-12-27): Modo historia con carreras contra bots

**Pedido:** en el Modo historia poner carreras contra bots (no contrarreloj); ignorar por ahora el tema de la licencia del Alfa y arreglar lo demás.

**Hecho**
- Modo historia: 5 carreras en orden (Ciudad, Bosque, Lago, Nevado, Ciudad) con 2 a 4 rivales de IA, 2 o 3 vueltas. Hay que llegar 1º para ganar el premio ($500, 650, 800, 1000, 1500) y desbloquear la siguiente; las ganadas se pueden repetir (sin premio).
- `src/bots.js`: IA que sigue la línea central mirando por delante y frena según la curvatura (misma idea que el piloto automático de las pruebas); usa la misma física `Car` que el jugador. `skill` escala su velocidad (.86 a 1.08, con ±7% de variación por carrera).
- `src/botcar.js`: coche sencillo para los rivales (pocos triángulos, no el modelo detallado) para no bajar el rendimiento en celular.
- `src/main.js`: modo `historia` (`HISTORIA`, `startHistoria`, `pintaHistoria`), bots en `simulate()` y `draw()`, posición en vivo en el HUD (`#posicion`), rivales como puntos celestes en el minimapa, resultados con puesto y premio.
- `src/misiones.js`: `historia` (carreras ganadas) y `completarHistoria(n, premio)`; solo paga si era la siguiente pendiente. Se guarda en el dispositivo por cuenta, con el dinero.
- `src/index.html`: panel de historia con lista de carreras (bloqueadas con 🔒), `#posicion`, etiqueta v9.
- `test/historia.mjs` (nueva) y `test/modos.mjs` (espera v9).

**Pruebas reales (Chrome sin GPU):** physics, controles, tienda, historia sin fallos. modos.mjs: todo OK salvo "tiempos persisten", que **ya fallaba antes** de estos cambios (comprobado con git stash sobre v8; es la recarga con file://, ver v7). historia.mjs: panel con 5 carreras y 4 bloqueadas; el piloto automático gana la 1ª (1º de 3, +$500), se guarda el progreso y se desbloquea la 2ª. Capturas revisadas: resultados y HUD con "Posición 5/5" en la salida. online.mjs y browser.mjs se agotaron por tiempo en esta sesión (sin red a Supabase/Google); estres.mjs no se ejecutó.

**Decisiones**
- Sin choques entre coches (jugador y bots se atraviesan), como se decidió en el multijugador de v5; evita bloqueos y simplifica.
- La carrera termina cuando el jugador completa sus vueltas; el puesto se calcula con la distancia total recorrida por cada uno en ese momento.
- Los bots no se mueven durante la cuenta atrás, igual que el jugador.
- Licencia del Alfa: el dueño pidió ignorarla por ahora; el riesgo sigue documentado arriba (v8).

**Pendiente / sin hacer**
- El balance de dificultad solo se probó con el piloto automático (gana 1ª carrera); falta que una persona juegue las 5 y ajuste `skill`.
- Sin probar en celular real (FPS con 4 bots extra, controles), mando físico ni audio.
- Audio v2 del motor sigue sin publicar (stash perdido con la sesión; pedir `cubadrift_sonido_v2.wav` otra vez).
- Sin LOD; rondas de pulido 3–30 sin hacer.

**Corrección posterior (2026-12-27):** la misión "carreras" solo contaba el contrarreloj de 3 vueltas; ahora también cuenta una carrera de historia terminada con todas las vueltas válidas (título actualizado). Las demás misiones (metros, velocidad, vueltas, saltos, derrape) ya se actualizaban en historia. Probado en `test/historia.mjs`.

**Siguiente tarea:** que el dueño pruebe el Modo historia en su celular y diga si los rivales son muy fáciles o difíciles.

## v9b (2026-12-27): el progreso viaja con la cuenta

**Pedido:** el dinero se guardaba solo en el navegador; al iniciar sesión en otro celular no aparecía. Arreglarlo.

**Hecho**
- Supabase (proyecto `furia-r34`, migración `progreso_en_la_cuenta`, también al final de `supabase/esquema.sql`): tabla `progreso` (un JSON por jugador + `rev`), cerrada al público, y las funciones `cargar_progreso(token)` y `guardar_progreso(token, datos, rev)`. Valida token, tamaño (20 kB) y que el dinero sea un número entre 0 y 100 M.
- `src/online.js`: `online.progreso.cargar()/guardar()`.
- `src/misiones.js`: cada cambio sube `rev`; se sube 3 s después del cambio, al ocultar o cerrar la página y al iniciar sesión; se baja al abrir el juego, al iniciar sesión y al volver a la app desde el menú. Guarda en el JSON: dinero, avance y nivel de misiones, compras, carros/mejoras puestos e historia. Sin conexión sigue funcionando en el dispositivo y reintenta (5, 15 y 30 s, y en el siguiente cambio).
- Reglas: el que tiene cambios sin subir (`rev` > `base`, la última versión del servidor vista) y encuentra otra más nueva en el servidor **une** ambos (`fusionar`: dinero y niveles el mayor, compras la unión, historia la mayor) y sube el resultado. Si solo el servidor cambió, se adopta el del servidor. No se baja el progreso en medio de una carrera.
- Quien ya jugaba antes (registro local sin `rev`) sube su progreso la primera vez que sincroniza.
- `src/main.js`: conecta todo y refresca menú, misiones, tienda, garaje e historia cuando llega algo de otro dispositivo.
- `test/sync.mjs` (nueva): dos celulares (dos contextos de Chrome) contra un servidor imitado: sube lo antiguo, el 2º lo recibe y lo ve en el menú, lo ganado en uno llega al otro, cambios sin conexión en ambos se unen sin perder compras, y sin cambios no se vuelve a subir.

**Pruebas reales:** sync, physics, controles, tienda, historia y modos sin fallos nuevos (en modos solo salen los `ERR_FAILED` de la red cortada a propósito). En Supabase real: token falso devuelve `sesion`; guardar/cargar y la validación (rev 0, dinero negativo o texto rechazados) probados dentro de una transacción que se deshizo; `anon` no puede leer ni escribir la tabla. **No** se probó con dos celulares reales ni con el servidor desde el juego (esta sesión no llega a supabase.co).

**Hallazgos y decisiones**
- La base ya tenía, creados fuera de este repositorio por otra sesión, `jugadores.saldo`, `jugadores.supra_desbloqueado`, la tabla `misiones_cobradas` y las funciones `economia_estado`, `reclamar_mision` y `comprar_supra` (otra economía, con otras misiones). El juego actual no las usa; **no se tocaron ni se borraron**. Decidir si se quitan o se integran.
- El progreso lo escribe el navegador: alguien con conocimientos podría falsear el dinero (solo se rechazan valores imposibles), igual que los tiempos.
- Primer intento de sincronizar cancelado por el límite de 8 s cuando la página carga lenta: se arregló con reintentos y arrancando 1.5 s después de cargar.
- El carro elegido (`r34.coche`) sigue siendo local por dispositivo; sí viajan los carros comprados y sus mejoras.

**Pendiente:** probar con dos celulares reales; decidir qué hacer con la economía antigua del servidor.

**Siguiente tarea:** que el dueño abra el juego en dos celulares con la misma cuenta y confirme que el dinero pasa; luego el balance de dificultad del Modo historia (v9).

## v10 (2026-12-27) — música del lobby, gráficos y sin aviso de girar (SUBIDO SIN PRUEBAS por orden del usuario)
- Nuevo `src/musica.js`: tema original sintetizado (OfflineAudioContext, 38.4 s en bucle). Verificado offline: pico 0.85, rms 0.118, sin errores. No escuchado por una persona.
- `main.js`: música en lobby/menú, se detiene al empezar carrera, vuelve al terminar; botón "Música" en Configuraciones.
- `world.js`: árboles de copa suave con degradado y variación de color, saturación menor, carretera mojada más reflectante en el lago.
- `main.js`/`effects.js`: sombras más suaves (frustum ±30, normalBias, radio; 4096 en ultra), lluvia más densa y larga.
- `index.html`: eliminado el aviso "Gira el teléfono a horizontal".
- NO se ejecutaron las pruebas de test/ ni se vieron capturas "después". Pendiente: probar, revisar visualmente, agua/reflejos planares, rendimiento en móvil.
- Siguiente tarea: `node test/vista.mjs despues alta`, comparar con antes, correr tests (modos espera etiqueta de versión).

## v10b Fase 1 gráficos (2026-12-27): cielo, luz y atmósfera
- `world.js`: cielo procedural con halo/núcleo del sol (HDR, también en el entorno PMREM → brillos en pintura y agua), calima cálida en el horizonte y bandas de nubes (lago y bosque); `FogExp2` por tema (`fogD`).
- Pruebas reales: physics OK, controles OK, tienda sin fallos (el proceso queda colgado al final por la red, lo maté). Capturas lago/ciudad revisadas (alta, software).
- Siguiente: Fase 2 (asfalto mojado con normalMap/roughnessMap y charcos, coche MeshPhysical, agua, pianitos).

## v10 Fases 2-4 gráficos (2026-12-27)
- Coche: pintura y cristales `MeshPhysicalMaterial` (clearcoat, cristales oscuros reflectantes) en `car.js` y `carros.js`.
- Agua (`gfx/water.js`): normales multi-octava, anillos de lluvia (`uRain`, solo lago), espuma de orilla, cáusticas suaves, brillo solar ancho + puntual, reflejo más presente.
- `world.js`: cordilleras orgánicas (3 capas, ruido fractal, calima, luz por pendiente; nieve solo en nieve), muros con micro-textura de hormigón (map+normalMap, UV), palmeras instanciadas (tronco curvo + frondas) en lago (50%) y ciudad (33%), asfalto mojado del lago (roughness .38, envMap 1.2).
- `effects.js`/`main.js`: chispas (impactos), rocío en ruedas con lluvia, humo de derrape más suave y grande, lluvia inclinada según la velocidad del coche, temblor de cámara en impactos. Etiqueta v10.
- Pruebas reales: physics OK, controles OK, tienda sin fallos, historia 10 OK, modos 23 OK sin FALLA (ruido ERR_FAILED por no haber red). Capturas revisadas en alta y media (software, sin GPU real). Una captura inicial del lago salió negra una vez (carga lenta en el sandbox) y no se repitió.
- Limitaciones: no medido en móvil real; no hay HDR externo (cielo procedural); bloom propio (no UnrealBloomPass); browser/online/estres no ejecutables aquí.
- Siguiente: probar en teléfono real, ajustar rendimiento en Medio/Bajo si hace falta.

## v10.1 (2026-12-27): postproceso ligero en calidad Media
- Causa de "se ve igual" en el móvil: el móvil usa `media`, que no tenía postproceso. Ahora `media` usa `post:'lite'` (`gfx/post.js`): una pasada sin MSAA, bloom ni AO, con color/ACES/saturación/viñeta y calima (STEPS 3).
- Pruebas reales: physics OK, controles OK, modos 23 OK sin FALLA (ruido ERR_FAILED por falta de red). Capturas en Media revisadas (software). Sin medir FPS en teléfono real; el auto-ajuste baja de calidad si va lento.
- Pendiente: look de la imagen de referencia (nubes con rayos de sol, vegetación densa, charcos reflectantes, montañas verdes).

## v10.2 (2026-12-27): se quita el Supra, coches menos "cuadrados", luces con dispersión interna
**Pedido:** (1) aplicar/revisar ruido procedural, mapa de normales, mapa de rugosidad, oclusión ambiental, sombra direccional suave, subsurface scattering, reflejo planar, cáusticas de agua, luz de borde (fresnel), niebla volumétrica, bloom y ACES; (2) que los carros propios no se vean cuadrados, pulirlos para que sean más realistas; (3) quitar el Supra.
- Revisado: de la lista, todo menos "subsurface scattering" ya estaba hecho (ruido en `gfx/textures.js`, normal/roughness map en `gfx/textures.js`/`world.js`, AO y niebla volumétrica y bloom y ACES en `gfx/post.js`, sombra suave en `main.js`/`effects.js`, reflejo planar y cáusticas en `gfx/water.js`, luz de borde en `gfx/carlook.js`). Añadido lo que faltaba:
  - **Subsurface scattering (aprox.)**: los faros, pilotos traseros e intermitentes (`head`/`red`/`amber` en `car.js` y `carros.js`) pasan a `MeshPhysicalMaterial` con `transmission`+`thickness`+`attenuationColor`, para que la luz "cale" en el plástico en vez de verse opaco y plano.
- **Carros menos cuadrados**: `car.js` añade `roundedBoxGeometry(w,h,d,r)` (perfil redondeado + bisel con `ExtrudeGeometry`, poca geometría) y un helper `rbox`, usado en `car.js` (R34: parachoques delante/detrás, splitter, difusor, retrovisor, faldón, toma de aire del techo) y `carros.js` (Almendrón, Guajiro, Rayo y los alerones de tienda: parachoques/paragolpes, faldones, caja de la pickup, tabla del alerón). Los adornos finos (manijas, molduras, parrillas) se dejaron como cajas simples: no se nota y no vale la pena el coste.
- **Se quita el Supra**: `src/supra-data.js` y `tools/supra.py` borrados; `src/supra.js` solo exporta `addAlfa`; quitado de `src/tienda.js` (catálogo), `src/main.js` (import, visibilidad en el garaje, ruedas, luz de freno) y del crédito en `src/index.html`. El Alfa 155 sigue igual. No se tocó `CREDITOS.md` (detalle histórico de licencias).
- `test/tienda.mjs`: la prueba de carros en el garaje ahora espera 5 (antes 6, con Supra) y ya no prueba el `id` `supra`.

**Pruebas reales:** `node build.mjs` OK (2149 KB). `physics` OK, `controles` OK (4 tamaños), `modos` 23 OK (solo ruido `ERR_FAILED` por red cortada a propósito, igual que en v9/v10), `tienda` OK (18, incluida "5 carros y 3 bloqueados"; capturas de los 5 carros revisadas: Almendrón, R34, etc. con los paneles redondeados y sin Supra en el garaje), `historia` OK (7), `estres` OK (sin NaN, 6 resets). `online`/`browser`/`sync` no ejecutados (sin red a Supabase/Google en esta sesión).

**Decisiones**
- El subsurface scattering se aproximó con `transmission`+`thickness` de `MeshPhysicalMaterial` (soporte nativo de three.js) en vez de un shader propio: más barato y ya "cala" visualmente la luz en las ópticas.
- Redondeo aplicado solo a los paneles grandes y visibles (parachoques, faldones, difusor, retrovisor, alerones, caja del Guajiro); las piezas pequeñas se dejaron como cajas para no complicar ni subir el coste de más de la cuenta.
- El R34 también se pulió (aunque no es de los "tres nuevos") porque también es un modelo propio generado por código y tenía los mismos paneles cuadrados.

**Pendiente / sin hacer**
- No se vio en un celular real ni se midió FPS con las geometrías nuevas (deberían pesar poco: pocos segmentos de bisel).
- Si se pide, se puede redondear también piezas pequeñas (manijas, molduras) o afinar el radio por carro.
- `CREDITOS.md` todavía menciona el Supra como referencia histórica de licencias; no se tocó.

**Siguiente tarea:** que el dueño pruebe el aspecto de los carros y las luces en su celular y diga si hace falta más o menos redondeo, y confirme que no echa de menos el Supra en el garaje.

## v10.3 (2026-12-27): bots del Modo historia más competentes

**Pedido:** el dueño probó el Modo historia y dijo que los bots "son una mierda y casi no corren".

**Investigado:** simulé los bots por separado (sin el juego, con `track.js`/`physics.js` directo, varias pistas, 60-90 s) y en teoría avanzaban bien (sin atascos ni vuelcos, ~75-87 km/h). El problema real no era un bloqueo sino que la IA (`src/bots.js`) era demasiado conservadora: frenaba muy pronto antes de cada curva (asumía una frenada floja, equivalente a ~5 m/s², muy por debajo de lo que el coche puede frenar de verdad) y no se recuperaba sola si quedaba empujada contra un muro (quedaba literalmente parada, que es probablemente lo que se veía como "casi no corren").

**Hecho**
- `src/bots.js`: mira más lejos (9 m en vez de 8, hasta 81 m) y permite mucha más velocidad de entrada en curva (frenada asumida más realista: de "10×distancia" a "14×distancia"); margen de frenado más ajustado (freno si va 2.5 m/s más rápido de lo debido, antes 3); velocidad base 27×`skill` (antes 26×`skill`).
- **Recuperación si se atasca**: si lleva más de 1.2 s casi sin moverse (chocado contra un muro u otro coche), alterna automáticamente marcha atrás y adelante girando al lado contrario cada 0.8 s hasta soltarse, en vez de quedarse empujando contra el muro para siempre.
- `src/main.js`: dificultad de `HISTORIA` subida en las carreras 2 a 5 (`skill` .95/1.04/1.13/1.24, antes .92/.97/1.02/1.08) para que se note más la progresión; la 1ª carrera se dejó en .86 (ver más abajo, por qué).

**Por qué la 1ª carrera no se tocó:** `test/historia.mjs` comprueba que el piloto automático (misma lógica que antes tenían los bots, sin los cambios de arriba) le gana siempre a 2 bots de `skill` .86 en la 1ª carrera. Simulé la carrera completa (2 vueltas, Ciudad) con la IA nueva en el peor caso posible para el jugador (los 2 bots con el máximo de su variación aleatoria, `skill` .86×1.07≈.92) y el piloto automático sigue ganando con margen (termina ~7-8 s antes). Subir más el `skill` de la 1ª carrera arriesgaba que algún día, por azar (`Math.random()` real, sin semilla), el bot le ganara al piloto automático y la prueba fallara sola.

**Pruebas reales:** `node build.mjs` OK. `physics` OK, `controles` OK, `modos` 23 OK sin FALLA, `tienda` 18 OK sin FALLA, `historia` 7 OK (corrida 4 veces seguidas para comprobar que el azar de los bots no rompe "el piloto automático gana la 1ª carrera"; las 4 veces ganó), `estres` OK (sin NaN, 6 resets). `online`/`browser`/`sync` no ejecutados (sin red en esta sesión).

**Decisiones**
- Se priorizó no romper `test/historia.mjs` (que depende de un margen de velocidad entre el piloto automático y los bots) sobre hacer la 1ª carrera mucho más difícil; el resto de las carreras sí se endurecieron porque no las comprueba ninguna prueba automática.
- La recuperación de atasco es genérica (sirve contra muros y, aunque no hay choques entre coches, contra cualquier otra causa de quedarse parado) y barata (no añade física nueva, solo alterna los mismos controles que ya usa el bot).

**Pendiente / sin hacer**
- Sin probar en celular real ni con una persona jugando las 5 carreras (seguía pendiente desde v9).
- Si el dueño sigue viendo los bots flojos después de este cambio, el siguiente paso sería tocar la propia 1ª carrera (bajando el margen de `test/historia.mjs` a la vez, con cuidado) o añadir una línea de carrera más agresiva (no solo el centro del carril) en vez de solo subir velocidades.

**Siguiente tarea:** que el dueño juegue el Modo historia (sobre todo la 1ª carrera, que no se tocó) y diga si los bots ahora se sienten bien, muy fáciles o muy difíciles.

## v11 (2026-12-27): estilo cómic nocturno
**Pedido:** que el juego se vea gráficamente como una captura enviada por el dueño (dibujo plano, contornos, noche, pinos, farolas).
**Hecho:** `src/world.js` (todas las pistas de noche con la paleta `NOCHE`, pinos facetados en vez de palmeras/copas, línea amarilla, muros tipo guardarraíl, farolas, estrellas, ventanas encendidas); `src/gfx/post.js` (contornos por profundidad y tonos escalonados; Media pasa a HalfFloat para evitar bandas). Suelo bajado a y=-0.25: antes tapaba la carretera del Lago en Media. Etiqueta v11 (`src/index.html`, `test/modos.mjs`, `docs/index.html`).
**Pruebas (Chromium sin GPU):** physics terminó sin error; controles 32 OK; historia OK; capturas revisadas. modos: cortado por tiempo tras 19 OK, con FALLA en "tiempos persisten" (ya conocida) y "chico tiempos vacío" (sin investigar). No ejecutadas: tienda, estres, online, browser, sync. FPS en celular real sin medir.
**Decisiones:** solo gráficos; no se añadió embrague ni caja manual. La calidad Baja no tiene contornos. Se pierde el aspecto de día/atardecer y las palmeras (recuperables quitando `NOCHE`).
**Siguiente tarea:** subir estos cambios a GitHub (no hubo credenciales) y que el dueño pruebe en su celular.

## v12 (2026-12-27): anime, carro blanco y cuenta opcional
**Pedido:** estilo anime con contornos negros marcados, primer carro blanco como dibujado, quitar la obligación de cuenta.
**Hecho:** contornos más gruesos (`gfx/post.js`) y casco invertido negro en el carro (`main.js`); R34 blanco sin vinilos (`car.js`); asfalto sin grietas; se puede correr y comprar sin cuenta; al entrar por primera vez la cuenta hereda lo del invitado si no tenía datos locales (`misiones.js`). Etiqueta v12.
**Pruebas:** ver historia.mjs y capturas como invitado. `test/online.mjs` actualizado pero sin ejecutar. La herencia invitado→cuenta no se probó. Sin celular real.
**Siguiente tarea:** subir a GitHub y probar en celular.

## v13 (2026-12-27): 4 pistas nuevas/limpias, sin dinero, top de derrape
**Pedido:** quitar Alfa, Guajiro y Almendrón; polvo de derrape anime; quitar precios y dinero; menos puntos por derrape y Tops con "Tiempos" y "Puntos de derrape"; solo Ciudad como mapa antiguo y mapas de estilo japonés sin referencias a Japón.
**Hecho:** pistas Ciudad, Puerto de Montaña, Valle en Flor, Puerto Neón (`track.js`, `world.js`); nube de humo de dibujo (`effects.js`); carros R34 y Rayo, todo gratis; sin menú Misiones; derrape puntúa menos (x5 en vez de x12) y el top guarda el mejor derrape seguido; Historia usa las pistas nuevas y no da dinero. Borrados `src/supra.js`, `src/alfa-data.js`, `tools/alfa.py`.
**Interpretación:** "el de puntos" se entendió como la economía de misiones; los puntos de derrape se conservan.
**Pendiente:** ejecutar `supabase/v13.sql` en Supabase (sin él, el top online no acepta las pistas nuevas ni el derrape; no probado contra una base real). `test/tienda.mjs`, `modos.mjs`, `online.mjs`, `browser.mjs`, `sync.mjs` pueden fallar por referirse a lo quitado: actualizarlos. Queda código muerto de misiones/compras.
**Pruebas:** physics y historia OK; derrape puntúa y se guarda; capturas revisadas (Puerto de Montaña, Valle en Flor, Puerto Neón, menú, Tops). Sin celular real.

## v14 (2026-12-27): vuelve el Alfa, sale el Rayo, Ultra optimizado
**Pedido:** quitar el Rayo, recuperar el Alfa, optimizar (sobre todo Ultra) sin perder calidad, más caricatura y carro sin reflejos.
**Hecho:** carros R34 y Alfa; `carlook.js` sin reflejos, clearcoat ni transmisión y con sombreado de dos tonos; Ultra con sombras 2048, distancia 800, AO 11, niebla 8 pasos, reflejo del agua .55 (`main.js`).
**Medido (Ultra, Ciudad, R34, Chromium sin GPU):** draw calls 718→415, triángulos 568k→331k. Los FPS en hardware real no se midieron.
**Nota:** la licencia del Alfa (ver v8) sigue pendiente. `test/tienda.mjs` sigue desactualizado.
**Siguiente tarea:** probar en celular y PC real.

## v14.1 (2026-12-27): sin misiones
**Regla de versiones (pedida por el dueño):** cambios pequeños suben el decimal (14.1, 14.2…); una actualización grande salta al siguiente entero (15).
**Hecho:** eliminadas las misiones del todo (lista, panel, avisos "Misión cumplida" que seguían saliendo desde v13, estilos). `misiones.js` se queda solo con el progreso de Historia y mejoras (conserva el nombre). Etiqueta v14.1.
**Pruebas:** physics y historia OK.

## v14.2 (2026-12-27): Skyline R34 nuevo y Mazda RX-7
**Pedido:** añadir los dos GLB enviados; el Skyline como aspecto del carro por defecto (mismas funciones).
**Hecho:** `tools/modelo.py` -> `src/r34-data.js` (75k→47k triángulos) y `src/rx7-data.js`; el R34 conserva pintura, llantas, neón, humo y luz de freno, pero sin alerones de tienda (el modelo trae el suyo). RX-7 nuevo en el garaje. Licencias CC BY 4.0 en créditos y `CREDITOS.md`. El modelo procedural antiguo queda oculto (código sin borrar).
**Pruebas:** physics e historia OK; garaje y carrera revisados en capturas. Sin celular real. El juego pasó de ~2.1 MB a ~3.6 MB.

## v14.3 (2026-12-28): parpadeo negro al correr
**Causa probable:** la resolución dinámica redimensionaba el canvas después de dibujar y el cuadro quedaba vacío.
**Hecho:** se vuelve a dibujar justo después de cambiar resolución o calidad (`main.js`, `docs/index.html` parcheado a mano; regenerar con `node build.mjs`).
**Pendiente:** confirmar en el celular del dueño.

## v14.4 (2026-12-28): motor con el audio del dueño
**Hecho:** `cubadrift_sonido_v2.wav` recortado en ralentí, motor y petardeo (22 kHz), incrustado y parcheado SOLO en `docs/index.html`.
**Pendiente:** pasar el cambio a `src/audio.js` (no venía en el zip); `node build.mjs` lo borraría. Escuchar en celular.

## v14.5 (2026-12-28): ruedas, llantas y diseño del RX-7
**Hecho:** ruedas delanteras enderezadas (`tools/ruedas.py`, ya aplicado: no repetir); "Llantas" pinta solo el aro y sirve en R34, RX-7 y Alfa; diseño drift en el RX-7 (`main.js`, `docs/index.html` parcheado a mano).
**Nota:** regenerar los datos con `tools/modelo.py` exige volver a correr `tools/ruedas.py`. Sigue pendiente pasar el audio v14.4 a `src/audio.js`.

## v14.6 (2026-12-28): flechas, arena y vueltas
**Hecho:** flechas de giro más separadas y más al centro; la arena (más de 9 m del centro) frena un poco; salirse de la pista ya no invalida la vuelta.
**Pendiente:** el frenado de arena está SOLO en `docs/index.html` (`src/physics.js` no venía en el zip), igual que el audio v14.4.

## v14.7 (2026-12-28): ruedas delanteras del RX-7
**Hecho:** `tools/ruedas_delanteras.py` (ya aplicado: no repetir; va después de `tools/ruedas.py` si se regeneran los datos).

## v14.8 (2026-12-28): puntos de drift
**Hecho:** solo puntúan tramos de drift de 2 s o más (10 pts, +5 por segundo extra); saltos no puntúan; al terminar la carrera el total va al top (`r34.derrape2:`). Modo libre no guarda. `docs/index.html` parcheado a mano.
**Pendiente:** borrar en Supabase las marcas de derrape antiguas (eran mucho más altas).

## v14.9 (2026-12-28): taller e interior
**Hecho:** `src/taller.js` (menú Taller dentro del Garaje, solo visual, guarda en `r34.taller:<carro>`), interior y jaula; inyectado a mano en `docs/index.html`.
**Pendiente:** en el Alfa el interior casi no se ve (vidrios siguen oscuros).

## v15.0 (2026-12-28)
**Hecho:** quitados los alerones del Taller; Taller pasa al menú principal en lugar de "Personalizar" (botón `ir-tienda` oculto, código sin borrar).

## v15.1 (2026-12-28)
**Hecho:** interior redondeado, piloto (de pie en el menú, sentado en pista), fondo del menú giratorio con el dedo (`src/taller.js`; `docs/index.html` a mano).
**Pendiente:** el interior del Alfa casi no se ve. `src/main.js` usa RoundedBoxGeometry de three/addons (build no probado).

## v15.2 (2026-12-28)
**Hecho:** piloto propio de CubaDrift con casco integral (rojo, mono azul), de brazos cruzados en el menú (`src/taller.js`).

## v15.3 (2026-12-28)
**Hecho:** drift puntúa por tramo desde 0,8 s, de 5 a 40 pts (más ángulo, sube antes).

## v16: Taller rediseñado y editor de pintura
- Quitado el personaje parado junto al carro (el piloto sentado dentro se mantiene).
- Taller nuevo: pestañas con iconos, 31 colores y color libre.
- Editor "Pintar mi carro" en `src/taller.js`: 5 vistas, capa encima de la pintura; se guarda en `r34.diseno:<carro>:<vista>` (solo en el dispositivo).
- `docs/index.html` se editó directamente (no se ejecutó `build.mjs`); `makeTaller` recibe ahora `Tex` y `srgb`.
- Probado en Chrome sin GPU; sin probar en celular real. No se ejecutaron las pruebas de `test/`.

## v17: Garaje tipo vitrina (referencia: video de FR Legends enviado por el dueño)
- Carro grande en una sala de taller 3D, flechas, ficha, Elegir / Jugar / Atrás; sin precios ni dinero. Sala también en el Taller. Código en `src/taller.js`.
- `src/main.js`: la cámara del menú acepta `__cam.d` y `__cam.fov`. `docs/index.html` se editó directamente.
- `src/main.js` no tiene el desplazamiento lateral de la cámara que sí tiene `docs/index.html`: revisar antes de reconstruir.
- Probado en Chrome sin GPU; sin celular real. No se ejecutaron las pruebas de `test/`.

## v18: calidad baja y media sin pixelado
- Resolución = min(devicePixelRatio, res) * dyn: baja 1.25, media 1.6, alta 1.8, ultra 2.2; dyn baja como mucho a 0.8.
- Antialias en media: el postproceso "lite" usa samples 2 (antes 0). `src/gfx/post.js` no está en este zip: aplicar ahí el mismo cambio (`samples:E?0:4` -> `samples:E?2:4`) antes de reconstruir.
- Medido en Chrome sin GPU (dpr 3): baja 506x234 -> 1055x487; media 675x312 -> 1350x624. FPS en celular real sin medir.

## Aviso antes de reconstruir (2026-12-28)
- La web publicada es `docs/index.html` (v18), editado directamente.
- **No ejecutar `node build.mjs` para sobrescribir `docs/`**: el código de `src/` del repositorio está incompleto respecto a la v18 (falta, al menos, el complemento `three/addons` RoundedBoxGeometry) y la compilación falla. Primero hay que subir las fuentes completas.
- Pruebas: una prueba manual automatizada en Chrome sin GPU (libre, contrarreloj, historia, garaje, taller, tops) terminó sin errores de página. Las de `test/` están desactualizadas (varias también fallan con la v15.3) y no se completaron.

## Sincronización con GitHub (2026-12-28, sesión de chat)

**Contexto:** el repositorio en GitHub estaba estancado en v10.3 (último commit real). Todo el trabajo de v10.1("parcheado a mano") hasta v18 se había hecho en sesiones de entorno en la nube sin acceso a GitHub, y solo existía como: (a) el archivo `docs/index.html` parcheado a mano, (b) este `PROGRESO.md`, y (c) algunos archivos sueltos de `src/`. Se recibieron esos tres por archivo adjunto y se subieron aquí.

**Lo que se subió:**
- `docs/index.html`: reemplazado por la v18 recibida (la misma que corre en la web). Verificado: ambos bloques `<script>` pasan `node --check` sin errores de sintaxis; cargado en un Chrome headless no da errores de JS propios del juego (solo falta de GPU en el entorno de prueba, y bloqueos de red a Supabase esperados).
- `src/index.html`, `src/main.js`, `src/gfx/post.js`: actualizados a la versión recibida.
- `src/r34-data.js`, `src/rx7-data.js`, `src/taller.js`: archivos nuevos (no existían en el repo).
- `test/modos.mjs`: actualizado (espera `v18`).
- `CREDITOS.md`: añadidos créditos del Skyline R34 (Ilya) y Mazda RX-7 (SheldonJ99), CC BY 4.0 — faltan las URL exactas de Sketchfab, pendiente de completar.
- `CNAME`/`vendor/`/`build.mjs`: el repo ya los tenía (una entrega anterior del zip sugería que faltaban, pero fue un error: solo faltaban en el zip parcial que se revisó, no en este repositorio).

**Importante — `src/` sigue DESINCRONIZADO de `docs/index.html` en varios módulos:** desde v10.1 en adelante, muchos cambios se aplicaron solo al `docs/index.html` compilado/minificado a mano, nunca a su `src/` correspondiente. Confirmado con diff: `src/world.js`, `src/track.js`, `src/car.js`, `src/carros.js`, `src/physics.js` (falta el frenado de arena v14.6), `src/audio.js` (falta el motor v14.4 con el audio del dueño), `src/tienda.js`, `src/misiones.js`, `src/bots.js` **no tienen los cambios de v11–v18** que sí están en `docs/index.html`. Es decir: **`node build.mjs` ahora mismo generaría un juego anterior a v11 (con música nocturna sin aplicar, tienda/misiones viejas, sin taller real, etc.), sobrescribiendo `docs/index.html` con algo peor.** No se ejecutó `build.mjs`.

**Pruebas ejecutadas:** `node test/modos.mjs` contra el nuevo `docs/index.html` (copiado a `dist/` solo para la prueba, no se commiteó `dist/`). Resultado: la mayoría pasa. Fallan `tiempos vacío`, `tiempos persisten` (bug conocido desde v7: Chrome sin ventana pierde `localStorage` al recargar con `file://`, y esta prueba usa `file://`) y `vuelta no válida no se guarda` (la prueba asume que salirse de la pista invalida la vuelta, pero v14.6 cambió esa regla a propósito: ya no invalida). Ningún fallo nuevo. No se ejecutaron el resto de pruebas de `test/` (`controles`, `physics`, `historia`, `tienda`, `online`, `browser`, `estres`, `sync`) porque dependen de módulos de `src/` que no están actualizados a v18 y darían falsos negativos.

**Pendiente / siguiente tarea real:** reconstruir `src/world.js`, `track.js`, `car.js`, `carros.js`, `physics.js`, `audio.js`, `tienda.js`, `misiones.js` a partir de lo que realmente corre en `docs/index.html` (o pedir al dueño las fuentes sin minificar si las conserva en algún stash), para que `node build.mjs` vuelva a ser confiable. Hasta entonces, cualquier cambio debe seguir aplicándose a mano sobre `docs/index.html` y documentarse aquí.

## v18.1 (2026-12-28, sesión de chat): tiempos online rechazados en todas las pistas menos Ciudad

**Reportado:** el dueño subía un tiempo en "Puerto de Montaña"/"Valle en Flor"/"Puerto Neón" y siempre salía "Tiempo no válido. Este tiempo no se subió"; solo Ciudad guardaba.

**Causa real:** confirmado con `docs/index.html` (la web publicada, ver aviso de sincronización arriba) que los ids de pista reales son `ciudad`, `montana`, `flores`, `puerto` (no `bosque`/`lago`/`nieve`, que son los nombres viejos que siguen en `src/track.js`, desactualizado). La migración de Supabase para los ids nuevos de la v13 nunca se aplicó (quedó anotada como pendiente en el v13 de más arriba y se perdió). El check constraint de `tiempos` y `derrape`, y el `case` de `guardar_tiempo`, solo reconocían los ids viejos: para cualquier pista que no fuera `ciudad`, `v_min` salía `null` y la función devolvía siempre `'Tiempo no válido'` (lo mismo le iba a pasar pronto a `guardar_derrape`/puntos de drift, mismo bug).

**Hecho:** migración `acepta_pistas_v13` aplicada directamente en Supabase (proyecto `dhgudtfgunmmaqzcljyc`, no por archivo en `supabase/` — ese directorio solo tiene `esquema.sql`, que está desactualizado igual que el resto de `src/`):
- `tiempos_pista_check` y `derrape_pista_check` ahora aceptan también `montana`, `flores`, `puerto` (se conservan `bosque`/`lago`/`nieve` para no romper los tiempos ya guardados con esos ids).
- `guardar_tiempo`: `v_min` cubre los ids nuevos con los mismos mínimos que sus equivalentes viejos (montana=16000, flores=17000, puerto=14000 ms; ciudad sigue en 20000).
- `guardar_derrape`: la lista de pistas válidas también incluye los ids nuevos.

**Probado:** llamadas reales a `guardar_tiempo`/`guardar_derrape` contra la base con un jugador de prueba (creado y borrado en la misma sesión) para `montana`, `flores`, `puerto` con tiempos/puntos realistas: las tres aceptan y devuelven puesto correctamente. Se revisaron los logs de Supabase (edge_logs) de las últimas horas: las llamadas reales del dueño daban HTTP 200 (el error viene en el cuerpo de la respuesta, no se ve en el log de acceso) — coherente con la causa encontrada.

**Pendiente:**
- `supabase/esquema.sql` en el repo no se actualizó (documentar aquí es la única fuente de verdad por ahora, igual que `docs/index.html`); si algún día se reconstruye el esquema desde cero habría que incluir `montana`/`flores`/`puerto` directamente en vez de solo los viejos.
- Sigue sin resolver el problema de fondo anotado arriba: `src/` (incluido `src/track.js`, `src/online.js`) sigue sin sincronizar con `docs/index.html`. De paso se dejó en `src/main.js` un diagnóstico (el mensaje de error de `subir()` ahora incluiría pista/modo/ms) que **no está activo en la web real** porque no se corrió `build.mjs` (con razón: hubiera sobrescrito `docs/` con una versión vieja); solo sirve si algún día se reconstruye `src/` correctamente.
- Confirmar con el dueño que ahora sí sube el tiempo en las 3 pistas nuevas.

**Siguiente tarea exacta:** que el dueño pruebe subir un tiempo en Puerto de Montaña, Valle en Flor y Puerto Neón y confirme que ya no sale "Tiempo no válido".

## v18.2 (2026-12-29, sesión de chat): sistema de amigos (código + perfil)

**Pedido:** que cada jugador tenga un id/código al crear su cuenta, y un apartado "Amigos" en el perfil donde ver tu código y agregar a otros por su código para ver su perfil.

**Hecho en Supabase** (migración `sistema_de_amigos`, aplicada directamente en el proyecto `dhgudtfgunmmaqzcljyc`; no hay archivo `.sql` nuevo en `supabase/` porque ese directorio ya está desactualizado, igual que `esquema.sql`):
- `jugadores.codigo_amigo`: código de 6 caracteres (hex mayúsculas), único, asignado automáticamente a cada jugador nuevo con un trigger (`_asignar_codigo_amigo`); se generó también para las cuentas que ya existían.
- Tabla `amigos` (jugador_id, amigo_id): quién agregó a quién. No hace falta que sea mutuo para ver el perfil del otro (como "seguir").
- Funciones: `agregar_amigo(token, codigo)`, `quitar_amigo(token, codigo)`, `listar_amigos(token)` (devuelve nombre, código, puntos de derrape y mejor vuelta de 1 vuelta de cada amigo). `mi_perfil` ahora también devuelve `codigo_amigo`.

**Hecho en el cliente — SOLO en `docs/index.html`** (parcheado a mano, como el resto desde v11; **no se corrió `build.mjs`**, por la misma razón de siempre: `src/` sigue desactualizado y lo sobrescribiría con una versión vieja):
- Panel "Cuenta": nueva sección "Amigos" (oculta si no has entrado) con tu código, botón para copiarlo, campo para escribir el código de otro jugador + botón "Agregar", y la lista de amigos agregados (nombre, puntos de derrape, mejor vuelta, botón "Quitar").
- `online` (`ee` en el bundle minificado): nuevos métodos `perfil()`, `agregarAmigo()`, `quitarAmigo()`, `listaAmigos()` (llaman a `mi_perfil`/`agregar_amigo`/`quitar_amigo`/`listar_amigos`).
- `so()` (abre el panel Cuenta) ahora también muestra/oculta la sección Amigos y la recarga cada vez que se abre, si hay sesión.

**Probado:** backend probado en Supabase con dos jugadores desechables (creados y borrados en la misma sesión): código único generado, `agregar_amigo` encuentra al otro jugador por código, rechaza código inválido y agregarse a sí mismo, `listar_amigos` devuelve sus estadísticas. El bundle completo de `docs/index.html` (líneas 205–4848, el script principal) pasa `node --check` sin errores de sintaxis después del parche. **No se probó en un navegador real ni en el celular del dueño** (sin entorno gráfico en esta sesión).

**Pendiente:**
- Confirmar en el celular/navegador real que el panel de Amigos funciona (entrar, ver el código, agregar a otra cuenta por código, ver sus stats, quitarla).
- `src/online.js`, `src/main.js` y `src/index.html` del repo no tienen este cambio (mismo problema de fondo que ya está documentado arriba: `src/` sigue sin sincronizarse con `docs/index.html`).
- El código de amigo solo muestra puntos de derrape totales y mejor vuelta de 1 vuelta; si se quiere más detalle (mejor tiempo por pista, por ejemplo) habría que ampliar `listar_amigos`.

**Siguiente tarea exacta:** que el dueño pruebe el apartado Amigos en su celular con dos cuentas distintas y confirme que agregar por código y ver las estadísticas funciona.

## v18.3 (2026-12-29, sesión de chat): cuenta "ceo" fuera de los tops + cuenta obligatoria para correr

**Pedido:** quitar al jugador "ceo" (la cuenta del dueño) de la tabla de tops para que no aparezca ahí, y que antes de correr sea obligatorio crear o iniciar sesión en una cuenta (se había quitado esa exigencia en v12).

**Hecho — en `docs/index.html` (la web publicada) y en `src/main.js` (mismo cambio en los dos, a mano, por el mismo motivo documentado abajo: `node build.mjs` sigue sin poder generar `docs/` de forma fiable):**
- Tops (tiempos y derrape): se filtra del listado cualquier fila cuyo `nombre` (en minúsculas) sea exactamente `ceo`, antes de pintarla. Es solo cosmético en el cliente: esa cuenta sigue en Supabase y sigue pudiendo subir tiempos/derrape, solo que no se muestra en la lista pública. Si el dueño cambia el nombre de esa cuenta, dejaría de filtrarse (avisar si pasa).
- Cuenta obligatoria para correr: en el único punto donde arranca cualquier carrera (`ht(C)` en `docs/index.html`; `start(m)` en `src/main.js`, usado por libre, contrarreloj de 1 y 3 vueltas, e Historia), si no hay sesión (`ee.user`/`online.user`) se abre el panel Cuenta y se guarda el modo pedido en una variable ya existente (`nQ` en `docs/index.html`, `pendiente` en `src/main.js`) en vez de arrancar; al iniciar sesión o registrarse se arranca automáticamente ese modo (ese enganche ya existía en el código, de la época en que la cuenta era obligatoria, y seguía sin usarse desde v12). Si el jugador cierra el panel Cuenta sin entrar, vuelve al menú/selector sin forzar nada más.
- El Garaje tipo vitrina y el Taller no se tocaron: no hacen falta cambios ahí porque ya pasan siempre por esta misma función para arrancar una carrera.

**Pruebas:** `node --check` sobre el bloque `<script>` principal de `docs/index.html` (10.1 MB) sin errores. `node --check src/main.js` sin errores. Intenté `node build.mjs` (con `docs/index.html` respaldado antes) para poder correr `test/modos.mjs` contra un `dist/` fresco: **falla, ya documentado desde v15.1/v17** (`src/main.js` importa `three/addons/geometries/RoundedBoxGeometry.js`, que no está en `vendor/`), sin llegar a escribir nada — confirmé con `cmp` que `docs/index.html` quedó byte a byte igual que antes de intentarlo. Por eso **no se ejecutó ninguna prueba de `test/`** contra estos cambios (todas dependen de `dist/index.html`, que no se puede generar). Sin navegador real ni celular.

**Pendiente / riesgos**
- Arreglar el build (vendorizar `RoundedBoxGeometry.js` o usar el `rbox`/`roundedBoxGeometry` propio que ya existía antes de v15.1, ver v15.1) sigue siendo condición para poder volver a usar `test/` y `node build.mjs` con confianza.
- **`src/` sigue desincronizado de `docs/index.html` en lo demás** (ver aviso de 2026-12-28): `world.js`, `track.js`, `car.js`, `carros.js`, `physics.js` (frenado de arena v14.6), `audio.js` (motor v14.4), `tienda.js`, `misiones.js`, `bots.js` no tienen los cambios v11–v18. Reconstruir esos módulos a mano desde el bundle minificado de 10 MB es un trabajo grande y sin forma de probarlo visualmente en esta sesión (sin GPU ni celular); no se intentó esta vez para no arriesgar romper algo que ya funciona en la web. Solo se sincronizaron, en ambos lados, los dos cambios que pidió el dueño ahora.
- No se verificó contra Supabase real que la cuenta "ceo" en efecto deja de verse en los tops (no hay red a supabase.co en esta sesión); la lógica del filtro es directa y se puede repasar leyendo el código.
- Si el dueño quiere que el filtro de "ceo" cubra también la lista de Amigos o algún otro listado, avisar: por ahora solo afecta los Tops públicos.

**Siguiente tarea exacta:** que el dueño confirme en su celular que (1) ya no puede empezar a correr sin iniciar sesión o crear cuenta, y que al hacerlo arranca solo el modo que había elegido, y (2) que su cuenta "ceo" ya no sale en los Tops (tiempos ni derrape) aunque siga jugando con ella.

## v18.4 (2026-12-29, sesión de chat): se quita build.mjs

**Pedido:** el dueño preguntó si quitar `node build.mjs` rompía algo, y pidió quitarlo si no.

**Comprobado antes de borrar:** nada lo ejecuta automáticamente. `.github/workflows/android.yml` (el único flujo de GitHub Actions del repo) genera el APK copiando `docs/index.html` directamente, sin tocar `build.mjs` ni `src/`. No hay `package.json` con scripts que lo llamen. Solo se mencionaba en `CLAUDE.md` (como instrucción) y en este `PROGRESO.md` (como historial). Como ya está roto desde hace varias versiones (falta `three/addons/geometries/RoundedBoxGeometry.js` en `vendor/`, ver v18.3) y la web real se edita siempre a mano sobre `docs/index.html`, borrarlo no cambia cómo funciona el juego ni la web publicada.

**Hecho:** borrado `build.mjs`. Actualizado `CLAUDE.md` (la sección "Excepciones y datos del proyecto" ya no pide generar con `node build.mjs`; ahora dice que `docs/index.html` se edita a mano y qué comprobar antes de subir).

**Pendiente:** `src/` queda como referencia histórica del código "legible", pero sin una forma automática de convertirlo en la web; si en el futuro se quiere retomar esa sincronización habría que escribir un build nuevo (o arreglar el que había) que sí parta de un `src/` puesto al día.

## v19.2 → v20.1 (2026-12-30, sesión de chat): archivo nuevo recibido por adjunto

**Recibido:** el dueño adjuntó un `index.html` ya editado (v20.1) y pidió "actualiza" sin más detalle.

**Hecho:** se validó que el bloque `<script>` principal pasa `node --check` sin errores, se comparó con el `docs/index.html` anterior (v19.2) y se reemplazó directamente (71 líneas añadidas, 31 quitadas). Cambios identificados en el diff:
- Garaje: 3 carros nuevos (Subaru 22B STi, Voltex 350Z, Camaro), los dos últimos con candado "🔒 Próximamente" (`CANDADO`).
- Sonido de motor/golpes definido para los 3 carros nuevos (`porVuelta`, `golpes`, `res`, `turbo`, etc.).
- Ajustes de interior/jaula y posición de ruedas (`w.piv.position.x`) específicos por carro nuevo.
- Pequeños retoques de shader (suciedad/brillo del carro, `uAnime`, bordes de pista) y de UI (icono de mano en controles táctiles, botón "estilo" en vez de "sonido" en Gráficos, mensajes).
- `id()` ahora también mira `globalThis.__ver`.

**No verificado:** no se corrió ningún navegador real ni celular (sin entorno gráfico en esta sesión); se confía en que el archivo llegó ya probado por el dueño o por otra sesión. No se tocó `src/` (sigue desincronizado, mismo problema de siempre).

**Siguiente tarea exacta:** que el dueño confirme en su celular que los 3 carros nuevos se ven bien en el Garaje/Taller y que nada se rompió respecto a v19.2.

## v20.1.1 (2026-12-30, sesión de chat): top de puntos de derrape no mostraba nada

**Reportado:** en Tops → "Puntos de derrape" salía "El servidor no está enviando los puntos de derrape" en todas las pistas; el dueño aclaró que los puntos de derrape deben sumarse de todos los mapas (eso ya lo hacía el cliente, agregando con `Promise.all(VC.map(...))`).

**Causa real:** la función de Supabase `top_derrape(p_pista)` devuelve `TABLE(nombre text, p integer)` (confirmado con `pg_get_functiondef` y datos reales, ej. `{"nombre":"Hamlet","p":158}`). El cliente (`docs/index.html`) sumaba `Number(e.puntos??e.total??e.pts??e.points??e.mejor??e.score)` — nunca miraba `e.p` — así que `v` siempre era `NaN`, `n` se quedaba en 0 y saltaba el mensaje de error aunque sí había filas.

**Hecho:** añadido `e.p` al principio de la cadena de fallback. Aprovechando el cambio, se restauró el filtro de la cuenta "ceo" (ver v18.3) tanto en el top de derrape como en el de tiempos (`top()`/`LD(B.map...)`): se había perdido por completo en el archivo v20.1 recibido por adjunto (no estaba en ninguna parte de `docs/index.html`).

**Probado:** `node --check` sobre el bloque `<script>` principal sin errores. Consulta real `select * from top_derrape('ciudad')` contra Supabase (proyecto `dhgudtfgunmmaqzcljyc`) devuelve filas con `p` tal como se esperaba. No se probó en navegador/celular real (sin entorno gráfico en esta sesión).

**Pendiente:** confirmar en el celular que el top de puntos de derrape ya muestra la tabla sumada de todas las pistas y que la cuenta "ceo" sigue sin aparecer ahí.

**Siguiente tarea exacta:** que el dueño abra Tops → Puntos de derrape en su celular y confirme que ya no sale el error y que se ve una tabla con nombres y puntos.

## v20.1.2 (2026-12-30, sesión de chat): CREDITOS.md actualizado al roster real

**Pedido:** el dueño notó que el Fiat no estaba en `CREDITOS.md` y pidió actualizarlo según lo que de verdad hay en `docs/index.html`.

**Comprobado:** la lista `ki` (carros seleccionables del Garaje) en v20.1 solo tiene 6: `r34`, `alfa`, `e30`, `subaru`, `voltex`, `camaro`. El Supra ya se había quitado en v10.2 (ver arriba). El Mazda RX-7 (`rx7`) y el Fiat 126 (`fiat`) siguen con datos de malla y nombres en el bundle (`NOMBRES`, `MOTORES`, etc.) pero **no están en `ki`**, es decir ya no se pueden elegir jugando; solo quedan por compatibilidad (ej. migración de `localStorage` vieja que usaba esos ids).

**Hecho en `CREDITOS.md`:**
- Nueva sección "Garaje actual" que deja claro cuáles son los 6 carros jugables hoy.
- Marcado el Supra como "retirado en v10.2" y el RX-7 como "ya no está en el Garaje" (se mantiene el historial de licencias de ambos, como pide `CLAUDE.md`).
- Nueva sección para BMW M3 E30, Fiat 126, Subaru 22B STi, 350Z y Camaro: no se encontró ningún `tools/*.py` ni nota en `PROGRESO.md` de dónde salieron estos 5 modelos (llegaron ya incrustados en sesiones anteriores sin dejar rastro); se le preguntó al dueño y confirmó que no recuerda la fuente. Quedan marcados como **pendientes de confirmar origen y licencia**.

**Pendiente:** si en algún momento el dueño recuerda o encuentra de dónde salieron esos 5 modelos (Sketchfab u otro sitio), completar `CREDITOS.md` con autor, licencia y URL exactos, igual que está hecho para el R34/Alfa/RX-7/Supra.

**Siguiente tarea exacta:** ninguna pendiente de esta tarea; si el dueño encuentra las fuentes de los modelos, avisar para completarlas.

## v21 (2026-12-30, sesión de chat): 5 pistas nuevas inspiradas en circuitos reales

**Pedido:** el dueño buscó por nombre y pidió agregar 5 pistas inspiradas en circuitos reales: Urban Driftplex (Itasca, Texas), Texas Drift Academy, Suzuka Twin Circuit (Japón), Nikko Circuit (Tochigi, Japón) y Monza (Italia).

**Aclaración importante:** el juego no importa planos/geometría real de ningún circuito; cada pista es un óvalo cerrado generado con la función `pi(radio, escalaX, escalaY, ondulaciones, nº de puntos)` (ver `montana`/`flores`/`puerto`, ya existentes) o, como `ciudad`, una lista fija de puntos. Las 5 pistas nuevas se hicieron con ese mismo generador, con parámetros pensados para evocar el estilo de cada circuito real (drift técnico y curvas cerradas para Urban Driftplex/Texas Drift Academy/Nikko, trazado rápido y en curvas enlazadas para Suzuka, rectas largas con chicanes para Monza), no una reproducción de su trazado real.

**Hecho — en `docs/index.html` (web publicada) y en Supabase (proyecto `dhgudtfgunmmaqzcljyc`):**
- Añadidas al array `VC` (pistas jugables): `urban` (Urban Driftplex), `texas` (Texas Drift Academy), `suzuka` (Suzuka Twin Circuit), `nikko` (Nikko Circuit), `monza` (Monza). Sin rampa ni mucho charco, salvo algún charco puntual.
- Añadidas al objeto `PISTAS` (usado por el menú de Tops/tiempos) con sus nombres.
- Migración `acepta_pistas_v21_5_nuevas` en Supabase: `tiempos_pista_check` y `derrape_pista_check` ahora aceptan también `urban`,`texas`,`suzuka`,`nikko`,`monza`; `guardar_tiempo` tiene un `v_min` por pista para las 5 nuevas (urban 13000, texas 14000, suzuka 19000, nikko 15000, monza 21000 ms para 1 vuelta); `guardar_derrape` acepta las 5 también. Mismo patrón que la migración de v13/v18.1.
- **No se tocó `src/track.js`**: sigue desincronizado de `docs/index.html` desde v10.1 (ver avisos anteriores); estas 5 pistas solo existen en `docs/index.html` y en Supabase, igual que el resto de cambios desde esa versión.

**Probado:** `node --check` sobre el bloque `<script>` principal de `docs/index.html` sin errores. Confirmado por texto que las 5 pistas quedaron en `VC` y `PISTAS` con los parámetros esperados. **No se probó en navegador real ni celular** (sin entorno gráfico en esta sesión) — no se pudo ver el trazado dibujado ni correr en ninguna de las 5 pistas nuevas.

**Pendiente:**
- Confirmar en el celular que las 5 pistas nuevas aparecen en el selector de Libre/Contrarreloj y en Tops, que se puede correr en cada una sin bugs visuales (colisiones con los bordes, iluminación, charcos) y que subir un tiempo/derrape en cada una funciona.
- Si el dueño quiere trazados que de verdad se parezcan a la forma real de esos circuitos (en vez de óvalos genéricos con ese estilo), habría que diseñar los puntos de cada pista a mano (como `uM` de Ciudad) en vez de usar `pi()`.
- `supabase/esquema.sql` sigue sin reflejar la migración (mismo problema de fondo que ya está documentado).

**Siguiente tarea exacta:** que el dueño pruebe las 5 pistas nuevas en su celular (verlas en el selector, correr una vuelta en cada una, subir tiempo y puntos de derrape) y confirme que todo funciona.

## v21.1 (2026-12-30, sesión de chat): menú de selección de pistas más estético

**Pedido:** el dueño pidió hacer más estético el menú de escoger pista (ahora con 9 pistas tras v21, se veía apretado/feo en una rejilla de 4 columnas con nombres largos como "Texas Drift Academy" o "Suzuka Twin Circuit" sin truncar bien).

**Hecho — solo en `docs/index.html`:**
- `.pistas`: de rejilla fija de 4 columnas a 3 columnas, con ancho máximo (`min(400px,94vw)`) y `max-height:38vh` + scroll propio (con scrollbar fina estilizada) en vez de depender solo del scroll del panel completo.
- Cada botón de pista ahora envuelve el mini-mapa (canvas) en un círculo (`div.cv`) con degradado sutil, y el nombre en un `span.pn` con `-webkit-line-clamp:2` (hasta 2 líneas, con elipsis) para que nombres largos no rompan el diseño.
- Añadido `:hover`/`:active` (se levanta un poco al pasar el cursor/al tocar) y el estado seleccionado (`.sel`) ahora también tiñe el círculo del mapa y el texto para más contraste.
- `#pista-desc` centrado y con `min-height` para que no "salte" el layout al cambiar de pista.
- Ajustado `Do()`: como el `firstChild` del botón pasó a ser el `div.cv` (antes era el `canvas` directo), se corrigió la llamada que dibuja el mini-mapa (`nO(C.firstChild.firstChild,...)`).
- El listado de pistas en Tops (`#top-pistas`, botones de texto simple) no se tocó, sigue igual.

**Probado:** `node --check` sobre el bloque `<script>` principal sin errores. Revisado a mano que la estructura del botón (`div.cv>canvas` + `span.pn`) coincide con los selectores CSS nuevos y con la referencia corregida en `Do()`. **No se probó en navegador/celular real** (sin entorno gráfico en esta sesión): no se vio el resultado visual.

**Nota sobre el aviso de "bug" del dueño:** junto con el pedido de estética se recibió una captura del juego corriendo (auto saltando/derrapando con efecto de humo) sin describir qué falla exactamente; no se identificó ningún bug concreto a partir de esa imagen ni del resto del mensaje, así que no se tocó nada de física/efectos en esta tarea. Pendiente de que el dueño describa el bug con más detalle si sigue viéndolo.

**Siguiente tarea exacta:** que el dueño confirme en su celular que el nuevo selector de pistas se ve bien (9 tarjetas en 3 columnas, nombres largos no se cortan mal, scroll suave si no caben todas) y que aclare qué bug vio en la captura que envió, si todavía ocurre.
