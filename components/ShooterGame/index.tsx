'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import styles from './ShooterGame.module.css';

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

interface Rect {
    x: number; y: number; w: number; h: number;
}
interface Enemy extends Rect { speedY: number; }
interface Bullet extends Rect {}

export const ShooterGame: React.FC<{ onGameOver: () => void }> = ({ onGameOver }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [gameRunning, setGameRunning] = useState(true);

    // Mutable refs for game state (no re-renders)
    const playerRef = useRef({ x: W/2 - PLAYER_WIDTH/2, y: PLAYER_Y, w: PLAYER_WIDTH, h: PLAYER_HEIGHT });
    const bulletsRef = useRef<Bullet[]>([]);
    const enemiesRef = useRef<Enemy[]>([]);
    const leftPressed = useRef(false);
    const rightPressed = useRef(false);
    const spacePressed = useRef(false);
    const shootCooldown = useRef(0);
    const frameCounter = useRef(0);

    // Highscore persistence
    useEffect(() => {
        const stored = localStorage.getItem('shooterHighScore');
        if (stored) {
            setHighScore(parseInt(stored, 10));
        };
    }, []);

    const saveHighScore = useCallback((newScore: number) => {
        if (newScore > highScore) {
            setHighScore(newScore);
            localStorage.setItem('shooterHighScore', String(newScore));
        }
    }, [highScore]);

    const spawnEnemy = useCallback(() => {
        if (enemiesRef.current.length >= MAX_ENEMIES) return;
        const randX = 10 + Math.random() * (W - ENEMY_WIDTH - 10);
        enemiesRef.current.push({
            x: randX, y: -ENEMY_HEIGHT, w: ENEMY_WIDTH, h: ENEMY_HEIGHT,
            speedY: ENEMY_BASE_SPEED + Math.random() * 1.6
        });
    }, []);

    const shootBullet = useCallback(() => {
        bulletsRef.current.push({
            x: playerRef.current.x + playerRef.current.w/2 - BULLET_WIDTH/2,
            y: playerRef.current.y - 8,
            w: BULLET_WIDTH, h: BULLET_HEIGHT
        });
    }, []);

    const restart = useCallback(() => {
        playerRef.current = { x: W/2 - PLAYER_WIDTH/2, y: PLAYER_Y, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
        bulletsRef.current = [];
        enemiesRef.current = [];
        setGameRunning(true);
        setScore(0);
        leftPressed.current = false;
        rightPressed.current = false;
        spacePressed.current = false;
        shootCooldown.current = 0;
        frameCounter.current = 0;
    }, []);

    const rectCollide = (a: Rect, b: Rect) => {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    };

    // Game logic update (called each frame)
    const updateGame = useCallback(() => {
        if (!gameRunning) return;

        // Move player
        if (leftPressed.current && playerRef.current.x > 5) playerRef.current.x -= PLAYER_SPEED;
        if (rightPressed.current && playerRef.current.x < W - playerRef.current.w - 5) playerRef.current.x += PLAYER_SPEED;

        // Shooting cooldown
        if (shootCooldown.current > 0) shootCooldown.current--;
        if (spacePressed.current && shootCooldown.current === 0) {
            shootBullet();
            shootCooldown.current = BULLET_COOLDOWN_MAX;
        }

        // Move bullets
        for (let i = 0; i < bulletsRef.current.length; i++) {
            bulletsRef.current[i].y += BULLET_SPEED;
            if (bulletsRef.current[i].y + bulletsRef.current[i].h < 0 || bulletsRef.current[i].y > H) {
                bulletsRef.current.splice(i,1);
                i--;
            }
        }

        // Move enemies & collisions
        for (let i = 0; i < enemiesRef.current.length; i++) {
            const e = enemiesRef.current[i];
            e.y += e.speedY;

            // Enemy below screen → game over
            if (e.y + e.h > H + 40) {
                setGameRunning(false);
                return;
            }

            // Collision with player → game over
            if (rectCollide(playerRef.current, e)) {
                setGameRunning(false);
                return;
            }

            // Bullet hits enemy
            for (let j = 0; j < bulletsRef.current.length; j++) {
                if (rectCollide(bulletsRef.current[j], e)) {
                    enemiesRef.current.splice(i,1);
                    bulletsRef.current.splice(j,1);
                    const newScore = score + 10;
                    setScore(newScore);
                    saveHighScore(newScore);
                    i--;
                    break;
                }
            }
        }

        // Spawn enemies
        if (frameCounter.current % ENEMY_SPAWN_RATE === 0 && Math.random() < 0.7) {
            spawnEnemy();
        }
        frameCounter.current++;
    }, [gameRunning, score, shootBullet, spawnEnemy, saveHighScore]);

    // Drawing
    const draw = useCallback(() => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        // Clear & background
        ctx.fillStyle = '#03050a';
        ctx.fillRect(0, 0, W, H);
        // Starfield (simple)
        for (let i = 0; i < 100; i++) {
            ctx.fillStyle = `rgba(255,240,200,${0.3+Math.sin(Date.now()*0.001+i)*0.2})`;
            ctx.fillRect( (i*131)%W, (i*57 + frameCounter.current)%H, 1.5, 1.5);
        }

        // Player
        ctx.fillStyle = '#7df9ff';
        ctx.beginPath();
        ctx.moveTo(playerRef.current.x + playerRef.current.w/2, playerRef.current.y - 6);
        ctx.lineTo(playerRef.current.x + playerRef.current.w-8, playerRef.current.y + playerRef.current.h-8);
        ctx.lineTo(playerRef.current.x + playerRef.current.w/2, playerRef.current.y + playerRef.current.h-4);
        ctx.lineTo(playerRef.current.x + 8, playerRef.current.y + playerRef.current.h-8);
        ctx.fill();

        // Bullets
        for (const b of bulletsRef.current) {
            ctx.fillStyle = '#ffff60';
            ctx.fillRect(b.x, b.y, b.w, b.h);
        }

        // Enemies
        for (const e of enemiesRef.current) {
            ctx.fillStyle = '#e34d4d';
            ctx.fillRect(e.x, e.y, e.w, e.h);
            ctx.fillStyle = '#a12222';
            ctx.fillRect(e.x+6, e.y+5, e.w-12, 8);
        }
    }, []);

    // Game loop
    useEffect(() => {
        let animationId: number;
        const loop = () => {
            updateGame();
            draw();
            animationId = requestAnimationFrame(loop);
        };
        animationId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(animationId);
    }, [updateGame, draw]);

    // Keyboard handlers
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') leftPressed.current = true;
            if (e.key === 'ArrowRight' || e.key === 'd') rightPressed.current = true;
            if (e.key === ' ' || e.key === 'Space') spacePressed.current = true;
            if (e.key === 'r') restart();
            e.preventDefault();
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') leftPressed.current = false;
            if (e.key === 'ArrowRight' || e.key === 'd') rightPressed.current = false;
            if (e.key === ' ' || e.key === 'Space') spacePressed.current = false;
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [restart]);

    // Touch support
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const handleTouchMove = (e: TouchEvent) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            let touchX = (e.touches[0].clientX - rect.left) * scaleX;
            touchX = Math.min(Math.max(touchX, 5), W - playerRef.current.w - 5);
            playerRef.current.x = touchX;
        };
        const handleTouchStart = (e: TouchEvent) => {
            e.preventDefault();
            if (shootCooldown.current === 0) {
                shootBullet();
                shootCooldown.current = BULLET_COOLDOWN_MAX;
            }
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            let touchX = (e.touches[0].clientX - rect.left) * scaleX;
            touchX = Math.min(Math.max(touchX, 5), W - playerRef.current.w - 5);
            playerRef.current.x = touchX;
        };
        canvas.addEventListener('touchmove', handleTouchMove);
        canvas.addEventListener('touchstart', handleTouchStart);
        return () => {
            canvas.removeEventListener('touchmove', handleTouchMove);
            canvas.removeEventListener('touchstart', handleTouchStart);
        };
    }, [shootBullet]);

    // When game ends, notify parent after a short delay (or immediately)
    useEffect(() => {
        if (!gameRunning) {
            const timeout = setTimeout(() => onGameOver(), 500);
            return () => clearTimeout(timeout);
        }
    }, [gameRunning, onGameOver]);

    return (
        <div className={styles.container}>
            <canvas ref={canvasRef} width={W} height={H} className={styles.canvas} />
            {!gameRunning && (
                <div className={styles.gameOverlay}>
                    <div className={styles.gameOverText}>💀 GAME OVER 💀</div>
                    <div className={styles.buttonGroup}>
                        <button onClick={restart} className={styles.restartBtn}>🔄 RESTART</button>
                        <button onClick={onGameOver} className={styles.menuBtn}>🏠 MENU</button>
                    </div>
                </div>
            )}
            <div className={styles.panel}>
                <div className={styles.score}>🔫 SCORE: {score}</div>
                <div className={styles.highScore}>🏆 HIGHSCORE: {highScore}</div>
                <button onClick={restart} className={styles.restartBtn}>🔄 RESTART</button>
            </div>
            <div className={styles.controls}>🎮 [ ← → ] move | [ SPACE ] shoot | avoid red enemies</div>
        </div>
    );
};
