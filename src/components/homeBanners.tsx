import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ArrowUpRight, ArrowRight, ChevronRight, ChevronDown, TrendingUp, Check, Play, FileText, Briefcase, CalendarDays, MessageCircle,
} from 'lucide-react';
import { ImageSlot, mediaUrl } from '@/components/ImageSlot';
import { useLang } from '@/context/LangContext';
import { track } from '@/lib/analytics';
import { useSiteContact } from '@/lib/site';
import { FAQS } from '@/content/faqs';
import { PAY_LOGOS, TALENT_GROUPS, STORIES, type Talent } from '@/content/homeMedia';
import { cn, money } from '@/lib/utils';

const go = (nav: ReturnType<typeof useNavigate>, value: string) => {
  const v = value.trim();
  if (v) track('search', { search_term: v });
  nav(`/explore${v ? `?q=${encodeURIComponent(v)}` : ''}`);
};

/* ------------------------------------------------------------------ *
 *  1. HERO — video background, headline, glass search, "Pay with"     *
 * ------------------------------------------------------------------ */

const QUICK = ['Logo and brand identity design', 'Shopify store with cash on delivery', 'Reels and short-form video editing'];
const TRENDING = ['Meta Ads campaign management', 'Landing page design and development', 'Urdu voice-over for commercials'];

function PayLogo({ name, file }: { name: string; file: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <span className="font-heading text-[15px] font-semibold tracking-tight text-white/80">{name}</span>;
  return <img src={mediaUrl(file)} alt={name} className="h-6 w-auto max-w-[110px] object-contain opacity-85" onError={() => setMissing(true)} />;
}

export function HomeHero() {
  const nav = useNavigate();
  const { t, isUr } = useLang();
  const [term, setTerm] = useState('');
  const [tab, setTab] = useState<'quick' | 'trending'>('quick');
  const videoRef = useRef<HTMLVideoElement>(null);

  // Muted + looping + inline: allowed to autoplay everywhere. Retry on first touch/scroll in case a browser still blocks it.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true; v.defaultMuted = true;
    const start = () => { v.play().catch(() => null); };
    start();
    const evs = ['pointerdown', 'touchstart', 'scroll', 'keydown'] as const;
    const once = () => { start(); evs.forEach((e) => window.removeEventListener(e, once)); };
    evs.forEach((e) => window.addEventListener(e, once, { passive: true }));
    document.addEventListener('visibilitychange', start);
    return () => { evs.forEach((e) => window.removeEventListener(e, once)); document.removeEventListener('visibilitychange', start); };
  }, []);

  const list = tab === 'quick' ? QUICK : TRENDING;

  return (
    <section className="relative isolate overflow-hidden bg-[#0b1020] text-white">
      <div className="absolute inset-0 -z-10">
        <video ref={videoRef} className="h-full w-full scale-110 object-cover" autoPlay muted loop playsInline preload="auto" poster="/media/hero-poster.jpg" aria-hidden="true" tabIndex={-1}>
          <source src="/media/hero-bg.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
        <h1 className={cn('mx-auto max-w-4xl text-balance text-center', isUr
          ? 'font-urdu text-3xl font-bold leading-[2.1] sm:text-4xl lg:text-[44px]'
          : 'font-heading text-4xl font-medium leading-tight sm:text-5xl lg:text-[52px]')} dir={isUr ? 'rtl' : undefined}>
          {t('hero.title1')} {t('hero.title2')}
        </h1>
        <p className={cn('mx-auto mt-4 max-w-2xl text-center text-white/75', isUr ? 'font-urdu text-sm leading-[2.2] sm:text-base' : 'text-base sm:text-lg')} dir={isUr ? 'rtl' : undefined}>{t('hero.sub')}</p>

        <div className="mx-auto mt-9 max-w-3xl rounded-3xl border border-white/15 bg-white/[0.08] p-3 shadow-2xl backdrop-blur-xl sm:p-4">
          <form onSubmit={(e) => { e.preventDefault(); go(nav, term); }} className="flex items-center gap-2 rounded-full bg-white/90 p-1.5 pl-5 text-navy" dir="ltr">
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t('hero.search')} aria-label="Search services"
              className={cn('h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-500', isUr && 'font-urdu')} />
            <button aria-label={t('hero.searchBtn')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-white transition hover:bg-brand">
              <Search className="h-5 w-5" />
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-8 border-b border-white/10 text-sm font-medium" role="tablist">
            {([['quick', 'Quick search', Search], ['trending', 'Popular searches', TrendingUp]] as const).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={cn('-mb-px flex items-center gap-2 border-b-2 pb-3 transition', tab === id ? 'border-white text-white' : 'border-transparent text-white/60 hover:text-white')}>
                <Icon className="h-4 w-4" />{label}
              </button>
            ))}
          </div>
          <ul className="divide-y divide-white/10 text-left" dir="ltr">
            {list.map((x) => (
              <li key={x}>
                <button onClick={() => go(nav, x)} className="flex w-full items-center justify-between gap-3 px-3 py-3.5 text-sm text-white/90 transition hover:bg-white/5 hover:text-white">
                  <span>{x}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-white/60" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* like Fiverr's "Trusted by" row — your payment partners (logo files in homeMedia.ts) */}
        <div className="mx-auto mt-9 flex max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-3" dir="ltr">
          <span className="text-sm font-semibold text-white/70">Pay with:</span>
          {PAY_LOGOS.map((p) => <PayLogo key={p.name} {...p} />)}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  2. THREE DARK CARDS — Build / Create / Grow (one opens at a time)  *
 * ------------------------------------------------------------------ */

function TalentCard({ p }: { p: Talent }) {
  return (
    <Link to={p.to || `/explore?q=${encodeURIComponent(p.role)}`} className="group relative block aspect-[3/4] overflow-hidden rounded-xl bg-white/5">
      <div className="absolute inset-0 transition duration-500 group-hover:scale-105"><ImageSlot file={p.file} alt={p.name || p.role} size="600 × 800" tone="dark" className="rounded-xl" /></div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10">
        <p className="flex items-center gap-1 text-sm font-semibold leading-tight">{p.name || p.role}<ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" /></p>
        <p className="text-xs text-white/75">{p.name ? p.role : 'Freelancer on HN Creative'}{p.rating && <> · ★ {p.rating}</>}</p>
      </div>
    </Link>
  );
}

export function TalentCards() {
  const [open, setOpen] = useState(TALENT_GROUPS[1]?.id ?? TALENT_GROUPS[0].id);
  const [chip, setChip] = useState<Record<string, string>>(() => Object.fromEntries(TALENT_GROUPS.map((g) => [g.id, g.chips[0]])));

  return (
    <section className="bg-gradient-to-b from-[#1a0d06] to-[#0f0805] pb-14 pt-2 text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:h-[470px] lg:flex-row">
        {TALENT_GROUPS.map((g) => {
          const active = g.id === open;
          const pick = chip[g.id];
          return (
            <div key={g.id} onMouseEnter={() => setOpen(g.id)}
              className={cn('relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-5 transition-all duration-500 sm:p-6',
                active ? 'lg:flex-[3.2]' : 'lg:flex-1')}>
              <h2 className="font-heading text-2xl font-medium leading-tight">{g.title}</h2>
              {!active && (
                <button onClick={() => setOpen(g.id)} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white">Show talent<ArrowRight className="h-4 w-4" /></button>
              )}
              {active && (
                <div className="animate-fadein">
                  <div className="mt-4 flex flex-wrap gap-2">
                    {g.chips.map((c) => (
                      <button key={c} onClick={() => setChip((s) => ({ ...s, [g.id]: c }))}
                        className={cn('rounded-full border px-3 py-1 text-xs font-medium transition', c === pick ? 'border-white bg-white text-navy' : 'border-white/40 text-white hover:border-white')}>{c}</button>
                    ))}
                  </div>
                  <div className="-mx-1 mt-5 flex snap-x gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">{g.people.map((p) => <div key={p.file} className="w-[58%] shrink-0 snap-start sm:w-auto"><TalentCard p={p} /></div>)}</div>
                  <Link to={`/explore?q=${encodeURIComponent(pick)}`} className="mt-5 flex items-center justify-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white">Show more talent<ArrowRight className="h-4 w-4" /></Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  3. CATEGORY TABS + picture cards (masonry)                          *
 * ------------------------------------------------------------------ */

interface CatCard { name: string; file: string; height: number; from?: number }
interface Tab { id: string; label: string; to: string; cards: CatCard[] }

/** Pictures live in public/media/categories/<tab>/<file>.webp (all 1236 px wide). */
const C = (name: string, file: string, height: number, from?: number): CatCard => ({ name, file, height, from });

const TABS: Tab[] = [
  { id: 'design', label: 'Graphics & Design', to: '/explore?category=graphic-design', cards: [
    C('Image Editing', 'image-editing', 1520),
    C('Architecture & Building Design', 'architecture-building-design', 836),
    C('Thumbnails Design', 'thumbnails-design', 1052),
    C('Vector Tracing', 'vector-tracing', 836),
    C('3D Modeling & Rendering', '3d-modeling-rendering', 1052),
    C('Business Cards & Stationery', 'business-cards-stationery', 1520),
    C('Logo Design', 'logo-design', 1052, 3000),
    C('Brand Style Guides', 'brand-style-guides', 1520),
    C('Website Design', 'website-design', 836),
    C('Book Cover Design', 'book-cover-design', 1520),
    C('UX Design', 'ux-design', 836),
    C('Illustration', 'illustration', 1052),
  ] },
  { id: 'tech', label: 'Programming & Tech', to: '/explore?category=website-design-development', cards: [
    C('Desktop Applications', 'desktop-applications', 1520),
    C('Game Development', 'game-development', 836),
    C('AI Websites & Software', 'ai-websites-software', 1052),
    C('Electronics Engineering', 'electronics-engineering', 836),
    C('Shopify Development', 'shopify-development', 1052),
    C('Cross Platform Development', 'cross-platform-development', 1520),
    C('iOS App Development', 'ios-app-development', 1052),
    C('Ecommerce Development', 'ecommerce-development', 1520),
    C('Support & IT', 'support-it', 836),
    C('WordPress Development', 'wordpress-development', 1520),
    C('Website Maintenance', 'website-maintenance', 836),
    C('Automations & Agents', 'automations-agents', 1052),
  ] },
  { id: 'marketing', label: 'Digital Marketing', to: '/explore?category=digital-marketing', cards: [
    C('Book & eBook Marketing', 'book-ebook-marketing', 1520),
    C('Guest Posting', 'guest-posting', 836),
    C('Social Media Marketing', 'social-media-marketing', 1052),
    C('Video Marketing', 'video-marketing', 836),
    C('E-commerce Marketing', 'e-commerce-marketing', 1052),
    C('Google My Business', 'google-my-business', 1520),
    C('Generative Engine Optimization', 'generative-engine-optimization', 1052),
    C('TikTok Shop', 'tiktok-shop', 1520),
    C('Search Engine Marketing', 'search-engine-marketing', 836),
    C('Facebook Ads Campaign', 'facebook-ads-campaign', 1520),
    C('Search Engine Optimization', 'search-engine-optimization', 836),
    C('Email Marketing', 'email-marketing', 1052),
  ] },
  { id: 'writing', label: 'Writing & Translation', to: '/explore?q=writing', cards: [
    C('Translation', 'translation', 1520),
    C('Website Content', 'website-content', 836),
    C('Book Editing', 'book-editing', 1052),
    C('Proofreading & Editing', 'proofreading-editing', 836),
    C('LinkedIn Profiles', 'linkedin-profiles', 1052),
    C('Research Summaries', 'research-summaries', 1520),
    C('Resume Writing', 'resume-writing', 1052),
    C('Ghostwriting', 'ghostwriting', 1520),
    C('Beta Reading', 'beta-reading', 836),
    C('Technical Writing', 'technical-writing', 1520),
    C('Scriptwriting', 'scriptwriting', 836),
    C('Articles & Blog Posts', 'articles-blog-posts', 1052),
  ] },
  { id: 'video', label: 'Video & Animation', to: '/explore?category=video-editing', cards: [
    C('UGC Videos', 'ugc-videos', 1520),
    C('AI Video', 'ai-video', 836),
    C('Character Animation', 'character-animation', 1052),
    C('3D Product Animation', '3d-product-animation', 836),
    C('Music Videos', 'music-videos', 1052),
    C('Spokespersons Videos', 'spokespersons-videos', 1520),
    C('Video Editing', 'video-editing', 1052),
    C('Video Ads & Commercials', 'video-ads-commercials', 1520),
    C('Social Media Videos', 'social-media-videos', 836),
    C('Animated Explainers', 'animated-explainers', 1520),
    C('YouTube Video Editing', 'youtube-video-editing', 836),
    C('Visual Effects', 'visual-effects', 1052),
  ] },
  { id: 'ai', label: 'AI Services', to: '/explore?category=ai-video-creation', cards: [
    C('Generative Engine Optimization', 'generative-engine-optimization', 1520),
    C('AI UGC Videos', 'ai-ugc-videos', 836),
    C('AI Video', 'ai-video', 1052),
    C('AI Mobile Apps', 'ai-mobile-apps', 836),
    C('AI Content Editing', 'ai-content-editing', 1052),
    C('Machine Learning', 'machine-learning', 1520),
    C('Vibe Coding Development', 'vibe-coding-development', 1052),
    C('AI Websites & Software', 'ai-websites-software', 1520),
    C('AI Art', 'ai-art', 836),
    C('Data Labeling & Annotation', 'data-labeling-annotation', 1520),
    C('Automations & Agents', 'automations-agents', 836),
    C('AI Video Art', 'ai-video-art', 1052),
  ] },
  { id: 'audio', label: 'Music & Audio', to: '/explore?q=voice', cards: [
    C('Mixing & Mastering', 'mixing-mastering', 1520),
    C('Male Voice Over', 'male-voice-over', 836),
    C('Songwriting', 'songwriting', 1052),
    C('Sound Design', 'sound-design', 836),
    C('Audiobook Production', 'audiobook-production', 1052),
    C('Female Voice Over', 'female-voice-over', 1520),
    C('Session Musicians', 'session-musicians', 1052),
    C('Music Producers', 'music-producers', 1520),
    C('Voice Over', 'voice-over', 836),
    C('Singers & Vocalists', 'singers-vocalists', 1520),
    C('Podcast Production', 'podcast-production', 836),
    C('Composer', 'composer', 1052),
  ] },
  { id: 'business', label: 'Business', to: '/explore?q=business', cards: [
    C('E-commerce Management', 'e-commerce-management', 1520),
    C('Virtual Assistant', 'virtual-assistant', 836),
    C('Lead Generation', 'lead-generation', 1052),
    C('Sales', 'sales', 836),
    C('Customer Support', 'customer-support', 1052),
    C('LLC Registration Services', 'llc-registration-services', 1520),
    C('Business Plans', 'business-plans', 1052),
    C('Market Research', 'market-research', 1520),
    C('Intellectual Property Management', 'intellectual-property-management', 836),
    C('Project Management', 'project-management', 1520),
    C('Legal Consulting', 'legal-consulting', 836),
    C('CRM Management', 'crm-management', 1052),
  ] },
  { id: 'finance', label: 'Finance', to: '/explore?q=finance', cards: [
    C('Online Trading Lessons', 'online-trading-lessons', 1520),
    C('Personal Budget Management', 'personal-budget-management', 836),
    C('Financial Reporting', 'financial-reporting', 1052),
    C('Fractional CFO Services', 'fractional-cfo-services', 836),
    C('Tax Returns', 'tax-returns', 1052),
    C('Bookkeeping', 'bookkeeping', 1520),
    C('Bank Account Opening', 'bank-account-opening', 1052),
    C('Stock Analysis', 'stock-analysis', 1520),
    C('Budgeting & Forecasting', 'budgeting-and-forecasting', 836),
    C('Payroll Management', 'payroll-management', 1520),
    C('Financial Modeling', 'financial-modeling', 836),
    C('Investments Advisory', 'investments-advisory', 1052),
  ] },
  { id: 'photo', label: 'Photography', to: '/explore?q=photography', cards: [
    C('Portrait Photographers in New York', 'portrait-photographers-in-new-york', 1520),
    C('Scenic Photographers', 'scenic-photographers', 836),
    C('Ecommerce Product Photographers', 'ecommerce-product-photographers', 1052),
    C('Product Photographers', 'product-photographers', 836),
    C('Lifestyle & Fashion Photographers', 'lifestyle-fashion-photographers', 1052),
    C('Portrait Photographers', 'portrait-photographers', 1520),
    C('Food Photographers', 'food-photographers', 1052),
    C('Photo Preset Creation', 'photo-preset-creation', 1520),
    C('Drone Photography', 'drone-photography', 836),
    C('Portrait Photographers in London', 'portrait-photographers-in-london', 1520),
    C('Real Estate Photographers', 'real-estate-photographers', 836),
    C('Event Photographers', 'event-photographers', 1052),
  ] },
];

export function CategoryShowcase() {
  const [active, setActive] = useState(TABS[0].id);
  const rail = useRef<HTMLDivElement>(null);
  const tab = TABS.find((x) => x.id === active) ?? TABS[0];

  return (
    <section className="bg-white py-12 dark:bg-navy-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative">
          <div ref={rail} role="tablist" aria-label="Service categories" className="flex gap-2 overflow-x-auto pb-2 pr-14 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((x) => (
              <button key={x.id} role="tab" aria-selected={x.id === active} onClick={() => setActive(x.id)}
                className={cn('shrink-0 rounded-full px-5 py-2.5 text-[15px] font-semibold transition',
                  x.id === active ? 'bg-navy text-white dark:bg-white dark:text-navy' : 'text-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800')}>
                {x.label}
              </button>
            ))}
          </div>
          <button aria-label="Scroll categories" onClick={() => rail.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white shadow-card hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div key={tab.id} className="mt-6 columns-2 gap-4 animate-fadein lg:columns-4">
          {tab.cards.map((c) => (
            <Link key={c.file} to={`/explore?q=${encodeURIComponent(c.name)}`} className="group mb-5 block break-inside-avoid">
              <div className="relative overflow-hidden rounded-2xl">
                <img src={`/media/categories/${tab.id}/${c.file}.webp`} alt={c.name} width={1236} height={c.height} loading="lazy" decoding="async"
                  className="h-auto w-full transition duration-500 group-hover:scale-[1.03]" />
                {c.from && <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy shadow">from {money(c.from)}</span>}
              </div>
              <p className="mt-2.5 text-[15px] font-semibold text-navy transition group-hover:text-brand dark:text-white">{c.name}</p>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex justify-center">
          <Link to={tab.to} className="inline-flex h-11 items-center rounded-lg bg-navy px-6 text-sm font-semibold text-white transition hover:bg-navy-800 dark:bg-white dark:text-navy">Explore category</Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  4. FREELANCER STORIES — like Fiverr's "Hire people, not profiles"   *
 * ------------------------------------------------------------------ */

function StoryMedia({ file, video, alt }: { file: string; video?: string; alt: string }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  if (video) {
    return (
      <>
        <video ref={ref} src={mediaUrl(video)} poster={file ? mediaUrl(file) : undefined} className="h-full w-full object-cover" playsInline loop
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        {!playing && (
          <button aria-label={`Play ${alt}`} onClick={(e) => { e.preventDefault(); ref.current?.play().catch(() => null); }}
            className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70">
            <Play className="ml-0.5 h-6 w-6 fill-white" />
          </button>
        )}
      </>
    );
  }
  return <ImageSlot file={file} alt={alt} size="720 × 960 (or .mp4)" tone="dark" />;
}

export function FreelancerStories() {
  return (
    <section id="stories" className="scroll-mt-32 bg-white py-14 dark:bg-navy-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="font-heading text-3xl font-normal text-navy dark:text-white sm:text-4xl">Hire people, not profiles</h2>
        <p className="mt-2 text-muted">Meet the Pakistani professionals behind the work, and learn about their skills, their process and how they work with clients.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {STORIES.map((s, i) => (
            <div key={i} className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#1d1a2b] text-white">
              <StoryMedia file={s.file} video={s.video} alt={s.name || s.role} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-5 pt-16">
                <p className="font-heading text-lg font-semibold leading-tight">{s.name || s.role}</p>
                <p className="text-sm text-white/80">{s.name ? s.role : 'Freelancer on HN Creative'}</p>
                <p className="mt-2 text-sm leading-snug text-white/90">{s.text}</p>
              </div>
              {s.to && <Link to={s.to} className="absolute inset-0" aria-label={`Read ${s.name || s.role}'s story`} />}
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted">Are you a freelancer? <Link to="/register?role=freelancer" className="font-semibold text-navy underline underline-offset-2 hover:text-brand dark:text-white">Create your HN Creative profile</Link></p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  5. EXPERTS BANNER — dark brown panel with the CEO portrait         *
 * ------------------------------------------------------------------ */

const ORDERS = [['Logo design', 'LD'], ['Meta Ads setup', 'MA'], ['Landing page', 'LP']];

export function ExpertsBanner() {
  return (
    <section className="bg-white pb-14 pt-4 dark:bg-navy-900"><div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-[#431407] px-7 py-10 text-white sm:px-12 sm:py-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h2 className="font-heading text-4xl font-normal leading-[1.1] sm:text-5xl">Grow your business with HN Creative’s experts</h2>
          <p className="mt-5 max-w-lg text-[15px] font-medium leading-relaxed text-white/90">
            From your logo to your website and advertising, work with verified Pakistani experts from first brief to final delivery. Prefer a single team? HN Creative Agency manages the entire project for you.
          </p>
          <Link to="/explore" className="mt-7 inline-flex h-12 items-center rounded-lg bg-white px-6 text-[15px] font-semibold text-navy transition hover:bg-brand-50">Find Experts</Link>
        </div>

        <div className="relative mx-auto h-[360px] w-full max-w-[460px] sm:h-[380px]">
          <div className="absolute left-[34%] top-0 h-[330px] w-[220px] overflow-hidden rounded-[28px] bg-[#0b2a6f] shadow-2xl ring-1 ring-white/10 sm:left-[18%] sm:w-[250px]">
            <picture>
              <source srcSet="/media/ceo.webp" type="image/webp" />
              <img src="/media/ceo.jpg" alt="Haseeb Noor, CEO & Founder of HN Creative Agency" className="h-full w-full object-cover object-top" decoding="async" />
            </picture>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-4 pt-12">
              <p className="font-heading text-lg leading-tight">Haseeb Noor</p>
              <p className="text-xs text-white/80">CEO & Founder</p>
            </div>
          </div>

          <div className="absolute left-0 top-6 w-[130px] rounded-2xl border border-white/30 bg-white/15 p-4 shadow-xl backdrop-blur-md sm:top-10 sm:w-[170px]">
            <span className="rounded-full border border-white/50 px-2.5 py-0.5 text-[11px]">Trending</span>
            <p className="mt-3 font-heading text-base leading-tight sm:text-xl">Logo & brand design</p>
          </div>

          <div className="absolute bottom-0 right-0 w-[190px] rounded-2xl bg-white p-3 text-navy shadow-2xl sm:w-[210px]">
            {ORDERS.map(([label, init]) => (
              <div key={label} className="flex items-center gap-2 border-b border-slate-100 py-2 last:border-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">{init}</span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium">{label}</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2 py-0.5 text-[11px] font-semibold text-white"><Check className="h-3 w-3" />Done</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div></section>
  );
}

/* ------------------------------------------------------------------ *
 *  6. FAQs — title on the left, questions on the right                *
 * ------------------------------------------------------------------ */

export function HomeFaq() {
  const [open, setOpen] = useState<number | null>(0);
  const items = FAQS.slice(0, 7);
  return (
    <section id="faq" className="scroll-mt-32 bg-white py-14 dark:bg-navy-900">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="font-heading text-3xl font-normal text-navy dark:text-white sm:text-4xl">FAQs</h2>
          <Link to="/help" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-brand">All questions<ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="divide-y divide-slate-200 border-b border-slate-200 dark:divide-navy-700 dark:border-navy-700">
          {items.map(([q, a], i) => (
            <div key={q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
                className="flex w-full items-center justify-between gap-4 py-4 text-left font-semibold text-navy dark:text-white">
                {q}<ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition', open === i && 'rotate-180')} />
              </button>
              {open === i && <p className="animate-fadein pb-5 pr-8 text-sm leading-relaxed text-muted">{a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  7. GET IT DONE, YOUR WAY — search / post a request / agency         *
 * ------------------------------------------------------------------ */

export function YourWay() {
  const nav = useNavigate();
  const c = useSiteContact();
  const [term, setTerm] = useState('');
  return (
    <section className="bg-white pb-20 pt-10 dark:bg-navy-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-center font-heading text-3xl font-normal text-navy dark:text-white sm:text-4xl">Find freelance talent, your way</h2>
        <div className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="rounded-2xl bg-slate-100 p-6 dark:bg-navy-800">
            <p className="flex items-center gap-2 font-semibold text-navy dark:text-white"><Search className="h-5 w-5" />Search by service</p>
            <p className="mt-1 text-sm text-muted">Compare gigs, portfolios, PKR packages and reviews from real orders.</p>
            <form onSubmit={(e) => { e.preventDefault(); go(nav, term); }} className="mt-5 flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pl-5 dark:border-navy-700 dark:bg-navy-900">
              <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search for any service" aria-label="Search for any service" className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none" />
              <button aria-label="Search" className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white hover:bg-brand dark:bg-white dark:text-navy"><Search className="h-4 w-4" /></button>
            </form>
          </div>
          <div className="rounded-2xl bg-slate-100 p-6 dark:bg-navy-800">
            <p className="flex items-center gap-2 font-semibold text-navy dark:text-white"><FileText className="h-5 w-5" />Post a request</p>
            <p className="mt-1 text-sm text-muted">Describe what you need and let freelancers send you proposals.</p>
            <Link to="/post-request" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-brand dark:text-white">Post a request<ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="rounded-2xl bg-slate-100 p-6 dark:bg-navy-800">
            <p className="flex items-center gap-2 font-semibold text-navy dark:text-white"><Briefcase className="h-5 w-5" />Hire the Agency</p>
            <p className="mt-1 text-sm text-muted">HN Creative Agency manages your whole project with one dedicated project manager.</p>
            <Link to="/agency#pricing" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-brand dark:text-white">Agency packages<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted">
          Would you rather speak with our team?
          <Link to="/book-consultation" className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-2 hover:text-brand dark:text-white"><CalendarDays className="h-4 w-4" />Book a free consultation</Link>
          <a href={c.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-2 hover:text-brand dark:text-white"><MessageCircle className="h-4 w-4" />WhatsApp us</a>
        </p>
      </div>
    </section>
  );
}
