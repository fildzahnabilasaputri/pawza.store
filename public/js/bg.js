/* Pawza — interactive animal background
   - floating cats, dogs, bones, fish & yarn that drift and dodge the cursor
   - paw-print trail that follows the pointer
   - click / tap for a burst of paws */
(() => {
  const canvas = document.getElementById("paw-bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const INK = "74, 58, 63";
  const PALETTE = {
    pink: "248, 200, 214",
    pinkDeep: "226, 132, 159",
    blue: "195, 222, 244",
    blueDeep: "106, 159, 207",
    butter: "247, 227, 174",
  };

  let W = 0, H = 0, DPR = 1;
  const floaters = [];
  const prints = [];
  const pointer = { x: -999, y: -999, lastX: null, lastY: null, acc: 0, side: 1 };

  function trailColor() {
    const v = getComputedStyle(document.body).getPropertyValue("--trail").trim();
    return v || PALETTE.pinkDeep;
  }

  let seededW = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // only reseed on real width changes (mobile address bars change height while scrolling)
    if (!floaters.length || Math.abs(W - seededW) > 80) { seededW = W; seed(); }
    else for (const f of floaters) f.hy = Math.min(f.hy, H - 40);
    if (reduce) drawStatic();
  }

  function seed() {
    floaters.length = 0;
    const kinds = ["cat", "dog", "paw", "bone", "fish", "cat", "dog", "yarn", "paw"];
    const count = Math.round(Math.min(18, Math.max(8, (W * H) / 90000)));
    for (let i = 0; i < count; i++) {
      const kind = kinds[i % kinds.length];
      const colorKey = kind === "cat" || kind === "fish" || kind === "yarn"
        ? (i % 3 === 0 ? "pinkDeep" : "pink")
        : kind === "dog" || kind === "bone"
          ? (i % 3 === 0 ? "blueDeep" : "blue")
          : ["pink", "blue", "butter"][i % 3];
      const hx = (W / count) * i + Math.random() * (W / count);
      const hy = 60 + Math.random() * (H - 120);
      floaters.push({
        kind, color: PALETTE[colorKey],
        hx, hy, x: hx, y: hy, vx: 0, vy: 0,
        size: 26 + Math.random() * 30,
        rot: (Math.random() - .5) * .8,
        spin: (Math.random() - .5) * .004,
        phase: Math.random() * Math.PI * 2,
        speed: .4 + Math.random() * .6,
        alpha: .22 + Math.random() * .2,
        wiggle: 0,
      });
    }
  }

  /* ---------- shapes ---------- */
  function paw(x, y, s, a, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = `rgba(${color}, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(0, s * .22, s * .42, s * .34, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [[-.46, -.18, -.35], [-.17, -.46, -.1], [.17, -.46, .1], [.46, -.18, .35]];
    for (const [tx, ty, tr] of toes) {
      ctx.beginPath();
      ctx.ellipse(tx * s, ty * s, s * .15, s * .2, tr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function face(alpha, s, dog) {
    ctx.fillStyle = `rgba(${INK}, ${alpha * 1.6})`;
    ctx.beginPath(); ctx.arc(-s * .17, -s * .02, s * .05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * .17, -s * .02, s * .05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    if (dog) ctx.ellipse(0, s * .14, s * .09, s * .065, 0, 0, Math.PI * 2);
    else { ctx.moveTo(-s * .05, s * .1); ctx.lineTo(s * .05, s * .1); ctx.lineTo(0, s * .16); ctx.closePath(); }
    ctx.fill();
  }

  function drawFloater(f) {
    const { x, y, size: s, color } = f;
    const alpha = f.alpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(f.rot + Math.sin(f.wiggle) * .25);
    const fill = `rgba(${color}, ${alpha})`;
    ctx.fillStyle = fill;
    switch (f.kind) {
      case "cat": {
        ctx.beginPath();
        ctx.moveTo(-s * .42, -s * .05);
        ctx.lineTo(-s * .36, -s * .52);
        ctx.lineTo(-s * .1, -s * .3);
        ctx.quadraticCurveTo(0, -s * .34, s * .1, -s * .3);
        ctx.lineTo(s * .36, -s * .52);
        ctx.lineTo(s * .42, -s * .05);
        ctx.quadraticCurveTo(s * .46, s * .4, 0, s * .42);
        ctx.quadraticCurveTo(-s * .46, s * .4, -s * .42, -s * .05);
        ctx.fill();
        face(alpha, s, false);
        break;
      }
      case "dog": {
        ctx.beginPath(); ctx.ellipse(0, 0, s * .38, s * .4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${color}, ${Math.min(1, alpha * 1.5)})`;
        ctx.beginPath(); ctx.ellipse(-s * .38, -s * .02, s * .13, s * .3, .35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * .38, -s * .02, s * .13, s * .3, -.35, 0, Math.PI * 2); ctx.fill();
        face(alpha, s, true);
        break;
      }
      case "bone": {
        ctx.beginPath(); ctx.roundRect(-s * .38, -s * .1, s * .76, s * .2, s * .1); ctx.fill();
        for (const [bx, by] of [[-.4, -.12], [-.4, .12], [.4, -.12], [.4, .12]]) {
          ctx.beginPath(); ctx.arc(bx * s, by * s, s * .13, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case "fish": {
        ctx.beginPath(); ctx.ellipse(-s * .05, 0, s * .34, s * .2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * .22, 0); ctx.lineTo(s * .46, -s * .2); ctx.lineTo(s * .46, s * .2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(${INK}, ${alpha * 1.6})`;
        ctx.beginPath(); ctx.arc(-s * .22, -s * .04, s * .04, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "yarn": {
        ctx.beginPath(); ctx.arc(0, 0, s * .34, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(${INK}, ${alpha * .9})`;
        ctx.lineWidth = 1.5;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.ellipse(0, 0, s * .34, s * (.12 + Math.abs(k) * .1), k * .9 + .4, 0, Math.PI); ctx.stroke();
        }
        break;
      }
      default:
        paw(0, 0, s * .8, 0, color, alpha);
    }
    ctx.restore();
  }

  /* ---------- pointer ---------- */
  function onMove(e) {
    const x = e.clientX, y = e.clientY;
    pointer.x = x; pointer.y = y;
    if (reduce) return;
    if (pointer.lastX === null) { pointer.lastX = x; pointer.lastY = y; return; }
    const dx = x - pointer.lastX, dy = y - pointer.lastY;
    const d = Math.hypot(dx, dy);
    pointer.acc += d;
    if (pointer.acc > 42) {
      pointer.acc = 0;
      const ang = Math.atan2(dy, dx);
      pointer.side *= -1;
      const off = 9 * pointer.side;
      prints.push({
        x: x + Math.cos(ang + Math.PI / 2) * off,
        y: y + Math.sin(ang + Math.PI / 2) * off,
        a: ang + Math.PI / 2,
        s: 16, life: 1, decay: .012, color: trailColor(),
      });
      if (prints.length > 60) prints.shift();
    }
    pointer.lastX = x; pointer.lastY = y;
  }

  function burst(x, y) {
    if (reduce) return;
    const color = trailColor();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + Math.random() * .3;
      prints.push({
        x, y, a: ang + Math.PI / 2, s: 12 + Math.random() * 8,
        vx: Math.cos(ang) * (2.2 + Math.random() * 1.6),
        vy: Math.sin(ang) * (2.2 + Math.random() * 1.6),
        life: 1, decay: .018, color,
      });
    }
    for (const f of floaters) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < 220) {
        const k = (220 - d) / 220;
        f.vx += ((f.x - x) / (d || 1)) * 9 * k;
        f.vy += ((f.y - y) / (d || 1)) * 9 * k;
        f.wiggle = 0.01;
      }
    }
  }

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, input, textarea, label, .modal, .drawer")) return;
    burst(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener("pointerleave", () => { pointer.x = pointer.y = -999; pointer.lastX = null; });
  window.addEventListener("resize", resize);

  /* ---------- loop ---------- */
  let t = 0;
  function frame() {
    t += 1;
    ctx.clearRect(0, 0, W, H);

    for (const f of floaters) {
      if (!reduce) {
        const tx = f.hx + Math.sin(t * .006 * f.speed + f.phase) * 26;
        const ty = f.hy + Math.cos(t * .008 * f.speed + f.phase) * 18;
        // spring toward home path
        f.vx += (tx - f.x) * .012;
        f.vy += (ty - f.y) * .012;
        // dodge pointer
        const dx = f.x - pointer.x, dy = f.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < 130) {
          const k = (130 - d) / 130;
          f.vx += (dx / (d || 1)) * 1.6 * k;
          f.vy += (dy / (d || 1)) * 1.6 * k;
          if (!f.wiggle) f.wiggle = 0.01;
        }
        f.vx *= .9; f.vy *= .9;
        f.x += f.vx; f.y += f.vy;
        f.rot += f.spin;
        if (f.wiggle) { f.wiggle += .35; if (f.wiggle > Math.PI * 4) f.wiggle = 0; }
      }
      drawFloater(f);
    }

    for (let i = prints.length - 1; i >= 0; i--) {
      const p = prints[i];
      if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vx *= .93; p.vy *= .93; }
      p.life -= p.decay;
      if (p.life <= 0) { prints.splice(i, 1); continue; }
      const grow = p.vx !== undefined ? 1 : Math.min(1, (1 - p.life) * 8);
      paw(p.x, p.y, p.s * grow, p.a, p.color, p.life * .55);
    }

    if (!reduce) requestAnimationFrame(frame);
  }

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
    };
  }

  function drawStatic() { ctx.clearRect(0, 0, W, H); for (const f of floaters) drawFloater(f); }

  resize();
  frame();
  window.PawzaBG = { burst };
})();
