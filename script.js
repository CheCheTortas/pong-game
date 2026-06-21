/**
 * PONG GAME ENGINE - REFACTORED ARCHITECTURE
 * 
 * A high-performance, modular Pong implementation with enhanced aesthetics
 * and production-ready code structure. The system is organized into three
 * core modules: GameEngine (logic), Renderer (visuals), and InputHandler (controls).
 * 
 * Features:
 * - Modular class-based architecture for maintainability
 * - Cyber-esoteric visual theme with glitch effects on collision
 * - Progressive ball acceleration system
 * - Optimized rendering pipeline
 * - Clean separation of concerns
 */

// ============================================================================
// COLOR PALETTE & CONSTANTS
// ============================================================================

const THEME = {
    background: '#0A0A0A',      // Matérico Negro
    primary: '#B8860B',         // Dorado Opaco
    accent: '#00FFFF',          // Cian Digital
    secondary: '#1a0a2e',       // Gradient depth
    glowRed: 'rgba(139, 0, 0, 0.8)',
    glowCyan: 'rgba(0, 255, 255, 0.6)'
};

// ============================================================================
// INPUT HANDLER MODULE
// ============================================================================

/**
 * InputHandler: Manages all player input (mouse and keyboard controls).
 * 
 * Responsibilities:
 * - Track mouse position relative to canvas
 * - Monitor keyboard state for paddle directional input
 * - Provide clean interface for input queries
 */
class InputHandler {
    constructor(canvas) {
        this.canvas = canvas;
        this.mouseY = canvas.height / 2;
        this.keys = {};
        this.setupListeners();
    }

    /**
     * Establish event listeners for mouse and keyboard input.
     * Uses passive listeners where appropriate for performance.
     */
    setupListeners() {
        document.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseY = e.clientY - rect.top;
        });

        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    }

    /**
     * Query current mouse Y position.
     * @returns {number} Mouse Y coordinate within canvas bounds
     */
    getMouseY() {
        return this.mouseY;
    }

    /**
     * Check if a specific key is currently pressed.
     * @param {string} key - Key identifier
     * @returns {boolean} True if key is pressed
     */
    isKeyPressed(key) {
        return this.keys[key] || false;
    }
}

// ============================================================================
// GAME ENTITIES MODULE
// ============================================================================

/**
 * BoundaryController: Represents a paddle (player or computer).
 * 
 * Manages paddle state including position, velocity, and collision bounds.
 * Implements boundary checking and physics constraints.
 */
class BoundaryController {
    constructor(x, y, width, height, speed, canvasHeight) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = speed;
        this.canvasHeight = canvasHeight;
        this.frequency = 0; // Score tracking
    }

    /**
     * Update paddle position with boundary constraints.
     * @param {number} targetY - Desired Y position
     */
    updatePosition(targetY) {
        this.y = Math.max(0, Math.min(targetY, this.canvasHeight - this.height));
    }

    /**
     * Get the vertical center of the paddle.
     * @returns {number} Center Y coordinate
     */
    getCenter() {
        return this.y + this.height / 2;
    }

    /**
     * Check collision bounds for ball intersection.
     * @returns {Object} Collision boundary box
     */
    getCollisionBox() {
        return {
            left: this.x,
            right: this.x + this.width,
            top: this.y,
            bottom: this.y + this.height
        };
    }
}

/**
 * ActiveEntity: Represents the ball in the game.
 * 
 * Manages ball physics including position, velocity, acceleration,
 * and collision-based speed scaling. Implements max speed constraints.
 */
class ActiveEntity {
    constructor(x, y, size, maxSpeed, canvasWidth, canvasHeight) {
        this.x = x;
        this.y = y;
        this.dx = 0;
        this.dy = 0;
        this.size = size;
        this.maxSpeed = maxSpeed;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.lastCollisionTime = 0;
    }

    /**
     * Update ball position based on velocity.
     * Applies physics integration for smooth motion.
     */
    update() {
        this.x += this.dx;
        this.y += this.dy;
    }

    /**
     * Handle wall collision (top/bottom boundaries).
     * Includes repositioning to prevent tunneling.
     */
    handleWallCollision() {
        if (this.y - this.size < 0) {
            this.dy = -this.dy;
            this.y = this.size;
        } else if (this.y + this.size > this.canvasHeight) {
            this.dy = -this.dy;
            this.y = this.canvasHeight - this.size;
        }
    }

    /**
     * Handle paddle collision with spin and acceleration.
     * @param {BoundaryController} paddle - Paddle to collide with
     * @param {number} direction - Direction of ball travel (-1 or 1)
     * @returns {boolean} True if collision occurred
     */
    handlePaddleCollision(paddle, direction) {
        const box = paddle.getCollisionBox();
        const willCollide = (direction < 0 && this.dx < 0) || (direction > 0 && this.dx > 0);

        if (!willCollide) return false;

        const leftBound = direction < 0 ? this.x - this.size < box.right : this.x + this.size > box.left;
        const verticalBound = this.y > box.top && this.y < box.bottom;

        if (!leftBound || !verticalBound) return false;

        // Reverse direction and reposition to prevent tunneling
        this.dx = -this.dx;
        this.x = direction < 0 ? box.right + this.size : box.left - this.size;

        // Add spin based on paddle impact position
        const hitPosition = (this.y - paddle.getCenter()) / (paddle.height / 2);
        this.dy += hitPosition * 3;

        // Progressive acceleration system
        this.accelerate();

        this.lastCollisionTime = Date.now();
        return true;
    }

    /**
     * Accelerate ball velocity toward max speed.
     * Implements smooth acceleration curve with safety limits.
     */
    accelerate() {
        const currentSpeed = Math.sqrt(this.dx * this.dx + this.dy * this.dy);
        if (currentSpeed < this.maxSpeed) {
            const accelerationFactor = 1.05; // 5% increase per collision
            this.dx *= accelerationFactor;
            this.dy *= accelerationFactor;
        }
    }

    /**
     * Reset ball to center with random initial velocity.
     */
    reset() {
        this.x = this.canvasWidth / 2;
        this.y = this.canvasHeight / 2;
        this.dx = (Math.random() > 0.5 ? 1 : -1) * 5;
        this.dy = (Math.random() - 0.5) * 6;
    }

    /**
     * Check if ball is out of bounds (scoring condition).
     * @returns {number} -1 for left boundary, 1 for right boundary, 0 for in-bounds
     */
    checkScoring() {
        if (this.x - this.size < 0) return -1;
        if (this.x + this.size > this.canvasWidth) return 1;
        return 0;
    }
}

// ============================================================================
// RENDERER MODULE
// ============================================================================

/**
 * Renderer: Handles all visual output to the canvas.
 * 
 * Responsibilities:
 * - Render paddles, ball, and court elements
 * - Manage visual effects (glows, gradients, glitch effects)
 * - Update score display
 * - Implement optimized rendering pipeline
 */
class Renderer {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.glitchActive = false;
        this.glitchEndTime = 0;
    }

    /**
     * Trigger a glitch visual effect.
     * Activates cyan overlay for 150ms to indicate collision events.
     * @param {number} duration - Effect duration in milliseconds
     */
    triggerGlitch(duration = 150) {
        this.glitchActive = true;
        this.glitchEndTime = Date.now() + duration;
    }

    /**
     * Draw a paddle (boundary controller) with glow effects.
     * @param {BoundaryController} paddle - Paddle to render
     */
    drawPaddle(paddle) {
        const ctx = this.ctx;

        // Glow effect shadow
        ctx.shadowBlur = 15;
        ctx.shadowColor = THEME.glowRed;
        ctx.fillStyle = THEME.primary;
        ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);

        // Border highlight for depth
        ctx.strokeStyle = '#cc6666';
        ctx.lineWidth = 2;
        ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);

        ctx.shadowBlur = 0;
    }

    /**
     * Draw the ball (active entity) with multi-layer glow.
     * @param {ActiveEntity} ball - Ball to render
     */
    drawBall(ball) {
        const ctx = this.ctx;

        // Outer glow effect
        ctx.shadowBlur = 20;
        ctx.shadowColor = THEME.glowCyan;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.size, 0, Math.PI * 2);
        ctx.fill();

        // Inner glow for depth perception
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.size * 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }

    /**
     * Draw center dividing line with dashed pattern.
     */
    drawCenterLine() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(139, 0, 0, 0.3)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.canvas.width / 2, 0);
        ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    /**
     * Draw top and bottom arena boundaries.
     */
    drawBorders() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(139, 0, 0, 0.5)';
        ctx.lineWidth = 3;

        // Top border
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.canvas.width, 0);
        ctx.stroke();

        // Bottom border
        ctx.beginPath();
        ctx.moveTo(0, this.canvas.height);
        ctx.lineTo(this.canvas.width, this.canvas.height);
        ctx.stroke();
    }

    /**
     * Apply glitch effect overlay during collision events.
     * Creates digital interference visual feedback.
     */
    applyGlitchEffect() {
        if (!this.glitchActive) return;

        if (Date.now() > this.glitchEndTime) {
            this.glitchActive = false;
            return;
        }

        // Random horizontal line displacement for glitch effect
        const glitchStrength = Math.random() * 3;
        this.ctx.fillStyle = `rgba(0, 255, 255, ${0.1 + Math.random() * 0.2})`;
        this.ctx.fillRect(
            Math.random() * this.canvas.width,
            Math.random() * this.canvas.height,
            this.canvas.width,
            glitchStrength
        );
    }

    /**
     * Render complete frame.
     * Orchestrates all drawing operations in correct order.
     * @param {ActiveEntity} ball - Ball entity
     * @param {BoundaryController} playerPaddle - Player paddle
     * @param {BoundaryController} computerPaddle - Computer paddle
     */
    render(ball, playerPaddle, computerPaddle) {
        // Clear canvas with dark gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, THEME.background);
        gradient.addColorStop(0.5, THEME.secondary);
        gradient.addColorStop(1, THEME.background);

        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw arena elements
        this.drawBorders();
        this.drawCenterLine();

        // Draw game entities
        this.drawPaddle(playerPaddle);
        this.drawPaddle(computerPaddle);
        this.drawBall(ball);

        // Apply collision visual effects
        this.applyGlitchEffect();
    }

    /**
     * Update displayed score with high-contrast styling.
     * @param {HTMLElement} element - Score display element
     * @param {number} score - Current score value
     */
    updateScoreDisplay(element, score) {
        element.textContent = score;
        element.style.color = THEME.primary;
        element.style.textShadow = `0 0 10px ${THEME.accent}`;
    }

    /**
     * Update status message display.
     * @param {HTMLElement} element - Status display element
     * @param {string} message - Status message
     */
    updateStatusDisplay(element, message) {
        element.textContent = message;
        element.style.color = THEME.accent;
    }
}

// ============================================================================
// GAME ENGINE MODULE
// ============================================================================

/**
 * GameEngine: Central orchestrator for game logic and state.
 * 
 * Responsibilities:
 * - Manage game state and flow control
 * - Coordinate physics and collision detection
 * - Handle scoring and win conditions
 * - Execute game loop and frame management
 */
class GameEngine {
    constructor(canvasId) {
        // Initialize canvas and rendering context
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');

        // Configuration constants
        this.PADDLE_WIDTH = 10;
        this.PADDLE_HEIGHT = 80;
        this.BALL_SIZE = 8;
        this.BALL_MAX_SPEED = 8;

        // Initialize modules
        this.input = new InputHandler(this.canvas);
        this.renderer = new Renderer(this.canvas, this.ctx);

        // Create game entities
        this.playerPaddle = new BoundaryController(
            10,
            this.canvas.height / 2 - this.PADDLE_HEIGHT / 2,
            this.PADDLE_WIDTH,
            this.PADDLE_HEIGHT,
            6,
            this.canvas.height
        );

        this.computerPaddle = new BoundaryController(
            this.canvas.width - this.PADDLE_WIDTH - 10,
            this.canvas.height / 2 - this.PADDLE_HEIGHT / 2,
            this.PADDLE_WIDTH,
            this.PADDLE_HEIGHT,
            4.5,
            this.canvas.height
        );

        this.gameBall = new ActiveEntity(
            this.canvas.width / 2,
            this.canvas.height / 2,
            this.BALL_SIZE,
            this.BALL_MAX_SPEED,
            this.canvas.width,
            this.canvas.height
        );

        // Game state management
        this.isRunning = false;
        this.setupUIElements();
        this.startGameLoop();
    }

    /**
     * Cache and configure UI element references.
     */
    setupUIElements() {
        this.playerScoreElement = document.getElementById('playerScore');
        this.computerScoreElement = document.getElementById('computerScore');
        this.statusElement = document.getElementById('statusText');
        this.startButton = document.getElementById('startBtn');
        this.resetButton = document.getElementById('resetBtn');

        // Attach event handlers
        this.startButton.addEventListener('click', () => this.toggleGame());
        this.resetButton.addEventListener('click', () => this.resetGame());
    }

    /**
     * Toggle game running state (play/pause).
     */
    toggleGame() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.renderer.updateStatusDisplay(
                this.statusElement,
                '💀 Game Started - Embrace the Darkness 💀'
            );
            this.startButton.textContent = 'Pause';

            // Initialize ball velocity if not already moving
            if (this.gameBall.dx === 0 && this.gameBall.dy === 0) {
                this.gameBall.dx = (Math.random() > 0.5 ? 1 : -1) * 5;
                this.gameBall.dy = (Math.random() > 0.5 ? 1 : -1) * 5;
            }
        } else {
            this.isRunning = false;
            this.renderer.updateStatusDisplay(this.statusElement, '⏸️ Game Paused...');
            this.startButton.textContent = 'Resume';
        }
    }

    /**
     * Reset game to initial state.
     * Clears scores and resets entity positions.
     */
    resetGame() {
        this.isRunning = false;
        this.playerPaddle.frequency = 0;
        this.computerPaddle.frequency = 0;
        this.playerPaddle.updatePosition(this.canvas.height / 2 - this.PADDLE_HEIGHT / 2);
        this.computerPaddle.updatePosition(this.canvas.height / 2 - this.PADDLE_HEIGHT / 2);
        this.gameBall.reset();
        this.gameBall.dx = 0;
        this.gameBall.dy = 0;

        this.renderer.updateScoreDisplay(this.playerScoreElement, this.playerPaddle.frequency);
        this.renderer.updateScoreDisplay(this.computerScoreElement, this.computerPaddle.frequency);
        this.renderer.updateStatusDisplay(
            this.statusElement,
            'Press START to begin the descent into darkness...'
        );
        this.startButton.textContent = 'Start Game';
    }

    /**
     * Update player paddle position based on input.
     * Prioritizes mouse control with keyboard as fallback.
     */
    updatePlayerPaddle() {
        const mouseY = this.input.getMouseY();

        // Mouse control (primary)
        if (mouseY > 0 && mouseY < this.canvas.height) {
            this.playerPaddle.updatePosition(mouseY - this.PADDLE_HEIGHT / 2);
        }

        // Keyboard control (secondary)
        if (this.input.isKeyPressed('ArrowUp')) {
            this.playerPaddle.updatePosition(this.playerPaddle.y - this.playerPaddle.speed);
        }
        if (this.input.isKeyPressed('ArrowDown')) {
            this.playerPaddle.updatePosition(this.playerPaddle.y + this.playerPaddle.speed);
        }
    }

    /**
     * Update computer AI paddle position.
     * Implements adaptive difficulty based on score differential.
     */
    updateComputerPaddle() {
        const computerCenter = this.computerPaddle.getCenter();
        const distance = this.gameBall.y - computerCenter;

        // Difficulty scaling: AI plays slightly better when winning
        const difficultyMultiplier = this.computerPaddle.frequency > this.playerPaddle.frequency
            ? 1.1
            : 1;

        // Only move if ball is significantly off-center
        if (Math.abs(distance) > 15) {
            const newY = distance > 0
                ? this.computerPaddle.y + this.computerPaddle.speed * difficultyMultiplier
                : this.computerPaddle.y - this.computerPaddle.speed * difficultyMultiplier;
            this.computerPaddle.updatePosition(newY);
        }
    }

    /**
     * Execute game physics simulation for this frame.
     * Updates positions, detects collisions, and manages scoring.
     */
    updatePhysics() {
        // Update ball position
        this.gameBall.update();

        // Handle wall collisions
        this.gameBall.handleWallCollision();

        // Handle paddle collisions with glitch effect trigger
        if (this.gameBall.handlePaddleCollision(this.playerPaddle, -1)) {
            this.renderer.triggerGlitch();
        }
        if (this.gameBall.handlePaddleCollision(this.computerPaddle, 1)) {
            this.renderer.triggerGlitch();
        }

        // Check scoring conditions
        const scoringResult = this.gameBall.checkScoring();
        if (scoringResult === -1) {
            this.computerPaddle.frequency++;
            this.renderer.updateScoreDisplay(this.computerScoreElement, this.computerPaddle.frequency);
            this.renderer.updateStatusDisplay(
                this.statusElement,
                '💀 Machine scores! Darkness prevails... 💀'
            );
            this.gameBall.reset();
        } else if (scoringResult === 1) {
            this.playerPaddle.frequency++;
            this.renderer.updateScoreDisplay(this.playerScoreElement, this.playerPaddle.frequency);
            this.renderer.updateStatusDisplay(
                this.statusElement,
                '🔥 You claim victory in the shadows... 🔥'
            );
            this.gameBall.reset();
        }
    }

    /**
     * Primary game loop executed once per frame.
     * Coordinates update and render phases with optimal timing.
     */
    gameLoop = () => {
        // Update phase: only simulate physics while game is running
        if (this.isRunning) {
            this.updatePlayerPaddle();
            this.updateComputerPaddle();
            this.updatePhysics();
        }

        // Render phase: always draw current state
        this.renderer.render(
            this.gameBall,
            this.playerPaddle,
            this.computerPaddle
        );

        // Schedule next frame
        requestAnimationFrame(this.gameLoop);
    };

    /**
     * Initialize and start the game loop.
     * Must be called after all initialization is complete.
     */
    startGameLoop() {
        requestAnimationFrame(this.gameLoop);
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the game engine when DOM is ready.
 * Creates a singleton instance and begins execution.
 */
document.addEventListener('DOMContentLoaded', () => {
    window.pongGame = new GameEngine('pongCanvas');
});
