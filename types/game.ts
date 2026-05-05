// types/game.ts
export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
    active: boolean;
}

export interface Enemy extends Rect {
    speedY: number;
}

export interface Bullet extends Rect {}

export interface Player extends Rect {}

export interface GameState {
    player: Player;
    bullets: Bullet[];
    enemies: Enemy[];
    gameRunning: boolean;
    score: number;
    highScore: number;
}
