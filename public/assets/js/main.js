(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Scroll reveal, staggered within each parent
  const reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    document.documentElement.classList.add("js");
    const groups = new Map();
    reveals.forEach((el) => {
      const i = groups.get(el.parentElement) || 0;
      el.style.setProperty("--d", `${Math.min(i * 0.08, 0.4)}s`);
      groups.set(el.parentElement, i + 1);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  // Synthetic thin-film thickness deviation (nm, mean removed) built from a low-order
  // Zernike decomposition through radial order 2: Noll-normalised radial Z(2,0) plus the
  // two tilts Z(1,1) and Z(1,-1).
  // The wafer map is exactly the sum of the layers, and every layer shares one colour scale.
  const wafer = document.querySelector(".wafer");
  const stage = document.querySelector(".wafer-stage");
  const trigger = stage.querySelector(".wafer-trigger");
  const components = stage.querySelector(".components");
  const modes = [
    { name: "Radial", index: "Z₂⁰", coeff: 4.0, value: (x, y, r2) => Math.sqrt(3) * (2 * r2 - 1) },
    { name: "Tilt X", index: "Z₁¹", coeff: 2.5, value: (x) => 2 * x },
    { name: "Tilt Y", index: "Z₁⁻¹", coeff: -1.5, value: (x, y) => 2 * y },
  ];
  const term = (m) => (x, y, r2) => m.coeff * m.value(x, y, r2);
  function combined(x, y, r2) {
    return modes.reduce((sum, m) => sum + term(m)(x, y, r2), 0);
  }
  let scale = 0;
  for (let y = -1; y <= 1; y += 0.01) {
    for (let x = -1; x <= 1; x += 0.01) {
      const r2 = x * x + y * y;
      if (r2 <= 1) scale = Math.max(scale, Math.abs(combined(x, y, r2)));
    }
  }
  function renderMap(value, size, film = false) {
    const layer = document.createElement("canvas");
    layer.width = layer.height = size;
    const ctx = layer.getContext("2d");
    const image = ctx.createImageData(size, size);
    for (let row = 0; row < size; row++) {
      const y = 1 - (2 * row + 1) / size;
      for (let col = 0; col < size; col++) {
        const x = (2 * col + 1) / size - 1;
        const r2 = x * x + y * y;
        if (r2 > 1) continue;
        const z = value(x, y, r2) / scale;
        const high = Math.max(0, z), low = Math.max(0, -z);
        const contour = 55 * Math.max(0, 1 - Math.abs(z * 8 - Math.round(z * 8)) * 15);
        const i = (row * size + col) * 4;
        image.data[i] = 22 + 90 * high + 120 * low + contour;
        image.data[i + 1] = 51 + 192 * high + 48 * low + contour;
        image.data[i + 2] = 78 + 130 * high + 168 * low + contour;
        // Peeled films are see-through where the term is near zero.
        image.data[i + 3] = film ? Math.min(255, 95 + 200 * Math.abs(z) + 2 * contour) : 230;
      }
    }
    ctx.putImageData(image, 0, 0);
    return layer;
  }

  const nm = (c) => `${Math.abs(c).toFixed(1)} nm`;
  if (document.createElement("canvas").getContext("2d")) {
    const stack = stage.querySelector(".stack");
    const plot = stage.querySelector(".wafer-plot");
    wafer.prepend(renderMap(combined, 640));
    modes.forEach((mode, i) => {
      const layer = document.createElement("span");
      layer.className = "layer";
      layer.style.setProperty("--i", i + 1);
      const disc = document.createElement("span");
      disc.className = "disc";
      disc.append(renderMap(term(mode), 480, true));
      const label = document.createElement("span");
      label.className = "layer-label";
      const top = i === modes.length - 1;
      const op = document.createElement("span");
      op.className = "op";
      op.textContent = top ? "" : mode.coeff < 0 ? "−" : "+";
      const text = document.createElement("span");
      const weight = document.createElement("b");
      weight.textContent = `${top && mode.coeff < 0 ? "−" : ""}${nm(mode.coeff)} · ${mode.index}`;
      text.append(weight, mode.name);
      label.append(op, text);
      layer.append(disc, label);
      stack.append(layer);
    });
    components.textContent = "Low-order Zernike decomposition (through radial order 2): " +
      modes.map((m) => `${m.coeff < 0 ? "minus " : ""}${nm(m.coeff)} ${m.name} (${m.index})`).join(", ") + ".";

    // Progress 0..1: scroll drives it both ways; click/tap/keys toggle it.
    let p = 0, target = 0, frame = 0;
    const apply = () => {
      stage.style.setProperty("--p", p.toFixed(4));
      const open = p > 0.5;
      trigger.setAttribute("aria-expanded", String(open));
      components.setAttribute("aria-hidden", String(!open));
    };
    const step = () => {
      p += (target - p) * 0.12;
      if (Math.abs(target - p) < 0.002) p = target;
      apply();
      frame = p === target ? 0 : requestAnimationFrame(step);
    };
    const go = (t) => {
      target = t;
      if (reduceMotion) { p = t; apply(); }
      else if (!frame) frame = requestAnimationFrame(step);
    };
    // Starts peeling once the wafer centre rises past its resting spot (or 75% of the viewport).
    const scrollProgress = () => {
      const r = plot.getBoundingClientRect();
      const centre = r.top + r.height / 2;
      const anchor = Math.min(centre + window.scrollY, innerHeight * 0.75);
      const raw = Math.min(1, Math.max(0, (anchor - centre) / (innerHeight * 0.25)));
      return reduceMotion ? Math.round(raw) : raw;
    };
    let scrollQueued = false, engaged = false;
    window.addEventListener("scroll", () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        const s = scrollProgress();
        if (s > 0) engaged = true;
        go(s);
      });
    }, { passive: true });
    trigger.disabled = false;
    trigger.addEventListener("click", () => { engaged = true; go(target > 0.5 ? 0 : 1); });
    go(scrollProgress());

    // Idle hint: lift the films slightly, then settle, until the visitor interacts.
    if (!reduceMotion) {
      const PEEK = 0.09;
      const peek = () => {
        if (engaged || target !== 0 || document.hidden) return;
        go(PEEK);
        setTimeout(() => { if (!engaged && target === PEEK) go(0); }, 650);
      };
      setTimeout(peek, 2500);
      const timer = setInterval(() => (engaged ? clearInterval(timer) : peek()), 7000);
    }
  } else {
    console.warn("Zernike wafer map unavailable: Canvas 2D is not supported.");
  }

  // Typed role rotator
  const roleEl = document.querySelector(".role-word");
  if (roleEl && !reduceMotion) {
    const words = roleEl.dataset.words.split("|");
    let w = 0, ch = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      ch += deleting ? -1 : 1;
      roleEl.textContent = word.slice(0, ch);
      let delay = deleting ? 35 : 70;
      if (!deleting && ch === word.length) { deleting = true; delay = 2200; }
      else if (deleting && ch === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2600);
  }

  // Pointer effects: spotlight, wafer tilt, card glow
  if (finePointer && !reduceMotion) {
    const root = document.documentElement;
    let raf = 0, px = 0, py = 0;
    window.addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty("--mx", `${px}px`);
        root.style.setProperty("--my", `${py}px`);
        const stack = document.querySelector(".stack");
        if (stack) {
          const r = stack.getBoundingClientRect();
          const dx = (px - (r.left + r.width / 2)) / window.innerWidth;
          const dy = (py - (r.top + r.height / 2)) / window.innerHeight;
          stack.style.setProperty("--ty", `${dx * 30}deg`);
          stack.style.setProperty("--tx", `${-dy * 30}deg`);
        }
      });
    }, { passive: true });

    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--cx", `${e.clientX - r.left}px`);
        card.style.setProperty("--cy", `${e.clientY - r.top}px`);
      });
    });
  }

  // Background: slow-drifting particle mesh
  const canvas = document.querySelector(".field");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let w, h, pts, dpr;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(70, (w * h) / 22000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18,
      }));
    };
    resize();
    window.addEventListener("resize", resize);
    const link = 130;
    const frame = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const p of pts) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          for (let j = i + 1; j < pts.length; j++) {
            const b = pts[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < link) {
              ctx.strokeStyle = `rgba(124,245,208,${0.1 * (1 - d / link)})`;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
          ctx.fillStyle = "rgba(124,245,208,.35)";
          ctx.fillRect(a.x - 1, a.y - 1, 2, 2);
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
