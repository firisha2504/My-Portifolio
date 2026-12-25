import React, { useEffect, useRef, useState, useCallback } from 'react';
import { buildIntroTechSprites, CODE_SYMBOLS } from '../utils/techIcons';
import { useReducedMotion } from '../utils/useReducedMotion';
import FSLogo from './FSLogo';
import './CinematicIntro.css';

const WELCOME_LINE_1 = "Welcome to";
const WELCOME_LINE_2 = "Firomsa's Portfolio";

// Scene timestamps (seconds)
const T_AWAKEN_END = 1.25;
const T_WELCOME_END = 3.25;
const T_EXPLODE_CHARGE = 3.55;
const T_EXPLODE_END = 5.25;
const T_CODE_SYMBOL_END = 6.25;
const T_LOGO_LOCK = 7.45;
const T_DISINTEGRATE_END = 8.65;

/**
 * Sample pixel positions from an offscreen canvas drawing function so particles
 * explode from and reconstruct into crisp real typography / vector geometry.
 */
function samplePoints(width, height, drawFn, step = 6, maxPoints = 1400) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  drawFn(ctx, width, height);

  const img = ctx.getImageData(0, 0, width, height).data;
  const pts = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const a = img[idx + 3];
      if (a > 120) {
        pts.push({
          x: x - width / 2,
          y: y - height / 2,
          r: img[idx],
          g: img[idx + 1],
          b: img[idx + 2],
        });
      }
    }
  }

  // Shuffle deterministically-ish and cap at maxPoints for smooth FPS
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pts[i];
    pts[i] = pts[j];
    pts[j] = tmp;
  }
  return pts.slice(0, maxPoints);
}

function drawWelcomeMask(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const size1 = Math.max(20, Math.min(44, w * 0.036));
  const size2 = Math.max(28, Math.min(72, w * 0.062));

  ctx.fillStyle = '#a5f3fc';
  ctx.font = `600 ${size1}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(WELCOME_LINE_1, w / 2, h / 2 - size2 * 0.68);

  const grad = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  grad.addColorStop(0, '#00e5ff');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.font = `800 ${size2}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(WELCOME_LINE_2, w / 2, h / 2 + size2 * 0.28);
}

function drawCodeSymbolMask(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const size = Math.max(84, Math.min(180, Math.min(w, h) * 0.28));

  // Soft outer glow halo stroke
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, size * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  const grad = ctx.createLinearGradient(w / 2 - size, h / 2 - size * 0.5, w / 2 + size, h / 2 + size * 0.5);
  grad.addColorStop(0, '#00e5ff');
  grad.addColorStop(0.55, '#e0f2fe');
  grad.addColorStop(1, '#ffd700');
  ctx.fillStyle = grad;
  ctx.font = `800 ${size}px "JetBrains Mono", monospace`;
  ctx.fillText('</>', w / 2, h / 2 + 4);
}

function drawFSLogoMask(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const scale = Math.max(2.6, Math.min(5.2, Math.min(w, h) / 145));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Hexagonal outer frame (matches FSLogo.js geometry)
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(24, -14.5);
  ctx.lineTo(24, 14.5);
  ctx.lineTo(0, 28);
  ctx.lineTo(-24, 14.5);
  ctx.lineTo(-24, -14.5);
  ctx.closePath();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#00e5ff';
  ctx.stroke();

  // Inner hex accent
  ctx.beginPath();
  ctx.moveTo(0, -22.5);
  ctx.lineTo(19.5, -11.5);
  ctx.lineTo(19.5, 11.5);
  ctx.lineTo(0, 22.5);
  ctx.lineTo(-19.5, 11.5);
  ctx.lineTo(-19.5, -11.5);
  ctx.closePath();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#ffd700';
  ctx.stroke();

  // Bold F + S monogram
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Space Grotesk", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FS', 0, 1.5);

  ctx.restore();
}

const easeOutCubic = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeInOutQuart = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

/**
 * Lightweight optional Web Audio synthesizer for soft sci-fi awakening & chime.
 * Strictly triggered only after explicit visitor toggle click.
 */
function createIntroAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.0;
  master.connect(ctx.destination);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 340;

  osc1.type = 'sine';
  osc1.frequency.value = 74;
  osc2.type = 'triangle';
  osc2.frequency.value = 148;

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(master);

  osc1.start();
  osc2.start();

  const now = ctx.currentTime;
  master.gain.linearRampToValueAtTime(0.06, now + 0.6);

  return {
    pulse(freq = 220, duration = 0.55) {
      if (ctx.state === 'closed') return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + duration);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + duration + 0.05);
    },
    sweepFilter(freq) {
      if (ctx.state === 'closed') return;
      filter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.2);
    },
    dispose() {
      try {
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setTargetAtTime(0.0001, t, 0.12);
        setTimeout(() => {
          osc1.stop();
          osc2.stop();
          ctx.close().catch(() => {});
        }, 350);
      } catch (_) {}
    },
  };
}

const CinematicIntro = ({ isOpen, onComplete, hasPython = false }) => {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const audioRef = useRef(null);
  const startTimeRef = useRef(null);
  const finishedRef = useRef(false);
  const soundFlagsRef = useRef({ burst: false, lock: false, exit: false });

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [scene, setScene] = useState('awakening');
  const [fadeOut, setFadeOut] = useState(false);
  const [revealedChars, setRevealedChars] = useState(0);
  const [isGlitching, setIsGlitching] = useState(false);
  const [logoVisible, setLogoVisible] = useState(false);
  const [exitPulse, setExitPulse] = useState(false);

  const prefersReduced = useReducedMotion();
  const fullWelcomeText = `${WELCOME_LINE_1} ${WELCOME_LINE_2}`;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.dispose();
      audioRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadeOut(true);
    stopAudio();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try {
      sessionStorage.setItem('fs_intro_seen', '1');
    } catch (_) {}
    setTimeout(() => {
      onComplete && onComplete();
    }, 420);
  }, [onComplete, stopAudio]);

  const toggleAudio = () => {
    if (audioEnabled) {
      stopAudio();
      setAudioEnabled(false);
    } else {
      const synth = createIntroAudio();
      if (synth) {
        audioRef.current = synth;
        setAudioEnabled(true);
      }
    }
  };

  // Keyboard Escape skip
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, finishIntro]);

  // Respect reduced motion gracefully
  useEffect(() => {
    if (!isOpen || !prefersReduced) return;
    setScene('logo');
    setLogoVisible(true);
    const timer = setTimeout(finishIntro, 950);
    return () => clearTimeout(timer);
  }, [isOpen, prefersReduced, finishIntro]);

  // Main Canvas 3D particle engine
  useEffect(() => {
    if (!isOpen || prefersReduced) return;
    finishedRef.current = false;
    setFadeOut(false);
    setScene('awakening');
    setRevealedChars(0);
    setIsGlitching(false);
    setLogoVisible(false);
    setExitPulse(false);
    soundFlagsRef.current = { burst: false, lock: false, exit: false };

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobile = width < 640;
    const isTablet = width >= 640 && width < 1024;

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
    window.addEventListener('resize', resize);

    // Device-adaptive particle budgets (smooth 60fps on desktop, tablet, mobile)
    const particleBudget = isMobile ? 520 : isTablet ? 980 : 1650;
    const sampleStep = isMobile ? 9 : isTablet ? 7 : 5;
    const ambientCount = isMobile ? 55 : isTablet ? 95 : 150;
    const techSpriteCount = isMobile ? 16 : isTablet ? 28 : 42;
    const codeSymbolCount = isMobile ? 14 : isTablet ? 24 : 38;

    const welcomePts = samplePoints(width, height, drawWelcomeMask, sampleStep, particleBudget);
    const codePts = samplePoints(width, height, drawCodeSymbolMask, sampleStep, particleBudget);
    const logoPts = samplePoints(width, height, drawFSLogoMask, sampleStep, particleBudget);

    const sprites = buildIntroTechSprites(hasPython);

    // Build main particle swarm aligned to sampled geometry
    const count = Math.max(welcomePts.length, codePts.length, logoPts.length, 200);
    const particles = Array.from({ length: count }, (_, i) => {
      const wp = welcomePts[i % welcomePts.length] || { x: 0, y: 0, r: 0, g: 229, b: 255 };
      const cp = codePts[i % codePts.length] || { x: 0, y: 0 };
      const lp = logoPts[i % logoPts.length] || { x: 0, y: 0 };

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 260 + Math.random() * 880;
      const exDirX = Math.sin(phi) * Math.cos(theta);
      const exDirY = Math.sin(phi) * Math.sin(theta);
      const exDirZ = Math.cos(phi);

      const exitAngle = Math.atan2(lp.y, lp.x) + (Math.random() - 0.5) * 0.4;
      const exitDist = Math.max(width, height) * (0.85 + Math.random() * 0.65);

      const palette = ['#00e5ff', '#38bdf8', '#60a5fa', '#e0f2fe', '#ffd700'];
      const color = i % 13 === 0 ? '#ffd700' : palette[i % (palette.length - 1)];

      return {
        // origin (welcome text)
        ox: wp.x,
        oy: wp.y,
        // exploded 3D offset
        vx: exDirX * speed,
        vy: exDirY * speed,
        vz: exDirZ * speed * 1.15,
        // target 1 (</>)
        cx: cp.x,
        cy: cp.y,
        // target 2 (FS logo)
        lx: lp.x,
        ly: lp.y,
        // exit target (screen edge)
        ex: Math.cos(exitAngle) * exitDist,
        ey: Math.sin(exitAngle) * exitDist,
        ez: -200 - Math.random() * 500,
        // current state
        x: wp.x,
        y: wp.y,
        z: (Math.random() - 0.5) * 20,
        px: wp.x,
        py: wp.y,
        size: isMobile ? 1.5 + Math.random() * 1.4 : 1.4 + Math.random() * 2.1,
        color,
        seed: Math.random() * Math.PI * 2,
      };
    });

    // Ambient floating background particles (always visible for depth)
    const ambient = Array.from({ length: ambientCount }, () => ({
      x: (Math.random() - 0.5) * width * 1.4,
      y: (Math.random() - 0.5) * height * 1.2,
      z: Math.random() * 900 - 200,
      vy: -12 - Math.random() * 24,
      size: 1 + Math.random() * 2.2,
      alpha: 0.2 + Math.random() * 0.55,
      color: Math.random() > 0.25 ? '#00e5ff' : '#60a5fa',
    }));

    // Recognizable tech logo particles flying during explosion & reconstruction
    const techDebris = Array.from({ length: techSpriteCount }, (_, i) => {
      const sprite = sprites[i % sprites.length];
      const angle = (i / techSpriteCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const dist = 0.26 + Math.random() * 0.65;
      const speedZ = (Math.random() - 0.48) * 900;
      return {
        sprite,
        ox: (Math.random() - 0.5) * Math.min(width * 0.52, 520),
        oy: (Math.random() - 0.5) * 110,
        tx: Math.cos(angle) * Math.min(width, height) * dist * 0.92,
        ty: Math.sin(angle) * Math.min(width, height) * dist * 0.65,
        tz: speedZ,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.8,
        baseSize: isMobile ? 28 : 38 + Math.random() * 14,
      };
    });

    // Code symbol fragments ({ }, </>, $_, =>, const, async, etc.)
    const codeDebris = Array.from({ length: codeSymbolCount }, (_, i) => {
      const sym = CODE_SYMBOLS[i % CODE_SYMBOLS.length];
      const angle = Math.random() * Math.PI * 2;
      const dist = 0.2 + Math.random() * 0.72;
      return {
        sym,
        ox: (Math.random() - 0.5) * Math.min(width * 0.56, 560),
        oy: (Math.random() - 0.5) * 130,
        tx: Math.cos(angle) * width * dist * 0.58,
        ty: Math.sin(angle) * height * dist * 0.55,
        tz: (Math.random() - 0.42) * 820,
        rot: (Math.random() - 0.5) * 0.6,
        vRot: (Math.random() - 0.5) * 2.2,
        size: isMobile ? 12 : 14 + Math.random() * 10,
        color: i % 5 === 0 ? '#ffd700' : i % 2 === 0 ? '#00e5ff' : '#93c5fd',
      };
    });

    const fov = 620;
    let lastScene = 'awakening';
    let lastRevealed = 0;
    let lastGlitch = false;
    let lastLogoVis = false;
    let lastExitPulse = false;

    const drawGrid = (elapsed, intensity) => {
      if (intensity <= 0.01) return;
      ctx.save();
      const horizonY = height * 0.54;
      const gridAlpha = 0.22 * intensity;

      // Subtle horizon glow band
      const hGrad = ctx.createLinearGradient(0, horizonY - 90, 0, horizonY + 120);
      hGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      hGrad.addColorStop(0.5, `rgba(0, 229, 255, ${0.12 * intensity})`);
      hGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, horizonY - 90, width, 210);

      ctx.strokeStyle = `rgba(0, 229, 255, ${gridAlpha})`;
      ctx.lineWidth = 1;

      // Perspective vertical rays
      const cols = isMobile ? 10 : 18;
      for (let i = -cols; i <= cols; i++) {
        const bx = width / 2 + i * (width / cols) * 1.45;
        ctx.beginPath();
        ctx.moveTo(width / 2 + i * 16, horizonY);
        ctx.lineTo(bx, height);
        ctx.stroke();
      }

      // Moving horizontal depth lines
      const rows = isMobile ? 8 : 14;
      const scroll = (elapsed * 0.85) % 1;
      for (let r = 0; r < rows; r++) {
        const depth = (r + scroll) / rows;
        const y = horizonY + Math.pow(depth, 2.35) * (height - horizonY);
        ctx.strokeStyle = `rgba(56, 189, 248, ${gridAlpha * depth})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    };

    startTimeRef.current = performance.now();

    const render = (now) => {
      if (finishedRef.current) return;
      const elapsed = (now - startTimeRef.current) / 1000;

      // Trail-preserving dark clear during high-energy explosion
      const inExplosion = elapsed >= T_EXPLODE_CHARGE && elapsed < T_CODE_SYMBOL_END;
      ctx.fillStyle = inExplosion ? 'rgba(3, 6, 14, 0.34)' : 'rgba(3, 6, 14, 0.82)';
      ctx.fillRect(0, 0, width, height);

      // Ambient volumetric glow
      const glowStrength =
        elapsed < T_EXPLODE_CHARGE
          ? 0.22 + 0.1 * Math.sin(elapsed * 2)
          : elapsed < T_LOGO_LOCK
          ? 0.32
          : 0.45;
      const radial = ctx.createRadialGradient(
        width / 2,
        height / 2,
        20,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.56
      );
      radial.addColorStop(0, `rgba(0, 229, 255, ${glowStrength * 0.45})`);
      radial.addColorStop(0.45, `rgba(37, 99, 235, ${glowStrength * 0.22})`);
      radial.addColorStop(1, 'rgba(3, 6, 14, 0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      // Perspective digital floor grid
      const gridIntensity =
        elapsed < T_DISINTEGRATE_END - 0.8
          ? Math.min(1, elapsed / 0.8) * (elapsed > T_LOGO_LOCK ? 0.5 : 1)
          : Math.max(0, 1 - (elapsed - (T_DISINTEGRATE_END - 0.8)) / 0.8);
      drawGrid(elapsed, gridIntensity);

      // Update React overlay states strictly on change (zero wasteful re-renders)
      let nextScene = 'awakening';
      if (elapsed >= T_AWAKEN_END && elapsed < T_EXPLODE_CHARGE) nextScene = 'welcome';
      else if (elapsed >= T_EXPLODE_CHARGE && elapsed < T_EXPLODE_END) nextScene = 'explosion';
      else if (elapsed >= T_EXPLODE_END && elapsed < T_LOGO_LOCK) nextScene = 'reconstruct';
      else if (elapsed >= T_LOGO_LOCK) nextScene = 'exit';

      if (nextScene !== lastScene) {
        lastScene = nextScene;
        setScene(nextScene);
      }

      if (elapsed >= T_AWAKEN_END && elapsed < T_WELCOME_END) {
        const progress = Math.min(1, (elapsed - T_AWAKEN_END) / 1.15);
        const chars = Math.ceil(progress * fullWelcomeText.length);
        if (chars !== lastRevealed) {
          lastRevealed = chars;
          setRevealedChars(chars);
        }
        const glitchNow =
          (elapsed > 2.2 && elapsed < 2.34) ||
          (elapsed > 2.85 && elapsed < 2.98) ||
          (elapsed > 3.12 && elapsed < 3.25);
        if (glitchNow !== lastGlitch) {
          lastGlitch = glitchNow;
          setIsGlitching(glitchNow);
        }
      }

      // Trigger audio cues safely if enabled
      if (audioRef.current) {
        if (elapsed >= T_EXPLODE_CHARGE && !soundFlagsRef.current.burst) {
          soundFlagsRef.current.burst = true;
          audioRef.current.pulse(320, 0.7);
          audioRef.current.sweepFilter(1400);
        }
        if (elapsed >= T_LOGO_LOCK - 0.45 && !soundFlagsRef.current.lock) {
          soundFlagsRef.current.lock = true;
          audioRef.current.pulse(520, 0.65);
          audioRef.current.sweepFilter(620);
        }
        if (elapsed >= T_LOGO_LOCK && !soundFlagsRef.current.exit) {
          soundFlagsRef.current.exit = true;
          audioRef.current.pulse(190, 0.8);
          audioRef.current.sweepFilter(220);
        }
      }

      // Ambient drifting particles
      for (let i = 0; i < ambient.length; i++) {
        const a = ambient[i];
        a.y += a.vy * 0.016;
        if (a.y < -height * 0.65) a.y = height * 0.65;
        const pScale = fov / (fov + a.z + 300);
        if (pScale <= 0) continue;
        const sx = width / 2 + a.x * pScale;
        const sy = height / 2 + a.y * pScale;
        ctx.globalAlpha = a.alpha * Math.min(1, pScale * 1.1);
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.7, a.size * pScale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Energy ring behind welcome / charge / FS logo
      if (elapsed >= T_WELCOME_END && elapsed < T_EXPLODE_CHARGE) {
        const t = (elapsed - T_WELCOME_END) / (T_EXPLODE_CHARGE - T_WELCOME_END);
        const r = 60 + easeOutCubic(t) * 260;
        ctx.save();
        ctx.strokeStyle = `rgba(0, 229, 255, ${(1 - t) * 0.85})`;
        ctx.lineWidth = 2 + (1 - t) * 4;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Shockwave ring on FS logo presentation & exit pulse
      if (elapsed >= T_LOGO_LOCK - 0.35 && elapsed < T_DISINTEGRATE_END) {
        const t = Math.min(1, (elapsed - (T_LOGO_LOCK - 0.35)) / 1.1);
        const r = 55 + easeOutCubic(t) * Math.max(width, height) * 0.58;
        ctx.save();
        ctx.strokeStyle = `rgba(0, 229, 255, ${(1 - t) * 0.72})`;
        ctx.lineWidth = Math.max(1, (1 - t) * 5);
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Main 3D particle simulation
      if (elapsed >= T_EXPLODE_CHARGE) {
        const showLogo = elapsed >= T_LOGO_LOCK - 0.55 && elapsed < T_LOGO_LOCK + 0.35;
        if (showLogo !== lastLogoVis) {
          lastLogoVis = showLogo;
          setLogoVisible(showLogo);
        }
        const pulseNow = elapsed >= T_LOGO_LOCK && elapsed < T_DISINTEGRATE_END;
        if (pulseNow !== lastExitPulse) {
          lastExitPulse = pulseNow;
          setExitPulse(pulseNow);
        }

        // Compute normalized phase progress
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.px = p.x;
          p.py = p.y;

          if (elapsed < T_EXPLODE_END) {
            // Scene 3: Explosive 3D burst with damping
            const dt = (elapsed - T_EXPLODE_CHARGE) / (T_EXPLODE_END - T_EXPLODE_CHARGE);
            const burst = easeOutCubic(dt);
            p.x = p.ox + p.vx * burst * 0.92;
            p.y = p.oy + p.vy * burst * 0.85;
            p.z = p.vz * burst * 0.9;
          } else if (elapsed < T_CODE_SYMBOL_END) {
            // Scene 4a: Reverse explosion -> reconstruct </> code symbol
            const dt = (elapsed - T_EXPLODE_END) / (T_CODE_SYMBOL_END - T_EXPLODE_END);
            const e = easeInOutQuart(dt);
            const startX = p.ox + p.vx * 0.92;
            const startY = p.oy + p.vy * 0.85;
            const startZ = p.vz * 0.9;
            p.x = startX + (p.cx - startX) * e;
            p.y = startY + (p.cy - startY) * e;
            p.z = startZ * (1 - e);
          } else if (elapsed < T_LOGO_LOCK) {
            // Scene 4b: Morph </> -> geometric FS monogram logo
            const dt = Math.min(1, (elapsed - T_CODE_SYMBOL_END) / 0.85);
            const e = easeInOutQuart(dt);
            const shimmer = elapsed > T_CODE_SYMBOL_END + 0.8 ? Math.sin(elapsed * 8 + p.seed) * 1.4 : 0;
            p.x = p.cx + (p.lx - p.cx) * e + shimmer;
            p.y = p.cy + (p.ly - p.cy) * e + shimmer;
            p.z = Math.sin(p.seed + elapsed * 3) * (1 - e) * 35;
          } else {
            // Scene 5: Disintegrate FS logo toward screen edges
            const dt = Math.min(1, (elapsed - T_LOGO_LOCK) / (T_DISINTEGRATE_END - T_LOGO_LOCK));
            const e = Math.pow(dt, 1.55);
            p.x = p.lx + (p.ex - p.lx) * e;
            p.y = p.ly + (p.ey - p.ly) * e;
            p.z = p.ez * e;
          }

          const scale = fov / Math.max(80, fov + p.z);
          const sx = width / 2 + p.x * scale;
          const sy = height / 2 + p.y * scale;
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

          // Subtle glowing trails during explosion & reconstruction
          if (elapsed < T_CODE_SYMBOL_END || elapsed >= T_LOGO_LOCK) {
            const pScale = fov / Math.max(80, fov + p.z + 18);
            const psx = width / 2 + p.px * pScale;
            const psy = height / 2 + p.py * pScale;
            const dx = sx - psx;
            const dy = sy - psy;
            if (dx * dx + dy * dy > 2.2) {
              ctx.strokeStyle = p.color;
              ctx.globalAlpha = elapsed >= T_LOGO_LOCK ? 0.35 : 0.48;
              ctx.lineWidth = Math.max(0.8, p.size * scale * 0.65);
              ctx.beginPath();
              ctx.moveTo(psx, psy);
              ctx.lineTo(sx, sy);
              ctx.stroke();
            }
          }

          ctx.globalAlpha =
            elapsed >= T_LOGO_LOCK
              ? Math.max(0, 1 - (elapsed - T_LOGO_LOCK) / (T_DISINTEGRATE_END - T_LOGO_LOCK))
              : Math.min(1, 0.55 + scale * 0.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.9, p.size * scale), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Render recognizable technology logo sprites orbiting / bursting in 3D space
        const techPhaseAlpha =
          elapsed < T_EXPLODE_END
            ? Math.min(1, (elapsed - T_EXPLODE_CHARGE) / 0.25)
            : elapsed < T_LOGO_LOCK - 0.1
            ? Math.max(0, 1 - (elapsed - (T_EXPLODE_END + 0.15)) / 1.55)
            : 0;

        if (techPhaseAlpha > 0.02) {
          for (let i = 0; i < techDebris.length; i++) {
            const d = techDebris[i];
            let fx;
            let fy;
            let fz;
            if (elapsed < T_EXPLODE_END) {
              const t = easeOutCubic((elapsed - T_EXPLODE_CHARGE) / (T_EXPLODE_END - T_EXPLODE_CHARGE));
              fx = d.ox + d.tx * t;
              fy = d.oy + d.ty * t;
              fz = d.tz * t;
            } else {
              const t = easeInOutQuart((elapsed - T_EXPLODE_END) / (T_CODE_SYMBOL_END + 0.55 - T_EXPLODE_END));
              fx = (d.ox + d.tx) * (1 - t);
              fy = (d.oy + d.ty) * (1 - t);
              fz = d.tz * (1 - t);
            }

            const pScale = fov / Math.max(110, fov + fz);
            const sx = width / 2 + fx * pScale;
            const sy = height / 2 + fy * pScale;
            const size = d.baseSize * pScale;
            if (sx < -size || sx > width + size || sy < -size || sy > height + size) continue;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(d.rot + d.vRot * (elapsed - T_EXPLODE_CHARGE) * 0.55);
            ctx.globalAlpha = techPhaseAlpha * Math.min(1, pScale * 1.15);
            ctx.drawImage(d.sprite.canvas, -size / 2, -size / 2, size, size);
            ctx.restore();
          }

          // Code fragment glyphs ({ }, </>, $_, =>, const, async...)
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < codeDebris.length; i++) {
            const c = codeDebris[i];
            let fx;
            let fy;
            let fz;
            if (elapsed < T_EXPLODE_END) {
              const t = easeOutCubic((elapsed - T_EXPLODE_CHARGE) / (T_EXPLODE_END - T_EXPLODE_CHARGE));
              fx = c.ox + c.tx * t;
              fy = c.oy + c.ty * t;
              fz = c.tz * t;
            } else {
              const t = easeInOutQuart((elapsed - T_EXPLODE_END) / (T_CODE_SYMBOL_END + 0.45 - T_EXPLODE_END));
              fx = (c.ox + c.tx) * (1 - t);
              fy = (c.oy + c.ty) * (1 - t);
              fz = c.tz * (1 - t);
            }
            const pScale = fov / Math.max(120, fov + fz);
            const sx = width / 2 + fx * pScale;
            const sy = height / 2 + fy * pScale;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(c.rot + c.vRot * (elapsed - T_EXPLODE_CHARGE) * 0.4);
            ctx.globalAlpha = techPhaseAlpha * 0.9 * Math.min(1, pScale);
            ctx.font = `700 ${Math.round(c.size * pScale)}px "JetBrains Mono", monospace`;
            ctx.fillStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 10;
            ctx.fillText(c.sym, 0, 0);
            ctx.restore();
          }
          ctx.restore();
        }
      }

      if (elapsed >= T_DISINTEGRATE_END) {
        finishIntro();
        return;
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
    };
  }, [isOpen, prefersReduced, hasPython, fullWelcomeText, finishIntro, stopAudio]);

  if (!isOpen) return null;

  const line1Revealed = fullWelcomeText.slice(0, Math.min(revealedChars, WELCOME_LINE_1.length));
  const line2Revealed =
    revealedChars > WELCOME_LINE_1.length + 1
      ? fullWelcomeText.slice(WELCOME_LINE_1.length + 1, revealedChars)
      : '';

  return (
    <div
      className={`cinematic-intro ${fadeOut ? 'is-fading-out' : ''} ${exitPulse ? 'is-exit-pulse' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Firomsa Portfolio Intro Animation"
    >
      <canvas ref={canvasRef} className="intro-canvas" aria-hidden="true" />

      {/* Subtle scanline texture */}
      <div className="intro-scanlines" aria-hidden="true" />

      {/* Scene 1/2: Crisp typography overlay with scan beam & glitch */}
      {(scene === 'welcome' || scene === 'awakening') && !prefersReduced && (
        <div
          className={`intro-welcome-wrap ${scene === 'welcome' ? 'is-visible' : ''} ${
            isGlitching ? 'is-glitching' : ''
          }`}
        >
          <span className="intro-eyebrow">DIGITAL STUDIO · INITIALIZING</span>
          <div className="intro-welcome-text" aria-live="polite">
            <span className="intro-line-1">{line1Revealed || '\u00A0'}</span>
            <span
              className="intro-line-2"
              data-text={line2Revealed}
            >
              {line2Revealed || '\u00A0'}
            </span>
          </div>
          <div className="intro-scan-bar" aria-hidden="true" />
        </div>
      )}

      {/* Scene 3 charge label */}
      {scene === 'explosion' && (
        <div className="intro-status-chip" aria-hidden="true">
          <span className="pulse-dot" />
          DECONSTRUCTING TECH STACK
        </div>
      )}

      {/* Scene 4: Final glowing FS Brand Logo lock-in */}
      <div className={`intro-logo-lock ${logoVisible ? 'is-visible' : ''}`} aria-hidden="true">
        <div className="intro-logo-halo" />
        <FSLogo size={136} />
        <div className="intro-logo-caption">
          <span className="intro-logo-name">FIROMSA ABDI</span>
          <span className="intro-logo-role">Full Stack Developer · Software Engineer</span>
        </div>
      </div>

      {/* Top HUD Controls */}
      <div className="intro-controls">
        {!prefersReduced && (
          <button
            type="button"
            className={`intro-btn intro-audio-btn ${audioEnabled ? 'is-active' : ''}`}
            onClick={toggleAudio}
            aria-label={audioEnabled ? 'Mute intro audio' : 'Enable intro audio'}
          >
            {audioEnabled ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            )}
            <span>{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        )}

        <button
          type="button"
          className="intro-btn intro-skip-btn"
          onClick={finishIntro}
          aria-label="Skip intro animation"
        >
          <span>Skip Intro</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default CinematicIntro;
