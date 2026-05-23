const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");
const levelGrid = document.getElementById("levelGrid");
const difficultySelect = document.getElementById("difficultySelect");
const stageInfo = document.getElementById("stageInfo");
const gameStatus = document.getElementById("gameStatus");
const pauseButton = document.getElementById("pauseButton");
const quitButton = document.getElementById("quitButton");
const soundButton = document.getElementById("soundButton");
const restartButton = document.getElementById("restartButton");

let score = 0;
let gameOver = false;
let win = false;
let animationFrameId;
let selectedDifficulty = "easy";
let selectedLevel = 1;
let isPaused = false;
let soundOn = true;
const totalLevels = 20;
const unlockedLevels = {
  easy: 1,
  medium: 1,
  hard: 1
};

const difficultySettings = {
  easy: { paddleWidth: 140, paddleSpeed: 7, ballSpeed: 4, brickRows: 4, brickColumns: 8 },
  medium: { paddleWidth: 120, paddleSpeed: 8, ballSpeed: 5, brickRows: 5, brickColumns: 9 },
  hard: { paddleWidth: 100, paddleSpeed: 9, ballSpeed: 6, brickRows: 6, brickColumns: 10 }
};

const paddle = {
  width: 140,
  height: 15,
  x: canvas.width / 2 - 70,
  y: canvas.height - 40,
  speed: 7,
  dx: 0
};

const ball = {
  x: canvas.width / 2,
  y: canvas.height - 60,
  radius: 10,
  speed: 4,
  dx: 4,
  dy: -4
};

let brickRowCount = 4;
let brickColumnCount = 8;
let brickWidth = 0;
const brickHeight = 22;
const brickPadding = 10;
const brickOffsetTop = 50;
const brickOffsetLeft = 30;
const bricks = [];

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function saveProgress() {
  localStorage.setItem("briclashProgress", JSON.stringify(unlockedLevels));
}

function loadProgress() {
  const saved = JSON.parse(localStorage.getItem("briclashProgress") || "{}");
  unlockedLevels.easy = saved.easy || 1;
  unlockedLevels.medium = saved.medium || 1;
  unlockedLevels.hard = saved.hard || 1;
}

function getLevelConfig(level) {
  const levelIndex = Math.min(level - 1, totalLevels - 1);
  return {
    extraRows: Math.floor(levelIndex / 4),
    extraColumns: Math.floor(levelIndex / 5),
    extraSpeed: levelIndex * 0.12,
    narrowerPaddle: Math.floor(levelIndex / 5) * 5
  };
}

function updateGameConfig() {
  const diff = difficultySettings[selectedDifficulty];
  const levelConfig = getLevelConfig(selectedLevel);

  brickRowCount = diff.brickRows + levelConfig.extraRows;
  brickColumnCount = diff.brickColumns + levelConfig.extraColumns;
  paddle.width = Math.max(90, diff.paddleWidth - levelConfig.narrowerPaddle);
  paddle.speed = diff.paddleSpeed + Math.floor(selectedLevel / 6);
  ball.speed = diff.ballSpeed + levelConfig.extraSpeed;
  ball.dx = ball.speed;
  ball.dy = -ball.speed;
  brickWidth = Math.floor((canvas.width - brickOffsetLeft * 2 - (brickColumnCount - 1) * brickPadding) / brickColumnCount);
  paddle.x = canvas.width / 2 - paddle.width / 2;
}

function initBricks() {
  bricks.length = 0;
  for (let c = 0; c < brickColumnCount; c++) {
    bricks[c] = [];
    for (let r = 0; r < brickRowCount; r++) {
      bricks[c][r] = {
        x: 0,
        y: 0,
        status: 1
      };
    }
  }
}

function buildLevelGrid() {
  levelGrid.innerHTML = "";
  for (let i = 1; i <= totalLevels; i++) {
    const button = document.createElement("button");
    button.className = "level-button";
    button.textContent = `Level ${i}`;
    if (i <= unlockedLevels[selectedDifficulty]) {
      button.disabled = false;
      button.addEventListener("click", () => {
        selectedLevel = i;
        updateStageInfo();
        startGame();
      });
    } else {
      button.disabled = true;
      button.textContent = `Level ${i} 🔒`;
    }
    levelGrid.appendChild(button);
  }
}

function updateStageInfo() {
  stageInfo.textContent = `Difficulty: ${capitalize(selectedDifficulty)} · Level ${selectedLevel}`;
}

function resetBall() {
  ball.x = canvas.width / 2;
  ball.y = canvas.height - 60;
  ball.dx = ball.speed;
  ball.dy = -ball.speed;
}

function showMenuScreen() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }
  menuScreen.classList.remove("hidden");
  menuScreen.classList.add("active");
  gameScreen.classList.remove("active");
  gameScreen.classList.add("hidden");
  gameStatus.textContent = "Select a level to play.";
  buildLevelGrid();
}

function showGameScreen() {
  menuScreen.classList.add("hidden");
  menuScreen.classList.remove("active");
  gameScreen.classList.remove("hidden");
  gameScreen.classList.add("active");
}

function startGame() {
  selectedDifficulty = difficultySelect.value;
  if (selectedLevel > unlockedLevels[selectedDifficulty]) {
    selectedLevel = unlockedLevels[selectedDifficulty];
  }
  updateStageInfo();
  showGameScreen();
  updateGameConfig();
  initBricks();
  score = 0;
  gameOver = false;
  win = false;
  isPaused = false;
  resetBall();
  gameStatus.textContent = "Use arrow keys to move.";
  animationFrameId = requestAnimationFrame(gameLoop);
}

function restartGame() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }
  updateGameConfig();
  initBricks();
  score = 0;
  gameOver = false;
  win = false;
  isPaused = false;
  resetBall();
  gameStatus.textContent = "Use arrow keys to move.";
  animationFrameId = requestAnimationFrame(gameLoop);
}

function togglePause() {
  isPaused = !isPaused;
  pauseButton.textContent = isPaused ? "Resume" : "Pause";
  gameStatus.textContent = isPaused ? "Paused" : "Use arrow keys to move.";
}

function toggleSound() {
  soundOn = !soundOn;
  soundButton.textContent = soundOn ? "Sound On" : "Sound Off";
}

function quitGame() {
  showMenuScreen();
}

function playSound(frequency) {
  if (!soundOn) return;
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  gainNode.gain.value = 0.08;
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.08);
}

function handleWin() {
  win = true;
  gameOver = true;
  gameStatus.textContent = "Level complete! Returning to the menu...";
  if (selectedLevel >= unlockedLevels[selectedDifficulty] && selectedLevel < totalLevels) {
    unlockedLevels[selectedDifficulty] = selectedLevel + 1;
    saveProgress();
  }
  setTimeout(showMenuScreen, 1200);
}

function drawPauseOverlay() {
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.font = "48px Arial";
  ctx.fillText("PAUSED", 300, 260);
}

function difficultyChanged() {
  selectedDifficulty = difficultySelect.value;
  if (selectedLevel > unlockedLevels[selectedDifficulty]) {
    selectedLevel = unlockedLevels[selectedDifficulty];
  }
  updateStageInfo();
  buildLevelGrid();
}

function initMenu() {
  loadProgress();
  updateStageInfo();
  buildLevelGrid();
  showMenuScreen();
}

function drawPaddle() {
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#facc15";
  ctx.fill();
  ctx.closePath();
}

function drawBricks() {
  for (let c = 0; c < brickColumnCount; c++) {
    for (let r = 0; r < brickRowCount; r++) {
      const brick = bricks[c][r];
      if (brick.status === 1) {
        const brickX = c * (brickWidth + brickPadding) + brickOffsetLeft;
        const brickY = r * (brickHeight + brickPadding) + brickOffsetTop;
        brick.x = brickX;
        brick.y = brickY;
        ctx.fillStyle = `hsl(${r * 60}, 80%, 60%)`;
        ctx.fillRect(brickX, brickY, brickWidth, brickHeight);
      }
    }
  }
}

function drawScore() {
  ctx.font = "24px Arial";
  ctx.fillStyle = "white";
  ctx.fillText(`Score: ${score}`, 20, 30);
}

function movePaddle() {
  paddle.x += paddle.dx;
  if (paddle.x < 0) paddle.x = 0;
  if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
}

function moveBall() {
  ball.x += ball.dx;
  ball.y += ball.dy;
  if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
    ball.dx *= -1;
    playSound(220);
  }
  if (ball.y - ball.radius < 0) {
    ball.dy *= -1;
    playSound(220);
  }
  if (ball.y + ball.radius > paddle.y && ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
    ball.dy = -Math.abs(ball.speed);
    playSound(440);
  }
  if (ball.y + ball.radius > canvas.height) {
    gameOver = true;
    gameStatus.textContent = "Missed the ball. Press Quit or Restart.";
  }
}

function collisionDetection() {
  for (let c = 0; c < brickColumnCount; c++) {
    for (let r = 0; r < brickRowCount; r++) {
      const brick = bricks[c][r];
      if (brick.status === 1) {
        if (ball.x > brick.x && ball.x < brick.x + brickWidth && ball.y > brick.y && ball.y < brick.y + brickHeight) {
          ball.dy *= -1;
          brick.status = 0;
          score++;
          playSound(520);
          if (score === brickRowCount * brickColumnCount) handleWin();
        }
      }
    }
  }
}

function drawEndScreen() {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.font = "50px Arial";
  ctx.fillText(win ? "YOU WIN!" : "GAME OVER", 220, 250);
  ctx.font = "30px Arial";
  ctx.fillText(`Final Score: ${score}`, 260, 310);
}

function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBricks();
  drawPaddle();
  drawBall();
  drawScore();
  if (!gameOver) {
    if (!isPaused) {
      movePaddle();
      moveBall();
      collisionDetection();
    } else {
      drawPauseOverlay();
    }
    animationFrameId = requestAnimationFrame(gameLoop);
  } else {
    drawEndScreen();
  }
}

initMenu();

difficultySelect.addEventListener("change", difficultyChanged);
pauseButton.addEventListener("click", togglePause);
quitButton.addEventListener("click", quitGame);
soundButton.addEventListener("click", toggleSound);
restartButton.addEventListener("click", restartGame);

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") {
    paddle.dx = paddle.speed;
  }
  if (e.key === "ArrowLeft") {
    paddle.dx = -paddle.speed;
  }
  if (e.key === " ") {
    e.preventDefault();
    if (!gameScreen.classList.contains("hidden")) {
      togglePause();
    }
  }
});

document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    paddle.dx = 0;
  }
});

