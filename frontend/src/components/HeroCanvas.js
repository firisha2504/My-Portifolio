import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../utils/useReducedMotion';

/**
 * Minimal ambient backdrop for the hero section.
 * Intentionally restrained: soft slow-moving cyan/blue motes with no distracting
 * floating text labels or dense line meshes competing with the main content.
 */
const HeroCanvas = ({ mousePos }) => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (mousePos) {
      mouseRef.current = mousePos;
    }
  }, [mousePos]);

  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;
    const moteCount = isMobile ? 12 : 24;

    const motes = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.08 - Math.random() * 0.14,
      r: 1.1 + Math.random() * 1.8,
      alpha: 0.12 + Math.random() * 0.2,
      depth: 0.4 + Math.random() * 0.6,
      color: i % 3 === 0 ? '#60a5fa' : '#38bdf8',
    }));

    let rafId = null;

    const isLightTheme = () => document.documentElement.getAttribute('data-theme') === 'light';

    const draw = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const mx = (mouseRef.current.x - 0.5) * 16;
      const my = (mouseRef.current.y - 0.5) * 12;
      const light = isLightTheme();

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy;
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;
        if (m.y < -12) m.y = height + 12;

        const px = m.x + mx * m.depth;
        const py = m.y + my * m.depth;

        ctx.globalAlpha = light ? m.alpha * 0.55 : m.alpha;
        ctx.fillStyle = light ? '#0284c7' : m.color;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  if (prefersReduced) return null;

  return <canvas ref={canvasRef} className="hero-bg-canvas" aria-hidden="true" />;
};

export default HeroCanvas;
