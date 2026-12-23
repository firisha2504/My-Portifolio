import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../utils/useReducedMotion';
import './CustomCursor.css';

/**
 * Optional, non-intrusive cyan cursor aura & particle dispersion trail.
 * Preserves native OS cursor behavior and text selection; disabled on touch devices
 * and when prefers-reduced-motion is enabled.
 */
const CustomCursor = ({ enabled = true }) => {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const canvasRef = useRef(null);
  const [supported, setSupported] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setSupported(finePointer.matches);
    update();
    if (finePointer.addEventListener) {
      finePointer.addEventListener('change', update);
      return () => finePointer.removeEventListener('change', update);
    }
    finePointer.addListener(update);
    return () => finePointer.removeListener(update);
  }, []);

  useEffect(() => {
    if (!enabled || !supported || prefersReduced) return;

    const canvas = canvasRef.current;
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!canvas || !ring || !dot) return;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let lastSpawnX = -100;
    let lastSpawnY = -100;
    let visible = false;
    let mode = 'default'; // 'default' | 'action' | 'card'
    let magnetTarget = null;

    const particles = [];

    const spawnParticles = (x, y, count = 2) => {
      for (let i = 0; i < count; i++) {
        if (particles.length > 65) particles.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.4 + Math.random() * 1.4;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          size: 1.5 + Math.random() * 2.2,
          color: Math.random() > 0.2 ? '#00e5ff' : '#ffd700',
        });
      }
    };

    const onMove = (e) => {
      visible = true;
      targetX = e.clientX;
      targetY = e.clientY;

      const el = document.elementFromPoint(e.clientX, e.clientY);
      const actionEl = el?.closest?.('a, button, [role="button"], .tech-node');
      const cardEl = el?.closest?.('.pg-card, .pg-featured-card');

      if (cardEl && !actionEl) {
        mode = 'card';
        magnetTarget = null;
      } else if (actionEl) {
        mode = 'action';
        const rect = actionEl.getBoundingClientRect();
        // Subtle ring pull toward button center (never moves real cursor or layout)
        if (rect.width < 260 && rect.height < 110) {
          magnetTarget = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
        } else {
          magnetTarget = null;
        }
      } else {
        mode = 'default';
        magnetTarget = null;
      }

      const dist = Math.hypot(e.clientX - lastSpawnX, e.clientY - lastSpawnY);
      if (dist > 10) {
        lastSpawnX = e.clientX;
        lastSpawnY = e.clientY;
        spawnParticles(e.clientX, e.clientY, mode === 'card' ? 2 : 1);
      }

      ring.className = `custom-cursor-ring is-visible mode-${mode}`;
      dot.className = `custom-cursor-dot is-visible mode-${mode}`;
    };

    const onDown = () => {
      spawnParticles(targetX, targetY, 6);
      ring.classList.add('is-pressed');
    };

    const onUp = () => {
      ring.classList.remove('is-pressed');
    };

    const onLeave = () => {
      visible = false;
      ring.classList.remove('is-visible');
      dot.classList.remove('is-visible');
    };

    let rafId = null;
    const loop = () => {
      const destX = magnetTarget ? targetX * 0.65 + magnetTarget.x * 0.35 : targetX;
      const destY = magnetTarget ? targetY * 0.65 + magnetTarget.y * 0.35 : targetY;

      curX += (destX - curX) * 0.19;
      curY += (destY - curY) * 0.19;

      if (visible) {
        ring.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
        dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }

      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.032;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life * 0.72;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled, supported, prefersReduced]);

  if (!enabled || !supported || prefersReduced) return null;

  return (
    <div className="custom-cursor-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="custom-cursor-canvas" />
      <div ref={ringRef} className="custom-cursor-ring" />
      <div ref={dotRef} className="custom-cursor-dot" />
    </div>
  );
};

export default CustomCursor;
