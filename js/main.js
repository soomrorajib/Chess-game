/**
 * main.js — Royal Chess Game Controller
 * Orchestrates engine.js + ui.js. Handles game state, user input,
 * move execution, undo, flip, and new-game logic.
 */

"use strict";

(() => {
  const E = window.ChessEngine;
  const U = window.UI;

  // ─── PLAYER NAMES ────────────────────────────────────────────────────────────
  const PLAYERS = { w: 'Ali', b: 'Mumtaz' };

  // ─── GAME STATE ──────────────────────────────────────────────────────────────
  let state = {
    board:          null,
    turn:           'w',
    selected:       null,     // [r, c] or null
    validMoves:     [],       // [{r, c, ...}]
    enPassant:      null,     // [r, c] or null
    castlingRights: {},
    inCheckSquare:  null,     // [r, c] or null
    lastMove:       null,     // { from: [r,c], to: [r,c] }
    fullMoveNum:    1,
    flipped:        false,
    gameOver:       false,
    history:        [],       // for undo: array of snapshots
  };

  let scores = { white: 0, black: 0 };

  // ─── INIT ────────────────────────────────────────────────────────────────────

  function newGame() {
    state = {
      board:          E.createInitialBoard(),
      turn:           'w',
      selected:       null,
      validMoves:     [],
      enPassant:      null,
      castlingRights: { wK: true, wQ: true, bK: true, bQ: true },
      inCheckSquare:  null,
      lastMove:       null,
      fullMoveNum:    1,
      flipped:        state.flipped,  // keep flip preference
      gameOver:       false,
      history:        [],
    };
    U.resetMoveLog();
    U.hideGameOver();
    U.updateTurnDisplay(state.turn);
    U.updateScore(scores);
    U.updateStatus('Game in progress');
    U.updateCaptures(state.board);
    U.renderBoard(state, handleSquareClick);
  }

  // ─── SQUARE CLICK ────────────────────────────────────────────────────────────

  function handleSquareClick(r, c) {
    if (state.gameOver) return;

    const p = state.board[r][c];

    // Case 1: a valid move destination is clicked
    if (state.selected) {
      const move = state.validMoves.find(m => m.r === r && m.c === c);
      if (move) {
        executeMove(state.selected[0], state.selected[1], r, c, move);
        return;
      }
    }

    // Case 2: clicking own piece → select it
    if (p && E.pieceColor(p) === state.turn) {
      state.selected  = [r, c];
      state.validMoves = E.getLegalMoves(
        state.board, r, c, state.enPassant, state.castlingRights
      );
      U.renderBoard(state, handleSquareClick);
      return;
    }

    // Case 3: click elsewhere → deselect
    state.selected   = null;
    state.validMoves = [];
    U.renderBoard(state, handleSquareClick);
  }

  // ─── EXECUTE MOVE ────────────────────────────────────────────────────────────

  async function executeMove(fr, fc, tr, tc, moveObj) {
    const p   = state.board[fr][fc];
    const col = E.pieceColor(p);
    const typ = E.pieceType(p);

    const isCapture   = !!state.board[tr][tc] ||
                        (typ === 'P' && tc !== fc && !state.board[tr][tc]);
    const isCastleK   = typ === 'K' && tc - fc === 2;
    const isCastleQ   = typ === 'K' && fc - tc === 2;
    const promoRow    = col === 'w' ? 0 : 7;
    const isPromotion = typ === 'P' && tr === promoRow;

    // Snapshot before move (for undo)
    state.history.push(deepSnapshot());

    // Promotion
    let promoteTo = null;
    if (isPromotion) {
      promoteTo = await U.showPromoModal(col);
    }

    // Update castling rights
    if (typ === 'K') { state.castlingRights[col + 'K'] = false; state.castlingRights[col + 'Q'] = false; }
    if (typ === 'R' && fc === 0) state.castlingRights[col + 'Q'] = false;
    if (typ === 'R' && fc === 7) state.castlingRights[col + 'K'] = false;

    // Update en passant target
    state.enPassant = (typ === 'P' && Math.abs(tr - fr) === 2)
      ? [(fr + tr) / 2, fc]
      : null;

    // Apply move to board
    state.board    = E.applyMove(state.board, [fr, fc], [tr, tc], promoteTo);
    state.lastMove = { from: [fr, fc], to: [tr, tc] };
    state.selected = null;
    state.validMoves = [];

    // Determine check / mate / stalemate for NEXT player
    const nextCol  = E.opponent(col);
    const allMoves = E.getAllLegalMoves(state.board, nextCol, state.enPassant, state.castlingRights);
    const inCheck  = E.isInCheck(state.board, nextCol);

    // Find next king for check highlight
    state.inCheckSquare = inCheck ? E.findKing(state.board, nextCol) : null;

    // Build notation
    let isCheck = inCheck && allMoves.length > 0;
    let isMate  = allMoves.length === 0 && inCheck;
    const notation = E.toAlgebraic(
      state.history[state.history.length - 1].board, // use pre-move board for notation
      [fr, fc], [tr, tc], promoteTo,
      isCapture, isCastleK, isCastleQ, isCheck, isMate
    );

    // Add to move log
    U.addMoveToLog(notation, col === 'w', state.fullMoveNum);
    if (col === 'b') state.fullMoveNum++;

    // Update captures & material
    U.updateCaptures(state.board);

    // Switch turn
    state.turn = nextCol;

    // Handle game end
    if (allMoves.length === 0) {
      state.gameOver = true;
      if (inCheck) {
        // Checkmate
        const winner = PLAYERS[col];
        if (col === 'w') scores.white++; else scores.black++;
        U.updateScore(scores);
        U.updateStatus('Checkmate! ' + winner + ' wins 🏆', 'mate');
        setTimeout(() => U.showGameOver('Checkmate!', winner + ' wins the match! 🏆', '♛'), 500);
      } else {
        // Stalemate
        U.updateStatus("Stalemate — it's a draw!", 'check');
        setTimeout(() => U.showGameOver('Stalemate!', "It's a draw — nobody wins.", '⚖'), 500);
      }
    } else {
      const turnName = PLAYERS[nextCol];
      if (inCheck) {
        U.updateStatus(turnName + "'s king is in CHECK! ⚠", 'check');
      } else {
        U.updateStatus('Game in progress');
      }
      U.updateTurnDisplay(state.turn);
    }

    U.renderBoard(state, handleSquareClick);
  }

  // ─── UNDO ────────────────────────────────────────────────────────────────────

  function undoMove() {
    if (!state.history.length || state.gameOver) return;
    const snap = state.history.pop();

    // Determine which move we're undoing (whose turn it currently is = person who just moved is opposite)
    const wasWhite = state.turn === 'b'; // if now black's turn, white just moved
    U.undoLastMoveFromLog(wasWhite);

    // Restore snapshot
    state.board          = snap.board;
    state.turn           = snap.turn;
    state.enPassant      = snap.enPassant;
    state.castlingRights = snap.castlingRights;
    state.lastMove       = snap.lastMove;
    state.inCheckSquare  = snap.inCheckSquare;
    state.fullMoveNum    = snap.fullMoveNum;
    state.selected       = null;
    state.validMoves     = [];
    state.gameOver       = false;

    U.updateTurnDisplay(state.turn);
    U.updateStatus('Game in progress');
    U.updateCaptures(state.board);
    U.renderBoard(state, handleSquareClick);
  }

  // ─── DEEP SNAPSHOT (for undo) ─────────────────────────────────────────────────

  function deepSnapshot() {
    return {
      board:          E.cloneBoard(state.board),
      turn:           state.turn,
      enPassant:      state.enPassant ? [...state.enPassant] : null,
      castlingRights: { ...state.castlingRights },
      lastMove:       state.lastMove ? {
        from: [...state.lastMove.from],
        to:   [...state.lastMove.to],
      } : null,
      inCheckSquare:  state.inCheckSquare ? [...state.inCheckSquare] : null,
      fullMoveNum:    state.fullMoveNum,
    };
  }

  // ─── FLIP BOARD ──────────────────────────────────────────────────────────────

  function flipBoard() {
    state.flipped = !state.flipped;
    U.renderBoard(state, handleSquareClick);
  }

  // ─── EVENT LISTENERS ────────────────────────────────────────────────────────

  document.getElementById('btn-new').addEventListener('click', newGame);
  document.getElementById('btn-undo').addEventListener('click', undoMove);
  document.getElementById('btn-flip').addEventListener('click', flipBoard);
  document.getElementById('btn-play-again').addEventListener('click', newGame);

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undoMove(); }
    if (e.key === 'n' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); newGame(); }
    if (e.key === 'f') flipBoard();
    if (e.key === 'Escape') {
      state.selected   = null;
      state.validMoves = [];
      U.renderBoard(state, handleSquareClick);
    }
  });

  // ─── START ───────────────────────────────────────────────────────────────────
  newGame();

})();
