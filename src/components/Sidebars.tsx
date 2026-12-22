import React from 'react';
import { CATEGORIES, CLIENT_LOGOS, type WorkCategory } from '../data/projects';
import { soundEngine } from '../utils/soundEngine';

interface SidebarsProps {
  activeCategory: WorkCategory;
  onSelectCategory: (category: WorkCategory) => void;
}

export const Sidebars: React.FC<SidebarsProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  return (
    <>
      <aside className="brands" aria-label="Selected clients">
        <span className="sidebar-label">MY CLIENTS INCLUDE</span>
        <ul className="brand-logos">
          {CLIENT_LOGOS.map((client) => (
            <li key={client.name}>
              <span className="brand-badge">{client.mark}</span>
              <span>{client.name}</span>
            </li>
          ))}
        </ul>
      </aside>

      <nav className="filters" aria-label="Filter works">
        <span className="sidebar-label">FEATURED WORK</span>
        <ul className="filter-list">
          {CATEGORIES.map((category) => (
            <li key={category}>
              <button
                type="button"
                className={`filter-btn${activeCategory === category ? ' active' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick(580);
                  onSelectCategory(category);
                }}
              >
                {category === 'ALL' ? 'ALL WORKS' : category}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
};
