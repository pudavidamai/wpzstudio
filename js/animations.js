// WPZ Studio — motion enhancements (loaded after theme.js)
// Adds: animated gradient hero, card 3D tilt, stat counters, aurora bg.
(function () {
  "use strict";

  // -------------------------------------------------------------------------
  // 1. Stat counters — count up when hero enters viewport
  // -------------------------------------------------------------------------
  function animateCounters() {
    var stats = document.querySelectorAll("[data-count]");
    if (!stats.length) return;

    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function run() {
      stats.forEach(function (el) {
        var target = parseInt(el.getAttribute("data-count"), 10) || 0;
        var suffix = el.getAttribute("data-suffix") || "";
        if (prefersReduced) { el.textContent = target + suffix; return; }

        var start = null;
        var duration = 1200;
        function step(ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / duration, 1);
          // easeOutCubic
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { run(); io.disconnect(); }
        });
      }, { threshold: 0.4 });
      var hero = document.querySelector(".home-hero");
      if (hero) io.observe(hero);
    } else {
      run();
    }
  }

  // -------------------------------------------------------------------------
  // 2. Card 3D tilt — subtle perspective follow on mouse move
  // -------------------------------------------------------------------------
  function initTilt() {
    var cards = document.querySelectorAll(".app-card");
    if (!cards.length) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    cards.forEach(function (card) {
      card.addEventListener("mousemove", function (ev) {
        var r = card.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        var tiltX = -py * 6; // degrees
        var tiltY = px * 8;
        card.style.transform =
          "perspective(900px) rotateX(" + tiltX + "deg) rotateY(" + tiltY + "deg) translateY(-4px)";
        card.style.setProperty("--tilt-glow", "1");
      });
      card.addEventListener("mouseleave", function () {
        card.style.transform = "";
        card.style.setProperty("--tilt-glow", "0");
      });
    });
  }

  // -------------------------------------------------------------------------
  // 3. Aurora background — slow drifting gradient orbs behind hero
  // -------------------------------------------------------------------------
  function initAurora() {
    var hero = document.querySelector(".home-hero");
    if (!hero) return;

    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    var orbs = document.createElement("div");
    orbs.className = "hero-aurora";
    orbs.setAttribute("aria-hidden", "true");
    hero.appendChild(orbs);
  }

  // -------------------------------------------------------------------------
  // 4. Title char stagger reveal — each character rises & blurs in on load
  // -------------------------------------------------------------------------
  function initTitleStagger() {
    var title = document.querySelector(".home-hero h1");
    if (!title) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    var text = title.textContent;
    title.innerHTML = "";
    var chars = [];
    for (var i = 0; i < text.length; i++) {
      var span = document.createElement("span");
      span.className = "title-char";
      span.textContent = text[i] === " " ? "\u00A0" : text[i];
      span.style.animationDelay = (i * 45) + "ms";
      title.appendChild(span);
      chars.push(span);
    }
  }

  // -------------------------------------------------------------------------
  // 5. Floating particles — slow-drifting dots inside the hero
  // -------------------------------------------------------------------------
  function initParticles() {
    var hero = document.querySelector(".home-hero");
    if (!hero) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    var wrap = document.createElement("div");
    wrap.className = "hero-particles";
    wrap.setAttribute("aria-hidden", "true");

    var count = 10;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "hero-particle";
      var size = 2 + Math.random() * 4;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.left = (5 + Math.random() * 90) + "%";
      p.style.bottom = (-5 + Math.random() * 20) + "%";
      p.style.animationDuration = (14 + Math.random() * 16) + "s";
      p.style.animationDelay = (-Math.random() * 20) + "s";
      wrap.appendChild(p);
    }
    hero.appendChild(wrap);
  }

  // -------------------------------------------------------------------------
  // 6. Light sweep — a diagonal glow band crossing the hero periodically
  // -------------------------------------------------------------------------
  function initLightSweep() {
    var hero = document.querySelector(".home-hero");
    if (!hero) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    var sweep = document.createElement("div");
    sweep.className = "hero-sweep";
    sweep.setAttribute("aria-hidden", "true");
    hero.appendChild(sweep);
  }

  // -------------------------------------------------------------------------
  // 7. Scroll parallax — hero content drifts & fades as you scroll down
  // -------------------------------------------------------------------------
  function initScrollParallax() {
    var hero = document.querySelector(".home-hero");
    if (!hero) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || 0;
      if (y < hero.offsetHeight) {
        var p = Math.min(y / hero.offsetHeight, 1);
        hero.style.transform = "translateY(" + (p * 40) + "px)";
        hero.style.opacity = String(1 - p * 0.55);
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", function () {
    animateCounters();
    initTilt();
    initAurora();
    initGradientTitle();
    initTitleStagger();
    initParticles();
    initLightSweep();
    initScrollParallax();
  });
})();
