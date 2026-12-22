import * as THREE from 'three';
import type { ProjectItem } from '../data/projects';

export interface LiveCardTexture {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dataUrl: string;
  renderFrame: (time: number, isHovered: boolean) => void;
}

const textureCache = new Map<string, LiveCardTexture>();

function drawCardFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: ProjectItem,
  time: number,
  isHovered: boolean
): void {
  const [c1, c2, c3] = project.palette;
  const anim = isHovered ? time : 0;

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, c2);
  bgGrad.addColorStop(0.55, c3);
  bgGrad.addColorStop(1, c2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  if (project.styleVariant === 'esports') {
    const gx1 = width * (0.2 + Math.sin(anim * 1.9) * 0.14);
    const gy1 = height * (0.3 + Math.cos(anim * 1.4) * 0.08);
    const glow1 = ctx.createRadialGradient(gx1, gy1, 10, gx1, gy1, width * 0.65);
    glow1.addColorStop(0, c1);
    glow1.addColorStop(1, 'transparent');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const gx2 = width * (0.85 - Math.sin(anim * 1.6) * 0.12);
    const glow2 = ctx.createRadialGradient(gx2, height * 0.72, 10, gx2, height * 0.72, width * 0.55);
    glow2.addColorStop(0, project.accentHex);
    glow2.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    for (let i = 0; i < 3; i++) {
      const cx = width * (0.28 + i * 0.22);
      const cy = height * (0.46 + Math.sin(anim * 2.5 + i) * (isHovered ? 0.018 : 0));
      ctx.beginPath();
      ctx.arc(cx, cy - height * 0.12, width * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.11, height);
      ctx.quadraticCurveTo(cx, cy - height * 0.04, cx + width * 0.11, height);
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = c1;
    ctx.lineWidth = isHovered ? 9 : 6;
    const slashShift = Math.sin(anim * 3.2) * 24;
    ctx.beginPath();
    ctx.moveTo(-40, height * 0.76 + slashShift);
    ctx.lineTo(width + 40, height * 0.54 - slashShift);
    ctx.stroke();
    ctx.restore();
  } else if (project.styleVariant === 'brutalist') {
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, width, height * 0.62);

    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    const step = 48;
    const gridOff = (anim * 28) % step;
    for (let x = -step + gridOff; x < width + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = c2;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(width * 0.62, height * 0.34, width * (0.24 + Math.sin(anim * 3.0) * 0.025), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(width * (0.36 + Math.cos(anim * 2.2) * 0.04), height * 0.42, width * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (project.styleVariant === 'editorial') {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = c1;
    ctx.fillRect(width * 0.05, height * 0.08, width * 0.9, height * 0.52);

    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const r = 42 + ((i * 38 + anim * 32) % 230);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.34, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width * 0.12, height * 0.34);
    ctx.lineTo(width * 0.88, height * 0.34);
    ctx.stroke();
  } else if (project.styleVariant === 'album') {
    for (let i = 10; i >= 1; i--) {
      const pulse = Math.sin(anim * 3.4 - i * 0.5) * 14;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.44, Math.max(8, (width * 0.48 * i) / 10 + pulse), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? c1 : c3;
      ctx.globalAlpha = 0.22 + (10 - i) * 0.06;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    const scanOff = Math.floor(anim * 40) % 6;
    for (let y = scanOff; y < height; y += 6) {
      ctx.fillRect(0, y, width, 2);
    }
  } else if (project.styleVariant === 'neon') {
    const rad = ctx.createRadialGradient(width * 0.5, height * 0.4, 20, width * 0.5, height * 0.4, width * (0.65 + Math.sin(anim * 2.5) * 0.08));
    rad.addColorStop(0, c1);
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(width * 0.5 + i * 24, height * 0.45);
      ctx.lineTo(width * 0.5 + i * 110 + Math.sin(anim * 2.0) * 18, height);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.43);
    ctx.rotate(anim * 0.6);
    ctx.strokeStyle = c1;
    ctx.lineWidth = 14;
    ctx.strokeRect(-width * 0.18, -width * 0.18, width * 0.36, width * 0.36);
    ctx.rotate(Math.PI / 4 - anim * 1.1);
    ctx.strokeStyle = project.accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(-width * 0.13, -width * 0.13, width * 0.26, width * 0.26);
    ctx.restore();
  }

  const scrim = ctx.createLinearGradient(0, height * 0.55, 0, height);
  scrim.addColorStop(0, 'rgba(0,0,0,0)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.84)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, height * 0.55, width, height * 0.45);

  const pad = Math.round(width * 0.055);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `700 ${Math.round(width * 0.024)}px "Chakra Petch", sans-serif`;
  ctx.fillText(isHovered ? `● LIVE REEL // ${project.category}` : `6G STUDIO // ${project.category}`, pad, pad + 18);

  const badgeText = isHovered ? 'PLAYING ▶' : project.badge;
  ctx.font = `700 ${Math.round(width * 0.024)}px "Space Mono", monospace`;
  const bw = ctx.measureText(badgeText).width + 26;
  ctx.fillStyle = project.accentHex;
  ctx.fillRect(width - pad - bw, pad - 4, bw, 32);
  ctx.fillStyle = '#050507';
  ctx.fillText(badgeText, width - pad - bw + 13, pad + 18);

  const titleSize = Math.round(width * (project.aspect === 'landscape' ? 0.088 : 0.115));
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${titleSize}px "Michroma", "Chakra Petch", sans-serif`;
  ctx.fillText(project.headline, pad, height - pad - Math.round(width * 0.06));

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `600 ${Math.round(width * 0.028)}px "Chakra Petch", sans-serif`;
  ctx.fillText(`${project.subline}  —  ${project.client.toUpperCase()}`, pad, height - pad - 4);

  // Subtle glowing frame border when playing live motion reel on hover
  ctx.strokeStyle = isHovered ? project.accentHex : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = isHovered ? 7 : 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);
}

/**
 * Generates crisp editorial artwork that seamlessly upgrades into a live
 * 60 FPS animated motion-reel canvas on hover (and also supports THREE.VideoTexture).
 */
export function getProjectTexture(project: ProjectItem): LiveCardTexture {
  const cached = textureCache.get(project.id);
  if (cached) return cached;

  const width = project.aspect === 'landscape' ? 840 : project.aspect === 'square' ? 680 : 600;
  const height = project.aspect === 'landscape' ? 490 : project.aspect === 'square' ? 680 : 830;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  drawCardFrame(ctx, width, height, project, 0, false);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  const entry: LiveCardTexture = {
    texture,
    canvas,
    ctx,
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    renderFrame: (time: number, isHovered: boolean) => {
      drawCardFrame(ctx, width, height, project, time, isHovered);
      texture.needsUpdate = true;
    },
  };

  textureCache.set(project.id, entry);
  return entry;
}
