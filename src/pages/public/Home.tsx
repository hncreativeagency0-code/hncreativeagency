import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, PenTool, Gem, Clapperboard, Film, Share2, Megaphone, MonitorSmartphone, ShoppingBag, Image } from 'lucide-react';
import { HomeHero, TalentCards, CategoryShowcase, FreelancerStories, ExpertsBanner, HomeFaq, YourWay } from '@/components/homeBanners';
import { FAQS } from '@/content/faqs';
import { useSeo, orgJsonLd } from '@/lib/seo';

export const GIG_SELECT = '*, freelancer:profiles!gigs_freelancer_id_fkey(id,full_name,avatar_url,title,is_verified,availability,rating_avg,rating_count,seller_level,founding_until), category:categories!gigs_category_id_fkey(name,slug)';

export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const map: Record<string, React.ComponentType<{ className?: string }>> = { PenTool, Gem, Clapperboard, Film, Share2, Megaphone, MonitorSmartphone, ShoppingBag, Sparkles, Image };
  const I = (name && map[name]) || Sparkles;
  return <I className={className} />;
}

/** Home page — same section order as Fiverr's home page:
 *  hero → three talent cards → category tabs → freelancer stories → experts banner → FAQs → "your way" → footer.
 *  Pictures and people are set in src/content/homeMedia.ts. */
export default function Home() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80);
    return () => clearTimeout(id);
  }, [hash]);

  useSeo({
    title: 'Pakistan’s Professional & Secure Freelance Marketplace',
    description: 'Hire verified Pakistani freelancers for logos, websites, video editing, social media and ads. Pay with JazzCash, Easypaisa or bank transfer. Work done or your money back.',
    path: '/', jsonLd: [
      orgJsonLd(),
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'HN Creative', url: 'https://hncreativeagency.pages.dev', potentialAction: { '@type': 'SearchAction', target: 'https://hncreativeagency.pages.dev/explore?q={query}', 'query-input': 'required name=query' } },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.slice(0, 7).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });

  return (
    <>
      <HomeHero />
      <TalentCards />
      <CategoryShowcase />
      <FreelancerStories />
      <ExpertsBanner />
      <HomeFaq />
      <YourWay />
    </>
  );
}
