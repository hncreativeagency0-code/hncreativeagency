/* Page text for the first HTML response, used by functions/_middleware.js.
   Search engines and AI crawlers read it without running JavaScript; React replaces it when the app loads.
   Text comes from src/content, so it always matches what visitors see. */
import { SERVICES, serviceBySlug } from '../content/services';
import { POSTS, postBySlug } from '../content/blog';
import { FAQS } from '../content/faqs';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const p = (t) => `<p>${esc(t)}</p>`;
const h2 = (t) => `<h2>${esc(t)}</h2>`;
const ul = (items) => `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const links = (items) => `<ul>${items.map(([href, text]) => `<li>${link(href, text)}</li>`).join('')}</ul>`;
const faq = (items) => items.map(([q, a]) => `<h3>${esc(q)}</h3>${p(a)}`).join('');
const pkr = (n) => `PKR ${Number(n).toLocaleString('en-US')}`;
const table = (t) => `<table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const serviceLinks = () => links(SERVICES.map((s) => [`/services/${s.slug}`, `${s.name} in Pakistan, from ${pkr(s.tiers[0].price)}`]));
const postLinks = (skip) => links(POSTS.filter((x) => x.slug !== skip).map((x) => [`/blog/${x.slug}`, x.title]));
const NAV = [['/explore', 'Explore services'], ['/freelancers', 'Hire freelancers'], ['/jobs', 'Freelance jobs'], ['/post-request', 'Post a request'], ['/pricing', 'Pricing & fees'], ['/guarantee', 'Money-back guarantee'], ['/how-it-works', 'How it works'], ['/blog', 'Blog'], ['/contact', 'Contact']];

/** Title and description for /services/<slug> and /blog/<slug>; null when the page does not exist. */
export function contentMeta(kind, slug) {
  const item = kind === 'services' ? serviceBySlug(slug) : postBySlug(slug);
  return item ? { title: item.title, description: item.description, type: kind === 'blog' ? 'article' : 'website' } : null;
}

function mainFor(path, meta) {
  const svc = path.startsWith('/services/') && serviceBySlug(path.slice(10));
  if (svc) {
    const guide = POSTS.find((x) => x.service === svc.slug);
    return `<h1>${esc(svc.name)} in Pakistan</h1>${svc.intro.map(p).join('')}${h2('What you get')}${ul(svc.deliverables)}${h2('Price guide')}${ul(svc.tiers.map((t) => `${t.name}: ${pkr(t.price)}${svc.monthly ? ' per month' : ''}. ${t.includes}`))}${p(svc.marketNote)}${guide ? `<p>${link(`/blog/${guide.slug}`, guide.title)}</p>` : ''}${h2('Frequently asked questions')}${faq(svc.faqs)}`;
  }
  const post = path.startsWith('/blog/') && postBySlug(path.slice(6));
  if (post) {
    return `<article><h1>${esc(post.title)}</h1>${post.sections.map((s) => `${s.h ? h2(s.h) : ''}${(s.p ?? []).map(p).join('')}${s.ul ? ul(s.ul) : ''}${s.table ? table(s.table) : ''}`).join('')}${post.service ? `<p>${link(`/services/${post.service}`, 'See packages')}</p>` : ''}</article>${h2('More articles')}${postLinks(post.slug)}`;
  }
  const head = `<h1>${esc(meta.title)}</h1>${p(meta.description)}`;
  if (path === '/') return `${head}${h2('Services')}${serviceLinks()}${h2('Price guides')}${postLinks()}${h2('FAQs')}${faq(FAQS.slice(0, 7))}`;
  if (path === '/services') return `${head}${serviceLinks()}`;
  if (path === '/blog') return `${head}${POSTS.map((x) => `<h2>${link(`/blog/${x.slug}`, x.title)}</h2>${p(x.description)}`).join('')}`;
  if (path === '/help') return `${head}${faq(FAQS)}`;
  return head;
}

export function bodyFor(path, meta) {
  return `<div style="max-width:760px;margin:0 auto;padding:32px 20px;line-height:1.6"><main>${mainFor(path, meta)}</main><nav aria-label="Pages">${links(NAV)}</nav></div>`;
}
