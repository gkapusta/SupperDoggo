// Super Doggo - A Mario-style platformer with dogs!

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;

        this.score = 0;
        this.lives = 3;
        this.currentLevel = 0;
        this.gameState = 'start'; // start, playing, gameover, levelcomplete

        this.keys = {};
        this.gravity = 0.6;
        this.maxFallSpeed = 15;

        this.player = null;
        this.platforms = [];
        this.enemies = [];
        this.collectibles = [];
        this.flag = null;

        this.cameraX = 0;

        this.setupEventListeners();
        this.loadLevel(0);
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'Space') e.preventDefault();
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        document.getElementById('startButton').addEventListener('click', () => {
            this.startGame();
        });

        document.getElementById('restartButton').addEventListener('click', () => {
            this.resetGame();
        });

        document.getElementById('nextLevelButton').addEventListener('click', () => {
            this.nextLevel();
        });
    }

    startGame() {
        document.getElementById('startScreen').style.display = 'none';
        this.gameState = 'playing';
        this.gameLoop();
    }

    resetGame() {
        this.score = 0;
        this.lives = 3;
        this.currentLevel = 0;
        document.getElementById('gameOver').style.display = 'none';
        this.loadLevel(0);
        this.gameState = 'playing';
    }

    nextLevel() {
        document.getElementById('levelComplete').style.display = 'none';
        this.currentLevel++;
        if (this.currentLevel >= LEVELS.length) {
            this.currentLevel = 0; // Loop back to first level
        }
        this.loadLevel(this.currentLevel);
        this.gameState = 'playing';
    }

    loadLevel(levelIndex) {
        const levelData = LEVELS[levelIndex];
        this.cameraX = 0;

        // Create player
        this.player = new Dog(levelData.playerStart.x, levelData.playerStart.y);

        // Create platforms
        this.platforms = levelData.platforms.map(p =>
            new Platform(p.x, p.y, p.width, p.height, p.type)
        );

        // Create enemies
        this.enemies = levelData.enemies.map(e =>
            new Cat(e.x, e.y, e.moveRange)
        );

        // Create collectibles
        this.collectibles = levelData.collectibles.map(c =>
            new Bone(c.x, c.y, c.isPowerUp || false)
        );

        // Create flag
        this.flag = new Flag(levelData.flagPosition.x, levelData.flagPosition.y);

        this.updateUI();
    }

    updateUI() {
        document.getElementById('score').textContent = `SCORE: ${this.score}`;
        document.getElementById('level').textContent = `LEVEL: ${this.currentLevel + 1}`;
        document.getElementById('lives').textContent = `LIVES: ${this.lives}`;
    }

    update() {
        if (this.gameState !== 'playing') return;

        // Update player
        this.player.update(this.keys, this.platforms);

        // Update camera to follow player
        this.updateCamera();

        // Update enemies
        this.enemies.forEach(enemy => {
            enemy.update(this.platforms);

            // Check collision with player
            if (this.player.collidesWith(enemy) && !this.player.isDead) {
                if (this.player.vy > 0 && this.player.y + this.player.height - 10 < enemy.y + enemy.height / 2) {
                    // Player jumped on enemy
                    enemy.defeated = true;
                    this.player.vy = -12;
                    this.score += 100;
                    this.updateUI();
                } else if (!this.player.isInvincible) {
                    // Player hit by enemy
                    this.playerHit();
                }
            }
        });

        // Remove defeated enemies
        this.enemies = this.enemies.filter(e => !e.defeated);

        // Check collectibles
        this.collectibles.forEach(bone => {
            if (!bone.collected && this.player.collidesWith(bone)) {
                bone.collected = true;
                if (bone.isPowerUp) {
                    this.player.powerUp();
                    this.score += 200;
                } else {
                    this.score += 50;
                }
                this.updateUI();
            }
        });

        // Check flag
        if (this.flag && this.player.collidesWith(this.flag)) {
            this.levelComplete();
        }

        // Check if player fell off the map
        if (this.player.y > this.height + 100) {
            this.playerHit();
        }
    }

    updateCamera() {
        // Keep player in center of screen, but don't go below 0
        const targetCameraX = this.player.x - this.width / 3;
        this.cameraX = Math.max(0, targetCameraX);
    }

    playerHit() {
        // If player is powered up, just remove power-up instead of losing a life
        if (this.player.isPowerUp) {
            this.player.powerDown();
            this.player.isInvincible = true;
            setTimeout(() => {
                if (this.player) this.player.isInvincible = false;
            }, 2000);
        } else {
            this.lives--;
            this.updateUI();

            if (this.lives <= 0) {
                this.gameOver();
            } else {
                // Reset player position
                const levelData = LEVELS[this.currentLevel];
                this.player = new Dog(levelData.playerStart.x, levelData.playerStart.y);
                this.player.isInvincible = true;
                setTimeout(() => {
                    if (this.player) this.player.isInvincible = false;
                }, 2000);
            }
        }
    }

    gameOver() {
        this.gameState = 'gameover';
        document.getElementById('finalScore').textContent = `FINAL SCORE: ${this.score}`;
        document.getElementById('gameOver').style.display = 'block';
    }

    levelComplete() {
        this.gameState = 'levelcomplete';
        this.score += 1000;
        this.updateUI();
        document.getElementById('levelScore').textContent = `SCORE: ${this.score}`;
        document.getElementById('levelComplete').style.display = 'block';
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#5C94FC';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw sky gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#5C94FC');
        gradient.addColorStop(1, '#87CEEB');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Save context and apply camera offset
        this.ctx.save();
        this.ctx.translate(-this.cameraX, 0);

        // Draw platforms
        this.platforms.forEach(platform => platform.draw(this.ctx));

        // Draw collectibles
        this.collectibles.forEach(bone => {
            if (!bone.collected) bone.draw(this.ctx);
        });

        // Draw enemies
        this.enemies.forEach(enemy => enemy.draw(this.ctx));

        // Draw flag
        if (this.flag) this.flag.draw(this.ctx);

        // Draw player
        this.player.draw(this.ctx);

        // Restore context
        this.ctx.restore();
    }

    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Player class - Dog
class Dog {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.baseWidth = 32;
        this.baseHeight = 32;
        this.vx = 0;
        this.vy = 0;
        this.speed = 5;
        this.jumpPower = -15;
        this.onGround = false;
        this.facingRight = true;
        this.isDead = false;
        this.isInvincible = false;
        this.animFrame = 0;
        this.animTimer = 0;
        this.isPowerUp = false;
        this.growTimer = 0;
        this.growScale = 1;
    }

    update(keys, platforms) {
        if (this.isDead) return;

        // Handle grow animation
        if (this.growTimer > 0) {
            this.growTimer--;
            const targetScale = this.isPowerUp ? 1.5 : 1;
            this.growScale += (targetScale - this.growScale) * 0.1;
            this.width = this.baseWidth * this.growScale;
            this.height = this.baseHeight * this.growScale;
        }

        // Horizontal movement
        this.vx = 0;
        if (keys['ArrowLeft']) {
            this.vx = -this.speed;
            this.facingRight = false;
        }
        if (keys['ArrowRight']) {
            this.vx = this.speed;
            this.facingRight = true;
        }

        // Update animation
        if (this.vx !== 0) {
            this.animTimer++;
            if (this.animTimer > 8) {
                this.animFrame = (this.animFrame + 1) % 4;
                this.animTimer = 0;
            }
        } else {
            this.animFrame = 0;
        }

        // Apply gravity
        this.vy += 0.6;
        if (this.vy > 15) this.vy = 15;

        // Jump
        if (keys['Space'] && this.onGround) {
            this.vy = this.jumpPower;
            this.onGround = false;
        }

        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;

        // Collision detection
        this.onGround = false;
        platforms.forEach(platform => {
            if (this.collidesWith(platform)) {
                // Collision from top
                if (this.vy > 0 && this.y + this.height - this.vy < platform.y + 5) {
                    this.y = platform.y - this.height;
                    this.vy = 0;
                    this.onGround = true;
                }
                // Collision from bottom
                else if (this.vy < 0 && this.y - this.vy > platform.y + platform.height) {
                    this.y = platform.y + platform.height;
                    this.vy = 0;
                }
                // Collision from left
                else if (this.vx > 0) {
                    this.x = platform.x - this.width;
                }
                // Collision from right
                else if (this.vx < 0) {
                    this.x = platform.x + platform.width;
                }
            }
        });
    }

    powerUp() {
        if (!this.isPowerUp) {
            this.isPowerUp = true;
            this.growTimer = 20;
            // Adjust position so dog grows upward
            this.y -= (this.baseHeight * 1.5 - this.baseHeight);
        }
    }

    powerDown() {
        if (this.isPowerUp) {
            this.isPowerUp = false;
            this.growTimer = 20;
        }
    }

    collidesWith(other) {
        return this.x < other.x + other.width &&
               this.x + this.width > other.x &&
               this.y < other.y + other.height &&
               this.y + this.height > other.y;
    }

    draw(ctx) {
        if (this.isInvincible && Math.floor(Date.now() / 100) % 2 === 0) {
            return; // Flashing effect when invincible
        }

        const scale = this.growScale;

        // Draw dalmatian body (white with black spots)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(this.x + 8 * scale, this.y + 12 * scale, 16 * scale, 14 * scale); // Body

        // Draw dalmatian head
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(this.x + 6 * scale, this.y + 4 * scale, 20 * scale, 16 * scale); // Head

        // Draw ears (floppy dalmatian ears)
        ctx.fillStyle = '#FFFFFF';
        if (this.facingRight) {
            ctx.fillRect(this.x + 4 * scale, this.y + 6 * scale, 4 * scale, 10 * scale); // Left ear
            ctx.fillRect(this.x + 24 * scale, this.y + 6 * scale, 4 * scale, 10 * scale); // Right ear
            // Black spot on right ear
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + 25 * scale, this.y + 8 * scale, 2 * scale, 4 * scale);
        } else {
            ctx.fillRect(this.x + 4 * scale, this.y + 6 * scale, 4 * scale, 10 * scale); // Left ear
            ctx.fillRect(this.x + 24 * scale, this.y + 6 * scale, 4 * scale, 10 * scale); // Right ear
            // Black spot on left ear
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + 5 * scale, this.y + 8 * scale, 2 * scale, 4 * scale);
        }

        // Draw spots on body and head (dalmatian spots)
        ctx.fillStyle = '#000';
        // Head spots
        ctx.fillRect(this.x + 8 * scale, this.y + 8 * scale, 3 * scale, 3 * scale);
        ctx.fillRect(this.x + 16 * scale, this.y + 6 * scale, 4 * scale, 4 * scale);
        // Body spots
        ctx.fillRect(this.x + 10 * scale, this.y + 15 * scale, 4 * scale, 4 * scale);
        ctx.fillRect(this.x + 18 * scale, this.y + 18 * scale, 3 * scale, 3 * scale);
        ctx.fillRect(this.x + 12 * scale, this.y + 21 * scale, 3 * scale, 2 * scale);

        // Draw eyes
        ctx.fillStyle = '#000';
        if (this.facingRight) {
            ctx.fillRect(this.x + 18 * scale, this.y + 10 * scale, 3 * scale, 3 * scale);
        } else {
            ctx.fillRect(this.x + 11 * scale, this.y + 10 * scale, 3 * scale, 3 * scale);
        }

        // Draw nose (black)
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + (this.facingRight ? 22 : 7) * scale, this.y + 15 * scale, 3 * scale, 2 * scale);

        // Draw legs (with animation) - white with black spots
        ctx.fillStyle = '#FFFFFF';
        const legOffset = this.animFrame % 2 === 0 ? 0 : 2;
        ctx.fillRect(this.x + 10 * scale, this.y + (26 + legOffset) * scale, 4 * scale, 6 * scale); // Front left leg
        ctx.fillRect(this.x + 18 * scale, this.y + (26 - legOffset) * scale, 4 * scale, 6 * scale); // Front right leg

        // Spots on legs
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 11 * scale, this.y + (28 + legOffset) * scale, 2 * scale, 2 * scale);
        ctx.fillRect(this.x + 19 * scale, this.y + (28 - legOffset) * scale, 2 * scale, 2 * scale);

        // Draw tail (white with black tip)
        const tailWag = Math.sin(this.animFrame * 0.5) * 2;
        ctx.fillStyle = '#FFFFFF';
        if (this.facingRight) {
            ctx.fillRect(this.x + (2 + tailWag) * scale, this.y + 14 * scale, 6 * scale, 3 * scale);
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + (2 + tailWag) * scale, this.y + 14 * scale, 2 * scale, 3 * scale);
        } else {
            ctx.fillRect(this.x + (24 - tailWag) * scale, this.y + 14 * scale, 6 * scale, 3 * scale);
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + (28 - tailWag) * scale, this.y + 14 * scale, 2 * scale, 3 * scale);
        }
    }
}

// Enemy class - Cat
class Cat {
    constructor(x, y, moveRange = 100) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.startX = x;
        this.moveRange = moveRange;
        this.vx = 1; // Slower speed for younger kids
        this.vy = 0;
        this.defeated = false;
        this.facingRight = true;
        this.animFrame = 0;
        this.animTimer = 0;
    }

    update(platforms) {
        // Move horizontally
        this.x += this.vx;

        // Animation
        this.animTimer++;
        if (this.animTimer > 20) { // Slower animation too
            this.animFrame = (this.animFrame + 1) % 2;
            this.animTimer = 0;
        }

        // Reverse direction at boundaries
        if (this.x > this.startX + this.moveRange) {
            this.vx = -1; // Slower speed
            this.facingRight = false;
        } else if (this.x < this.startX - this.moveRange) {
            this.vx = 1; // Slower speed
            this.facingRight = true;
        }

        // Apply gravity
        this.vy += 0.6;
        if (this.vy > 15) this.vy = 15;
        this.y += this.vy;

        // Platform collision
        platforms.forEach(platform => {
            if (this.collidesWith(platform)) {
                if (this.vy > 0) {
                    this.y = platform.y - this.height;
                    this.vy = 0;
                }
            }
        });
    }

    collidesWith(other) {
        return this.x < other.x + other.width &&
               this.x + this.width > other.x &&
               this.y < other.y + other.height &&
               this.y + this.height > other.y;
    }

    draw(ctx) {
        // Draw cat body (orange tabby)
        ctx.fillStyle = '#FF8C42';
        ctx.fillRect(this.x + 6, this.y + 12, 16, 12); // Body

        // Draw cat head
        ctx.fillStyle = '#FF8C42';
        ctx.fillRect(this.x + 8, this.y + 6, 12, 10); // Head

        // Draw ears (triangular)
        ctx.fillStyle = '#FF8C42';
        ctx.beginPath();
        ctx.moveTo(this.x + 8, this.y + 6);
        ctx.lineTo(this.x + 10, this.y + 2);
        ctx.lineTo(this.x + 12, this.y + 6);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(this.x + 16, this.y + 6);
        ctx.lineTo(this.x + 18, this.y + 2);
        ctx.lineTo(this.x + 20, this.y + 6);
        ctx.fill();

        // Draw eyes
        ctx.fillStyle = '#FFF';
        ctx.fillRect(this.x + 10, this.y + 9, 3, 3);
        ctx.fillRect(this.x + 15, this.y + 9, 3, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 11, this.y + 10, 1, 2);
        ctx.fillRect(this.x + 16, this.y + 10, 1, 2);

        // Draw stripes
        ctx.fillStyle = '#D67A38';
        ctx.fillRect(this.x + 8, this.y + 14, 2, 1);
        ctx.fillRect(this.x + 12, this.y + 14, 2, 1);
        ctx.fillRect(this.x + 16, this.y + 14, 2, 1);

        // Draw legs
        ctx.fillStyle = '#FF8C42';
        const legOffset = this.animFrame === 0 ? 0 : 1;
        ctx.fillRect(this.x + 8, this.y + 24 + legOffset, 3, 4);
        ctx.fillRect(this.x + 17, this.y + 24 - legOffset, 3, 4);

        // Draw tail
        ctx.fillStyle = '#FF8C42';
        const tailSwing = this.animFrame === 0 ? 0 : 2;
        if (this.facingRight) {
            ctx.fillRect(this.x + 2, this.y + 16 + tailSwing, 5, 3);
        } else {
            ctx.fillRect(this.x + 21, this.y + 16 + tailSwing, 5, 3);
        }
    }
}

// Platform class
class Platform {
    constructor(x, y, width, height, type = 'grass') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }

    draw(ctx) {
        if (this.type === 'grass') {
            // Draw grass platform
            ctx.fillStyle = '#8B4513'; // Brown dirt
            ctx.fillRect(this.x, this.y, this.width, this.height);

            // Draw grass on top
            ctx.fillStyle = '#228B22'; // Green grass
            ctx.fillRect(this.x, this.y, this.width, 8);

            // Draw grass blades
            ctx.fillStyle = '#32CD32';
            for (let i = 0; i < this.width; i += 8) {
                ctx.fillRect(this.x + i, this.y - 2, 2, 4);
                ctx.fillRect(this.x + i + 4, this.y - 3, 2, 5);
            }
        } else if (this.type === 'brick') {
            // Draw brick platform
            ctx.fillStyle = '#CD853F';
            ctx.fillRect(this.x, this.y, this.width, this.height);

            // Draw brick pattern
            ctx.strokeStyle = '#8B4513';
            ctx.lineWidth = 2;
            for (let y = 0; y < this.height; y += 16) {
                for (let x = 0; x < this.width; x += 32) {
                    ctx.strokeRect(this.x + x, this.y + y, 32, 16);
                }
            }
        } else if (this.type === 'cloud') {
            // Draw cloud platform
            ctx.fillStyle = '#FFF';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#E6E6FA';
            ctx.fillRect(this.x + 4, this.y + 4, this.width - 8, this.height - 8);
        }
    }
}

// Collectible class - Bone
class Bone {
    constructor(x, y, isPowerUp = false) {
        this.x = x;
        this.y = y;
        this.width = isPowerUp ? 32 : 24;
        this.height = isPowerUp ? 24 : 16;
        this.collected = false;
        this.bobOffset = 0;
        this.bobTimer = 0;
        this.isPowerUp = isPowerUp;
        this.sparkleTimer = 0;
    }

    draw(ctx) {
        this.bobTimer += 0.1;
        this.bobOffset = Math.sin(this.bobTimer) * 4;

        const drawY = this.y + this.bobOffset;

        if (this.isPowerUp) {
            // Draw special power-up bone (larger and golden)
            const scale = 1.33;

            // Add sparkle effect
            this.sparkleTimer += 0.15;
            const sparkle = Math.sin(this.sparkleTimer) * 0.3 + 0.7;

            // Draw bone with golden color
            ctx.fillStyle = `rgba(255, 215, 0, ${sparkle})`;

            // Bone ends (larger)
            ctx.fillRect(this.x, drawY + 4, 8, 12);
            ctx.fillRect(this.x + 24, drawY + 4, 8, 12);

            // Bone middle (larger)
            ctx.fillRect(this.x + 8, drawY + 7, 16, 6);

            // Outline (golden)
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, drawY + 4, 8, 12);
            ctx.strokeRect(this.x + 24, drawY + 4, 8, 12);
            ctx.strokeRect(this.x + 8, drawY + 7, 16, 6);

            // Draw sparkles around power-up bone
            ctx.fillStyle = '#FFD700';
            const sparkleOffset = Math.sin(this.sparkleTimer * 2) * 3;
            ctx.fillRect(this.x - 4 + sparkleOffset, drawY + 8, 2, 2);
            ctx.fillRect(this.x + 34 - sparkleOffset, drawY + 8, 2, 2);
            ctx.fillRect(this.x + 15, drawY - 2 + sparkleOffset, 2, 2);
            ctx.fillRect(this.x + 15, drawY + 22 - sparkleOffset, 2, 2);
        } else {
            // Draw regular bone
            ctx.fillStyle = '#FFF';

            // Bone ends
            ctx.fillRect(this.x, drawY + 4, 6, 8);
            ctx.fillRect(this.x + 18, drawY + 4, 6, 8);

            // Bone middle
            ctx.fillRect(this.x + 6, drawY + 6, 12, 4);

            // Outline
            ctx.strokeStyle = '#DDD';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x, drawY + 4, 6, 8);
            ctx.strokeRect(this.x + 18, drawY + 4, 6, 8);
            ctx.strokeRect(this.x + 6, drawY + 6, 12, 4);
        }
    }
}

// Flag class (level end)
class Flag {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 16;
        this.height = 64;
        this.waveOffset = 0;
    }

    draw(ctx) {
        this.waveOffset += 0.1;

        // Draw pole
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(this.x + 6, this.y, 4, this.height);

        // Draw flag
        ctx.fillStyle = '#FFD700';
        for (let i = 0; i < 24; i += 4) {
            const wave = Math.sin(this.waveOffset + i * 0.2) * 2;
            ctx.fillRect(this.x + 10 + wave, this.y + 8 + i, 20, 4);
        }

        // Draw pole top
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(this.x + 8, this.y + 4, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Level definitions
const LEVELS = [
    {
        // LEVEL 1 - Tutorial level
        playerStart: { x: 50, y: 400 },
        platforms: [
            { x: 0, y: 500, width: 400, height: 100, type: 'grass' },
            { x: 450, y: 450, width: 150, height: 20, type: 'brick' },
            { x: 650, y: 400, width: 150, height: 20, type: 'brick' },
            { x: 850, y: 350, width: 150, height: 20, type: 'brick' },
            { x: 1050, y: 300, width: 200, height: 20, type: 'cloud' },
            { x: 1300, y: 400, width: 150, height: 20, type: 'brick' },
            { x: 1500, y: 450, width: 200, height: 20, type: 'brick' },
            { x: 1750, y: 500, width: 450, height: 100, type: 'grass' },
        ],
        enemies: [
            { x: 300, y: 400, moveRange: 50 },
            { x: 700, y: 300, moveRange: 40 },
            { x: 1350, y: 300, moveRange: 60 },
            { x: 1850, y: 400, moveRange: 80 },
        ],
        collectibles: [
            { x: 200, y: 450 },
            { x: 500, y: 400 },
            { x: 700, y: 350 },
            { x: 900, y: 300, isPowerUp: true }, // Special power-up bone!
            { x: 1100, y: 250 },
            { x: 1350, y: 350 },
            { x: 1550, y: 400 },
            { x: 1900, y: 450 },
        ],
        flagPosition: { x: 2100, y: 436 },
    },
    {
        // LEVEL 2 - More challenging
        playerStart: { x: 50, y: 400 },
        platforms: [
            { x: 0, y: 500, width: 300, height: 100, type: 'grass' },
            { x: 350, y: 480, width: 100, height: 20, type: 'brick' },
            { x: 500, y: 440, width: 100, height: 20, type: 'brick' },
            { x: 650, y: 400, width: 100, height: 20, type: 'brick' },
            { x: 800, y: 360, width: 150, height: 20, type: 'cloud' },
            { x: 1000, y: 320, width: 100, height: 20, type: 'cloud' },
            { x: 1150, y: 380, width: 120, height: 20, type: 'brick' },
            { x: 1320, y: 440, width: 120, height: 20, type: 'brick' },
            { x: 1500, y: 400, width: 150, height: 20, type: 'brick' },
            { x: 1700, y: 350, width: 100, height: 20, type: 'cloud' },
            { x: 1850, y: 450, width: 150, height: 20, type: 'brick' },
            { x: 2050, y: 500, width: 400, height: 100, type: 'grass' },
        ],
        enemies: [
            { x: 380, y: 400, moveRange: 40 },
            { x: 550, y: 360, moveRange: 40 },
            { x: 700, y: 320, moveRange: 40 },
            { x: 1050, y: 240, moveRange: 40 },
            { x: 1200, y: 300, moveRange: 50 },
            { x: 1550, y: 320, moveRange: 60 },
            { x: 1900, y: 370, moveRange: 50 },
            { x: 2200, y: 400, moveRange: 80 },
        ],
        collectibles: [
            { x: 150, y: 450 },
            { x: 380, y: 430 },
            { x: 550, y: 390 },
            { x: 700, y: 350 },
            { x: 850, y: 310, isPowerUp: true }, // Special power-up bone!
            { x: 1050, y: 270 },
            { x: 1200, y: 330 },
            { x: 1370, y: 390 },
            { x: 1550, y: 350, isPowerUp: true }, // Another special power-up bone!
            { x: 1750, y: 300 },
            { x: 1900, y: 400 },
            { x: 2200, y: 450 },
        ],
        flagPosition: { x: 2350, y: 436 },
    },
];

// Start the game
const game = new Game();
