import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/soundEngine';

interface PixelCoinGameProps {
  open: boolean;
  onClose: () => void;
}

export const PixelCoinGame: React.FC<PixelCoinGameProps> = ({ open, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;

    let playerX = 160;
    let targetX = 160;
    let points = 0;
    const coins: Array<{ x: number; y: number }> = [];
    const blocks: Array<{ x: number; y: number; w: number }> = [];
    let tick = 0;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' || e.key === 'a') targetX = Math.max(20, targetX - 28);
      if (e.key === 'ArrowRight' || e.key === 'd') targetX = Math.min(300, targetX + 28);
    };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const rel = ((e.clientX - rect.left) / rect.width) * 320;
      targetX = Math.max(18, Math.min(302, rel));
    };

    window.addEventListener('keydown', onKey);
    canvas.addEventListener('mousemove', onMove);

    const loop = () => {
      tick++;
      playerX += (targetX - playerX) * 0.18;

      if (tick % 36 === 0) {
        coins.push({ x: 24 + Math.random() * 272, y: 230 });
      }
      if (tick % 58 === 0) {
        blocks.push({ x: 16 + Math.random() * 240, y: 230, w: 36 + Math.random() * 34 });
      }

      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, 320, 220);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 8; i++) {
        const lx = (i * 43 + 17) % 320;
        const ly = 220 - ((tick * 4 + i * 31) % 220);
        ctx.fillRect(lx, ly, 2, 12);
      }

      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.y -= 2.4;
        ctx.fillStyle = '#00f0b5';
        ctx.fillRect(c.x - 4, c.y - 4, 8, 8);
        if (Math.hypot(c.x - playerX, c.y - 62) < 14) {
          points += 10;
          setScore(points);
          soundEngine.playClick(880);
          coins.splice(i, 1);
        } else if (c.y < -10) {
          coins.splice(i, 1);
        }
      }

      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        b.y -= 2.8;
        ctx.fillStyle = '#ff295e';
        ctx.fillRect(b.x, b.y, b.w, 8);
        if (b.y < 72 && b.y > 52 && playerX + 7 > b.x && playerX - 7 < b.x + b.w) {
          points = Math.max(0, points - 10);
          setScore(points);
          soundEngine.playClick(220);
          blocks.splice(i, 1);
        } else if (b.y < -12) {
          blocks.splice(i, 1);
        }
      }

      const px = Math.round(playerX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 6, 52, 12, 14);
      ctx.fillStyle = '#e2baa0';
      ctx.fillRect(px - 4, 45, 8, 7);
      ctx.fillStyle = '#111111';
      ctx.fillRect(px - 6, 42, 12, 3);
      ctx.fillStyle = '#ff295e';
      ctx.fillRect(px - 7, 66, 5, 4);
      ctx.fillRect(px + 2, 66, 5, 4);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('mousemove', onMove);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="pixel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pixel-header">
          <span>6G® FREE-FALL PIXEL</span>
          <span>SCORE: {score}</span>
          <button type="button" onClick={onClose} style={{ color: '#ff295e', fontWeight: 700 }}>
            ✕
          </button>
        </div>
        <canvas ref={canvasRef} width={320} height={220} className="pixel-canvas" />
        <div className="pixel-hint">MOVE MOUSE OR ← → TO GRAB CYAN COINS &amp; DODGE PINK BARS</div>
      </div>
    </div>
  );
};
