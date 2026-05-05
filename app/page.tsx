'use client';

import { useState } from 'react';
import { ShooterGame } from '@/components/ShooterGame';
import { Menu } from '@/components/Menu';
import { HighScoreScreen } from '@/components/HighScoreScreen';

type Screen = 'menu' | 'game' | 'highscore';

export default function Home() {
  const [screen, setScreen] = useState<Screen>('menu');

  const handleNewGame = () => setScreen('game');
  const handleHighScore = () => setScreen('highscore');
  const handleSettings = () => console.log('Settings clicked');
  const handleBackToMenu = () => setScreen('menu');

  return (
      // Remove any default padding/margin by resetting styles
      <div style={{ margin: 0, padding: 0, height: '100vh', width: '100vw' }}>
        {screen === 'menu' && (
            <Menu
                onNewGame={handleNewGame}
                onHighScore={handleHighScore}
                onSettings={handleSettings}
            />
        )}
        {screen === 'game' && (
            <ShooterGame onGameOver={handleBackToMenu} />
        )}
        {screen === 'highscore' && (
            <HighScoreScreen onBack={handleBackToMenu} />
        )}
      </div>
  );
}
