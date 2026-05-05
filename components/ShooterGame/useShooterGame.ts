// components/ShooterGame/useShooterGame.ts
import { useEffect, useRef, useState, useCallback } from 'react';
import {Player, Bullet, Enemy, GameState, Rect} from '@/types/game';

// Constants
const W = 800;
const H = 550;
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 28;
const PLAYER_Y = H - 55;
const PLAYER_SPEED = 7;
const BULLET_WIDTH = 4;
const BULLET_HEIGHT = 12;
const BULLET_SPEED = -7;
const BULLET_COOLDOWN_MAX = 12;
const ENEMY_WIDTH = 34;
const ENEMY_HEIGHT = 28;
const ENEMY_BASE_SPEED = 2.2;
const ENEMY_SPAWN_RATE = 28;
const MAX_ENEMIES = 12;

// Helper: rectangle collision
function rectCollide(a: Rect, b: Rect): boolean {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function useShooterGame() {
    // Game state refs (to avoid re-renders on every frame)
    const playerRef = useRef<Player>({
        x: W / 2 - PLAYER_WIDTH / 2,
        y: PLAYER_Y,
        w: PLAYER_WIDTH,
        h: PLAYER_HEIGHT,
        active: true,
    });
    const bulletsRef = useRef<Bullet[]>([]);
    const enemiesRef = useRef<Enemy[]>([]);
    const gameRunningRef = useRef(true);
    const scoreRef = useRef(0);
    const highScoreRef = useRef(0);

    // React state for UI updates (score, highScore, gameRunning)
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [gameRunning, setGameRunning] = useState(true);

    // Input flags
    const leftPressed = useRef(false);
    const rightPressed = useRef(false);
    const spacePressed = useRef(false);
    const shootCooldown = useRef(0);
    const frames = useRef(0);

    // Animation frame ID
    const animationId = useRef<number | null>(null);

    // Load high score from localStorage
    const loadHighScore = useCallback(() => {
        const stored = localStorage.getItem('shooterHighScore');
        const parsed = stored ? parseInt(stored, 10) : 0;
        highScoreRef.current = parsed;
        setHighScore(parsed);
    }, []);

    const saveHighScore = useCallback(() => {
        if (scoreRef.current > highScoreRef.current) {
            highScoreRef.current = scoreRef.current;
            localStorage.setItem('shooterHighScore', String(highScoreRef.current));
            setHighScore(highScoreRef.current);
        }
    }, []);

    // Spawn a new enemy
    const spawnEnemy = useCallback(() => {
        if (!gameRunningRef.current) return;
        if (enemiesRef.current.length >= MAX_ENEMIES) return;
        const randX = 10 + Math.random() * (W - ENEMY_WIDTH - 10);
        enemiesRef.current.push({
            x: randX,
            y: -ENEMY_HEIGHT,
            w: ENEMY_WIDTH,
            h: ENEMY_HEIGHT,
            active: true,
            speedY: ENEMY_BASE_SPEED + Math.random() * 1.6,
        });
    }, []);

    // Shoot a bullet
    const shootBullet = useCallback(() => {
        if (!gameRunningRef.current) return;
        bulletsRef.current.push({
            x: playerRef.current.x + playerRef.current.w / 2 - BULLET_WIDTH / 2,
            y: playerRef.current.y - 8,
            w: BULLET_WIDTH,
            h: BULLET_HEIGHT,
            active: true,
        });
    }, []);

    // Update game logic (called every frame)
    const updateGame = useCallback(() => {
        if (!gameRunningRef.current) return;

        // 1. Player movement
        if (leftPressed.current && playerRef.current.x > 5) {
            playerRef.current.x -= PLAYER_SPEED;
        }
        if (rightPressed.current && playerRef.current.x < W - playerRef.current.w - 5) {
            playerRef.current.x += PLAYER_SPEED;
        }

        // 2. Shooting cooldown
        if (shootCooldown.current > 0) shootCooldown.current--;
        if (spacePressed.current && shootCooldown.current === 0) {
            shootBullet();
            shootCooldown.current = BULLET_COOLDOWN_MAX;
        }

        // 3. Update bullets
        for (let i = 0; i < bulletsRef.current.length; i++) {
            bulletsRef.current[i].y += BULLET_SPEED;
            if (bulletsRef.current[i].y + bulletsRef.current[i].h < 0 || bulletsRef.current[i].y > H) {
                bulletsRef.current.splice(i, 1);
                i--;
            }
        }

        // 4. Update enemies and collisions
        for (let i = 0; i < enemiesRef.current.length; i++) {
            const e = enemiesRef.current[i];
            e.y += e.speedY;

            // Out of bottom → game over
            if (e.y + e.h > H + 40) {
                gameRunningRef.current = false;
                setGameRunning(false);
                return;
            }

            // Collision with player
            if (rectCollide(playerRef.current, e)) {
                gameRunningRef.current = false;
                setGameRunning(false);
                return;
            }

            // Bullet collisions
            for (let j = 0; j < bulletsRef.current.length; j++) {
                const b = bulletsRef.current[j];
                if (rectCollide(b, e)) {
                    enemiesRef.current.splice(i, 1);
                    bulletsRef.current.splice(j, 1);
                    scoreRef.current++;
                    setScore(scoreRef.current);
                    saveHighScore();
                    i--;
                    break;
                }
            }
        }

        // 5. Enemy spawning
        if (frames.current % ENEMY_SPAWN_RATE === 0 && Math.random() < 0.7) {
            spawnEnemy();
        }
        frames.current++;
        if (frames.current > 10000) frames.current = 0;
    }, [shootBullet, spawnEnemy, saveHighScore]);

    // Restart game
    const restartGame = useCallback(() => {
        // Reset state refs
        playerRef.current = {
            x: W / 2 - PLAYER_WIDTH / 2,
            y: PLAYER_Y,
            w: PLAYER_WIDTH,
            h: PLAYER_HEIGHT,
            active: true,
        };
        bulletsRef.current = [];
        enemiesRef.current = [];
        gameRunningRef.current = true;
        scoreRef.current = 0;
        leftPressed.current = false;
        rightPressed.current = false;
        spacePressed.current = false;
        shootCooldown.current = 0;
        frames.current = 0;

        // Update React state
        setGameRunning(true);
        setScore(0);
        loadHighScore(); // ensure high score is fresh
    }, [loadHighScore]);

    // Keyboard handlers
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key === 'Left' || e.key === 'a') {
            leftPressed.current = true;
            e.preventDefault();
        } else if (e.key === 'ArrowRight' || e.key === 'Right' || e.key === 'd') {
            rightPressed.current = true;
            e.preventDefault();
        } else if (e.key === ' ' || e.key === 'Space') {
            spacePressed.current = true;
            e.preventDefault();
        } else if (e.key === 'r' || e.key === 'R') {
            restartGame();
            e.preventDefault();
        }
    }, [restartGame]);

    const handleKeyUp = useCallback((e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key === 'Left' || e.key === 'a') {
            leftPressed.current = false;
            e.preventDefault();
        } else if (e.key === 'ArrowRight' || e.key === 'Right' || e.key === 'd') {
            rightPressed.current = false;
            e.preventDefault();
        } else if (e.key === ' ' || e.key === 'Space') {
            spacePressed.current = false;
            e.preventDefault();
        }
    }, []);

    // Game loop (animation)
    const gameLoop = useCallback(() => {
        updateGame();
        // Drawing is handled by the component via refs, but we need to trigger a re-render?
        // We'll pass the refs to the component and call a draw callback.
        // To keep clean, we'll return the current state from the hook and let component draw.
        // However, drawing requires canvas context, so we'll store a draw function in the hook.
        // Simpler: let the component use requestAnimationFrame separately? Better to keep loop in hook and provide a draw callback.
        // We'll create a draw function that the component registers.
        animationId.current = requestAnimationFrame(gameLoop);
    }, [updateGame]);

    // Start / stop game loop
    useEffect(() => {
        loadHighScore();
        animationId.current = requestAnimationFrame(gameLoop);
        return () => {
            if (animationId.current) cancelAnimationFrame(animationId.current);
        };
    }, [gameLoop, loadHighScore]);

    // Add event listeners
    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [handleKeyDown, handleKeyUp]);

    // Expose everything needed for drawing and control
    return {
        player: playerRef.current, // but ref.current changes, for drawing we need to read current
        getPlayer: () => playerRef.current,
        getBullets: () => bulletsRef.current,
        getEnemies: () => enemiesRef.current,
        gameRunning: gameRunningRef.current, // reactive state is better: we return the state
        gameRunningState: gameRunning, // React state for UI
        score,
        highScore,
        restartGame,
        // For touch controls
        movePlayerTo: (x: number) => {
            let newX = x - PLAYER_WIDTH / 2;
            newX = Math.max(0, Math.min(W - PLAYER_WIDTH, newX));
            playerRef.current.x = newX;
        },
        shoot: () => {
            if (gameRunningRef.current && shootCooldown.current === 0) {
                shootBullet();
                shootCooldown.current = BULLET_COOLDOWN_MAX;
            }
        },
    };
}
