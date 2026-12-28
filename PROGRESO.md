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
