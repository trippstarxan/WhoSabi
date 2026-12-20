/**
 * Provider data shown in the WhoSabi Figma prototype.
 * Every person, photo, rate and review count below is taken from the design so
 * the build matches the screens exactly. Replace with API data when the
 * marketplace backend is connected.
 */

export type Category = 'artisan' | 'digital';

export interface Service {
  title: string;
  description: string;
  rate: string;
}

export interface Provider {
  id: string;
  name: string;
  trade: string;
  location: string;
  rating: number;
  reviews: number;
  rate: string;
  rateLabel: string;
  avatar: string;
  cover?: string;
  category: Category;
  pillLabel: string;
  about?: string;
  specialties?: string[];
  portfolio?: string[];
  services?: Service[];
  keywords: string[];
  /** Only set when the platform knows it. Filters that depend on these stay hidden until it does. */
  verified?: boolean;
  availability?: 'today' | 'tomorrow' | 'week';
}

export const PROVIDERS: Provider[] = [
  {
    id: 'damilola-oniru',
    name: 'Damilola Oniru',
    trade: 'Painter & Decorator',
    location: 'Lekki, Lagos, Nigeria.',
    rating: 4.9,
    reviews: 32,
    rate: '₦30,000',
    rateLabel: 'Starting rate: ₦30,000',
    avatar: '/assets/av-damilola.webp',
    category: 'artisan',
    pillLabel: 'Artisan',
    keywords: ['paint', 'painter', 'decorator', 'wall', 'room', 'renovate'],
  },
  {
    id: 'amaka-okafor',
    name: 'Amaka Okafor',
    trade: 'Website Developer',
    location: 'Magodo, Lagos, Nigeria.',
    rating: 4.8,
    reviews: 40,
    rate: '₦200,000',
    rateLabel: 'Starting rate: ₦200,000',
    avatar: '/assets/av-amaka.webp',
    category: 'digital',
    pillLabel: 'Digital freelancer',
    keywords: ['website', 'developer', 'web', 'site', 'react', 'code', 'software', 'app'],
  },
  {
    id: 'precious-sani',
    name: 'Precious Sani',
    trade: 'UI/ UX Designer',
    location: 'Asokoro, Abuja, Nigeria.',
    rating: 5.0,
    reviews: 65,
    rate: '₦200,000',
    rateLabel: 'Projects from: ₦200,000',
    avatar: '/assets/feat-precious.webp',
    cover: '/assets/feat-precious.webp',
    category: 'digital',
    pillLabel: 'Digital freelancer',
    keywords: ['ui', 'ux', 'product design', 'figma', 'interface', 'designer'],
  },
  {
    id: 'ibukun-israel',
    name: 'Ibukun Israel',
    trade: 'Interior designer',
    location: 'Lekki, Lagos, Nigeria.',
    rating: 4.7,
    reviews: 20,
    rate: '₦500,000',
    rateLabel: 'Starting rate: ₦500,000',
    avatar: '/assets/av-ibukun.webp',
    category: 'artisan',
    pillLabel: 'Artisan',
    about:
      'With 5+ years of experience, I transform homes across Lekki and its environs through modern makeovers, 3D space planning and custom furniture sourcing. Every design is tailored just for you.',
    specialties: ['Modern minimalist', 'Lighting design', 'AutoCAD'],
    portfolio: ['/assets/proj-1.webp', '/assets/proj-2.webp', '/assets/proj-3.webp'],
    services: [
      {
        title: 'Interior Design & Makeovers',
        description:
          'Complete room transformations with space planning, color palettes, furniture arrangement and decor styling.',
        rate: 'Starting rate: ₦500,000',
      },
    ],
    keywords: ['interior', 'redesign', 'living room', '3d', 'space', 'furniture', 'design'],
  },
  {
    id: 'signature-spaces',
    name: 'Signature Spaces by Pepe',
    trade: '3D Interior Design company',
    location: 'Lekki, Lagos, Nigeria.',
    rating: 5.0,
    reviews: 89,
    rate: '₦250,000',
    rateLabel: 'Starting rate: ₦250,000',
    avatar: '/assets/av-signature.webp',
    category: 'artisan',
    pillLabel: 'Artisan',
    keywords: ['interior', '3d', 'render', 'visualisation', 'company', 'space'],
  },
];

export const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);

/** Deterministic keyword match — the demo's "AI discovery" without a model call. */
export function matchProviders(query: string): Provider[] {
  const q = query.toLowerCase();
  const scored = PROVIDERS.map((p) => {
    let score = 0;
    for (const k of p.keywords) if (q.includes(k)) score += k.length;
    if (q.includes(p.trade.toLowerCase())) score += 4;
    return { p, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));
  return scored.map((s) => s.p);
}

export const CATEGORIES = [
  {
    id: 'artisans',
    label: 'Artisans',
    image: '/assets/cat-artisans.webp',
    note: null as string | null,
    query: 'Find me a trusted artisan near me',
  },
  {
    id: 'freelancers',
    label: 'Digital freelancers',
    image: '/assets/cat-freelancers.webp',
    note: null as string | null,
    query: 'I need a digital freelancer for my project',
  },
  {
    id: 'career',
    label: 'Career pros',
    image: '/assets/cat-career.webp',
    note: 'Coming soon',
    query: '',
  },
];
