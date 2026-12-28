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

  // Wafer die map: square grid clipped to a circle
  const diesEl = document.querySelector(".dies");
  const counter = document.querySelector("[data-counter]");
  const n = 14;
  const live = [];
  if (diesEl) {
    diesEl.style.setProperty("--n", n);
    const frag = document.createDocumentFragment();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const d = document.createElement("span");
        d.className = "die";
        const x = c + 0.5 - n / 2, y = r + 0.5 - n / 2;
        if (Math.hypot(x, y) > n / 2 - 0.35) d.classList.add("off"); else live.push(d);
        frag.appendChild(d);
      }
    }
    diesEl.appendChild(frag);
  }

  let scanned = 0;
  const lightDie = () => {
    const d = live[Math.floor(Math.random() * live.length)];
    const cls = Math.random() < 0.12 ? "flag" : "hit";
    d.classList.add(cls);
    setTimeout(() => d.classList.remove(cls), 900 + Math.random() * 1200);
    scanned += 1;
    if (counter) counter.textContent = scanned.toLocaleString();
  };
  if (live.length) {
    if (reduceMotion) {
      live.forEach((d, i) => { if (i % 7 === 0) d.classList.add("hit"); });
      if (counter) counter.textContent = live.length;
    } else {
      setInterval(() => { if (!document.hidden) { lightDie(); if (Math.random() < 0.5) lightDie(); } }, 140);
    }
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
    const wafer = document.querySelector(".wafer");
    let raf = 0, px = 0, py = 0;
    window.addEventListener("pointermove", (e) => {
      px = e.clientX; py = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty("--mx", `${px}px`);
        root.style.setProperty("--my", `${py}px`);
        if (wafer) {
          const r = wafer.getBoundingClientRect();
          const dx = (px - (r.left + r.width / 2)) / window.innerWidth;
          const dy = (py - (r.top + r.height / 2)) / window.innerHeight;
          wafer.style.setProperty("--ty", `${dx * 30}deg`);
          wafer.style.setProperty("--tx", `${-dy * 30}deg`);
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
