/* ==========================================================================
   KINETA — Interactive Animation Engine
   - Lenis: Inertial smooth scrolling synced to GSAP ticker
   - GSAP + ScrollTrigger: Word-by-word heading reveals & scrubbed manifesto
   - Motion (motion.dev): Spring-based card entrance (inView) & hover gestures
   ========================================================================== */

(async function initKineta() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --------------------------------------------------------------------------
  // 1. Register GSAP ScrollTrigger & Initialize Lenis Smooth Scroll
  // --------------------------------------------------------------------------
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const hasLenis = typeof window.Lenis !== "undefined";

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  let lenis = null;
  const headerEl = document.getElementById("site-header");
  const scrollPercentEl = document.getElementById("scroll-percent");

  if (hasLenis && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    // Sync Lenis scroll events with GSAP ScrollTrigger & UI telemetry
    lenis.on("scroll", (e) => {
      if (hasGSAP) ScrollTrigger.update();
      updateScrollUI(e.scroll, e.progress);
    });

    // Drive Lenis from GSAP's unified ticker for zero-jitter synchronization
    if (hasGSAP) {
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    // Fallback scroll telemetry if reduced motion is enabled
    window.addEventListener(
      "scroll",
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? window.scrollY / max : 0;
        updateScrollUI(window.scrollY, progress);
      },
      { passive: true }
    );
  }

  function updateScrollUI(scrollY, progress) {
    if (headerEl) {
      headerEl.classList.toggle("is-scrolled", scrollY > 28);
    }
    if (scrollPercentEl) {
      const pct = Math.min(100, Math.max(0, Math.round((progress || 0) * 100)));
      scrollPercentEl.textContent = `${pct}%`;
    }
  }

  // Smooth anchor navigation via Lenis
  document.querySelectorAll("[data-lenis-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;
      event.preventDefault();

      if (href === "#top") {
        if (lenis) {
          lenis.scrollTo(0, { duration: 1.25 });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      const target = document.querySelector(href);
      if (!target) return;

      if (lenis) {
        lenis.scrollTo(target, { offset: -72, duration: 1.3 });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // --------------------------------------------------------------------------
  // 2. Utility: Split Heading Text into Masked Words (Accessible)
  // --------------------------------------------------------------------------
  function splitTextToWords(element, mode = "mask") {
    const rawText = element.textContent.trim().replace(/\s+/g, " ");
    element.setAttribute("aria-label", rawText);
    element.innerHTML = "";

    const words = rawText.split(" ");
    const createdNodes = [];

    words.forEach((wordText, idx) => {
      if (mode === "mask") {
        const mask = document.createElement("span");
        mask.className = "word-mask";
        mask.setAttribute("aria-hidden", "true");

        const inner = document.createElement("span");
        inner.className = "word";
        inner.textContent = wordText;

        mask.appendChild(inner);
        element.appendChild(mask);
        createdNodes.push(inner);
      } else {
        const span = document.createElement("span");
        span.className = "scrub-word";
        span.setAttribute("aria-hidden", "true");
        span.textContent = wordText;

        element.appendChild(span);
        createdNodes.push(span);
      }

      if (idx < words.length - 1) {
        element.appendChild(document.createTextNode(" "));
      }
    });

    return createdNodes;
  }

  // --------------------------------------------------------------------------
  // 3. GSAP + ScrollTrigger Animations (Word-by-Word Reveals & Scroll Bar)
  // --------------------------------------------------------------------------
  let heroTimeline = null;

  if (hasGSAP) {
    // Top scroll progress indicator
    const progressBar = document.getElementById("scroll-progress-bar");
    if (progressBar) {
      gsap.to(progressBar, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      });
    }

    if (!prefersReducedMotion) {
      // Hero title word-by-word entrance on page load
      const heroTitle = document.querySelector("[data-hero-words]");
      if (heroTitle) {
        const heroWords = splitTextToWords(heroTitle, "mask");

        heroTimeline = gsap.timeline({ defaults: { ease: "power4.out" } });
        heroTimeline
          .from(".hero__eyebrow", { y: 18, opacity: 0, duration: 0.65 })
          .from(
            heroWords,
            {
              yPercent: 115,
              rotateZ: 2.5,
              opacity: 0,
              duration: 0.9,
              stagger: 0.055,
            },
            "-=0.35"
          )
          .from(
            [".hero__desc", ".hero__cta"],
            {
              y: 26,
              opacity: 0,
              duration: 0.75,
              stagger: 0.12,
            },
            "-=0.45"
          )
          .from(
            ".metric-item",
            {
              y: 20,
              opacity: 0,
              duration: 0.6,
              stagger: 0.08,
            },
            "-=0.45"
          );
      }

      // Section headings: reveal word-by-word when scrolled into view
      document.querySelectorAll("[data-split-words]").forEach((heading) => {
        const words = splitTextToWords(heading, "mask");

        gsap.from(words, {
          yPercent: 118,
          rotateZ: 2.5,
          opacity: 0,
          duration: 0.85,
          ease: "power4.out",
          stagger: 0.055,
          scrollTrigger: {
            trigger: heading,
            start: "top 86%",
            end: "bottom 20%",
            toggleActions: "play none none reverse",
          },
        });
      });

      // Manifesto paragraph: scrubbed word-by-word illumination tied to scroll
      document.querySelectorAll("[data-scrub-words]").forEach((paragraph) => {
        const scrubWords = splitTextToWords(paragraph, "scrub");

        gsap.fromTo(
          scrubWords,
          { opacity: 0.14, y: 10 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: paragraph,
              start: "top 84%",
              end: "bottom 52%",
              scrub: 0.65,
            },
          }
        );
      });
    }

    // Recalculate ScrollTrigger coordinates after web fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }
  }

  // Replay Hero animation button
  const replayBtn = document.getElementById("replay-demo-btn");
  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      const playHero = () => {
        if (heroTimeline) heroTimeline.restart();
      };

      if (lenis) {
        lenis.scrollTo(0, {
          duration: 1.1,
          onComplete: playHero,
        });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(playHero, 550);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 4. Motion (motion.dev) — Card Entrance (inView) & Spring Hover Gestures
  // --------------------------------------------------------------------------
  let motionAPI = null;
  try {
    motionAPI = await import("https://cdn.jsdelivr.net/npm/motion@latest/+esm");
  } catch (err) {
    console.warn("Gagal memuat Motion dari CDN:", err);
  }

  if (motionAPI && !prefersReducedMotion) {
    const { animate, inView, hover } = motionAPI;

    const springHover = { type: "spring", stiffness: 360, damping: 22, mass: 0.85 };
    const springReset = { type: "spring", stiffness: 300, damping: 26 };

    // A. Card Entrance Animations using Motion.inView() + Motion.animate()
    document.querySelectorAll("[data-motion-grid]").forEach((grid) => {
      const slots = Array.from(grid.querySelectorAll("[data-motion-card-slot]"));

      slots.forEach((slot, index) => {
        // Set initial hidden state before entering viewport
        slot.style.opacity = "0";
        slot.style.transform = "translateY(52px) scale(0.96)";

        inView(
          slot,
          (element) => {
            if (element.dataset.entered === "true") return;
            element.dataset.entered = "true";

            // Compute responsive column-based stagger for crisp row cascades
            const cols = window.innerWidth > 1024 ? (grid.classList.contains("projects-grid") ? 2 : 3) : window.innerWidth > 720 ? 2 : 1;
            const colDelay = (index % cols) * 0.095;

            animate(
              element,
              {
                opacity: [0, 1],
                y: [52, 0],
                scale: [0.96, 1],
              },
              {
                type: "spring",
                stiffness: 200,
                damping: 24,
                delay: colDelay,
              }
            );
          },
          { margin: "0px 0px -65px 0px" }
        );
      });
    });

    // B. Feature & Tech Card Hover using Motion.hover() + Spring Physics
    hover("[data-motion-hover-card]", (card) => {
      const icon = card.querySelector("[data-hover-icon]");
      const arrow = card.querySelector("[data-hover-arrow]");

      animate(card, { y: -10, scale: 1.02 }, springHover);
      if (icon) animate(icon, { scale: 1.14, rotate: -8 }, springHover);
      if (arrow) animate(arrow, { x: 5, y: -5 }, springHover);

      // Cleanup callback runs automatically on hover leave
      return () => {
        animate(card, { y: 0, scale: 1 }, springReset);
        if (icon) animate(icon, { scale: 1, rotate: 0 }, springReset);
        if (arrow) animate(arrow, { x: 0, y: 0 }, springReset);
      };
    });

    // C. Project Showcase Card Hover using Motion.hover()
    hover("[data-motion-project-card]", (card) => {
      const art = card.querySelector("[data-hover-art]");
      const arrow = card.querySelector("[data-hover-arrow]");

      animate(card, { y: -10, scale: 1.015 }, springHover);
      if (art) animate(art, { scale: 1.07 }, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
      if (arrow) animate(arrow, { x: 5, y: -5 }, springHover);

      return () => {
        animate(card, { y: 0, scale: 1 }, springReset);
        if (art) animate(art, { scale: 1 }, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
        if (arrow) animate(arrow, { x: 0, y: 0 }, springReset);
      };
    });

    // D. Tactile Spring Hover on Buttons
    hover(".motion-btn", (btn) => {
      const icon = btn.querySelector(".btn__icon");
      animate(btn, { scale: 1.045, y: -2 }, { type: "spring", stiffness: 420, damping: 20 });
      if (icon) animate(icon, { x: 2, y: -1 }, { type: "spring", stiffness: 420, damping: 20 });

      return () => {
        animate(btn, { scale: 1, y: 0 }, springReset);
        if (icon) animate(icon, { x: 0, y: 0 }, springReset);
      };
    });
  }

  // --------------------------------------------------------------------------
  // 5. Cursor-Reactive Radial Glow inside Feature & Tech Cards
  // --------------------------------------------------------------------------
  document.querySelectorAll("[data-motion-hover-card]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // --------------------------------------------------------------------------
  // 6. Interactive Project Detail Modal (Pauses/Resumes Lenis Cleanly)
  // --------------------------------------------------------------------------
  const PROJECTS = {
    aether: {
      tag: "AUDIO TECH · 2026",
      title: "Aether Acoustics",
      desc: "Dirancang untuk peluncuran headphone spasial Aether One. Setiap bab cerita disinkronkan dengan GSAP ScrollTrigger word reveal dan kartu fitur bermesin Motion spring.",
      stack: ["GSAP ScrollTrigger", "Motion Hover", "Lenis Smooth Scroll", "SVG Waveforms"],
    },
    solaris: {
      tag: "EV CONCEPT · 2026",
      title: "Solaris Mobility",
      desc: "Microsite peluncuran kendaraan listrik konsep yang menonjolkan transisi guliran halus Lenis serta interaksi kartu baterai dan aerodinamika yang responsif.",
      stack: ["Lenis Inertia", "GSAP Scrub", "Motion Spring", "Responsive Grid"],
    },
    monolith: {
      tag: "ARCHITECTURE · 2025",
      title: "Monolith Studio",
      desc: "Portofolio arsitektur dengan estetika brutalist monokrom. Tipografi besar muncul per kata saat discroll untuk memperkuat nuansa editorial kelas galeri.",
      stack: ["Word Masking", "GSAP Timeline", "Motion inView", "Editorial Layout"],
    },
    verve: {
      tag: "FINTECH UI · 2026",
      title: "Verve Treasury",
      desc: "Landing page produk treasury modern dengan fokus pada micro-interaction kartu yang cepat, elastis, dan tetap menjaga keterbacaan angka finansial.",
      stack: ["Motion Gestures", "Spring Physics", "Lenis Anchor Nav", "60 FPS Compositing"],
    },
  };

  const modalBackdrop = document.getElementById("project-modal");
  const modalPanel = document.getElementById("modal-panel");
  const modalTag = document.getElementById("modal-tag");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");
  const modalMeta = document.getElementById("modal-meta");
  const modalClose = document.getElementById("modal-close");

  function openProjectModal(projectId) {
    const data = PROJECTS[projectId];
    if (!data || !modalBackdrop) return;

    modalTag.textContent = data.tag;
    modalTitle.textContent = data.title;
    modalDesc.textContent = data.desc;
    modalMeta.innerHTML = data.stack.map((item) => `<span class="chip">${item}</span>`).join("");

    modalBackdrop.classList.add("is-open");
    modalBackdrop.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();

    if (motionAPI && !prefersReducedMotion && modalPanel) {
      motionAPI.animate(
        modalPanel,
        { opacity: [0, 1], y: [24, 0], scale: [0.95, 1] },
        { type: "spring", stiffness: 320, damping: 24 }
      );
    }
  }

  function closeProjectModal() {
    if (!modalBackdrop || !modalBackdrop.classList.contains("is-open")) return;
    modalBackdrop.classList.remove("is-open");
    modalBackdrop.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  }

  document.querySelectorAll("[data-project-id]").forEach((card) => {
    card.addEventListener("click", () => openProjectModal(card.dataset.projectId));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectModal(card.dataset.projectId);
      }
    });
  });

  if (modalClose) modalClose.addEventListener("click", closeProjectModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeProjectModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeProjectModal();
  });
})();
