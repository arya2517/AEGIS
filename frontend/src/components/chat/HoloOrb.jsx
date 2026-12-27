import { useEffect, useRef } from 'react';

function makeParticles(count) {
  return Array.from({ length: count }, () => {
    const y = Math.random() * 2 - 1;
    const angle = Math.random() * Math.PI * 2;
    const ring = Math.sqrt(1 - y * y);
    return {
      x: ring * Math.cos(angle),
      y,
      z: ring * Math.sin(angle),
      seed: Math.random() * Math.PI * 2,
      size: Math.random() * 1.6 + 0.45
    };
  });
}

export default function HoloOrb() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    const particles = makeParticles(255);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrame;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const draw = (now = 0) => {
      context.clearRect(0, 0, width, height);
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width, height) * 0.365;
      const rotation = reducedMotion ? 0.35 : now * 0.00013;
      const pulse = reducedMotion ? 0.5 : (Math.sin(now * 0.0012) + 1) / 2;

      const glow = context.createRadialGradient(centerX, centerY, radius * 0.04, centerX, centerY, radius * 1.45);
      glow.addColorStop(0, `rgba(255, 164, 60, ${0.2 + pulse * 0.08})`);
      glow.addColorStop(0.42, 'rgba(255, 105, 24, 0.1)');
      glow.addColorStop(1, 'rgba(255, 85, 12, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      context.save();
      context.translate(centerX, centerY);
      context.strokeStyle = 'rgba(255, 139, 44, 0.18)';
      context.lineWidth = 1;
      for (let ring = 0; ring < 4; ring += 1) {
        context.beginPath();
        context.setLineDash(ring % 2 ? [2, 8] : [1, 5]);
        context.ellipse(0, 0, radius * (0.42 + ring * 0.2), radius * (0.4 + ring * 0.2), rotation * (ring % 2 ? -1 : 1), 0, Math.PI * 2);
        context.stroke();
      }
      context.setLineDash([]);

      context.strokeStyle = 'rgba(255, 171, 74, 0.32)';
      for (let tick = 0; tick < 64; tick += 1) {
        const angle = (tick / 64) * Math.PI * 2 + rotation * 0.2;
        const major = tick % 4 === 0;
        const inner = radius * (major ? 0.98 : 1.015);
        const outer = radius * (major ? 1.1 : 1.055);
        context.beginPath();
        context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
        context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
        context.lineWidth = major ? 1.2 : 0.7;
        context.stroke();
      }

      const projected = particles.map((particle) => {
        const wobble = reducedMotion ? 0 : Math.sin(now * 0.00045 + particle.seed) * 0.012;
        const x = particle.x * Math.cos(rotation) - particle.z * Math.sin(rotation);
        const z = particle.x * Math.sin(rotation) + particle.z * Math.cos(rotation);
        const depth = z + wobble;
        const scale = 0.82 + (depth + 1) * 0.15;
        return {
          x: x * radius * scale,
          y: particle.y * radius * scale,
          z: depth,
          size: particle.size * (0.65 + scale * 0.45)
        };
      }).sort((a, b) => a.z - b.z);

      for (let first = 0; first < projected.length; first += 1) {
        const point = projected[first];
        if (point.z < -0.4) continue;
        for (let second = first + 1; second < projected.length; second += 1) {
          const next = projected[second];
          if (next.z < -0.4) continue;
          const distanceX = point.x - next.x;
          const distanceY = point.y - next.y;
          const distance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);
          if (distance < radius * 0.22) {
            context.strokeStyle = `rgba(255, ${128 + Math.round(point.z * 50)}, 42, ${(1 - distance / (radius * 0.22)) * (0.19 + point.z * 0.18)})`;
            context.lineWidth = 0.55;
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(next.x, next.y);
            context.stroke();
          }
        }
      }

      projected.forEach((point) => {
        if (point.z < -0.4) return;
        context.fillStyle = `rgba(255, ${145 + Math.round(point.z * 70)}, 61, ${0.55 + point.z * 0.4})`;
        context.shadowColor = '#ff7b22';
        context.shadowBlur = point.z > 0.35 ? 10 : 5;
        context.beginPath();
        context.arc(point.x, point.y, point.size * 1.2, 0, Math.PI * 2);
        context.fill();
      });
      context.shadowBlur = 0;

      const core = context.createRadialGradient(0, 0, 1, 0, 0, radius * 0.4);
      core.addColorStop(0, `rgba(255, 245, 185, ${0.9 + pulse * 0.1})`);
      core.addColorStop(0.1, 'rgba(255, 190, 74, 0.76)');
      core.addColorStop(0.4, 'rgba(255, 107, 23, 0.28)');
      core.addColorStop(1, 'rgba(255, 85, 12, 0)');
      context.fillStyle = core;
      context.beginPath();
      context.arc(0, 0, radius * 0.4, 0, Math.PI * 2);
      context.fill();

      context.restore();
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    draw(0);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="holo-orb-frame" role="img" aria-label="Animated amber holographic AEGIS core">
      <canvas className="holo-orb-canvas" ref={canvasRef} />
      <span className="holo-orb-readout holo-orb-readout-top">AEGIS CORE <i>·</i> 01</span>
      <span className="holo-orb-readout holo-orb-readout-left">NEURAL<br />MATRIX</span>
      <span className="holo-orb-readout holo-orb-readout-right">LIVE<br />SIGNAL</span>
      <span className="holo-orb-readout holo-orb-readout-bottom">INTELLIGENCE SYSTEM <i>ONLINE</i></span>
      <span className="holo-corner holo-corner-tl" />
      <span className="holo-corner holo-corner-tr" />
      <span className="holo-corner holo-corner-bl" />
      <span className="holo-corner holo-corner-br" />
    </div>
  );
}
