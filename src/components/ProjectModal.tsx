import React, { useEffect } from 'react';
import type { ProjectItem } from '../data/projects';
import { getProjectTexture } from '../utils/posterTextures';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;
  const { dataUrl } = getProjectTexture(project);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-visual">
          <img src={dataUrl} alt={`${project.title} for ${project.client}`} />
        </div>

        <div className="modal-info">
          <div>
            <div className="modal-meta">
              <span className="modal-cat-pill">{project.category}</span>
              <span>{project.year}</span>
            </div>

            <h2 className="modal-title">{project.title}</h2>
            <div className="modal-client">CLIENT // {project.client}</div>
            <p className="modal-desc">{project.description}</p>

            <div className="modal-deliverables">
              {project.deliverables.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <span className="sidebar-label">6G STUDIO ARCHIVE</span>
            <button type="button" className="modal-close-btn" onClick={onClose}>
              CLOSE [ESC]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
