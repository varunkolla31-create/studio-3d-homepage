import React, { useEffect, useState } from 'react';
import { soundEngine } from '../utils/soundEngine';

interface TopNavProps {
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenCoinGame: () => void;
  onNavClick: (section: string) => void;
}

function formatTime(timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());
}

export const TopNav: React.FC<TopNavProps> = ({
  soundOn,
  onToggleSound,
  onOpenCoinGame,
  onNavClick,
}) => {
  const [parisTime, setParisTime] = useState(() => formatTime('Europe/Paris'));
  const [seoulTime, setSeoulTime] = useState(() => formatTime('Asia/Seoul'));

  useEffect(() => {
    const id = window.setInterval(() => {
      setParisTime(formatTime('Europe/Paris'));
      setSeoulTime(formatTime('Asia/Seoul'));
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="nav">
      <div className="nav-left">
        <div className="brand-mark-wrap">
          <button
            type="button"
            className="brand-logo"
            aria-label="6G Studio Home"
            onClick={() => {
              soundEngine.playClick(720);
              onNavClick('WORKS');
            }}
          >
            <svg
              className="brand-svg"
              viewBox="0 0 88 26"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path d="M16 2C7.2 2 1 6.8 1 13.5C1 20.1 6.8 24 15.8 24H31.5C37.8 24 41.5 20.6 41.5 15.6C41.5 11.1 37.8 8.6 31.8 8.6H15.2C12.8 8.6 11.4 9.5 11.4 11.1C11.4 12.6 12.8 13.4 15.2 13.4H29.4C31.2 13.4 32.1 14.1 32.1 15.5C32.1 17 31 17.8 28.8 17.8H16.2C12.4 17.8 10.2 16 10.2 13.2C10.2 9.9 12.8 8.1 17.2 8.1H39.8L42.2 2H16Z" />
              <path d="M62.5 2C51.4 2 45 6.8 45 13.2C45 19.8 51.2 24 62.2 24H78.5C84.2 24 87 21.1 87 16.2V11.2H65.5V16.4H77.4V17.4C77.4 18.2 76.6 18.7 74.8 18.7H62.8C57.5 18.7 54.4 16.8 54.4 13.2C54.4 9.6 57.5 7.6 62.8 7.6H84.6L87 2H62.5Z" />
            </svg>
          </button>

          <button
            type="button"
            className="reg-coin-btn"
            title="Secret coin — click to play!"
            aria-label="Open hidden pixel game"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick(920);
              onOpenCoinGame();
            }}
          >
            ®
          </button>
        </div>

        <div className="clocks" aria-label="Studio local times">
          <div className="clock-item">
            <span className="clock-dot" />
            <span className="clock-city">PARIS (FR)</span>
            <span>{parisTime}</span>
          </div>
          <div className="clock-item">
            <span className="clock-city">SEOUL (SK)</span>
            <span>{seoulTime}</span>
          </div>
        </div>
      </div>

      <div className="nav-right">
        <nav aria-label="Primary navigation">
          <ul className="nav-links">
            {['WORKS', 'ABOUT', 'CLIENTS', 'CONTACT'].map((item, idx) => (
              <li key={item}>
                <button
                  type="button"
                  className={`nav-link${idx === 0 ? ' active' : ''}`}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick(620);
                    onNavClick(item);
                  }}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className={`sound-btn${soundOn ? ' on' : ''}`}
          aria-pressed={soundOn}
          onClick={onToggleSound}
        >
          <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
          <span className="sound-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>
    </header>
  );
};
