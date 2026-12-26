import { useState, useEffect, useCallback } from 'react';

/**
 * Tracks when an element enters the viewport.
 * Uses a callback ref so conditionally rendered elements (e.g. loaded from an API)
 * attach the IntersectionObserver reliably as soon as they mount.
 */
export function useInView(options = { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }) {
  const [node, setNode] = useState(null);
  const [inView, setInView] = useState(false);
  const threshold = options.threshold ?? 0.08;
  const rootMargin = options.rootMargin ?? '0px 0px -20px 0px';

  const ref = useCallback((el) => {
    setNode(el);
  }, []);

  useEffect(() => {
    if (!node || inView) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    // Immediate viewport check so already-visible elements reveal right away
    const rect = node.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (rect.top < vh && rect.bottom > 0) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(node);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, inView, threshold, rootMargin]);

  return [ref, inView];
}
