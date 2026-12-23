# Spec 01: Cuatro fantasmas con personalidades distintas

**Estado:** Implementado 
**Fecha:** 2026-12-22

## Problema

Hoy el juego tiene solo 2 fantasmas: uno persigue y otro se mueve al azar. Eso hace que el juego se sienta plano: no hay sensación de estar leyendo a cada fantasma, que es lo que hace interesante al arcade original.

## Objetivo

Tener 4 fantasmas, cada uno con un comportamiento distinto y reconocible, uno de ellos persiguiendo agresivamente a Pacman. Sin cambiar el estilo del proyecto: JS vanilla, scripts clásicos, estado compartido por globals.

## Requisitos funcionales

- **RF1** La partida crea exactamente 4 fantasmas desde `GHOST_STARTS`, cada uno con un `kind` distinto: `hunter`, `ambusher`, `flanker`, `shy`.
- **RF2** Salida escalonada de la pen: cada fantasma tiene un retardo de salida; mientras no le toque, permanece inmóvil dentro de la pen; al liberarse se dirige a la puerta y sale.
- **RF3** `hunter` (rojo): su objetivo es siempre la celda de Pacman. Persecución agresiva directa.
- **RF4** `ambusher` (rosa): su objetivo es la celda de Pacman más 4 celdas en la dirección actual de Pacman (intenta cortarle el paso).
- **RF5** `flanker` (cian): su objetivo es el punto `P` a 2 celdas delante de Pacman; luego apunta a `P + (P − posición del hunter)` (flanquea usando al rojo como pivote).
- **RF6** `shy` (naranja): si su distancia a Pacman es mayor que 8 celdas, persigue a Pacman; si está cerca, se va hacia su esquina (0,30).
- **RF7** En cada cruce, el fantasma elige entre las direcciones válidas (sin muro, sin giro de 180° salvo en callejón) la que minimiza la distancia Manhattan de la celda siguiente a su objetivo. Empate: orden fijo `up`, `left`, `down`, `right`.
- **RF8** Cada fantasma se dibuja con su color propio asociado al `kind`: `hunter` rojo, `ambusher` rosa, `flanker` cian, `shy` naranja.
- **RF9** Al perder una vida (`resetPositions`), los 4 vuelven a su celda inicial, se resetean los retardos y el contador de salida.
- **RF10** La colisión Pacman-fantasma no cambia (resta vida y reposiciona).

## Decisiones

- Todos los fantasmas mantienen `GHOST_SPEED` (0.1). La diferencia de dificultad viene de las decisiones, no de la velocidad; así no se rompe la alineación por celdas.
- El retardo se cuenta en frames del bucle (`update`), no en milisegundos reales, para que sea determinista con velocidades expresadas en celdas/frame. Retardos iniciales: **0, 90, 180 y 270 frames** (~1,5 s entre cada uno a 60 fps).
- Sin modos scatter/chase alternantes: persecución constante.
- Los fantasmas pueden superponerse entre sí; no hay colisión fantasma-fantasma.
- Región de la pen: `y = 13..15`, `x = 11..16`; puerta en `(13,12)` y `(14,12)`.
- Mientras esperan su turno no se mueven (evita romper `aligned()` y el cálculo de giros).
- `GHOST_STARTS` pasa a ser: `(13,13) hunter`, `(14,13) ambusher`, `(13,15) flanker`, `(14,15) shy`, cada uno con `exitDelay`.
- El contador de salida vive en `game.ticks`, incrementado en `update()`.
- `decideGhost` se refactoriza en dos fases: primero salida de la pen (si aplica), luego personalidad.
- Todo sigue sin ES modules: los cambios se reparten en `maze.js`, `game.js` y `render.js`.

## Criterios de aceptación

- [x] Al iniciar hay 4 fantasmas visibles en la pen, con colores rojo, rosa, cian y naranja.
- [x] Salen en orden rojo → rosa → cian → naranja, con ~1,5 s entre uno y otro.
- [x] El rojo reduce distancia a Pacman de forma consistente (persecución agresiva).
- [x] El rosa tiende a colocarse delante de Pacman, no solo detrás.
- [x] El cian cambia su ruta según dónde esté el rojo.
- [x] El naranja se acerca cuando está lejos y se aleja hacia su esquina cuando está cerca.
- [x] Perder una vida reposiciona a los 4 y repite la salida escalonada.
- [x] Los dots y el laberinto no cambian; `MAZE` sigue intacto.
- [x] No hay errores en consola y el juego corre abriendo `src/index.html`.

## Tareas de implementación

1. `maze.js`: `GHOST_STARTS` con 4 fantasmas (`kind` + `exitDelay`), comentarios en español.
2. `game.js`: `game.ticks`; estado por fantasma (`released`, `releaseAt`); `isInPen()`; refactor de `decideGhost` (salida de pen + switch por `kind`); helpers `targetFor(kind)` y `pickDirTowards(g, target)`; `resetPositions` completa.
3. `render.js`: mapear color por `kind` (`GHOST_COLORS` como objeto) en `draw`.
4. Verificar en navegador jugando varias partidas y ajustar retardos o el radio de 8 celdas si se siente injusto.

## Fuera de alcance

- Power pellets y fantasmas asustados.
- Modos scatter/chase por temporizador.
- Colisión entre fantasmas.
- Velocidades o animaciones distintas por fantasma.
- Cambios al HUD o a las pantallas de inicio/fin.
 