// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };
// Orden fijo de desempate al elegir direccion (RF7).
const DIR_ORDER = [ 'up', 'left', 'down', 'right' ];

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame

// Tile especial en game.grid: power pellet (solo existe en la copia de la partida).
const POWER_PELLET = 4;
const POWER_PELLET_SCORE = 50;

// Coloca 4 power pellets, uno por cuadrante, siempre sobre un dot del grid
// copiado (asi nunca caen en muro, pen, puerta, tunel ni inicio de Pacman).
// Muta la copia de la partida, nunca MAZE (RF1-RF4, RF9).
function placePowerPellets( grid ) {
  const H = grid.length;
  const W = grid[ 0 ].length;
  const midX = Math.floor( W / 2 ); // 14: cuadrantes x = 0..13 / 14..27
  const midY = Math.floor( H / 2 ); // 15: cuadrantes y = 0..14 / 15..30

  for ( const y0 of [ 0, midY ] ) {
    for ( const x0 of [ 0, midX ] ) {
      const y1 = y0 === 0 ? midY : H;
      const x1 = x0 === 0 ? midX : W;

      // Candidatas: solo celdas con dot dentro del cuadrante.
      const candidates = [];
      for ( let y = y0; y < y1; y++ ) {
        for ( let x = x0; x < x1; x++ ) {
          if ( grid[ y ][ x ] === 2 ) candidates.push( { x, y } );
        }
      }
      if ( !candidates.length ) continue;

      // Eleccion uniforme al azar, sin semilla (RF3).
      const c = candidates[ Math.floor( Math.random() * candidates.length ) ];
      grid[ c.y ][ c.x ] = POWER_PELLET;
    }
  }
}

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;
  // Los pellets se colocan antes de contar dots (cuentan como dot, RF6).
  placePowerPellets( grid );

  let dots = 0;
  // Los power pellets (4) también cuentan para ganar (RF6).
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    ticks: 0, // frames transcurridos: controla la salida escalonada de la pen
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      released: false,        // ya le toca salir de la pen?
      releaseAt: g.exitDelay, // tick en el que se libera
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot (10) o power pellet (50): ambos borran la celda y restan
    // uno a dotsRemaining (RF5).
    const tile = grid[ p.y ][ p.x ];
    if ( tile === 2 || tile === POWER_PELLET ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += tile === POWER_PELLET ? POWER_PELLET_SCORE : 10;
      game.dotsRemaining--;
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

// La pen es la region central cerrada donde esperan los fantasmas (y=13..15, x=11..16).
function isInPen( g ) {
  const x = Math.round( g.x );
  const y = Math.round( g.y );
  return x >= 11 && x <= 16 && y >= 13 && y <= 15;
}

// Celda-puerta mas cercana en x para salir de la pen.
function penExitTarget( g ) {
  return { x: Math.round( g.x ) <= 13 ? 13 : 14, y: 11 };
}

// La puerta solo se cruza de dentro hacia fuera (evita que un fantasma
// ya salido vuelva a meterse en la pen).
function isPenDoor( x, y ) {
  return y === 12 && ( x === 13 || x === 14 );
}

// Objetivo de cada fantasma segun su personalidad (RF3-RF6).
function targetFor( game, g ) {
  const p = game.pacman;
  const px = Math.round( p.x );
  const py = Math.round( p.y );
  const pd = DIRS[ p.dir ] || { x: 0, y: 0 };

  switch ( g.kind ) {
    case 'hunter': // rojo: directo a Pacman
      return { x: px, y: py };
    case 'ambusher': // rosa: 4 celdas por delante de Pacman
      return { x: px + pd.x * 4, y: py + pd.y * 4 };
    case 'flanker': {
      // cian: P a 2 celdas delante de Pacman; objetivo P + (P - hunter)
      const hunter = game.ghosts.find( ( h ) => h.kind === 'hunter' );
      const hx = hunter ? Math.round( hunter.x ) : px;
      const hy = hunter ? Math.round( hunter.y ) : py;
      const p2x = px + pd.x * 2;
      const p2y = py + pd.y * 2;
      return { x: p2x + ( p2x - hx ), y: p2y + ( p2y - hy ) };
    }
    case 'shy': {
      // naranja: persigue si esta lejos (>8 celdas); si no, huye a su esquina
      const dist =
        Math.abs( Math.round( g.x ) - px ) + Math.abs( Math.round( g.y ) - py );
      return dist > 8 ? { x: px, y: py } : { x: 0, y: 30 };
    }
    default:
      return { x: px, y: py };
  }
}

// Elige, entre las direcciones validas, la que deja mas cerca del objetivo
// (Manhattan). Desempate: DIR_ORDER. Solo importan los muros, por eso usa MAZE.
function pickDirTowards( g, target ) {
  const cx = Math.round( g.x );
  const cy = Math.round( g.y );
  const outside = cy <= 11; // ya salio de la pen: puerta de un solo sentido

  const options = DIR_ORDER.filter( ( dir ) => {
    if ( dir === OPPOSITE[ g.dir ] ) return false;
    const d = DIRS[ dir ];
    if ( outside && isPenDoor( cx + d.x, cy + d.y ) ) return false;
    return canMove( MAZE, cx, cy, dir, 'ghost' );
  } );
  // Callejon sin salida: permitir el giro de 180.
  const choices = options.length ? options : [ OPPOSITE[ g.dir ] ];

  let best = choices[ 0 ];
  let bestDist = Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const dist =
      Math.abs( cx + d.x - target.x ) + Math.abs( cy + d.y - target.y );
    if ( dist < bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  g.dir = best;
}

// Dos fases: primero salir de la pen (si aplica), luego personalidad.
// Devuelve true si el fantasma puede moverse este frame.
function decideGhost( game, g ) {
  if ( !g.released ) {
    if ( game.ticks < g.releaseAt ) return false; // aun espera: inmóvil en la pen
    g.released = true;
  }
  if ( isInPen( g ) || isPenDoor( Math.round( g.x ), Math.round( g.y ) ) ) {
    pickDirTowards( g, penExitTarget( g ) );
    return true;
  }
  pickDirTowards( g, targetFor( game, g ) );
  return true;
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    if ( !decideGhost( game, g ) ) return;
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  // Se reinicia el contador de salida y los retardos de los 4 fantasmas.
  game.ticks = 0;
  game.ghosts.forEach( ( g, i ) => {
    const start = GHOST_STARTS[ i ];
    g.x = start.x;
    g.y = start.y;
    g.dir = 'up';
    g.released = false;
    g.releaseAt = start.exitDelay;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game ) {
  game.ticks++; // contador de frames: libera a los fantasmas escalonadamente
  movePacman( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );

  for ( const g of game.ghosts ) {
    if ( collides( game.pacman, g ) ) {
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
