# Créditos
- Creador de CubaDrift: maikkols. Instagram: https://www.instagram.com/maikkolss?utm_source=qr
- three.js r180: licencia MIT, © Three.js Authors (https://github.com/mrdoob/three.js). Texto en `vendor/THREE-LICENSE`.
- Modelo del coche, pista, texturas y sonidos: creados por código para este proyecto. Sin assets externos ni logotipos, salvo los modelos 3D indicados abajo.
- "Nissan", "Skyline" y "GT-R" son marcas de su propietario; proyecto no oficial.

## Garaje actual (v20.1, confirmado en `docs/index.html`)
Los carros que de verdad se pueden elegir hoy en el Garaje son estos 6 (lista `ki` en el bundle): **Skyline R34**, **Alfa 155 V6**, **BMW M3 E30**, **Subaru 22B STi**, **350Z** y **Camaro 50th** (estos dos últimos con candado "Próximamente"). El Toyota Supra MK4 se quitó en v10.2, y el Mazda RX-7 y el Fiat 126 ya no están en esa lista (solo quedan referencias sueltas en el código, p. ej. para migrar partidas guardadas viejas); por eso no aparecen al jugar aunque sigan mencionados más abajo como historial de licencias.

## Modelo del Supra (retirado en v10.2)
"Toyota Supra MK4 Custom" por blakebella (https://sketchfab.com/blake2theback), licencia CC BY-NC-SA 4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/). Fuente: https://sketchfab.com/3d-models/toyota-supra-mk4-custom-8aff0df1fea24654802cb16e07f3115f . Cambios: simplificado y convertido (`tools/supra.py`); la versión convertida se comparte con la misma licencia. Uso no comercial.

## Modelo del Alfa
"AC - Alfa Romeo 155 V6 TI [FREE]" por D3DARTM (https://sketchfab.com/D3DARTM), licencia Sketchfab Standard (https://sketchfab.com/licenses). Fuente: https://sketchfab.com/3d-models/ac-alfa-romeo-155-v6-ti-free-9ddd7288e623478685443145e0705cdf . Cambios: sin interior, simplificado y convertido (`tools/alfa.py`). No es obra de CubaDrift ni se puede reutilizar desde este repositorio.
- "Alfa Romeo" es marca de su propietario.

## Modelo del Skyline R34 (nuevo, v14.2)
"Nissan Skyline GT-R R34" por Ilya (Sketchfab), licencia CC BY 4.0. Cambios: simplificado y convertido (`tools/modelo.py`). Sustituye al modelo procedural anterior (código sin borrar, ver `src/car.js`).

## Modelo del Mazda RX-7 (añadido en v14.2, ya no está en el Garaje)
"Mazda RX7 Stylised" por SheldonJ99 (Sketchfab), licencia CC BY 4.0. Cambios: simplificado y convertido (`tools/modelo.py`).
- Nota: faltan las URL de Sketchfab exactas de estos dos modelos (R34 y RX-7) en los apuntes de la sesión que los añadió; confirmarlas y completarlas aquí.

## Modelo del BMW M3 E30, Fiat 126, Subaru 22B STi, 350Z y Camaro — PENDIENTE
Estos 5 modelos llegaron a `docs/index.html` ya incrustados (datos de malla/materiales) en sesiones de trabajo en la nube de las que no quedó registro de origen en `PROGRESO.md`, y no hay ningún `tools/*.py` ni comentario en el código que diga de dónde salieron (los nombres de material son genéricos de Blender, p. ej. `Material.003`, salvo el E30 que usa nombres propios tipo `BMW_E30_M3_PAINT` pero tampoco indican autor ni licencia). El Fiat 126 ya no es seleccionable en el Garaje (ver arriba), pero su malla sigue en el código.
- **Falta confirmar con el dueño**: de qué sitio (Sketchfab u otro) salió cada uno de estos 5 modelos y bajo qué licencia, para poder dar el crédito correcto aquí. Hasta que se confirme, no debe darse por hecho que son originales de CubaDrift ni que se pueden reutilizar fuera de este repositorio.

## Diseños originales
Almendrón 57, Guajiro 4x4 y Rayo son diseños originales de CubaDrift.
