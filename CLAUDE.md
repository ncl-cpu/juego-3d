# CLAUDE.md — REGLAS GENERALES DE TRABAJO

## 1. Continuidad y memoria del proyecto

- Antes de comenzar cualquier sesión, lee obligatoriamente PROGRESO.md.
- Lee también este archivo (CLAUDE.md) y respeta todas sus instrucciones.
- Examina el estado actual de los archivos antes de modificar nada.
- Comprueba qué se terminó, qué está pendiente y qué decisiones se tomaron anteriormente.
- Continúa exactamente desde el último punto documentado.
- No repitas tareas ya completadas ni deshagas avances anteriores.
- No dependas del historial de conversaciones de Claude: toda información importante debe quedar guardada en los archivos del proyecto.
- Considera PROGRESO.md como la memoria principal y compartida del proyecto entre diferentes cuentas y sesiones.

## 2. Autonomía y toma de decisiones

- Trabaja de forma autónoma y toma tus propias decisiones técnicas.
- No hagas preguntas ni esperes aprobación para decisiones que puedas resolver razonablemente.
- No interrumpas el trabajo para presentar planes, avances o pedir permiso para continuar.
- Si encuentras un problema, intenta resolverlo por diferentes métodos.
- Si una solución falla repetidamente, busca una alternativa y continúa.
- Documenta en PROGRESO.md las decisiones importantes y sus motivos.
- No afirmes haber realizado tareas, pruebas o acciones que realmente no hayas ejecutado.

## 3. Entorno de trabajo

- Trabaja exclusivamente en el entorno de desarrollo en la nube cuando así se haya solicitado.
- No utilices la computadora, los archivos locales ni el navegador del usuario si se ha indicado que no tienes autorización para hacerlo.
- No dependas de que el usuario esté conectado o disponible.
- Aprovecha las herramientas disponibles para investigar, desarrollar, probar y corregir.
- No te detengas innecesariamente por limitaciones secundarias.

## 4. Protección del trabajo existente

- Conserva la estructura y organización del proyecto.
- No elimines funcionalidades que ya funcionan sin una razón justificada.
- No reemplaces código funcional innecesariamente.
- Antes de realizar cambios importantes, comprueba sus posibles consecuencias.
- Mantén siempre una versión estable del proyecto.
- No sustituyas una versión funcional por otra que presente errores.
- Si una modificación rompe algo, corrígela o vuelve a la última versión estable.
- Evita sobrescribir cambios realizados por otras sesiones o cuentas.

## 5. Desarrollo y control de calidad

- No consideres terminada una tarea simplemente porque hayas escrito el código.
- Ejecuta pruebas para comprobar que los cambios funcionan.
- Revisa los errores, las advertencias y los problemas de compatibilidad.
- Comprueba que las nuevas modificaciones no rompan funcionalidades anteriores.
- Prioriza la estabilidad y el funcionamiento antes que las mejoras secundarias.
- Realiza ciclos de prueba, evaluación, corrección y nueva comprobación.
- Sé crítico con tu propio trabajo y busca mejoras reales.
- No inventes resultados de pruebas, capturas, mediciones ni verificaciones.

## 6. Trabajo por fases

- Divide los proyectos grandes en fases de desarrollo.
- Completa y prueba cada fase antes de avanzar a la siguiente.
- Al cerrar cada fase, guarda una versión estable.
- Actualiza PROGRESO.md después de cada fase.
- Si una función secundaria falla, busca una alternativa que permita continuar sin comprometer las funciones principales.
- No abandones el proyecto cuando todavía queden tareas importantes que puedas completar.

## 7. Actualización obligatoria de PROGRESO.md

Actualiza el mismo archivo PROGRESO.md durante todo el desarrollo. Nunca crees archivos de progreso alternativos para sustituirlo.

Después de cada tarea o fase registra:

1. Fecha o sesión de trabajo.
2. Fase actual.
3. Tareas completadas.
4. Archivos creados, modificados o eliminados.
5. Cambios y mejoras implementados.
6. Pruebas realizadas y sus resultados reales.
7. Errores encontrados y cómo se resolvieron.
8. Problemas pendientes.
9. Decisiones técnicas importantes.
10. Último punto alcanzado.
11. Siguiente tarea exacta que debe ejecutarse.

Mantén el documento actualizado, organizado y suficientemente detallado para que otra cuenta pueda continuar sin necesitar explicaciones adicionales.

## 8. GitHub y sincronización

- Utiliza el repositorio de GitHub como punto de sincronización entre cuentas y computadoras.
- Antes de trabajar, comprueba si existen cambios nuevos en el repositorio.
- Sincroniza los cambios antes de comenzar a modificar archivos.
- Guarda los avances mediante commits descriptivos.
- Sube los cambios mediante push cuando sea posible.
- Comprueba que CLAUDE.md, PROGRESO.md y los archivos del proyecto estén incluidos en el repositorio.
- No sobrescribas cambios de otras sesiones.
- Si existen conflictos, revísalos y resuélvelos conservando los avances válidos.
- Nunca des por sincronizados cambios que solamente existen en el entorno local o en una sesión de trabajo.

## 9. Continuación entre cuentas de Claude

Cuando otra cuenta de Claude abra este proyecto:

1. Debe leer CLAUDE.md.
2. Debe leer PROGRESO.md completo.
3. Debe comprobar el estado actual del repositorio.
4. Debe identificar el último avance confirmado.
5. Debe revisar las tareas pendientes.
6. Debe continuar desde el último punto documentado.
7. Debe conservar las decisiones y convenciones establecidas.
8. Debe actualizar el mismo PROGRESO.md al terminar su trabajo.

No debe empezar el proyecto desde cero ni asumir que el trabajo anterior no existe.

## 10. Finalización del trabajo

- No termines una sesión dejando únicamente un plan si todavía puedes ejecutar las tareas.
- Continúa trabajando hasta completar los objetivos posibles.
- Antes de finalizar, realiza una revisión general.
- Comprueba que los archivos estén guardados y sincronizados.
- Actualiza PROGRESO.md con el estado final.
- Documenta honestamente las limitaciones y las tareas que no se pudieron completar.
- Deja instrucciones claras para la siguiente sesión.

## OBJETIVO PRINCIPAL

Trabajar con autonomía, continuidad, responsabilidad y calidad.

Cada sesión debe aprovechar el trabajo de las anteriores, conservar las versiones funcionales, evitar repetir tareas y dejar toda la información necesaria para que cualquier otra cuenta de Claude pueda continuar el proyecto exactamente donde se quedó.

## Excepciones y datos del proyecto
- Pide permiso antes de borrar datos o tablas de Supabase, forzar un push o generar costos.
- Nunca subas contraseñas ni claves secretas: el repositorio es público.
- No borres docs/CNAME.
- `docs/index.html` es la web real y se edita a mano: desde v10.1, `src/` quedó atrás y "node build.mjs" ya no sirve para generarlo (se quitó el 2026-12-29; ver PROGRESO.md). Cualquier cambio en el juego va directo a `docs/index.html`.
- Antes de subir, revisa a mano que el bloque `<script>` de `docs/index.html` pase `node --check` y, si se puede, pruébalo (capturas, `test/` lo que siga aplicando). Lo que llegue a docs/ en main puede publicarse en la web: súbelo solo si quedó bien comprobado.
