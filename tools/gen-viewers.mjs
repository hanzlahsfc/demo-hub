#!/usr/bin/env node
/**
 * Generates one full-screen viewer page per demo at the hub root.
 * Usage: node tools/gen-viewers.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const hubRoot = resolve(scriptDir, "..");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

async function findDataFile() {
  const candidates = [
    resolve(process.cwd(), "demos.json"),
    join(scriptDir, "..", "demos.json"),
    join(scriptDir, "..", "..", "demos.json"),
  ];

  for (const candidate of candidates) {
    try {
      await readFile(candidate, "utf8");
      return candidate;
    } catch {
      // try the next location
    }
  }

  throw new Error(
    `Could not find demos.json. Looked in:\n${candidates.map((p) => `  - ${p}`).join("\n")}`
  );
}

function validateDemo(demo) {
  if (!demo || typeof demo !== "object") {
    throw new Error("Every entry in demos.json must be an object.");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(demo.slug || "")) {
    throw new Error(`Invalid slug: ${JSON.stringify(demo.slug)}`);
  }
  for (const key of ["name", "blurb", "url"]) {
    if (typeof demo[key] !== "string" || demo[key].trim() === "") {
      throw new Error(`Demo "${demo.slug}" is missing a valid "${key}".`);
    }
  }
  if (!Array.isArray(demo.tags)) demo.tags = [];
}

function renderPage(demo) {
  const name = escapeHtml(demo.name);
  const blurb = escapeHtml(demo.blurb);
  const src = escapeHtml(demo.src || demo.url);
  const tag = demo.tags.length ? escapeHtml(demo.tags[0]) : "";
  const title = `${name} - Cemzlah Demo Lab`;
  const pagePath = `/${demo.slug}`;

  const tagPill = tag ? `\n      <span class="topbar__tag">${tag}</span>` : "";

  const powered = demo.poweredBy
    ? `\n  <a class="powered" href="https://cemzlah.com" target="_blank" rel="noopener noreferrer">Powered by <strong>Cemzlah</strong></a>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#FFFFFF">
  <meta name="color-scheme" content="light">
  <title>${title}</title>
  <meta name="description" content="${blurb}">
  <link rel="stylesheet" href="/assets/viewer.css">
  <noscript>
    <style>
      .viewer-overlay { display: none !important; }
      .viewer-error { display: none !important; }
    </style>
  </noscript>
</head>
<body>
  <header class="topbar">
    <a class="topbar__logo" href="/" aria-label="All demos">
      <img src="/assets/cemzlah/logo.png" alt="" width="34" height="34" decoding="async">
    </a>

    <div class="topbar__center">
      <h1 class="topbar__name" title="${name}">${name}</h1>${tagPill}
    </div>

    <div class="topbar__actions">
      <button class="fs-btn" type="button" data-fullscreen aria-pressed="false" aria-label="Toggle full screen">
        <svg class="fs-btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 9V4h5"></path>
          <path d="M20 9V4h-5"></path>
          <path d="M4 15v5h5"></path>
          <path d="M20 15v5h-5"></path>
        </svg>
        <span class="fs-btn__label">Full screen</span>
      </button>
      <a class="all-link" href="/">All demos</a>
    </div>
  </header>

  <main class="stage">
    <iframe
      class="frame"
      data-viewer-frame
      src="${src}"
      title="${name}"
      loading="eager"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="clipboard-write; fullscreen; autoplay"></iframe>

    <div class="viewer-overlay" data-viewer-overlay role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      <p class="viewer-overlay__text">
        <span class="viewer-overlay__kicker">Loading</span>
        <strong class="viewer-overlay__name">${name}</strong>
      </p>
    </div>

    <div class="viewer-error" data-viewer-error role="alert">
      <div class="viewer-error__inner">
        <span class="viewer-error__kicker">Connection issue</span>
        <p class="viewer-error__title">${name}</p>
        <p class="viewer-error__text">The demo did not load. Give it a moment and try again.</p>
        <a class="viewer-error__link" href="${pagePath}">Try again</a>
      </div>
    </div>
  </main>

  <button class="viewer-restore" type="button" data-fullscreen aria-pressed="false" aria-label="Exit full screen" title="Exit full screen">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M9 4v5H4"></path>
      <path d="M15 4v5h5"></path>
      <path d="M9 20v-5H4"></path>
      <path d="M15 20v-5h5"></path>
    </svg>
  </button>
${powered}
  <script src="/assets/viewer.js" defer></script>
</body>
</html>
`;
}

async function main() {
  const dataPath = await findDataFile();
  const raw = await readFile(dataPath, "utf8");

  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new Error(`demos.json is not valid JSON: ${error.message}`);
  }

  const demos = Array.isArray(data) ? data : data.demos;
  if (!Array.isArray(demos) || demos.length === 0) {
    throw new Error("demos.json does not contain a non-empty \"demos\" array.");
  }

  const seen = new Set();
  let written = 0;

  for (const demo of demos) {
    validateDemo(demo);
    if (seen.has(demo.slug)) {
      throw new Error(`Duplicate slug in demos.json: ${demo.slug}`);
    }
    seen.add(demo.slug);

    const outPath = join(hubRoot, `${demo.slug}.html`);
    await writeFile(outPath, renderPage(demo), "utf8");
    written += 1;
    console.log(`wrote ${demo.slug}.html`);
  }

  console.log(`\nDone: ${written} viewer page${written === 1 ? "" : "s"} generated from ${dataPath}`);
}

main().catch((error) => {
  console.error(`gen-viewers failed: ${error.message}`);
  process.exitCode = 1;
});
