import { useEffect, useRef } from "react";

const GLYPHS = "01アイウエオカキクケコABCDEF0123456789#$%<>{}[]/*+=";

function randomGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

function createCubeGeometry(size) {
  const s = size;
  const vertices = [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  return { vertices, edges };
}

function createOctahedronGeometry(size) {
  const s = size * 1.25;
  const vertices = [
    [0, -s, 0], [0, s, 0],
    [-s, 0, 0], [s, 0, 0],
    [0, 0, -s], [0, 0, s]
  ];
  const edges = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2]
  ];
  return { vertices, edges };
}

function rotatePoint([x, y, z], ax, ay, az) {
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const y1 = y * cosX - z * sinX;
  const z1 = y * sinX + z * cosX;

  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const x2 = x * cosY + z1 * sinY;
  const z2 = -x * sinY + z1 * cosY;

  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return [x3, y3, z2];
}

export default function HackerBackground3D() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const pulses = [];

    function handlePointerMove(event) {
      if (!width || !height) return;
      pointer.targetX = (event.clientX / width - 0.5) * 2;
      pointer.targetY = (event.clientY / height - 0.5) * 2;
    }

    function handlePointerDown(event) {
      if (anim.reducedMotion) return;
      pulses.push({
        x: (event.clientX - width / 2) * 0.9,
        y: (event.clientY - height / 2) * 0.9,
        z: 240,
        radius: 12,
        alpha: 0.75
      });
      if (pulses.length > 6) pulses.shift();
    }

    // 3D Matrix code streams across depth
    const streams = Array.from({ length: 68 }, () => {
      const length = 7 + Math.floor(Math.random() * 10);
      return {
        x: (Math.random() - 0.5) * 2200,
        y: (Math.random() - 0.5) * 1200,
        z: 140 + Math.random() * 980,
        speed: 140 + Math.random() * 230,
        zSpeed: 22 + Math.random() * 55,
        chars: Array.from({ length }, randomGlyph),
        accent: Math.random() > 0.84
      };
    });

    // 3D floating wireframe polyhedra
    const shapes = Array.from({ length: 8 }, (_, idx) => {
      const geo = idx % 2 === 0
        ? createOctahedronGeometry(34 + Math.random() * 28)
        : createCubeGeometry(28 + Math.random() * 24);
      return {
        ...geo,
        cx: (Math.random() - 0.5) * 1300,
        cy: (Math.random() - 0.5) * 650,
        cz: 220 + Math.random() * 760,
        ax: Math.random() * Math.PI * 2,
        ay: Math.random() * Math.PI * 2,
        az: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        vz: (Math.random() - 0.5) * 0.35,
        driftPhase: Math.random() * Math.PI * 2,
        cyan: idx % 3 === 0
      };
    });

    // 3D data packets riding along perspective floor grid lanes
    const packets = Array.from({ length: 18 }, () => ({
      lane: -9 + Math.floor(Math.random() * 19),
      z: 60 + Math.random() * 1300,
      speed: 260 + Math.random() * 340,
      cyan: Math.random() > 0.72
    }));

    const anim = { gridOffset: 0, lastTime: 0, rafId: 0, reducedMotion: motionQuery.matches };

    function project(x, y, z) {
      const fov = 560;
      const yaw = pointer.x * 0.16;
      const pitch = pointer.y * 0.11;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const ry = y * cosP - rz1 * sinP;
      const rz = y * sinP + rz1 * cosP;

      if (rz <= 25) return null;
      const scale = fov / rz;
      return {
        sx: width * 0.5 + rx * scale,
        sy: height * 0.5 + ry * scale,
        scale,
        rz
      };
    }

    function drawGrid(dt) {
      const spacing = 110;
      const floorY = 260;
      const ceilingY = -310;
      const maxZ = 1450;
      const minZ = 40;

      anim.gridOffset = (anim.gridOffset + dt * 210) % spacing;

      ctx.lineWidth = 1;

      // Longitudinal perspective rails (floor + subtle ceiling)
      for (let lane = -10; lane <= 10; lane++) {
        const wx = lane * spacing;
        const isCenter = lane === 0;
        const pNear = project(wx, floorY, minZ);
        const pFar = project(wx, floorY, maxZ);
        if (pNear && pFar) {
          const grad = ctx.createLinearGradient(pNear.sx, pNear.sy, pFar.sx, pFar.sy);
          grad.addColorStop(0, isCenter ? "rgba(56, 189, 248, 0.34)" : "rgba(57, 255, 136, 0.24)");
          grad.addColorStop(1, "rgba(16, 185, 129, 0)");
          ctx.strokeStyle = grad;
          ctx.beginPath();
          ctx.moveTo(pNear.sx, pNear.sy);
          ctx.lineTo(pFar.sx, pFar.sy);
          ctx.stroke();
        }

        if (lane % 2 === 0) {
          const cNear = project(wx, ceilingY, minZ);
          const cFar = project(wx, ceilingY, maxZ);
          if (cNear && cFar) {
            const cGrad = ctx.createLinearGradient(cNear.sx, cNear.sy, cFar.sx, cFar.sy);
            cGrad.addColorStop(0, "rgba(57, 255, 136, 0.10)");
            cGrad.addColorStop(1, "rgba(57, 255, 136, 0)");
            ctx.strokeStyle = cGrad;
            ctx.beginPath();
            ctx.moveTo(cNear.sx, cNear.sy);
            ctx.lineTo(cFar.sx, cFar.sy);
            ctx.stroke();
          }
        }
      }

      // Cross-depth horizontal grid lines advancing toward camera
      for (let z = maxZ - anim.gridOffset; z >= minZ; z -= spacing) {
        const depthAlpha = Math.max(0, 1 - z / maxZ) * 0.28;
        const left = project(-10 * spacing, floorY, z);
        const right = project(10 * spacing, floorY, z);
        if (left && right) {
          ctx.strokeStyle = `rgba(57, 255, 136, ${depthAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(left.sx, left.sy);
          ctx.lineTo(right.sx, right.sy);
          ctx.stroke();
        }

        const cLeft = project(-10 * spacing, ceilingY, z);
        const cRight = project(10 * spacing, ceilingY, z);
        if (cLeft && cRight) {
          ctx.strokeStyle = `rgba(56, 189, 248, ${(depthAlpha * 0.35).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(cLeft.sx, cLeft.sy);
          ctx.lineTo(cRight.sx, cRight.sy);
          ctx.stroke();
        }
      }

      // Moving data packets along grid rails
      for (const pkt of packets) {
        pkt.z -= pkt.speed * dt;
        if (pkt.z < minZ) {
          pkt.z = maxZ;
          pkt.lane = -9 + Math.floor(Math.random() * 19);
        }
        const head = project(pkt.lane * spacing, floorY, pkt.z);
        const tail = project(pkt.lane * spacing, floorY, pkt.z + 75);
        if (!head || !tail) continue;
        const alpha = Math.max(0.08, 1 - pkt.z / maxZ);
        ctx.strokeStyle = pkt.cyan
          ? `rgba(56, 189, 248, ${(alpha * 0.85).toFixed(3)})`
          : `rgba(57, 255, 136, ${(alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, head.scale * 3.2);
        ctx.beginPath();
        ctx.moveTo(head.sx, head.sy);
        ctx.lineTo(tail.sx, tail.sy);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    }

    function drawStreams(dt) {
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      for (const s of streams) {
        s.y += s.speed * dt;
        s.z -= s.zSpeed * dt;

        if (s.z < 110) {
          s.z = 1120;
          s.x = (Math.random() - 0.5) * 2200;
          s.y = -650;
        }
        if (s.y > 760) {
          s.y = -720;
          s.x = (Math.random() - 0.5) * 2200;
        }

        if (Math.random() < 0.08) {
          const idx = Math.floor(Math.random() * s.chars.length);
          s.chars[idx] = randomGlyph();
        }

        const anchor = project(s.x, s.y, s.z);
        if (!anchor) continue;
        if (anchor.sx < -80 || anchor.sx > width + 80) continue;

        const fontSize = Math.max(8, Math.min(22, Math.round(24 * anchor.scale)));
        const stepY = fontSize * 1.15;
        const depthFade = Math.max(0.12, Math.min(0.92, 1 - anchor.rz / 1300));
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

        for (let i = 0; i < s.chars.length; i++) {
          const cy = anchor.sy - i * stepY;
          if (cy < -30 || cy > height + 30) continue;

          const trailFade = Math.pow(1 - i / s.chars.length, 1.35);
          const alpha = depthFade * trailFade;
          if (alpha < 0.03) continue;

          if (i === 0) {
            ctx.fillStyle = s.accent
              ? `rgba(186, 230, 253, ${Math.min(1, alpha * 1.15).toFixed(3)})`
              : `rgba(220, 255, 235, ${Math.min(1, alpha * 1.15).toFixed(3)})`;
          } else {
            ctx.fillStyle = s.accent
              ? `rgba(56, 189, 248, ${(alpha * 0.72).toFixed(3)})`
              : `rgba(34, 255, 122, ${(alpha * 0.78).toFixed(3)})`;
          }
          ctx.fillText(s.chars[i], anchor.sx, cy);
        }
      }
    }

    function drawShapes(dt, nowSec) {
      const centers = [];

      for (const shape of shapes) {
        shape.ax += shape.vx * dt;
        shape.ay += shape.vy * dt;
        shape.az += shape.vz * dt;

        const floatY = shape.cy + Math.sin(nowSec * 0.7 + shape.driftPhase) * 24;
        const centerProj = project(shape.cx, floatY, shape.cz);
        if (centerProj) centers.push({ ...centerProj, cyan: shape.cyan });

        const projectedVerts = shape.vertices.map(v => {
          const [rx, ry, rz] = rotatePoint(v, shape.ax, shape.ay, shape.az);
          return project(shape.cx + rx, floatY + ry, shape.cz + rz);
        });

        const depthAlpha = Math.max(0.08, Math.min(0.5, 1 - shape.cz / 1150));
        ctx.strokeStyle = shape.cyan
          ? `rgba(56, 189, 248, ${depthAlpha.toFixed(3)})`
          : `rgba(57, 255, 136, ${depthAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.15;

        ctx.beginPath();
        for (const [a, b] of shape.edges) {
          const pa = projectedVerts[a];
          const pb = projectedVerts[b];
          if (!pa || !pb) continue;
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
        }
        ctx.stroke();

        ctx.fillStyle = shape.cyan
          ? `rgba(125, 211, 252, ${(depthAlpha * 1.3).toFixed(3)})`
          : `rgba(134, 239, 172, ${(depthAlpha * 1.3).toFixed(3)})`;
        for (const pv of projectedVerts) {
          if (!pv) continue;
          ctx.beginPath();
          ctx.arc(pv.sx, pv.sy, Math.max(1.2, pv.scale * 2.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Connect nearby 3D nodes into a subtle cyber mesh
      ctx.lineWidth = 0.75;
      for (let i = 0; i < centers.length; i++) {
        for (let j = i + 1; j < centers.length; j++) {
          const dx = centers[i].sx - centers[j].sx;
          const dy = centers[i].sy - centers[j].sy;
          const dist = Math.hypot(dx, dy);
          if (dist < 380) {
            const alpha = (1 - dist / 380) * 0.16;
            ctx.strokeStyle = `rgba(57, 255, 136, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(centers[i].sx, centers[i].sy);
            ctx.lineTo(centers[j].sx, centers[j].sy);
            ctx.stroke();
          }
        }
      }
      ctx.lineWidth = 1;
    }

    function drawPulses(dt) {
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.radius += dt * 360;
        p.alpha -= dt * 0.95;
        if (p.alpha <= 0.01) {
          pulses.splice(i, 1);
          continue;
        }
        const center = project(p.x, p.y, p.z);
        if (!center) continue;
        ctx.strokeStyle = `rgba(57, 255, 136, ${p.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(
          center.sx,
          center.sy,
          p.radius * center.scale,
          p.radius * center.scale * 0.52,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    }

    function renderFrame(now) {
      if (!anim.lastTime) anim.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - anim.lastTime) / 1000));
      anim.lastTime = now;

      pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 4.5);
      pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 4.5);

      // Deep dark obsidian wash letting subtle circuit texture glow behind
      ctx.clearRect(0, 0, width, height);
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        40,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bg.addColorStop(0, "rgba(2, 16, 14, 0.72)");
      bg.addColorStop(0.55, "rgba(1, 7, 14, 0.82)");
      bg.addColorStop(1, "rgba(0, 2, 6, 0.90)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      drawGrid(anim.reducedMotion ? 0 : dt);
      drawShapes(anim.reducedMotion ? 0 : dt, now / 1000);
      drawStreams(anim.reducedMotion ? 0 : dt);
      drawPulses(dt);

      if (!anim.reducedMotion && !document.hidden) {
        anim.rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function handleMotionChange(event) {
      anim.reducedMotion = event.matches;
      window.cancelAnimationFrame(anim.rafId);
      anim.lastTime = 0;
      anim.rafId = window.requestAnimationFrame(renderFrame);
    }

    function handleVisibilityChange() {
      if (!document.hidden && !anim.reducedMotion) {
        window.cancelAnimationFrame(anim.rafId);
        anim.lastTime = 0;
        anim.rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener?.("change", handleMotionChange);

    anim.rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(anim.rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener?.("change", handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none"
      }}
    />
  );
}
