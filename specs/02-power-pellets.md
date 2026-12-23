# Spec 02: Cuatro power pellets aleatorios

**Estado:** Implementado
**Fecha:** 2026-12-22

## Problema

Hoy el mapa solo tiene dots: no hay ningún objeto especial que cambie el ritmo de la partida ni premie al jugador por desviarse de la ruta corta. En el arcade original los power pellets son cuatro puntos grandes repartidos por el mapa que dan 50 puntos y son la base del modo asustado.

## Objetivo

Añadir cuatro power pellets por partida, repartidos al azar uno por cuadrante, que sumen 50 puntos al comerse y cuenten para ganar.

## Requisitos funcionales

- **RF1** Cada partida nueva coloca exactamente 4 power pellets en `game.grid`, uno por cuadrante.
- **RF2** Solo son candidatas celdas con dot (`2`) del grid copiado; así quedan excluidos muros, pen, puerta, túnel y el inicio de Pacman (que ya vale `0`).
- **RF3** Dentro de cada cuadrante la elección es uniforme al azar (`Math.random`), sin semilla.
- **RF4** Cuadrantes: `x = 0..13 / 14..27` por `y = 0..14 / 15..30`.
- **RF5** Comer un power pellet borra la celda, suma **50 puntos** y resta 1 a `dotsRemaining` (igual que un dot).
- **RF6** `dotsRemaining` cuenta tiles `2` y `4`; `won` sigue siendo `dotsRemaining <= 0`, así que hay que comer los 4 para ganar.
- **RF7** Se dibuja como círculo más grande que un dot (radio 6 vs 2.5), mismo color y parpadeando en tramos alternos del `frame`.
- **RF8** Perder una vida no repone los power pellets comidos: `resetPositions` no toca `game.grid`.
- **RF9** `MAZE`/`MAZE_STR` no cambian: los pellets solo existen en la copia de la partida.

## Modelo de datos

```js
// game.grid: mismos tiles que hoy + uno nuevo
// 0 vacío · 1 muro · 2 dot · 3 puerta · 4 power pellet
const POWER_PELLET = 4;
const POWER_PELLET_SCORE = 50;

// En createGame():
// placePowerPellets(grid)  // muta la copia, nunca MAZE
```

- No se añaden estructuras persistentes: el pellet vive en `game.grid`.
- `dotsRemaining` pasa a contar `v === 2 || v === 4`.

## Tareas de implementación

1. `game.js`: helper `placePowerPellets(grid)` (elige un dot al azar por cuadrante y lo cambia por `4`) y llamada en `createGame()` antes de contar dots.
2. `game.js`: contar `2` y `4` en `dotsRemaining`.
3. `game.js`: en `movePacman`, comer `4` igual que `2`, con `+50` en vez de `+10`.
4. `render.js`: pasar `frame` a `drawDots`; si el tile es `4`, dibujar el círculo grande solo en los tramos visibles del parpadeo.
5. Abrir `src/index.html` y jugar varias partidas para verificar colocación, puntos, parpadeo y victoria.

## Criterios de aceptación

- [x] Al iniciar hay exactamente 4 celdas con valor `4` en `game.grid`, una por cuadrante.
- [x] Ningún power pellet cae en muro, pen, puerta, túnel ni en el inicio de Pacman.
- [x] Al reiniciar varias veces, las posiciones cambian.
- [x] Comer un power pellet suma exactamente 50 puntos y desaparece del mapa.
- [x] `dotsRemaining` baja al comerlo y la partida no se gana hasta comer los 4.
- [x] Los power pellets parpadean y se ven más grandes que los dots.
- [x] Perder una vida no repone los power pellets comidos.
- [x] `MAZE` sigue intacto.
- [x] No hay errores en consola abriendo `src/index.html`.

## Decisiones

- **Sí:** tile `4` en `game.grid` en lugar de un array aparte. Una sola fuente de verdad y la lógica de comer/ganar se reutiliza.
- **Sí:** uno por cuadrante. Garantiza dispersión sin lógica de rechazo ni distancias mínimas.
- **Sí:** 50 puntos. Es el valor del arcade.
- **Sí:** cuenta para ganar. Limpiar el mapa sigue siendo el objetivo único de la partida.
- **Sí:** sin reaparición al morir. Los dots tampoco reaparecen; solo se resetean posiciones.
- **Sí:** parpadeo con el `frame` global, sin temporizador propio.
- **No:** modo asustado, huida y comer fantasmas. Es otro spec (toca IA, colisiones, tiempos y combo de puntos).
- **No:** posiciones fijas de las esquinas. Se pidió aleatorio.
- **No:** semilla para reproducir partidas. No hace falta para jugar ni para verificar a mano.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un pellet cae junto a la salida de la pen y resulta trivial | Aceptable por ahora; si molesta, se añade distancia mínima a la pen en otro ajuste |
| El parpadeo se ve nervioso o desaparece demasiado tiempo | Tramos de ~15 frames (≈ 0.25 s) y ajustar jugando |
| Una celda con dot inalcanzable rompería el "won" | No es un riesgo nuevo: ya afectaría a los dots de hoy |

## Fuera de alcance

- Modo asustado (fantasmas azules), huida y puntaje 200/400/800/1600.
- Cambios de velocidad de Pacman o de los fantasmas.
- HUD, sonido o pantallas nuevas.
- Posiciones fijas clásicas o persistencia de posiciones.
