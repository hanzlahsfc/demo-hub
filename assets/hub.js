/* ==========================================================================
   Cemzlah Demo Lab
   Navigation state, scroll reveal, anchor scrolling and hero parallax.
   Dependency-free. Runs once.
   ========================================================================== */

(function () {
  "use strict";

  var doc = document;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function ready(fn) {
    if (doc.readyState === "loading") {
      doc.addEventListener("DOMContentLoaded", fn, { once: true });
    } else {
      fn();
    }
  }

  ready(function () {
    initNav();
    initMobileMenu();
    initReveal();
    initAnchors();
    initHeroParallax();
  });

  /* Navigation: shrink after 40px of scroll. */

  function initNav() {
    var nav = doc.querySelector(".demo-nav");
    if (!nav) return;

    var ticking = false;

    function update() {
      ticking = false;
      nav.classList.toggle("scrolled", window.scrollY > 40);
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    update();
  }

  /* Mobile navigation: the panel, scrim, scroll lock and Escape key. */

  function initMobileMenu() {
    var nav = doc.querySelector(".demo-nav");
    var button = doc.querySelector(".hamburger");
    var links = doc.getElementById("nav-links");
    if (!nav || !button || !links) return;

    var backdrop = null;

    function setOpen(open) {
      links.classList.toggle("open", open);
      button.classList.toggle("open", open);
      button.setAttribute("aria-expanded", open ? "true" : "false");
      doc.body.style.overflow = open ? "hidden" : "";

      if (open && !backdrop) {
        backdrop = doc.createElement("div");
        backdrop.className = "nav-backdrop";
        backdrop.setAttribute("aria-hidden", "true");
        backdrop.addEventListener("click", function () {
          setOpen(false);
        });
        nav.appendChild(backdrop);
      } else if (!open && backdrop) {
        nav.removeChild(backdrop);
        backdrop = null;
      }
    }

    button.addEventListener("click", function () {
      setOpen(!links.classList.contains("open"));
    });

    links.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) setOpen(false);
    });
  }

  /* Reveal on scroll, with a non-animated fallback. */

  function initReveal() {
    var items = Array.prototype.slice.call(doc.querySelectorAll(".reveal"));
    if (!items.length) return;

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      items.forEach(function (item) {
        item.classList.add("visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* Smooth anchor scrolling for in-page links. */

  function initAnchors() {
    var links = Array.prototype.slice.call(doc.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;

    links.forEach(function (link) {
      link.addEventListener("click", function (event) {
        var href = link.getAttribute("href");
        if (!href || href === "#") return;

        var id = href.slice(1);
        if (!id) return;

        var target = doc.getElementById(id);
        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({
          behavior: reduceMotion.matches ? "auto" : "smooth",
          block: "start",
        });

        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
          target.addEventListener(
            "blur",
            function () {
              target.removeAttribute("tabindex");
            },
            { once: true }
          );
        }

        target.focus({ preventScroll: true });
      });
    });
  }

  /* Hero parallax. The outer layer moves with the cursor, the inner layer
     keeps its float animation, so the two transforms stay independent. */

  function initHeroParallax() {
    var hero = doc.querySelector(".hero");
    if (!hero) return;

    var layers = Array.prototype.slice.call(
      hero.querySelectorAll(".hero-shape[data-depth]")
    );
    if (!layers.length) return;

    if (reduceMotion.matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if ("ontouchstart" in window) return;

    var frame = null;
    var pointerX = 0;
    var pointerY = 0;

    function render() {
      frame = null;

      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var x = (pointerX - rect.left) / rect.width - 0.5;
      var y = (pointerY - rect.top) / rect.height - 0.5;

      layers.forEach(function (layer) {
        var depth = parseFloat(layer.getAttribute("data-depth")) || 1;
        var offsetX = x * depth * -46;
        var offsetY = y * depth * -46;
        layer.style.transform =
          "translate3d(" + offsetX + "px, " + offsetY + "px, 0)";
      });
    }

    function onMove(event) {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frame !== null) return;
      frame = window.requestAnimationFrame(render);
    }

    function reset() {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      layers.forEach(function (layer) {
        layer.style.transform = "";
      });
    }

    hero.addEventListener("mousemove", onMove, { passive: true });
    hero.addEventListener("mouseleave", reset);
  }
})();
