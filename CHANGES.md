# v1.1 — Fixes from “Mistakes List & Upgrade Plan” (24 Oct 2026)

Every item from the PDF, what was done, and where to find it. ✅ = done in code · ⚙️ = done in code, needs your account/keys · 📝 = needs real-world action from you.

## A. Payment & trust
| Item | Status | Where |
|---|---|---|
| P1 Instant checkout (JazzCash, Easypaisa, card) | ⚙️ “Pay instantly” at checkout + secure server function; manual transfer kept as backup. Switch on after your gateway (Safepay/PayFast) account is approved and the two `ADAPT` adapters are filled in | `src/pages/app/Checkout.tsx`, `supabase/functions/create-payment-session`, `payment-webhook`, Admin → Settings |
| P1 Escrow wording | ✅ “Not a licensed escrow” removed everywhere. Now: “Your payment is safe until you approve the delivery.” 📝 Have a lawyer confirm | Help, Terms §4, Trust & Safety |
| P1 Money-back / completion guarantee page | ✅ `/guarantee` — “Kaam poora ya paisay wapis”, agency team can finish the work | `src/pages/public/Trust.tsx` |
| P2 Payout status & expected date | ✅ Wallet shows Requested → Approved → Processing → Paid steps, expected payment date (business days, editable) and upcoming clearance dates | `src/pages/app/Wallet.tsx` |

## B. Developer / demo text
| Item | Status |
|---|---|
| P1 “Cloudflare Pages environment variables… README.md” message | ✅ Replaced by a friendly “We’ll be right back” page with WhatsApp/email (details only in the browser console) |
| P1 “docs/PAYMENTS.md” in checkout/admin | ✅ Removed |
| P1 Login “(any password), or use the bar…” | ✅ Removed (the preview-only bar still exists in the demo build, never in production) |
| P2 Friendly error messages | ✅ All errors pass through `errorMessage()`; technical text is never shown | 

## C. Brand & content
| Item | Status |
|---|---|
| P1 USD vs PKR mix | ✅ All prices in PKR. Agency packages: Starter 3,000 · Growth 15,000 · Business 50,000 · Enterprise custom. Home page has separate **Hire a Freelancer / Hire the Agency / Post a Request** paths |
| P1 Unproven claims | ✅ Removed “Award-Winning”, “150+ projects”, “5+ years”, “5★”, typed-in testimonials and partner logos. Reviews shown only from real completed orders |
| P1 “Worldwide” | ✅ “Serving Pakistan” |
| P2 Gmail address | ⚙️ One setting: Admin → Settings → Contact details (and `VITE_SUPPORT_EMAIL`). 📝 Create support@yourdomain.com |
| P2 Hidden fees | ✅ `/pricing` page with calculator and Fiverr comparison; fee band on home page |
| P2 One-promise headline | ✅ “Pakistan’s affordable, safe freelance marketplace — work done or your money back.” |
| P3 Urdu/English toggle | ✅ Header button; main public pages, trust bar and footer translated |

## D. Supply
| Item | Status |
|---|---|
| P1 20–50 real gigs, P1 5–10 case studies | 📝 Your team. Case studies page + template ready (`src/content/caseStudies.ts`) |
| P2 Founding Freelancer (0% for 3 months) | ✅ Automatic badge + 0% commission for the first 50 freelancers (all editable) |
| P2 Gig quality checklist | ✅ Live checklist in the gig editor (required items block publishing) and on admin review |

## E. Technical
| Item | Status |
|---|---|
| P1 Broken images | ✅ Every image has a fallback chain ending in a branded placeholder; `npm run assets:copy` + `npm run images:optimize`. 📝 Copy the old images before deploying |
| P1 SEO | ✅ Unique title/description/canonical/JSON-LD per page (gigs, profiles, services, blog…), `sitemap.xml` generated at build (includes live gigs/profiles), `robots.txt`, Cloudflare middleware for server-side meta. (Full SSR/Next.js migration not done — the middleware covers search & social previews) |
| P2 Speed | ✅ Code-split routes, uploads auto-converted to WebP, lazy images, immutable asset caching. Production bundle is split (the 850 KB file was only the all-in-one preview) |
| P2 Analytics | ⚙️ GA4, Meta Pixel, Search Console via env vars; key events tracked (sign-up, lead, checkout, payment info, request posted) |
| P2 Security | ✅ Two-step login (authenticator app), database rate limits (contact, leads, reports, messages, requests, proposals, verification), report review already existed. 📝 Backups: enable Supabase PITR/daily backups on a paid plan |
| P3 PWA | ✅ Installable (manifest, icons, service worker, offline page) |

## New features (section 3 of the PDF)
Trust bar · Post a Request + proposals · Coupons + WELCOME10 first-order discount · Delivery countdown + automatic late-delivery credit · WhatsApp + email notifications (⚙️ WhatsApp Cloud API) · Referral programme · Verified badge process (CNIC + samples) · Seller levels New → Rising → Top (ranking + commission) · Gig analytics · Writing helper for gig title/description (works offline; no AI key needed) · Managed Project requests · Free consultation booking (+ optional calendar link) · Pages: Pricing & Fees, Trust & Safety, Money-Back Guarantee, Case Studies, Blog (5 SEO articles), 5 category landing pages, About with team + company registration details, Contact with WhatsApp, hours and service status · Admin: Leads & bookings, Verification, Coupons, Requests.

Not built (P3, later): business/team accounts, faster payouts for Pro sellers, mobile app beyond PWA.

## Database
New migration `supabase/migrations/20261024000006_trust_and_growth.sql` (safe to run on the existing database). `npm run test:db` runs the full workflow + 36 new checks (fees, coupons, abuse attempts, proposals, verification, rate limits, analytics, levels, referrals, late credits).

# v1.2 — Home page redesign (2 Dec 2026)
- Hero: blurred looping video background (`public/media/hero-bg.mp4`, poster fallback, respects "reduce motion"), glass search panel with Quick / Popular tabs.
- Category tabs (Graphics & Design … Music & Audio) with original CSS card artwork (browser windows, logo boards, dashboards, waveforms…) linking to Explore search.
- Dark-brown "Grow your business with HN's creative experts" banner with the CEO portrait (`public/media/ceo.*`).
- Code: `src/components/homeBanners.tsx`, used from `src/pages/public/Home.tsx`.

# v1.3 — Fiverr-style home page (12 Dec 2026)
Same section order as fiverr.com, with HN's own text and empty picture boxes to fill in.
- Header: logo · Categories menu · search bar · Hire the Agency · Freelance on HN · اردو · theme · Sign in · Join, plus a second row of links (Explore, Freelancers, Requests, Our Agency, Pricing, Popular services, Freelancer stories, Post a request, FAQ).
- Hero: video, headline, glass search (unchanged) + "Pay with: JazzCash · Easypaisa · Raast · Bank transfer" logo row.
- Three dark cards: Build your website / Create your visuals / Grow your business, with chips and 3 freelancer photo boxes each (one card opens at a time).
- Category tabs: every card is now a picture box + "Explore category" button.
- "Hire people, not profiles" freelancer stories (photo or .mp4 video), "Create your HN profile" link.
- Experts banner with the CEO (unchanged), FAQs (from the Help center), "Find freelance talent, your way" (search · post a request · hire the agency · free consultation · WhatsApp).
- Footer: Fiverr-style 5 columns (Categories, For Clients, For Freelancers, HN Agency, Company), contact row, socials, language, PKR.
- Removed from the home page (still on their own pages): fees band → /pricing, guarantee → /guarantee, agency packages → /agency, latest gigs → /explore, blog → /blog.
- Pictures: put files in public/media/home/ — names and people/story texts are in src/content/homeMedia.ts.
- FAQ list moved to src/content/faqs.ts (shared by Help page and home page).

# v1.4 — Photos, brand name and wording (24 Dec 2026)
- All 12 empty picture boxes on the home page now have photos (`public/media/home/`). 8 photos are used; 4 appear twice.
- Platform name is now **HN Creative**. **HN Creative Agency** is used only for the in-house agency (agency page, packages, managed projects, payment recipient, legal operator).
- Home page, FAQ and SEO wording tidied up; layout and sizes unchanged. New `og-image.jpg` with the new name.

# v1.5 — Owner control and automation (24 Dec 2026)
- **Owner account:** one email address is the main admin. It becomes admin by itself after email verification, cannot be demoted or suspended, and is the only one that can add/remove admins or change settings.
- **Admin adds gigs:** Admin → Gigs → Add gig / Edit / Delete, on behalf of any freelancer.
- **Admin adds payments:** Admin → Payments → Add payment, for clients who paid directly.
- **Automatic gig approval:** gigs with a cover, category, “I will…” title and no contact details go live at once; others wait for review. Rejected gigs always need a person.
- **Automatic payment verification:** Admin → Payments → Receipts. TID + method + amount must match a receipt from your statement.
- **Sign-up code:** 6-digit email code, checked automatically. Two-step login codes too.
- Switches for the automation: Admin → Settings → Automation.
- New migration `20261224000007_owner_control.sql`; new tests `supabase/tests/owner.test.mjs`.
