# ♔ Royal Chess — Ali vs Mumtaz

A fully-featured, beautifully designed chess game built with **pure HTML, CSS, and JavaScript** — no frameworks, no dependencies, no build tools required.

---

## 📁 Project Structure

```
chess-game/
│
├── index.html          ← Main HTML — layout & modals
│
├── css/
│   └── style.css       ← All styling (dark luxury / Art-Deco gold theme)
│
├── js/
│   ├── engine.js       ← Chess logic (move generation, check, castling, etc.)
│   ├── ui.js           ← DOM rendering, board display, modals, move log
│   └── main.js         ← Game controller (state, user input, undo, flip)
│
└── README.md           ← This file
```

---

## 🚀 How to Run

### Option 1 — Direct (simplest)
Just double-click `index.html` to open it in your browser. Done!

### Option 2 — VS Code with Live Server (recommended)
1. Open the `chess-game` folder in VS Code  
   `File → Open Folder → chess-game`
2. Install the **Live Server** extension by Ritwick Dey  
   (Extensions panel → search "Live Server" → Install)
3. Right-click `index.html` → **"Open with Live Server"**
4. Your browser opens automatically at `http://127.0.0.1:5500`

### Option 3 — Terminal
```bash
cd chess-game
# Python 3
python -m http.server 5500
# Then open http://localhost:5500
```

---

## 🎮 How to Play

| Action | How |
|---|---|
| Select a piece | Click on it (gold highlight) |
| Move | Click a green dot (empty square) or green ring (capture) |
| Deselect | Click elsewhere or press `Esc` |
| Undo last move | Click **↩ Undo** or press `Ctrl+Z` |
| New game | Click **⟳ New Game** or press `Ctrl+N` |
| Flip board | Click **⇅ Flip Board** or press `F` |

---

## ♟ Chess Rules Implemented

- ✅ All standard piece movements (King, Queen, Rook, Bishop, Knight, Pawn)
- ✅ **Castling** — both King-side (O-O) and Queen-side (O-O-O)
- ✅ **En Passant** — special pawn capture
- ✅ **Pawn Promotion** — choose Queen, Rook, Bishop, or Knight
- ✅ **Check detection** — king flashes red when in check
- ✅ **Checkmate detection** — game ends with winner announcement
- ✅ **Stalemate detection** — draw announced when no legal moves
- ✅ **Legal move filtering** — moves that leave king in check are not allowed
- ✅ **Move disambiguation** in algebraic notation
- ✅ **Material advantage** display (+N points shown on winning player's card)
- ✅ **Captured pieces** shown on each player's card
- ✅ **Full move history** in algebraic notation (scrollable)
- ✅ **Undo** — step back one move at a time
- ✅ **Score tracking** — wins persist across games in the same session
- ✅ **Board flip** — view from either side

---

## 🎨 Design

- **Theme**: Dark luxury / Art-Deco gold
- **Fonts**: [Cinzel](https://fonts.google.com/specimen/Cinzel) (headings) + [Lato](https://fonts.google.com/specimen/Lato) (body) via Google Fonts
- **Colors**: Deep amber-black background, warm gold accents, classic wood-toned board
- **Responsive**: Scales down gracefully on smaller screens
- **Animations**: Smooth piece hover, check pulse, modal slide-in

---

## 🏗 Code Architecture

### `engine.js`
Pure chess logic with zero DOM interaction.  
Key exports (`window.ChessEngine`):
- `createInitialBoard()` — 8×8 array of piece codes
- `getLegalMoves(board, r, c, enPassant, castlingRights)` — returns legal moves for a piece
- `getAllLegalMoves(board, col, ...)` — returns all moves for a side (used for mate/stalemate check)
- `applyMove(board, from, to, promoteTo)` — returns new board (immutable)
- `isInCheck(board, col)` — boolean
- `getMaterialInfo(board)` — captured pieces & material balance

### `ui.js`
All DOM rendering. Depends on `engine.js`.  
Key exports (`window.UI`):
- `renderBoard(state, onSquareClick)` — renders full board with highlights
- `showPromoModal(color)` — returns a Promise that resolves to piece type
- `showGameOver(title, sub)` — displays game-over overlay
- `addMoveToLog(notation, isWhite, moveNum)` — appends to move history

### `main.js`
Game controller IIFE. Wires everything together.  
- Manages `state` object (board, turn, selected, history, etc.)
- `executeMove()` — async (handles promotion await), applies move, checks end conditions
- `undoMove()` — pops from history stack and restores snapshot
- Keyboard shortcuts: `Ctrl+Z` undo, `Ctrl+N` new game, `F` flip, `Esc` deselect

---

## 👤 Players

| Player | Pieces | Color |
|---|---|---|
| **Ali** | ♙♗♘♖♕♔ | White — always moves first |
| **Mumtaz** | ♟♝♞♜♛♚ | Black — moves second |

---

## 📝 Notes

- No external libraries or build tools — works offline after Google Fonts load
- For offline play without fonts, remove the `<link>` tags in `index.html`; fallback fonts will be used
- The game uses `async/await` for the promotion modal, so a modern browser (Chrome, Firefox, Edge, Safari) is required

---

*Built with ♟ and ❤ — Royal Chess, Ali vs Mumtaz*
