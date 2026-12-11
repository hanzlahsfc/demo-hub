(() => {
  "use strict";

  const overlay = document.querySelector("[data-viewer-overlay]");
  const errorPanel = document.querySelector("[data-viewer-error]");
  const frame = document.querySelector("[data-viewer-frame]");
  const timeoutMs = 20000;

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

  if (!frame) {
    hideOverlay();
    return;
  }

  frame.addEventListener("load", () => {
    loaded = true;
    window.clearTimeout(timer);
    if (errorPanel) errorPanel.classList.remove("is-visible");
    hideOverlay();
  });

  frame.addEventListener("error", showError);

  timer = window.setTimeout(() => {
    hideOverlay();
    if (!loaded) showError();
  }, timeoutMs);
})();

/* Full screen toggle (hides the bar, no navigation) */
(() => {
  const button = document.querySelector("[data-fullscreen]");
  if (!button) return;
  button.addEventListener("click", () => {
    const isFull = document.body.classList.toggle("is-full");
    button.setAttribute("aria-pressed", isFull ? "true" : "false");
  });
})();
