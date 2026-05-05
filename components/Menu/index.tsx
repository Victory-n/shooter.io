'use client';

import React from 'react';
import styles from './Menu.module.css';

interface MenuProps {
    onNewGame: () => void;
    onHighScore: () => void;
    onSettings: () => void;
}

export const Menu: React.FC<MenuProps> = ({ onNewGame, onHighScore, onSettings }) => {
    return (
        <div className={styles.menuContainer}>
            <h1 className={styles.title}>🔫 SHOOTER.IO</h1>
            <div className={styles.buttonGroup}>
                <button className={styles.btn} onClick={onNewGame}>
                    🎮 NEW GAME
                </button>
                <button className={styles.btn} onClick={onHighScore}>
                    🏆 HIGHSCORE
                </button>
                <button className={styles.btn} onClick={onSettings}>
                    ⚙️ SETTINGS
                </button>
            </div>
            <div className={styles.footer}>← → move | SPACE shoot</div>
        </div>
    );
};
