/* ==========================================================================
   Cemzlah Demo Lab — data loader, grid renderer, filtering
   Dependency-free. Safe to run more than once.
   ========================================================================== */

(function () {
  "use strict";

  if (window.__cemzlahDemoHub) return;
  window.__cemzlahDemoHub = true;

  var DATA_URL = "/demos.public.json";
  var SHOT_DIR = "/assets/shots/";
  var SKELETON_COUNT = 6;

  var state = {
    demos: [],
    tags: [],
    query: "",
    tag: null,
    loaded: false
  };

  var el = {};

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  function boot() {
    el.liveCount = document.getElementById("live-count");
    el.search = document.getElementById("search");
    el.searchClear = document.getElementById("search-clear");
    el.chips = document.getElementById("chips");
    el.count = document.getElementById("count");
    el.grid = document.getElementById("grid");
    el.empty = document.getElementById("empty");
    el.reset = document.getElementById("reset");

    if (!el.search || !el.grid || !el.count) return;

    el.search.addEventListener("input", function () {
      state.query = el.search.value;
      if (el.searchClear) el.searchClear.hidden = state.query.length === 0;
      render();
    });

    if (el.searchClear) {
      el.searchClear.addEventListener("click", function () {
        el.search.value = "";
        state.query = "";
        el.searchClear.hidden = true;
        render();
        el.search.focus();
      });
    }

    if (el.reset) {
      el.reset.addEventListener("click", function () {
        clearFilters();
      });
    }

    load();
  }

  /* ---------------------------------------------------------------------
     Data
     --------------------------------------------------------------------- */

  function load() {
    state.loaded = false;
    el.grid.setAttribute("aria-busy", "true");
    setCount("Loading demos\u2026");
    if (el.empty) el.empty.hidden = true;
    showSkeletons();

    fetch(DATA_URL, { cache: "no-cache", headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var list = Array.isArray(data && data.demos) ? data.demos : [];
        state.demos = list.filter(isDemo);

        if (!state.demos.length) {
          throw new Error("No demos in payload");
        }

        state.loaded = true;
        state.tags = collectTags(state.demos);

        if (el.liveCount) {
          var n = state.demos.length;
          el.liveCount.textContent = n + (n === 1 ? " live build" : " live builds");
        }

        renderChips();
        render();
      })
      .catch(function () {
        renderError();
      });
  }

  function isDemo(item) {
    return !!item &&
      typeof item.slug === "string" && item.slug.length > 0 &&
      typeof item.name === "string" && item.name.length > 0;
  }

  function collectTags(demos) {
    var tags = [];
    demos.forEach(function (demo) {
      var list = Array.isArray(demo.tags) ? demo.tags : [];
      list.forEach(function (tag) {
        if (typeof tag === "string" && tag.length && tags.indexOf(tag) === -1) {
          tags.push(tag);
        }
      });
    });
    return tags;
  }

  /* ---------------------------------------------------------------------
     Filtering
     --------------------------------------------------------------------- */

  function matches(demo) {
    if (state.tag && (!Array.isArray(demo.tags) || demo.tags.indexOf(state.tag) === -1)) {
      return false;
    }

    var query = state.query.trim().toLowerCase();
    if (!query) return true;

    var haystack = [
      demo.name,
      demo.blurb || "",
      demo.slug,
      Array.isArray(demo.tags) ? demo.tags.join(" ") : ""
    ].join(" ").toLowerCase();

    return query.split(/\s+/).every(function (token) {
      return haystack.indexOf(token) !== -1;
    });
  }

  function clearFilters() {
    state.query = "";
    state.tag = null;

    if (el.search) el.search.value = "";
    if (el.searchClear) el.searchClear.hidden = true;

    syncChips();
    render();

    if (el.search) el.search.focus();
  }

  /* ---------------------------------------------------------------------
     Chips
     --------------------------------------------------------------------- */

  function renderChips() {
    if (!el.chips) return;
    el.chips.replaceChildren();

    var fragment = document.createDocumentFragment();
    fragment.append(buildChip("All", null));

    state.tags.forEach(function (tag) {
      fragment.append(buildChip(tag, tag));
    });

    el.chips.append(fragment);
  }

  function buildChip(label, tag) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = label;
    button.dataset.tag = tag === null ? "" : tag;
    button.setAttribute("aria-pressed", String(state.tag === tag));

    button.addEventListener("click", function () {
      state.tag = tag;
      syncChips();
      render();
    });

    return button;
  }

  function syncChips() {
    if (!el.chips) return;
    Array.prototype.forEach.call(el.chips.querySelectorAll(".chip"), function (chip) {
      var tag = chip.dataset.tag || null;
      chip.setAttribute("aria-pressed", String(tag === state.tag));
    });
  }

  /* ---------------------------------------------------------------------
     Rendering
     --------------------------------------------------------------------- */

  function render() {
    if (!state.loaded) return;

    var all = state.demos;
    var visible = all.filter(matches);

    setCount(
      "Showing " + visible.length + " of " + all.length +
      (all.length === 1 ? " demo" : " demos")
    );

    if (el.empty) el.empty.hidden = visible.length > 0;

    el.grid.replaceChildren();

    if (!visible.length) {
      el.grid.setAttribute("aria-busy", "false");
      return;
    }

    var fragment = document.createDocumentFragment();
    visible.forEach(function (demo) {
      fragment.append(buildCard(demo, all.indexOf(demo)));
    });
    el.grid.append(fragment);
    el.grid.setAttribute("aria-busy", "false");
  }

  function setCount(text) {
    if (el.count) el.count.textContent = text;
  }

  function buildCard(demo, index) {
    var card = document.createElement("a");
    card.className = "card" + (demo.featured ? " is-featured" : "");
    card.href = "/" + encodeURIComponent(demo.slug);

    /* Thumbnail ------------------------------------------------------- */

    var thumb = document.createElement("div");
    thumb.className = "thumb";

    var fallback = document.createElement("div");
    fallback.className = "thumb-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.style.background = accentGradient(demo.accent);

    var initial = document.createElement("span");
    initial.textContent = (demo.name.trim().charAt(0) || "?").toUpperCase();
    fallback.append(initial);

    var img = document.createElement("img");
    img.src = demo.shot || SHOT_DIR + demo.slug + ".png";
    img.alt = demo.name;
    img.decoding = "async";
    img.loading = index < 2 ? "eager" : "lazy";
    if (index < 2) img.setAttribute("fetchpriority", "high");

    img.addEventListener("error", function () {
      card.classList.add("is-fallback");
    });

    if (demo.featured) {
      var badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "Featured";
      thumb.append(badge);
    }

    thumb.append(img, fallback);

    if (img.complete && img.naturalWidth === 0) {
      card.classList.add("is-fallback");
    }

    /* Body ------------------------------------------------------------ */

    var body = document.createElement("div");
    body.className = "card-body";

    var name = document.createElement("h3");
    name.className = "card-name";
    name.textContent = demo.name;

    var blurb = document.createElement("p");
    blurb.className = "card-blurb";
    blurb.textContent = demo.blurb || "";

    var tags = document.createElement("ul");
    tags.className = "card-tags";
    (Array.isArray(demo.tags) ? demo.tags : []).forEach(function (tag) {
      if (!tag) return;
      var item = document.createElement("li");
      var pill = document.createElement("span");
      pill.className = "tag";
      pill.textContent = tag;
      item.append(pill);
      tags.append(item);
    });

    var foot = document.createElement("div");
    foot.className = "card-foot";

    var label = document.createElement("span");
    label.className = "open-label";
    label.textContent = "Open demo";

    var arrow = document.createElement("span");
    arrow.className = "card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" focusable="false">' +
      '<path d="M7 17 17 7M9 7h8v8" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>';

    foot.append(label, arrow);
    body.append(name, blurb, tags, foot);
    card.append(thumb, body);

    return card;
  }

  /* ---------------------------------------------------------------------
     Loading + failure states
     --------------------------------------------------------------------- */

  function showSkeletons() {
    el.grid.replaceChildren();
    var fragment = document.createDocumentFragment();

    for (var i = 0; i < SKELETON_COUNT; i += 1) {
      var card = document.createElement("div");
      card.className = "sk-card";
      card.setAttribute("aria-hidden", "true");
      card.innerHTML =
        '<div class="sk sk-thumb"></div>' +
        '<div class="sk-body">' +
          '<div class="sk sk-line is-title"></div>' +
          '<div class="sk sk-line is-short"></div>' +
          '<div class="sk sk-line is-tiny"></div>' +
        '</div>';
      fragment.append(card);
    }

    el.grid.append(fragment);
  }

  function renderError() {
    state.loaded = false;
    setCount("Demos unavailable");
    if (el.empty) el.empty.hidden = true;
    el.grid.setAttribute("aria-busy", "false");
    el.grid.replaceChildren();

    var panel = document.createElement("div");
    panel.className = "state";

    var kicker = document.createElement("p");
    kicker.className = "state-kicker";
    kicker.textContent = "Connection";

    var title = document.createElement("p");
    title.className = "state-title";
    title.textContent = "We couldn't load the demo list.";

    var text = document.createElement("p");
    text.className = "state-text";
    text.textContent =
      "The directory is offline for a moment. Check your connection and give it another try.";

    var retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn";
    retry.textContent = "Try again";
    retry.addEventListener("click", function () {
      load();
    });

    panel.append(kicker, title, text, retry);
    el.grid.append(panel);
  }

  /* ---------------------------------------------------------------------
     Fallback gradient (uses the demo's accent colour)
     --------------------------------------------------------------------- */

  function accentGradient(accent) {
    var rgb = parseHex(accent) || [18, 26, 35];
    var top = rgb.map(function (channel) {
      return Math.round(channel + (255 - channel) * 0.14);
    });
    var bottom = rgb.map(function (channel) {
      return Math.round(channel * 0.4);
    });

    return "radial-gradient(125% 135% at 18% 6%, rgb(" + top.join(",") + ") 0%, " +
      "rgb(" + rgb.join(",") + ") 44%, rgb(" + bottom.join(",") + ") 100%)";
  }

  function parseHex(value) {
    var hex = String(value || "").trim().replace(/^#/, "");
    if (hex.length === 3) {
      hex = hex.charAt(0) + hex.charAt(0) +
        hex.charAt(1) + hex.charAt(1) +
        hex.charAt(2) + hex.charAt(2);
    }
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;

    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16)
    ];
  }
})();

/* Clear any service worker / cache storage left by an older app on this origin */
(() => {
  if (typeof navigator === "undefined") return;
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((list) => {
      list.forEach((registration) => { registration.unregister().catch(() => {}); });
    }).catch(() => {});
  }
  if (typeof caches !== "undefined") {
    caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))).catch(() => {});
  }
})();
