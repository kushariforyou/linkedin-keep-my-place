// ==UserScript==
// @name         LinkedIn Jobs - Keep My Place
// @namespace    https://github.com/kushariforyou
// @version      1.1.3
// @description  Opens the full job description automatically, and keeps it open and your place saved when you switch tabs and come back.
// @match        https://www.linkedin.com/*
// @run-at       document-start
// @updateURL    https://raw.githubusercontent.com/kushariforyou/linkedin-keep-my-place/main/linkedin-keep-my-place.user.js
// @downloadURL  https://raw.githubusercontent.com/kushariforyou/linkedin-keep-my-place/main/linkedin-keep-my-place.user.js
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // LinkedIn refreshes the job when the tab becomes visible again, which closes
  // the expanded description. Hiding that event from the page prevents it.
  const BLOCK_REFRESH = true;

  // Open the full "About the job" text on every job without clicking "more".
  const AUTO_EXPAND = true;

  // Backup: if the description gets collapsed some other way while you're away,
  // re-open it and go back to the saved position. Watches for this long.
  const RESTORE_WINDOW_MS = 10000;

  const BOX = '[data-testid="expandable-text-box"]';
  const MORE = '[data-testid="expandable-text-button"]';

  // LinkedIn focuses the text when it opens, which draws a blue outline around it.
  const noOutline = new CSSStyleSheet();
  noOutline.replaceSync(`${BOX}:focus { outline: none !important; }`);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, noOutline];

  let saved = null;
  let timer = null;

  // LinkedIn changes pages without reloading, so check the address each time.
  // It can also render inside a same-origin frame, so use the top address.
  function pageUrl() {
    try { return window.top.location; } catch (e) { return window.location; }
  }
  const onJobsPage = () => pageUrl().pathname.startsWith('/jobs');
  const jobKey = () => {
    const url = pageUrl();
    return url.pathname + '|' + (new URLSearchParams(url.search).get('currentJobId') || '');
  };

  const scroller = () => {
    const main = document.getElementById('workspace');
    return main && main.scrollHeight > main.clientHeight ? main : document.scrollingElement;
  };

  // A box with no "more" button inside it is fully open.
  const boxes = () => [...document.querySelectorAll(BOX)];
  const boxId = (box) => box.textContent.trim().slice(0, 80);

  // LinkedIn focuses the text after opening it, which scrolls the page to it.
  // Ignoring that focus call opens the text without moving the page.
  function openBox(box) {
    box.focus = () => {};
    box.querySelector(MORE).click();
  }

  function save() {
    clearInterval(timer);
    const el = scroller();
    saved = {
      job: jobKey(),
      top: el ? el.scrollTop : 0,
      open: new Set(boxes().filter((b) => !b.querySelector(MORE)).map(boxId)),
    };
  }

  function watchAndRestore() {
    clearInterval(timer);
    if (!saved) return;
    const state = saved;
    const stopAt = Date.now() + RESTORE_WINDOW_MS;

    // Once you scroll or click yourself, never move the page under you.
    let userMoved = false;
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const onInput = () => { userMoved = true; };
    inputs.forEach((t) => window.addEventListener(t, onInput, { capture: true, passive: true }));

    const stop = () => {
      clearInterval(timer);
      inputs.forEach((t) => window.removeEventListener(t, onInput, { capture: true }));
    };

    timer = setInterval(() => {
      if (Date.now() > stopAt || document.hidden || jobKey() !== state.job) return stop();
      const closed = boxes().filter((b) => state.open.has(boxId(b)) && b.querySelector(MORE));
      if (!closed.length) return;
      closed.forEach(openBox);
      if (!userMoved) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const el = scroller();
          if (el && !userMoved) el.scrollTop = state.top;
        }));
      }
    }, 150);
  }

  // Each description is opened once per job. Only the first box on the page is
  // the job description; later ones (such as "About the company") are left alone.
  let expandedJob = null;
  function autoExpand() {
    if (!onJobsPage()) { expandedJob = null; return; }
    const job = jobKey();
    if (job === expandedJob) return;
    const box = document.querySelector(BOX);
    if (!box || !box.querySelector(MORE)) return;
    openBox(box);
    // Only count it as done once the button is gone, since a click made before
    // LinkedIn finishes loading does nothing. Otherwise the next tick retries.
    setTimeout(() => {
      const now = document.querySelector(BOX);
      if (now && !now.querySelector(MORE) && jobKey() === job) expandedJob = job;
    }, 200);
  }
  if (AUTO_EXPAND) setInterval(autoExpand, 400);

  // Capture on window at document-start, so this runs before LinkedIn's listeners.
  window.addEventListener('visibilitychange', (event) => {
    if (!onJobsPage()) return;
    if (BLOCK_REFRESH) event.stopImmediatePropagation();
    if (document.hidden) save();
    else watchAndRestore();
  }, true);
})();
