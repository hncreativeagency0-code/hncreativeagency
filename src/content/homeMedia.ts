/**
 * HOME PAGE PICTURES & PEOPLE — the one file to edit for the home page.
 *
 * HOW TO ADD A PICTURE
 *   1. Save your image in   public/media/home/   with the file name shown below
 *      (the empty box on the page also shows its file name and best size).
 *   2. That's it — rebuild/deploy and the picture replaces the empty box.
 *   You can also change a file name here, or use a full https:// link.
 *
 * Tip: run `npm run images:optimize` to make a fast .webp copy of every picture.
 */

export const HOME_MEDIA_DIR = '/media/home/';

/* ---------- 1. Hero: "Pay with" logos (transparent PNG/SVG, white or light, ~160 × 48) ---------- */
export const PAY_LOGOS = [
  { name: 'JazzCash', file: 'pay-jazzcash.png' },
  { name: 'Easypaisa', file: 'pay-easypaisa.png' },
  { name: 'Raast', file: 'pay-raast.png' },
  { name: 'Bank transfer', file: 'pay-bank.png' },
];

/* ---------- 2. The three dark cards under the hero ---------- */
export interface Talent { name: string; role: string; file: string; to?: string; rating?: string }
export interface TalentGroup { id: string; title: string; chips: string[]; people: Talent[] }

/** Photos: portrait, about 600 × 800. Leave `name` empty to show only the role. Add `rating` only from real reviews. */
export const TALENT_GROUPS: TalentGroup[] = [
  {
    id: 'build', title: 'Build your website',
    chips: ['Shopify Stores', 'Landing Pages', 'WhatsApp Chatbots', 'Website Fixes'],
    people: [
      { name: '', role: 'Shopify Developer', file: 'talent-build-1.jpg' },
      { name: '', role: 'Web Developer', file: 'talent-build-2.jpg' },
      { name: '', role: 'Chatbot Expert', file: 'talent-build-3.jpg' },
    ],
  },
  {
    id: 'visuals', title: 'Create your visuals',
    chips: ['Graphics & Design', 'Logo Design', 'Reels & Shorts', 'Video Editing'],
    people: [
      { name: '', role: 'Graphic Designer', file: 'talent-visuals-1.jpg' },
      { name: '', role: 'Logo & Brand Designer', file: 'talent-visuals-2.jpg' },
      { name: '', role: 'Video Editor', file: 'talent-visuals-3.jpg' },
    ],
  },
  {
    id: 'grow', title: 'Grow your business',
    chips: ['Meta Ads', 'Social Media Management', 'SEO', 'Urdu & English Copywriting'],
    people: [
      { name: '', role: 'Meta Ads Specialist', file: 'talent-grow-1.jpg' },
      { name: '', role: 'Social Media Manager', file: 'talent-grow-2.jpg' },
      { name: '', role: 'Copywriter', file: 'talent-grow-3.jpg' },
    ],
  },
];

/* ---------- 3. Category tabs: pictures are in public/media/categories/<tab>/
       Card names and files are listed in src/components/homeBanners.tsx ---------- */

/* ---------- 4. Freelancer stories (photo ~720 × 960, or an .mp4 video). Leave `name` empty to show the role. ---------- */
export interface Story { name: string; role: string; text: string; file: string; video?: string; to?: string }
export const STORIES: Story[] = [
  { name: '', role: 'Logo & Brand Designer', text: 'Builds complete brand identities for small businesses — logo, colour palette and social media kit.', file: 'story-1.jpg' },
  { name: '', role: 'Social Media Manager', text: 'Plans, designs and schedules content that keeps your brand active, consistent and professional.', file: 'story-2.jpg' },
  { name: '', role: 'Meta Ads Specialist', text: 'Sets up, tests and optimises Facebook and Instagram campaigns, with clear reporting on results.', file: 'story-3.jpg' },
];
