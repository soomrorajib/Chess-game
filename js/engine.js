/**
 * engine.js — Royal Chess Game Engine
 * Pure chess logic: move generation, validation, check/checkmate detection
 * No DOM interaction here — purely data.
 */

"use strict";

// ─── CONSTANTS ──────────────────────────────────────────────────────────────

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const PIECE_UNICODE = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const PIECE_LETTERS = { P: '', N: 'N', B: 'B', R: 'R', Q: 'Q', K: 'K' };
const PIECE_VALUES  = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const INITIAL_COUNT = { P: 8, N: 2, B: 2, R: 2, Q: 1, K: 1 };

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function pieceColor(p)  { return p ? p[0] : null; }
function pieceType(p)   { return p ? p[1] : null; }
function opponent(col)  { return col === 'w' ? 'b' : 'w'; }
function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function cloneBoard(b) {
  return b.map(row => [...row]);
}

// ─── INITIAL BOARD ───────────────────────────────────────────────────────────

function createInitialBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = 'b' + backRank[c];
    b[1][c] = 'bP';
    b[6][c] = 'wP';
    b[7][c] = 'w' + backRank[c];
  }
  return b;
}

// ─── RAW MOVE GENERATION (no check filtering) ────────────────────────────────

function rawMoves(board, r, c, enPassant) {
  const p   = board[r][c];
  if (!p) return [];
  const col = pieceColor(p);
  const typ = pieceType(p);
  const moves = [];

  const addIf = (tr, tc, extra = {}) => {
    if (inBounds(tr, tc)) moves.push({ r: tr, c: tc, ...extra });
  };

  switch (typ) {
    case 'P': {
      const dir      = col === 'w' ? -1 : 1;
      const startRow = col === 'w' ? 6  : 1;
      // 1-step forward
      if (inBounds(r + dir, c) && !board[r + dir][c]) {
        addIf(r + dir, c);
        // 2-step from start
        if (r === startRow && !board[r + 2 * dir][c])
          addIf(r + 2 * dir, c);
      }
      // Captures
      for (const dc of [-1, 1]) {
        if (inBounds(r + dir, c + dc)) {
          const target = board[r + dir][c + dc];
          if (target && pieceColor(target) === opponent(col))
            addIf(r + dir, c + dc);
          // En passant
          if (enPassant && enPassant[0] === r + dir && enPassant[1] === c + dc)
            addIf(r + dir, c + dc, { enPassant: true });
        }
      }
      break;
    }
    case 'N': {
      const knightDirs = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (const [dr, dc] of knightDirs) {
        const t = board[r + dr]?.[c + dc];
        if (inBounds(r + dr, c + dc) && (!t || pieceColor(t) === opponent(col)))
          addIf(r + dr, c + dc);
      }
      break;
    }
    case 'B':
    case 'R':
    case 'Q': {
      const dirs = [];
      if (typ === 'B' || typ === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
      if (typ === 'R' || typ === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          const t = board[nr][nc];
          if (!t) { addIf(nr, nc); }
          else    { if (pieceColor(t) === opponent(col)) addIf(nr, nc); break; }
          nr += dr; nc += dc;
        }
      }
      break;
    }
    case 'K': {
      const kingDirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (const [dr, dc] of kingDirs) {
        const t = board[r + dr]?.[c + dc];
        if (inBounds(r + dr, c + dc) && (!t || pieceColor(t) === opponent(col)))
          addIf(r + dr, c + dc);
      }
      break;
    }
  }

  return moves;
}

// ─── ATTACK DETECTION ────────────────────────────────────────────────────────

function isSquareAttacked(board, r, c, byColor) {
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      const p = board[rr][cc];
      if (p && pieceColor(p) === byColor) {
        if (rawMoves(board, rr, cc, null).some(m => m.r === r && m.c === c))
          return true;
      }
    }
  }
  return false;
}

// ─── KING LOCATION ───────────────────────────────────────────────────────────

function findKing(board, col) {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c] === col + 'K') return [r, c];
  return null;
}

// ─── IN CHECK? ───────────────────────────────────────────────────────────────

function isInCheck(board, col) {
  const k = findKing(board, col);
  if (!k) return false;
  return isSquareAttacked(board, k[0], k[1], opponent(col));
}

// ─── APPLY MOVE (returns new board, does NOT mutate) ─────────────────────────

function applyMove(board, from, to, promoteTo = null) {
  const nb  = cloneBoard(board);
  const p   = nb[from[0]][from[1]];
  const typ = pieceType(p);
  const col = pieceColor(p);

  nb[to[0]][to[1]]     = p;
  nb[from[0]][from[1]] = null;

  // En passant capture: remove the captured pawn
  if (typ === 'P' && to[1] !== from[1] && !board[to[0]][to[1]]) {
    nb[from[0]][to[1]] = null;
  }

  // Pawn promotion
  if (promoteTo) nb[to[0]][to[1]] = col + promoteTo;

  // Castling: move rook
  if (typ === 'K' && Math.abs(to[1] - from[1]) === 2) {
    const row = from[0];
    if (to[1] > from[1]) {        // King-side
      nb[row][5] = nb[row][7];
      nb[row][7] = null;
    } else {                       // Queen-side
      nb[row][3] = nb[row][0];
      nb[row][0] = null;
    }
  }

  return nb;
}

// ─── LEGAL MOVES (with check filtering + castling) ───────────────────────────

function getLegalMoves(board, r, c, enPassant, castlingRights) {
  const p = board[r][c];
  if (!p) return [];
  const col = pieceColor(p);
  const typ = pieceType(p);

  let moves = rawMoves(board, r, c, enPassant);

  // Castling
  if (typ === 'K') {
    const row = col === 'w' ? 7 : 0;
    if (r === row && c === 4) {
      const opp = opponent(col);
      // King-side
      if (
        castlingRights[col + 'K'] &&
        !board[row][5] && !board[row][6] &&
        board[row][7] === col + 'R' &&
        !isSquareAttacked(board, row, 4, opp) &&
        !isSquareAttacked(board, row, 5, opp) &&
        !isSquareAttacked(board, row, 6, opp)
      ) moves.push({ r: row, c: 6, castle: 'K' });

      // Queen-side
      if (
        castlingRights[col + 'Q'] &&
        !board[row][3] && !board[row][2] && !board[row][1] &&
        board[row][0] === col + 'R' &&
        !isSquareAttacked(board, row, 4, opp) &&
        !isSquareAttacked(board, row, 3, opp) &&
        !isSquareAttacked(board, row, 2, opp)
      ) moves.push({ r: row, c: 2, castle: 'Q' });
    }
  }

  // Filter moves that leave own king in check
  return moves.filter(m => {
    const nb = applyMove(board, [r, c], [m.r, m.c]);
    return !isInCheck(nb, col);
  });
}

// ─── ALL LEGAL MOVES FOR A SIDE ──────────────────────────────────────────────

function getAllLegalMoves(board, col, enPassant, castlingRights) {
  const all = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && pieceColor(p) === col) {
        const ms = getLegalMoves(board, r, c, enPassant, castlingRights);
        ms.forEach(m => all.push({ from: [r, c], to: [m.r, m.c] }));
      }
    }
  }
  return all;
}

// ─── MATERIAL BALANCE ────────────────────────────────────────────────────────

/**
 * Returns { capturedByWhite, capturedByBlack, balanceW } where
 * balanceW > 0 means white has more material.
 */
function getMaterialInfo(board) {
  const count = { w: {}, b: {} };
  'PNBRQK'.split('').forEach(t => { count.w[t] = 0; count.b[t] = 0; });
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) count[p[0]][p[1]]++;
    }

  const capturedByWhite = []; // white captured black pieces
  const capturedByBlack = []; // black captured white pieces
  let balanceW = 0;

  'QRBNP'.split('').forEach(t => {
    const missingBlack = INITIAL_COUNT[t] - count.b[t];
    const missingWhite = INITIAL_COUNT[t] - count.w[t];
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push('b' + t);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push('w' + t);
    balanceW += (count.w[t] - count.b[t]) * PIECE_VALUES[t];
  });

  return { capturedByWhite, capturedByBlack, balanceW };
}

// ─── ALGEBRAIC NOTATION ──────────────────────────────────────────────────────

function toAlgebraic(board, from, to, promoteTo, isCapture, isCastleK, isCastleQ, isCheck, isMate) {
  if (isCastleK) return 'O-O'   + (isMate ? '#' : isCheck ? '+' : '');
  if (isCastleQ) return 'O-O-O' + (isMate ? '#' : isCheck ? '+' : '');

  const p   = board[from[0]][from[1]];
  const typ = pieceType(p);
  const pLetter  = PIECE_LETTERS[typ] || '';
  const fileFrom = FILES[from[1]];
  const rankFrom = 8 - from[0];
  const fileTo   = FILES[to[1]];
  const rankTo   = 8 - to[0];
  const capSym   = isCapture ? 'x' : '';
  const pawnDisam = (typ === 'P' && isCapture) ? fileFrom : '';
  const promo    = promoteTo ? '=' + promoteTo : '';
  const suffix   = isMate ? '#' : isCheck ? '+' : '';

  // Disambiguate for non-pawn pieces if multiple can go to same square
  let disambiguation = '';
  if (typ !== 'P' && typ !== 'K') {
    // We'd need the board context but let's keep it simple
    disambiguation = fileFrom + rankFrom;
  }

  return pLetter + pawnDisam + capSym + fileTo + rankTo + promo + suffix;
}

// ─── EXPORTS ─────────────────────────────────────────────────────────────────
// All made available as globals (no module bundler needed)

window.ChessEngine = {
  FILES,
  PIECE_UNICODE,
  PIECE_VALUES,
  INITIAL_COUNT,
  pieceColor,
  pieceType,
  opponent,
  inBounds,
  cloneBoard,
  createInitialBoard,
  rawMoves,
  isSquareAttacked,
  findKing,
  isInCheck,
  applyMove,
  getLegalMoves,
  getAllLegalMoves,
  getMaterialInfo,
  toAlgebraic,
};
