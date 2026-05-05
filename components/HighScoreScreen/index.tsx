'use client';

import React, { useEffect, useState } from 'react';
import styles from './HighScore.module.css';

interface HighScoreScreenProps {
    onBack: () => void;
}

export const HighScoreScreen: React.FC<HighScoreScreenProps> = ({ onBack }) => {
    const [highScore, setHighScore] = useState<number>(0);

    useEffect(() => {
        const stored = localStorage.getItem('shooterHighScore');
        setHighScore(stored ? parseInt(stored, 10) : 0);
    }, []);

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>🏆 HIGH SCORE</h1>
            <div className={styles.scoreDisplay}>{highScore}</div>
            <button className={styles.backBtn} onClick={onBack}>
                🔙 BACK TO MENU
            </button>
        </div>
    );
};
