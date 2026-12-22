import React from 'react';

interface FooterBarProps {
  zeroGravity: boolean;
  hasScrolled: boolean;
  onToggleZeroGravity: () => void;
}

export const FooterBar: React.FC<FooterBarProps> = ({
  zeroGravity,
  hasScrolled,
  onToggleZeroGravity,
}) => {
  return (
    <footer className="foot">
      <div className="foot-copy">2026 © 6GSTUDIO</div>

      <div className={`scroll-hint${hasScrolled ? ' dimmed' : ''}`}>
        <span className="scroll-wheel-icon" aria-hidden="true" />
        <span>{zeroGravity ? 'ZERO GRAVITY ACTIVE — MOVE CURSOR' : 'SCROLL TO DISCOVER'}</span>
      </div>

      <div className="theme-switch-wrap">
        <span className="theme-label">ZERO GRAVITY</span>
        <button
          type="button"
          className="theme-switch"
          role="switch"
          aria-checked={zeroGravity}
          aria-label="Zero gravity"
          onClick={onToggleZeroGravity}
        >
          <span className="theme-switch-knob" />
        </button>
      </div>
    </footer>
  );
};
