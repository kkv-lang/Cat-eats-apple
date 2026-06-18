/**
 * SUPER CAT APPLE CHASE DELUXE - CORE ENGINE
 * File: game.js
 * Focus: Player state, Input Buffering, Physics/Movement, and Collision Maps
 */

// Global Game Configuration
const CONFIG = {
    viewWidth: 800,
    viewHeight: 500,
    spriteSize: 50,
    baseCatSpeed: 8,
    decayRate: 0.85,
    collisionBuffer: 10
};

// Application State Layer
let gameState = {
    score: 0,
    timeLeft: 60,
    isActive: false,
    timerId: null,
    
    // Player Position & Vector Metrics
    cat: {
        x: 375,
        y: 225,
        vx: 0,
        vy: 0,
        facingLeft: false
    },
    
    // Item Coordinate Tracking
    items: {
        apple:  { x: 0, y: 0, active: true },
        gold:   { x: -100, y: -100, active: false, timer: 0 },
        tomato: { x: -100, y: -100, active: false, timer: 0 }
    }
};

// Input Mapping Registry
const inputRegistry = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    w: false,
    s: false,
    a: false,
    d: false
};

// DOM Cache Layer
let elements = {};

/**
 * Initialize Document Object Model Links
 */
function bindDOM() {
    elements.viewport = document.getElementById('game-viewport');
    elements.cat = document.getElementById('hero-cat');
    elements.apple = document.getElementById('target-apple');
    elements.goldApple = document.getElementById('bonus-apple');
    elements.tomato = document.getElementById('hazard-tomato');
    
    elements.scoreDisplay = document.getElementById('score-val');
    elements.timerDisplay = document.getElementById('timer-val');
    elements.hiScoreDisplay = document.getElementById('hi-score-val');
    elements.finalScore = document.getElementById('final-score');
    
    elements.menuScreen = document.getElementById('menu-screen');
    elements.gameoverScreen = document.getElementById('gameover-screen');
    elements.startBtn = document.getElementById('start-btn');
    elements.restartBtn = document.getElementById('restart-btn');

    // Attach Event Handlers
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    elements.startBtn.addEventListener('click', launchGameEngine);
    elements.restartBtn.addEventListener('click', launchGameEngine);

    // Initial Highscore Validation
    let savedHi = localStorage.getItem('cat_hop_highscore') || 0;
    elements.hiScoreDisplay.textContent = savedHi;
}

/**
 * Input Capture System
 */
function handleKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
    }
    if (event.key in inputRegistry) {
        inputRegistry[event.key] = true;
    }
}

function handleKeyUp(event) {
    if (event.key in inputRegistry) {
        inputRegistry[event.key] = false;
    }
}

/**
 * Game Setup and Clock Launcher
 */
function launchGameEngine() {
    gameState.score = 0;
    gameState.timeLeft = 60;
    gameState.cat.x = 375;
    gameState.cat.y = 225;
    gameState.cat.vx = 0;
    gameState.cat.vy = 0;
    gameState.items.gold.active = false;
    gameState.items.tomato.active = false;

    elements.scoreDisplay.textContent = gameState.score;
    elements.timerDisplay.textContent = gameState.timeLeft;

    elements.goldApple.classList.add('hidden');
    elements.tomato.classList.add('hidden');
    elements.menuScreen.classList.add('hidden');
    elements.gameoverScreen.classList.add('hidden');

    scrambleCoordinates('apple');
    refreshRenderPositions();

    gameState.isActive = true;

    clearInterval(gameState.timerId);
    gameState.timerId = setInterval(processClockTick, 1000);
}

/**
 * Temporal Management and Hazard Spawning
 */
function processClockTick() {
    if (!gameState.isActive) return;

    gameState.timeLeft--;
    elements.timerDisplay.textContent = gameState.timeLeft;

    if (gameState.timeLeft <= 0) {
        terminateGameSession();
        return;
    }

    // Dynamic Spawning Odds
    if (!gameState.items.gold.active && Math.random() < 0.25) {
        triggerItemSpawn('gold', 5);
    } else if (gameState.items.gold.active) {
        gameState.items.gold.timer--;
        if (gameState.items.gold.timer <= 0) removeItemEntity('gold');
    }

    if (!gameState.items.tomato.active && Math.random() < 0.40) {
        triggerItemSpawn('tomato', 8);
    } else if (gameState.items.tomato.active) {
        gameState.items.tomato.timer--;
        if (gameState.items.tomato.timer <= 0) removeItemEntity('tomato');
    }
}

function triggerItemSpawn(key, duration) {
    scrambleCoordinates(key);
    gameState.items[key].active = true;
    gameState.items[key].timer = duration;
    
    if (key === 'gold') elements.goldApple.classList.remove('hidden');
    if (key === 'tomato') elements.tomato.classList.remove('hidden');
}

function removeItemEntity(key) {
    gameState.items[key].active = false;
    gameState.items[key].x = -200;
    gameState.items[key].y = -200;
    
    if (key === 'gold') elements.goldApple.classList.add('hidden');
    if (key === 'tomato') elements.tomato.classList.add('hidden');
}

function scrambleCoordinates(key) {
    const maxX = CONFIG.viewWidth - CONFIG.spriteSize;
    const maxY = CONFIG.viewHeight - CONFIG.spriteSize;
    gameState.items[key].x = Math.floor(Math.random() * maxX);
    gameState.items[key].y = Math.floor(Math.random() * maxY);
}

/**
 * Core Movement and Kinematics Engine
 */
function processPlayerMovement() {
    let ax = 0;
    let ay = 0;

    // Read Input Buffer Maps
    if (inputRegistry.ArrowUp || inputRegistry.w) ay -= CONFIG.baseCatSpeed;
    if (inputRegistry.ArrowDown || inputRegistry.s) ay += CONFIG.baseCatSpeed;
    if (inputRegistry.ArrowLeft || inputRegistry.a) {
        ax -= CONFIG.baseCatSpeed;
        gameState.cat.facingLeft = true;
    }
    if (inputRegistry.ArrowRight || inputRegistry.d) {
        ax += CONFIG.baseCatSpeed;
        gameState.cat.facingLeft = false;
    }

    // Assign Vector Velocities
    gameState.cat.vx = ax;
    gameState.cat.vy = ay;

    // Apply Velocity Vectors to Position Coordinates
    gameState.cat.x += gameState.cat.vx;
    gameState.cat.y += gameState.cat.vy;

    // Hard Coordinate Boundary Constraints (Clamping)
    if (gameState.cat.x < 0) gameState.cat.x = 0;
    if (gameState.cat.x > CONFIG.viewWidth - CONFIG.spriteSize) {
        gameState.cat.x = CONFIG.viewWidth - CONFIG.spriteSize;
    }
    if (gameState.cat.y < 0) gameState.cat.y = 0;
    if (gameState.cat.y > CONFIG.viewHeight - CONFIG.spriteSize) {
        gameState.cat.y = CONFIG.viewHeight - CONFIG.spriteSize;
    }
}

function processAppleEvasion() {
    const dx = gameState.items.apple.x - gameState.cat.x;
    const dy = gameState.items.apple.y - gameState.cat.y;
    const distanceSq = dx * dx + dy * dy;
    const escapeRadius = 140;

    if (distanceSq < escapeRadius * escapeRadius) {
        const distance = Math.sqrt(distanceSq) || 1;
        const speed = 3 + (escapeRadius - distance) / 30;
        const moveX = (dx / distance) * speed;
        const moveY = (dy / distance) * speed;

        gameState.items.apple.x = Math.min(
            CONFIG.viewWidth - CONFIG.spriteSize,
            Math.max(0, gameState.items.apple.x + moveX)
        );
        gameState.items.apple.y = Math.min(
            CONFIG.viewHeight - CONFIG.spriteSize,
            Math.max(0, gameState.items.apple.y + moveY)
        );
    }
}

/**
 * Matrix Intersection (Collision Processing)
 */
function isIntersecting(itemX, itemY) {
    const buffer = CONFIG.collisionBuffer;
    return (
        gameState.cat.x < itemX + CONFIG.spriteSize - buffer &&
        gameState.cat.x + CONFIG.spriteSize - buffer > itemX &&
        gameState.cat.y < itemY + CONFIG.spriteSize - buffer &&
        gameState.cat.y + CONFIG.spriteSize - buffer > itemY
    );
}

function evaluateCollisions() {
    // Regular Apple Catch
    if (isIntersecting(gameState.items.apple.x, gameState.items.apple.y)) {
        gameState.score += 1;
        elements.scoreDisplay.textContent = gameState.score;
        generateVisualBurst(gameState.items.apple.x, gameState.items.apple.y, '✨');
        scrambleCoordinates('apple');
    }

    // Golden Bonus Catch
    if (gameState.items.gold.active && isIntersecting(gameState.items.gold.x, gameState.items.gold.y)) {
        gameState.score += 5;
        elements.scoreDisplay.textContent = gameState.score;
        generateVisualBurst(gameState.items.gold.x, gameState.items.gold.y, '⭐');
        removeItemEntity('gold');
    }

    // Rotten Obstacle Intersection
    if (gameState.items.tomato.active && isIntersecting(gameState.items.tomato.x, gameState.items.tomato.y)) {
        gameState.score = Math.max(0, gameState.score - 3);
        elements.scoreDisplay.textContent = gameState.score;
        generateVisualBurst(gameState.items.tomato.x, gameState.items.tomato.y, '💥');
        removeItemEntity('tomato');
    }
}

/**
 * Rendering Layer Updaters
 */
function refreshRenderPositions() {
    elements.cat.style.left = gameState.cat.x + 'px';
    elements.cat.style.top = gameState.cat.y + 'px';
    
    // Manage horizontal flip matrix
    if (gameState.cat.facingLeft) {
        elements.cat.style.transform = 'scaleX(-1)';
    } else {
        elements.cat.style.transform = 'scaleX(1)';
    }

    elements.apple.style.left = gameState.items.apple.x + 'px';
    elements.apple.style.top = gameState.items.apple.y + 'px';

    if (gameState.items.gold.active) {
        elements.goldApple.style.left = gameState.items.gold.x + 'px';
        elements.goldApple.style.top = gameState.items.gold.y + 'px';
    }
    if (gameState.items.tomato.active) {
        elements.tomato.style.left = gameState.items.tomato.x + 'px';
        elements.tomato.style.top = gameState.items.tomato.y + 'px';
    }
}

function generateVisualBurst(x, y, particleIcon) {
    for (let i = 0; i < 8; i++) {
        const leaf = document.createElement('div');
        leaf.classList.add('particle');
        leaf.textContent = particleIcon;
        leaf.style.left = (x + 15) + 'px';
        leaf.style.top = (y + 15) + 'px';

        const dx = (Math.random() - 0.5) * 160;
        const dy = (Math.random() - 0.5) * 160;
        leaf.style.setProperty('--dx', dx + 'px');
        leaf.style.setProperty('--dy', dy + 'px');

        elements.viewport.appendChild(leaf);
        setTimeout(() => leaf.remove(), 600);
    }
}

/**
 * End-of-Session Highscore Management
 */
function terminateGameSession() {
    gameState.isActive = false;
    clearInterval(gameState.timerId);

    let savedHi = localStorage.getItem('cat_hop_highscore') || 0;
    if (gameState.score > savedHi) {
        localStorage.setItem('cat_hop_highscore', gameState.score);
        elements.hiScoreDisplay.textContent = gameState.score;
    }

    elements.finalScore.textContent = gameState.score;
    elements.gameoverScreen.classList.remove('hidden');
}

/**
 * Constant High-Performance Animation Frame Loop
 */
function optimizationExecutionLoop() {
    if (gameState.isActive) {
        processPlayerMovement();
        processAppleEvasion();
        evaluateCollisions();
        refreshRenderPositions();
    }
    requestAnimationFrame(optimizationExecutionLoop);
}

// Window lifecycle binding initialization
window.addEventListener('DOMContentLoaded', () => {
    bindDOM();
    requestAnimationFrame(optimizationExecutionLoop);
});