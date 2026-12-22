import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ProjectItem, WorkCategory } from './data/projects';
import { StudioScene } from './three/StudioScene';
import { TopNav } from './components/TopNav';
import { Sidebars } from './components/Sidebars';
import { FooterBar } from './components/FooterBar';
import { ProjectModal } from './components/ProjectModal';
import { PixelCoinGame } from './components/PixelCoinGame';
import { soundEngine } from './utils/soundEngine';

export const App: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<StudioScene | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);

  const [zeroGravity, setZeroGravity] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [activeCategory, setActiveCategory] = useState<WorkCategory>('ALL');
  const [hoveredProject, setHoveredProject] = useState<ProjectItem | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [coinGameOpen, setCoinGameOpen] = useState(false);

  useEffect(() => {
    if (!stageRef.current) return;

    const scene = new StudioScene(stageRef.current, {
      onHoverProject: (project, clientX, clientY) => {
        setHoveredProject((prev) => {
          if (project && prev?.id !== project.id) {
            soundEngine.playHover();
          }
          return project;
        });

        if (pillRef.current && project) {
          pillRef.current.style.transform = `translate3d(${clientX + 18}px, ${clientY - 14}px, 0) scale(1)`;
        }
      },
      onSelectProject: (project) => {
        soundEngine.playClick(760);
        setSelectedProject(project);
      },
      onScrollChange: (scrolled) => {
        setHasScrolled(scrolled);
      },
    });

    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('zero-gravity', zeroGravity);
    sceneRef.current?.setZeroGravity(zeroGravity);
  }, [zeroGravity]);

  useEffect(() => {
    sceneRef.current?.setCategory(activeCategory);
  }, [activeCategory]);

  const handleToggleZeroGravity = useCallback(() => {
    setZeroGravity((prev) => {
      const next = !prev;
      soundEngine.playGravityShift(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    const enabled = soundEngine.toggle();
    setSoundOn(enabled);
  }, []);

  const handleNavClick = useCallback((section: string) => {
    if (section === 'WORKS') {
      setActiveCategory('ALL');
    } else if (section === 'CLIENTS') {
      setActiveCategory('CORPORATE');
    }
  }, []);

  return (
    <>
      <div className="zg-grid-overlay" aria-hidden="true" />

      <div
        ref={stageRef}
        className={`webgl-stage${hoveredProject ? ' hovering-card' : ''}`}
        aria-label="Interactive 3D Portfolio Stage"
      />

      <div className="hud-layer">
        <TopNav
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onOpenCoinGame={() => setCoinGameOpen(true)}
          onNavClick={handleNavClick}
        />

        <Sidebars
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />

        <FooterBar
          zeroGravity={zeroGravity}
          hasScrolled={hasScrolled}
          onToggleZeroGravity={handleToggleZeroGravity}
        />
      </div>

      <div
        ref={pillRef}
        className={`card-cursor-pill${hoveredProject ? ' visible' : ''}`}
        aria-hidden="true"
      >
        <span className="card-cursor-tag">VIEW WORK ↗</span>
        <span className="card-cursor-title">{hoveredProject?.title ?? ''}</span>
      </div>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <PixelCoinGame
        open={coinGameOpen}
        onClose={() => setCoinGameOpen(false)}
      />
    </>
  );
};

export default App;
