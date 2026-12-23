import { useEffect } from 'react';

const SITE_ORIGIN = 'https://firo-portifolio.vercel.app';
const DEFAULT_TITLE = 'Firomsa Abdi | Full Stack Developer & Graphic Designer';
const DEFAULT_DESC =
  'Firomsa Abdi — Full Stack Developer, Graphic Designer & Creative Problem Solver building modern web applications and expressive visual identities.';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/og-preview.svg`;

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Updates per-route document title, meta description, Open Graph, Twitter Card,
 * canonical URL, and optional JSON-LD structured data for proper SEO & link previews.
 */
export function usePageMeta({ title, description, image, path = '/', jsonLd = null } = {}) {
  useEffect(() => {
    const finalTitle = title || DEFAULT_TITLE;
    const finalDesc = description || DEFAULT_DESC;
    const finalImage = image || DEFAULT_IMAGE;
    const canonicalUrl = `${SITE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

    document.title = finalTitle;
    setMeta('name', 'description', finalDesc);
    setMeta('property', 'og:title', finalTitle);
    setMeta('property', 'og:description', finalDesc);
    setMeta('property', 'og:image', finalImage);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:title', finalTitle);
    setMeta('name', 'twitter:description', finalDesc);
    setMeta('name', 'twitter:image', finalImage);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const scriptId = 'page-jsonld-schema';
    const prevScript = document.getElementById(scriptId);
    if (prevScript) prevScript.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById(scriptId);
      if (s) s.remove();
    };
  }, [title, description, image, path, jsonLd]);
}
