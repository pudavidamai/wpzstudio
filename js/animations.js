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
  // 4. Animated gradient title — shift hue slowly
  // -------------------------------------------------------------------------
  function initGradientTitle() {
    var title = document.querySelector(".home-hero h1");
    if (!title) return;
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    // CSS handles the animation; nothing to do here.
  }

  document.addEventListener("DOMContentLoaded", function () {
    animateCounters();
    initTilt();
    initAurora();
    initGradientTitle();
  });
})();
