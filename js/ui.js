/**
 * ui.js — Royal Chess UI Layer
 * Handles all DOM rendering, board display, modals, and move log.
 * Depends on engine.js (window.ChessEngine).
 */

"use strict";

const UI = (() => {
  const E = window.ChessEngine;

  // ─── DOM REFS ───────────────────────────────────────────────────────────────
  const boardEl      = document.getElementById('board');
  const rankLabelsEl = document.getElementById('rank-labels');
  const fileLabelsEl = document.getElementById('file-labels');
  const turnDisplay  = document.getElementById('turn-display');
  const pipW         = document.getElementById('pip-w');
  const pipB         = document.getElementById('pip-b');
  const scoreW       = document.getElementById('score-w');
  const scoreB       = document.getElementById('score-b');
  const statusText   = document.getElementById('status-text');
  const moveLogEl    = document.getElementById('move-log');
  const moveCountEl  = document.getElementById('move-count');
  const capWhiteEl   = document.getElementById('cap-white');
  const capBlackEl   = document.getElementById('cap-black');
  const matWhiteEl   = document.getElementById('mat-white');
  const matBlackEl   = document.getElementById('mat-black');
  const cardWhite    = document.getElementById('card-white');
  const cardBlack    = document.getElementById('card-black');

  // Modals
  const promoBackdrop    = document.getElementById('promo-backdrop');
  const promoChoicesEl   = document.getElementById('promo-choices');
  const gameoverBackdrop = document.getElementById('gameover-backdrop');
  const gameoverIcon     = document.getElementById('gameover-icon');
  const gameoverTitle    = document.getElementById('gameover-title');
  const gameoverSub      = document.getElementById('gameover-sub');

  // ─── STATE (passed from main.js) ────────────────────────────────────────────
  let _state = null;

  function setState(s) { _state = s; }

  // ─── BOARD RENDER ────────────────────────────────────────────────────────────

  function renderBoard(state, onSquareClick) {
    boardEl.innerHTML = '';

    const { board, selected, validMoves, inCheckSquare, lastMove, flipped } = state;

    for (let rr = 0; rr < 8; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        // Account for board flip
        const r = flipped ? 7 - rr : rr;
        const c = flipped ? 7 - cc : cc;

        const sq  = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = 'square ' + (isLight ? 'light' : 'dark');
        sq.dataset.r = r;
        sq.dataset.c = c;

        // Selected
        if (selected && selected[0] === r && selected[1] === c)
          sq.classList.add('selected');

        // Last move highlight
        if (lastMove) {
          if (lastMove.from[0] === r && lastMove.from[1] === c) sq.classList.add('last-from');
          if (lastMove.to[0]   === r && lastMove.to[1]   === c) sq.classList.add('last-to');
        }

        // King in check
        if (inCheckSquare && inCheckSquare[0] === r && inCheckSquare[1] === c)
          sq.classList.add('in-check');

        // Move hints
        const hint = validMoves.find(m => m.r === r && m.c === c);
        if (hint) {
          const isCapture = !!board[r][c];
          sq.classList.add(isCapture ? 'capture-hint' : 'move-hint');
          const dot = document.createElement('div');
          dot.className = 'hint-dot';
          sq.appendChild(dot);
        }

        // Piece
        const p = board[r][c];
        if (p && E.PIECE_UNICODE[p]) {
          const span = document.createElement('span');
          span.className = 'piece';
          span.textContent = E.PIECE_UNICODE[p];
          sq.appendChild(span);
        }

        sq.addEventListener('click', () => onSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }

    renderCoords(state.flipped);
  }

  // ─── COORDINATE LABELS ──────────────────────────────────────────────────────

  function renderCoords(flipped) {
    rankLabelsEl.innerHTML = '';
    fileLabelsEl.innerHTML = '';

    for (let i = 0; i < 8; i++) {
      const rankNum = flipped ? i + 1 : 8 - i;
      const fileChar = E.FILES[flipped ? 7 - i : i];

      const rankDiv = document.createElement('div');
      rankDiv.className = 'coord';
      rankDiv.textContent = rankNum;
      rankLabelsEl.appendChild(rankDiv);

      const fileDiv = document.createElement('div');
      fileDiv.className = 'coord';
      fileDiv.textContent = fileChar;
      fileLabelsEl.appendChild(fileDiv);
    }
  }

  // ─── STATUS & TURN ──────────────────────────────────────────────────────────

  function updateTurnDisplay(turn) {
    const name = turn === 'w' ? 'Ali' : 'Mumtaz';
    turnDisplay.textContent = `${name}'s Turn`;
    pipW.classList.toggle('active', turn === 'w');
    pipB.classList.toggle('active', turn === 'b');
    cardWhite.classList.toggle('active-turn', turn === 'w');
    cardBlack.classList.toggle('active-turn', turn === 'b');
  }

  function updateStatus(text, type = '') {
    statusText.textContent  = text;
    statusText.className    = 'status-text ' + type;
  }

  function updateScore(scores) {
    scoreW.textContent = scores.white;
    scoreB.textContent = scores.black;
  }

  // ─── CAPTURED PIECES & MATERIAL ─────────────────────────────────────────────

  function updateCaptures(board) {
    const info = E.getMaterialInfo(board);

    capWhiteEl.textContent = info.capturedByWhite.map(p => E.PIECE_UNICODE[p]).join('');
    capBlackEl.textContent = info.capturedByBlack.map(p => E.PIECE_UNICODE[p]).join('');

    // Material advantage labels
    if (info.balanceW > 0) {
      matWhiteEl.textContent = `+${info.balanceW}`;
      matBlackEl.textContent = '';
    } else if (info.balanceW < 0) {
      matBlackEl.textContent = `+${-info.balanceW}`;
      matWhiteEl.textContent = '';
    } else {
      matWhiteEl.textContent = '';
      matBlackEl.textContent = '';
    }
  }

  // ─── MOVE LOG ────────────────────────────────────────────────────────────────

  let moveLogPairs = []; // array of {w, b, n}

  function resetMoveLog() {
    moveLogPairs = [];
    moveLogEl.innerHTML = '';
    moveCountEl.textContent = '0 moves';
  }

  function addMoveToLog(notation, isWhite, fullMoveNum) {
    if (isWhite) {
      moveLogPairs.push({ n: fullMoveNum, w: notation, b: '' });
    } else {
      if (moveLogPairs.length === 0)
        moveLogPairs.push({ n: fullMoveNum, w: '...', b: notation });
      else
        moveLogPairs[moveLogPairs.length - 1].b = notation;
    }
    _renderMoveLog();
  }

  function undoLastMoveFromLog(wasWhite) {
    if (wasWhite) {
      if (moveLogPairs.length) moveLogPairs.pop();
    } else {
      if (moveLogPairs.length) moveLogPairs[moveLogPairs.length - 1].b = '';
    }
    _renderMoveLog();
  }

  function _renderMoveLog() {
    moveLogEl.innerHTML = '';
    let total = 0;
    moveLogPairs.forEach(pair => {
      const li = document.createElement('li');
      const mn = document.createElement('span');
      mn.className = 'mn';
      mn.textContent = pair.n + '.';
      const mw = document.createElement('span');
      mw.className = 'mw';
      mw.textContent = pair.w || '';
      const mb = document.createElement('span');
      mb.className = 'mb';
      mb.textContent = pair.b || '';
      li.append(mn, mw, mb);
      moveLogEl.appendChild(li);
      if (pair.w && pair.w !== '...') total++;
      if (pair.b) total++;
    });
    moveCountEl.textContent = total + ' move' + (total !== 1 ? 's' : '');
    moveLogEl.scrollTop = moveLogEl.scrollHeight;
  }

  // ─── PROMOTION MODAL ─────────────────────────────────────────────────────────

  function showPromoModal(color) {
    return new Promise(resolve => {
      promoChoicesEl.innerHTML = '';
      const opts = color === 'w'
        ? [{ t: 'Q', g: '♕' }, { t: 'R', g: '♖' }, { t: 'B', g: '♗' }, { t: 'N', g: '♘' }]
        : [{ t: 'Q', g: '♛' }, { t: 'R', g: '♜' }, { t: 'B', g: '♝' }, { t: 'N', g: '♞' }];
      opts.forEach(o => {
        const btn = document.createElement('button');
        btn.className  = 'promo-btn';
        btn.textContent = o.g;
        btn.addEventListener('click', () => {
          promoBackdrop.classList.remove('show');
          resolve(o.t);
        });
        promoChoicesEl.appendChild(btn);
      });
      promoBackdrop.classList.add('show');
    });
  }

  // ─── GAME OVER MODAL ─────────────────────────────────────────────────────────

  function showGameOver(title, sub, icon = '♛') {
    gameoverIcon.textContent  = icon;
    gameoverTitle.textContent = title;
    gameoverSub.textContent   = sub;
    gameoverBackdrop.classList.add('show');
  }

  function hideGameOver() {
    gameoverBackdrop.classList.remove('show');
  }

  // ─── PUBLIC API ──────────────────────────────────────────────────────────────
  return {
    setState,
    renderBoard,
    renderCoords,
    updateTurnDisplay,
    updateStatus,
    updateScore,
    updateCaptures,
    resetMoveLog,
    addMoveToLog,
    undoLastMoveFromLog,
    showPromoModal,
    showGameOver,
    hideGameOver,
  };
})();

window.UI = UI;
