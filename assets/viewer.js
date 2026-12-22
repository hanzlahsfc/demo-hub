(() => {
  "use strict";

  const body = document.body;
  const frame = document.querySelector("[data-viewer-frame]");
  const overlay = document.querySelector("[data-viewer-overlay]");
  const errorPanel = document.querySelector("[data-viewer-error]");
  const timeoutMs = 20000;

  /* A direct link escapes any frame-level browser verification page (e.g.
     Vercel's bot checkpoint) where the embedded app cannot render. */
  if (frame) {
    const targetUrl = frame.src || frame.getAttribute("src") || "";
    if (targetUrl) {
      document.querySelectorAll("[data-viewer-open]").forEach((link) => {
        link.setAttribute("href", targetUrl);
      });
    }
  }

  let loaded = false;
  let overlayHidden = false;
  let timer = 0;

  const hideOverlay = () => {
    if (!overlay || overlayHidden) return;
    overlayHidden = true;
    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");
  };

  const showError = () => {
    hideOverlay();
    if (errorPanel) errorPanel.classList.add("is-visible");
  };

  const markLoaded = () => {
    if (loaded) return;
    loaded = true;
    window.clearTimeout(timer);
    if (errorPanel) errorPanel.classList.remove("is-visible");
    hideOverlay();
  };

  if (!frame) {
    hideOverlay();
  } else {
    frame.addEventListener("load", markLoaded);
    frame.addEventListener("error", showError);

    /* The frame can finish before this deferred script attaches its listener
       on a warm cache. Window load fires after every subframe has loaded. */
    if (document.readyState === "complete") {
      markLoaded();
    } else {
      window.addEventListener("load", markLoaded, { once: true });
    }

    timer = window.setTimeout(() => {
      if (!loaded) showError();
    }, timeoutMs);
  }

  /* Fullscreen is a CSS state: the bar hides and the stage grows to 100dvh.
     Both the bar button and the floating exit button share the data attribute. */
  const toggles = Array.from(document.querySelectorAll("[data-fullscreen]"));

  const setFull = (on) => {
    body.classList.toggle("is-full", on);
    toggles.forEach((button) => {
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };

  toggles.forEach((button) => {
    button.addEventListener("click", () => {
      setFull(!body.classList.contains("is-full"));
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && body.classList.contains("is-full")) {
      setFull(false);
    }
  });
})();
