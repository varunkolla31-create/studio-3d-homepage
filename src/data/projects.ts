export type WorkCategory =
  | 'ALL'
  | 'SOCIAL MEDIA'
  | 'THUMBNAILS'
  | 'MUSIC'
  | 'CORPORATE'
  | 'LOGOS';

export interface ProjectItem {
  id: string;
  title: string;
  client: string;
  category: Exclude<WorkCategory, 'ALL'>;
  year: string;
  aspect: 'portrait' | 'landscape' | 'square';
  palette: [string, string, string];
  accentHex: string;
  headline: string;
  subline: string;
  badge: string;
  deliverables: string[];
  description: string;
  styleVariant: 'esports' | 'editorial' | 'neon' | 'brutalist' | 'album' | 'brand';
}

export const CATEGORIES: WorkCategory[] = [
  'ALL',
  'SOCIAL MEDIA',
  'THUMBNAILS',
  'MUSIC',
  'CORPORATE',
  'LOGOS',
];

export const CLIENT_LOGOS = [
  { name: 'KELEOPS', mark: 'K' },
  { name: 'WEBEDIA', mark: 'W' },
  { name: 'KARMINE', mark: 'KC' },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'karmine-life',
    title: 'KARMINE LIFE',
    client: 'Karmine Corp',
    category: 'THUMBNAILS',
    year: '2026',
    aspect: 'landscape',
    palette: ['#0a4bd8', '#ff6a00', '#07142b'],
    accentHex: '#00a2ff',
    headline: 'KARMINE LIFE',
    subline: 'SEASON FINALS DOCUSERIES',
    badge: 'EP. 08',
    deliverables: ['Thumbnail System', 'Key Visual', 'Motion Pack'],
    description:
      'High-impact documentary thumbnail direction blending stadium rim lighting, dual-tone color grading, and bold condensed typography for Karmine Corp.',
    styleVariant: 'esports',
  },
  {
    id: 'zack-nani-adidas',
    title: 'ADIDAS VERSUS',
    client: 'Zack Nani × Adidas',
    category: 'SOCIAL MEDIA',
    year: '2026',
    aspect: 'portrait',
    palette: ['#7dff2b', '#0b0c10', '#183b14'],
    accentHex: '#7dff2b',
    headline: 'VERSUS',
    subline: 'PARIS NIGHT CAMPAIGN',
    badge: 'DROP 01',
    deliverables: ['Social Campaign', 'Poster Series', 'Story Kits'],
    description:
      'Kinetic acid-green poster and social media launch visuals designed for high-velocity engagement across Instagram and X.',
    styleVariant: 'brutalist',
  },
  {
    id: 'formations-tactiques',
    title: 'FORMATIONS TACTIQUES',
    client: 'EA Sports / Webedia',
    category: 'THUMBNAILS',
    year: '2026',
    aspect: 'landscape',
    palette: ['#ff295e', '#f5f5f7', '#1a1118'],
    accentHex: '#ff295e',
    headline: 'FORMATIONS',
    subline: 'TACTICAL BREAKDOWN',
    badge: '4-3-3',
    deliverables: ['YouTube Packaging', 'HUD Graphics', 'Typography'],
    description:
      'Editorial football tactics thumbnail architecture pairing crisp white negative space with magenta tactical vectors.',
    styleVariant: 'editorial',
  },
  {
    id: 'top-8-seoul',
    title: 'TOP 8 SEOUL',
    client: 'Keleops Studio',
    category: 'SOCIAL MEDIA',
    year: '2026',
    aspect: 'portrait',
    palette: ['#7c3aed', '#f2f0ff', '#1e1038'],
    accentHex: '#8b5cf6',
    headline: 'TOP 8',
    subline: 'SEOUL SHOWCASE',
    badge: 'KR / FR',
    deliverables: ['Event Posters', 'Social Teasers', '3D Type'],
    description:
      'Cross-cultural visual identity bridging Paris streetwear typography with Seoul neon grid aesthetics.',
    styleVariant: 'neon',
  },
  {
    id: 'wwdc-recap',
    title: 'RESUME KEYNOTE 2026',
    client: 'Journal du Geek',
    category: 'THUMBNAILS',
    year: '2026',
    aspect: 'landscape',
    palette: ['#00e5ff', '#0c1622', '#ff295e'],
    accentHex: '#00e5ff',
    headline: 'KEYNOTE 26',
    subline: 'FULL TECH RECAP',
    badge: 'LIVE',
    deliverables: ['Thumbnail Design', 'Channel System', 'Color Script'],
    description:
      'Ultra-legible tech coverage thumbnail design engineered for instant mobile recognition and high click-through.',
    styleVariant: 'editorial',
  },
  {
    id: 'sasso-midnight',
    title: 'MIDNIGHT ECHOES',
    client: 'Sasso / Music',
    category: 'MUSIC',
    year: '2026',
    aspect: 'square',
    palette: ['#ff3d00', '#12080a', '#ffd000'],
    accentHex: '#ff5722',
    headline: 'MIDNIGHT',
    subline: 'OFFICIAL SINGLE COVER',
    badge: 'LP 2026',
    deliverables: ['Cover Art', 'Canvas Loop', 'Vinyl Sleeve'],
    description:
      'Thermal-inspired album artwork with distorted halftone grain and chrome display lettering.',
    styleVariant: 'album',
  },
  {
    id: 'amini-ai-brand',
    title: 'AMINI AI IDENTITY',
    client: 'Amini AI',
    category: 'CORPORATE',
    year: '2026',
    aspect: 'landscape',
    palette: ['#00f0b5', '#091414', '#e8fff9'],
    accentHex: '#00f0b5',
    headline: 'AMINI AI',
    subline: 'SYSTEM ARCHITECTURE',
    badge: 'V2.0',
    deliverables: ['Brand Guidelines', 'Deck System', 'Web Visuals'],
    description:
      'Precision geometric corporate identity and investor presentation system built for an AI data platform.',
    styleVariant: 'brand',
  },
  {
    id: '3dmax-roster',
    title: '3DMAX ROSTER',
    client: '3DMax Esports',
    category: 'SOCIAL MEDIA',
    year: '2026',
    aspect: 'portrait',
    palette: ['#ff1744', '#09090c', '#ffffff'],
    accentHex: '#ff1744',
    headline: '3DMAX',
    subline: 'MAJOR LINEUP REVEAL',
    badge: 'CS2',
    deliverables: ['Matchday Kit', 'Roster Posters', 'Broadcast Overlays'],
    description:
      'Aggressive crimson and obsidian matchday graphics built for rapid live tournament deployment.',
    styleVariant: 'esports',
  },
  {
    id: 'hyperswap-logo',
    title: 'HYPERSWAP MARK',
    client: 'HyperSwap',
    category: 'LOGOS',
    year: '2026',
    aspect: 'square',
    palette: ['#2979ff', '#050814', '#00e5ff'],
    accentHex: '#2979ff',
    headline: 'HYPER',
    subline: 'MODULAR MONOGRAM',
    badge: 'ID 09',
    deliverables: ['Logo Suite', 'Icon Grid', 'Motion Mark'],
    description:
      'Kinetic geometric monogram engineered to scale cleanly from 16px favicons to 3D stadium LEDs.',
    styleVariant: 'brand',
  },
  {
    id: 'wrld-mag-issue',
    title: 'WRLD MAG ISSUE 04',
    client: 'WRLD Magazine',
    category: 'SOCIAL MEDIA',
    year: '2026',
    aspect: 'portrait',
    palette: ['#f5d000', '#111111', '#ff295e'],
    accentHex: '#f5d000',
    headline: 'WRLD 04',
    subline: 'CULTURE & DESIGN',
    badge: 'PRINT',
    deliverables: ['Cover Direction', 'Editorial Grid', 'Launch Reels'],
    description:
      'Bold Swiss-influenced magazine cover series featuring kinetic mastheads and layered photographic duotones.',
    styleVariant: 'brutalist',
  },
  {
    id: 'oldpee-tour',
    title: 'SEOUL / PARIS TOUR',
    client: 'Oldpee',
    category: 'MUSIC',
    year: '2026',
    aspect: 'portrait',
    palette: ['#ff295e', '#0c0c12', '#7000ff'],
    accentHex: '#ff295e',
    headline: 'LIVE 26',
    subline: 'WORLD TOUR POSTER',
    badge: 'SOLD OUT',
    deliverables: ['Tour Poster', 'Merch Graphics', 'Stage Visuals'],
    description:
      'High-voltage concert poster visual with chromatic scanlines and ultra-condensed tour date typography.',
    styleVariant: 'album',
  },
  {
    id: 'popcorn-live',
    title: 'POPCORN SPECIAL',
    client: 'Popcorn / Webedia',
    category: 'THUMBNAILS',
    year: '2026',
    aspect: 'landscape',
    palette: ['#ff9100', '#160d05', '#ff295e'],
    accentHex: '#ff9100',
    headline: 'POPCORN',
    subline: 'SPECIAL BROADCAST',
    badge: 'LIVE',
    deliverables: ['Thumbnail Kit', 'Stream Graphics', 'Social Cutdowns'],
    description:
      'Warm studio-lit broadcast thumbnails designed for weekly talk-show momentum and instant host recognition.',
    styleVariant: 'esports',
  },
  {
    id: 'plus82-studio',
    title: '+82 COLLECTIVE',
    client: '+82 Seoul',
    category: 'LOGOS',
    year: '2026',
    aspect: 'square',
    palette: ['#111111', '#f4f4f0', '#ff295e'],
    accentHex: '#ff295e',
    headline: '+82',
    subline: 'CREATIVE LABEL',
    badge: 'SEOUL',
    deliverables: ['Wordmark', 'Packaging', 'Digital Flagship'],
    description:
      'Minimalist numeric identity system inspired by international dialing codes and brutalist signage.',
    styleVariant: 'brand',
  },
  {
    id: 'gotaga-arena',
    title: 'ARENA SHOWDOWN',
    client: 'Gotaga Corp',
    category: 'CORPORATE',
    year: '2026',
    aspect: 'landscape',
    palette: ['#00d2ff', '#071324', '#ff295e'],
    accentHex: '#00d2ff',
    headline: 'ARENA',
    subline: 'PARTNER KEYNOTE',
    badge: '2026',
    deliverables: ['Sponsor Deck', 'Stage Screens', 'Brand Book'],
    description:
      'Executive brand presentation and live arena visual identity unifying broadcast and sponsor storytelling.',
    styleVariant: 'neon',
  },
];
