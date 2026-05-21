// 五子棋核心逻辑：使用 Canvas 渲染棋盘与棋子，支持双人对弈、悔棋与胜负判定

const SIZE = 15;            // 棋盘为 15x15 路
const CELL = 38;            // 每格像素宽度
const PADDING = CELL;       // 棋盘四周留白
const RADIUS = CELL * 0.42; // 棋子半径

const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;

// getElementById 返回 HTMLElement | null，这里断言为具体类型以便类型检查通过
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('board'));
const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
const statusEl = /** @type {HTMLElement} */ (document.getElementById('status'));
const restartBtn = /** @type {HTMLElement} */ (document.getElementById('restart'));
const undoBtn = /** @type {HTMLElement} */ (document.getElementById('undo'));

canvas.width = canvas.height = PADDING * 2 + CELL * (SIZE - 1);

/** @typedef {{ row: number, col: number, color: number }} Move 一手落子记录 */

// 用二维数组保存棋盘状态，moves 记录每一手以支持悔棋
let board = createBoard();
let current = BLACK;
/** @type {Move[]} */
let moves = [];
let gameOver = false;

function createBoard() {
  return Array.from({ length: SIZE }, () => new Array(SIZE).fill(EMPTY));
}

// 绘制棋盘网格与星位
function drawBoard() {
  ctx.fillStyle = '#e3b96b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#7a5a23';
  ctx.lineWidth = 1;
  for (let i = 0; i < SIZE; i++) {
    const pos = PADDING + i * CELL;
    ctx.beginPath();
    ctx.moveTo(PADDING, pos);
    ctx.lineTo(PADDING + CELL * (SIZE - 1), pos);
    ctx.moveTo(pos, PADDING);
    ctx.lineTo(pos, PADDING + CELL * (SIZE - 1));
    ctx.stroke();
  }

  // 绘制五个星位（天元 + 四角）
  const stars = [3, 7, 11];
  ctx.fillStyle = '#7a5a23';
  for (const r of stars) {
    for (const c of stars) {
      ctx.beginPath();
      ctx.arc(PADDING + c * CELL, PADDING + r * CELL, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// 绘制单颗棋子，带高光与最后一手标记
/**
 * @param {number} row 行
 * @param {number} col 列
 * @param {number} color 颜色（BLACK / WHITE）
 * @param {boolean} isLast 是否为最后一手
 */
function drawStone(row, col, color, isLast) {
  const x = PADDING + col * CELL;
  const y = PADDING + row * CELL;

  const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, RADIUS);
  if (color === BLACK) {
    grad.addColorStop(0, '#666');
    grad.addColorStop(1, '#000');
  } else {
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, '#cfcfcf');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, RADIUS, 0, Math.PI * 2);
  ctx.fill();

  if (isLast) {
    ctx.strokeStyle = '#d63b3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, RADIUS + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// 重绘整个画面
function render() {
  drawBoard();
  const last = moves[moves.length - 1];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== EMPTY) {
        const isLast = last && last.row === r && last.col === c;
        drawStone(r, c, board[r][c], isLast);
      }
    }
  }
}

// 把鼠标坐标转换为最接近的交叉点
/**
 * @param {MouseEvent} evt 鼠标事件
 * @returns {{ row: number, col: number } | null} 命中的交叉点，越界时为 null
 */
function locate(evt) {
  const rect = canvas.getBoundingClientRect();
  const x = (evt.clientX - rect.left) * (canvas.width / rect.width);
  const y = (evt.clientY - rect.top) * (canvas.height / rect.height);
  const col = Math.round((x - PADDING) / CELL);
  const row = Math.round((y - PADDING) / CELL);
  if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return null;
  return { row, col };
}

// 判断在 (row,col) 落子后该颜色是否连成五子
/**
 * @param {number} row 行
 * @param {number} col 列
 * @param {number} color 颜色（BLACK / WHITE）
 * @returns {boolean} 是否连成五子
 */
function checkWin(row, col, color) {
  const dirs = [
    [0, 1],  // 横向
    [1, 0],  // 纵向
    [1, 1],  // 主对角线
    [1, -1], // 副对角线
  ];
  for (const [dr, dc] of dirs) {
    let count = 1;
    // 沿正反两个方向累加同色棋子
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r][c] === color) {
        count++;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

/** @param {string} text 状态文案 */
function updateStatus(text) {
  statusEl.textContent = text;
}

/**
 * @param {number} row 行
 * @param {number} col 列
 */
function place(row, col) {
  if (gameOver || board[row][col] !== EMPTY) return;

  board[row][col] = current;
  moves.push({ row, col, color: current });
  render();

  if (checkWin(row, col, current)) {
    gameOver = true;
    updateStatus(`${current === BLACK ? '黑棋' : '白棋'}获胜！`);
    return;
  }

  if (moves.length === SIZE * SIZE) {
    gameOver = true;
    updateStatus('平局！');
    return;
  }

  current = current === BLACK ? WHITE : BLACK;
  updateStatus(`轮到${current === BLACK ? '黑棋' : '白棋'}`);
}

function undo() {
  if (moves.length === 0 || gameOver) return;
  const last = moves.pop();
  if (!last) return; // 已由上方长度判断保证非空，这里仅为类型收窄
  board[last.row][last.col] = EMPTY;
  current = last.color;
  render();
  updateStatus(`轮到${current === BLACK ? '黑棋' : '白棋'}`);
}

function restart() {
  board = createBoard();
  current = BLACK;
  moves = [];
  gameOver = false;
  render();
  updateStatus('黑棋先手');
}

canvas.addEventListener('click', (evt) => {
  const pos = locate(evt);
  if (pos) place(pos.row, pos.col);
});
restartBtn.addEventListener('click', restart);
undoBtn.addEventListener('click', undo);

render();
