/* ==========================================================================
   Earthmai Foundation — polish layer (motion)
   Loaded with `defer` on every page, after the page's own scripts.
     • Header gains a soft shadow once the page scrolls
     • Thin orange→green scroll-progress bar along the top edge
     • Content blocks rise into view as they scroll in (staggered in grids)
     • Click ripple on the main buttons
   Everything is skipped for visitors who prefer reduced motion, and the
   reveal uses the Web Animations API (opacity + the `translate` property),
   so it never overrides the page's own transforms, transitions or classes.
   ========================================================================== */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header shadow + scroll progress ---------- */
  const header = document.querySelector(".site-header");
  const bar = document.createElement("div");
  bar.className = "fx-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("fx-scrolled", y > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- hamburger: animated burger lines + the line that leads the curtain ----------
     (the open/close choreography itself is in earthmai-polish.css, section 5) */
  const menuBtnEl = document.getElementById("menuBtn");
  if (menuBtnEl && document.getElementById("drawer")) {
    menuBtnEl.innerHTML = '<span class="fx-burger" aria-hidden="true"><i></i><i></i><i></i></span>';
    const menuLine = document.createElement("div");
    menuLine.className = "fx-menu-line";
    menuLine.setAttribute("aria-hidden", "true");
    document.body.appendChild(menuLine);
  }

  /* ---------- menu items whose page isn't built yet (e.g. Campaigns) ---------- */
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-soon]");
    if (!link) return;
    e.preventDefault();
    let toast = document.getElementById("toast") || document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = `${link.dataset.soon} page is coming soon.`;
    toast.classList.add("show");
    clearTimeout(toast._fxTimer);
    toast._fxTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  });

  /* ---------- site search ----------
     The header search looks through "earthmai-search-index.js" (built from the
     site's own pages by build-search-index.ps1), so it only finds what exists on
     this website. Results appear as you type; Enter / ↑ ↓ / Esc work too. */
  const ASSET_BASE = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "") || "Assets%20Folder/";
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9%+&]+/g, " ").trim();
  const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // find text on the current page, open it if it's inside a closed <details>, scroll to it and flash it
  function findOnPage(text) {
    const want = norm(text);
    if (!want) return false;
    const root = document.querySelector("main") || document.body;
    let exact = null, partial = null;
    for (const el of root.querySelectorAll("h1, h2, h3, h4, h5, summary, b, strong, figcaption, p, li, span, a, button")) {
      if (el.closest("[hidden], .site-header, .site-footer, .menu-panel") || !el.getClientRects().length) continue;
      const t = norm(el.textContent);
      if (t === want) { exact = el; break; }
      if (!partial && t.includes(want) && t.length < want.length * 4) partial = el;
    }
    const target = exact || partial;
    if (!target) return false;
    const details = target.closest("details");
    if (details && !details.open) details.open = true;
    const step = target.closest(".grow-step");
    if (step) {
      // the "how a tree takes root" story: steps sit at the start, middle and end of the pinned travel
      const sec = step.closest(".grow"), sticky = sec.querySelector(".grow-sticky");
      const all = [...sec.querySelectorAll(".grow-step")], i = all.indexOf(step);
      const travel = sec.offsetHeight - sticky.offsetHeight;
      const start = sec.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(sticky).top) || 0);
      window.scrollTo({ top: start + travel * i / Math.max(1, all.length - 1), behavior: reduceMotion ? "auto" : "smooth" });
    } else {
      target.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    }
    target.classList.remove("fx-found");
    void target.offsetWidth;
    target.classList.add("fx-found");
    setTimeout(() => target.classList.remove("fx-found"), 2800);
    return true;
  }

  // arriving from a search result: page.html?find=Some%20heading
  const findParam = new URLSearchParams(location.search).get("find");
  if (findParam) {
    const url = new URL(location.href);
    url.searchParams.delete("find");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    setTimeout(() => findOnPage(findParam), 350);
  }

  const oldForm = document.getElementById("searchForm");
  if (oldForm) {
    const form = oldForm.cloneNode(true); // drops each page's old keyword-only handler
    oldForm.replaceWith(form);
    const input = form.querySelector("input");
    const panel = document.createElement("div");
    panel.className = "fx-search-panel";
    panel.id = "fxSearchList";
    panel.setAttribute("role", "listbox");
    panel.hidden = true;
    form.appendChild(panel);
    Object.entries({ autocomplete: "off", role: "combobox", "aria-autocomplete": "list", "aria-controls": "fxSearchList", "aria-expanded": "false" })
      .forEach(([k, v]) => input.setAttribute(k, v));

    const TYPE_LABEL = { Page: "Page", Section: "Section", FAQ: "FAQ", Gallery: "Gallery", Event: "Event", Blog: "Article", Story: "Showcase story", Person: "Trustee", Report: "Report" };
    const TYPE_BOOST = { Page: 8, Person: 6, Event: 4, Blog: 4, FAQ: 3, Gallery: 2, Report: 2 };
    let index = null, loading = null, results = [], active = -1, terms = [];

    function loadIndex() {
      if (index) return Promise.resolve(index);
      if (!loading) loading = new Promise((resolve) => {
        const done = () => {
          index = (window.EARTHMAI_SEARCH || []).map((e) => Object.assign({ _t: norm(e.t), _k: norm(e.k), _s: norm(e.s), _p: norm(e.p) }, e));
          resolve(index);
        };
        if (window.EARTHMAI_SEARCH) return done();
        const s = document.createElement("script");
        s.src = ASSET_BASE + "earthmai-search-index.js";
        s.onload = done;
        s.onerror = done;
        document.head.appendChild(s);
      });
      return loading;
    }

    function search(q) {
      terms = norm(q).split(" ").filter(Boolean);
      if (!terms.length) return [];
      const phrase = terms.join(" ");
      const scored = [];
      for (const e of index) {
        let score = 0;
        for (const w of terms) {
          let s = 0;
          if (e._t.startsWith(w)) s += 40;
          if (new RegExp("(^| )" + escRe(w)).test(e._t)) s += 25;
          else if (e._t.includes(w)) s += 12;
          if (e._k.includes(w)) s += 10;
          if (e._p.includes(w)) s += 6;
          if (e._s.includes(w)) s += 5;
          if (!s) { score = 0; break; } // every word must match somewhere
          score += s;
        }
        if (!score) continue;
        if (e._t === phrase) score += 60;
        else if (e._t.includes(phrase)) score += 20;
        scored.push([score + (TYPE_BOOST[e.y] || 0), e]);
      }
      return scored.sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]);
    }

    function highlight(text) {
      const safe = escHtml(text);
      const parts = terms.filter((w) => w.length > 1).sort((a, b) => b.length - a.length).map(escRe);
      return parts.length ? safe.replace(new RegExp("(" + parts.join("|") + ")", "gi"), "<mark>$1</mark>") : safe;
    }

    function setOpen(open) {
      panel.hidden = !open;
      input.setAttribute("aria-expanded", String(open));
      if (!open) input.removeAttribute("aria-activedescendant");
    }

    function render() {
      const q = input.value.trim();
      active = -1;
      if (!q) return setOpen(false);
      results = search(q);
      if (!results.length) {
        panel.innerHTML = `<p class="fx-search-empty">Nothing on this site matches “${escHtml(q)}”. Try <button type="button" data-try="trees">trees</button>, <button type="button" data-try="beach">beach</button> or <button type="button" data-try="volunteer">volunteer</button>.</p>`;
      } else {
        panel.innerHTML = results.map((e, i) => `
          <a class="fx-search-item" role="option" id="fxopt-${i}" href="${escHtml(e.u)}" data-i="${i}">
            <span class="fx-search-meta">${escHtml(e.p)} · ${escHtml(TYPE_LABEL[e.y] || e.y)}</span>
            <span class="fx-search-title">${highlight(e.t)}</span>
            ${e.s ? `<span class="fx-search-snip">${highlight(e.s)}</span>` : ""}
          </a>`).join("") +
          `<div class="fx-search-foot"><span>${results.length} result${results.length > 1 ? "s" : ""} on this site</span><span>↑ ↓ to move · Enter to open · Esc to close</span></div>`;
      }
      setOpen(true);
    }

    function setActive(i) {
      const items = panel.querySelectorAll(".fx-search-item");
      if (!items.length) return;
      active = (i + items.length) % items.length;
      items.forEach((it, k) => { it.classList.toggle("is-active", k === active); it.setAttribute("aria-selected", String(k === active)); });
      input.setAttribute("aria-activedescendant", items[active].id);
      items[active].scrollIntoView({ block: "nearest" });
    }

    function go(entry) {
      if (!entry) return;
      setOpen(false);
      const url = new URL(entry.u, location.href);
      const find = url.searchParams.get("find");
      url.searchParams.delete("find");
      // a result on this same page: just scroll there, no reload
      if (find && url.pathname === location.pathname && url.search === location.search) {
        if (findOnPage(find)) return;
      }
      location.href = entry.u;
    }

    input.addEventListener("input", () => loadIndex().then(render));
    input.addEventListener("focus", () => { if (input.value.trim()) loadIndex().then(render); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (panel.hidden) return loadIndex().then(render);
        setActive(active + (e.key === "ArrowDown" ? 1 : -1));
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      loadIndex().then(() => {
        if (active < 0) render();
        go(results[active >= 0 ? active : 0]);
      });
    });
    panel.addEventListener("mousemove", (e) => {
      const it = e.target.closest(".fx-search-item");
      if (it && +it.dataset.i !== active) setActive(+it.dataset.i);
    });
    panel.addEventListener("click", (e) => {
      const tryBtn = e.target.closest("[data-try]");
      if (tryBtn) { input.value = tryBtn.dataset.try; input.focus(); return render(); }
      const it = e.target.closest(".fx-search-item");
      if (it) { e.preventDefault(); go(results[+it.dataset.i]); }
    });
    document.addEventListener("pointerdown", (e) => { if (!form.contains(e.target)) setOpen(false); });

    // phones: the bar is hidden, so a magnifier button in the header opens it
    const actions = document.querySelector(".header-actions");
    if (actions) {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "icon-btn fx-search-toggle";
      toggle.setAttribute("aria-label", "Search the site");
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
      actions.insertBefore(toggle, actions.firstChild);
      const setSearchOpen = (open) => {
        document.body.classList.toggle("fx-search-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        if (open) setTimeout(() => input.focus(), 30);
        else setOpen(false);
      };
      toggle.addEventListener("click", () => setSearchOpen(!document.body.classList.contains("fx-search-open")));
      document.addEventListener("pointerdown", (e) => {
        if (document.body.classList.contains("fx-search-open") && !form.contains(e.target) && !toggle.contains(e.target)) setSearchOpen(false);
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Escape") setSearchOpen(false); });
    }
    // "/" focuses the search from anywhere on the page
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  if (reduceMotion) return;

  /* ---------- click ripple ---------- */
  const RIPPLE = ".btn, .big-btn, .dn-pay, .dn-btn, .cf-submit, .sc-submit, .bl-sub button, .vt-back, .evp-go, .evp-ics";
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(RIPPLE);
    if (!btn || btn.disabled) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "fx-ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    btn.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove(), { once: true });
  });

  /* ---------- scroll reveal ---------- */
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

  const main = document.querySelector("main") || document.body;
  const OFF_LIMITS = ".site-header, .site-footer, .menu-panel, .drawer-backdrop, .modal, .toast, dialog, [class*='overlay'], [role='dialog'], [data-fx-skip]";
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META", "BR", "HR", "INPUT", "SELECT", "TEXTAREA"]);
  const targets = new Map(); // element -> stagger index
  const viewportH = window.innerHeight;

  const ownsReveal = (el) => el.classList.contains("reveal") || el.closest(".reveal") || el.querySelector(".reveal");
  const insideTarget = (el) => {
    for (let p = el.parentElement; p && p !== main; p = p.parentElement) if (targets.has(p)) return true;
    return false;
  };
  // A "plain" box has no surface of its own (no fill, border or shadow): it is
  // layout, so its children are what should move. A box with a surface is a card.
  const isPlain = (cs) =>
    (cs.backgroundColor === "transparent" || cs.backgroundColor === "rgba(0, 0, 0, 0)") &&
    cs.backgroundImage === "none" &&
    cs.boxShadow === "none" &&
    !parseFloat(cs.borderTopWidth) && !parseFloat(cs.borderRightWidth) &&
    !parseFloat(cs.borderBottomWidth) && !parseFloat(cs.borderLeftWidth);

  const consider = (el, index) => {
    if (SKIP_TAGS.has(el.tagName) || el.closest(OFF_LIMITS) || ownsReveal(el) || insideTarget(el)) return;
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" || cs.position === "sticky") return;
    if (cs.animationName && cs.animationName !== "none") return; // already animates itself
    targets.set(el, index);
  };

  const visit = (el, depth, index) => {
    if (SKIP_TAGS.has(el.tagName) || el.closest(OFF_LIMITS)) return;
    const kids = [...el.children];
    if (depth > 6 || !kids.length) return consider(el, index);
    const cs = getComputedStyle(el);
    const plain = isPlain(cs);
    const structural = /^(SECTION|ARTICLE|MAIN)$/.test(el.tagName) || el.classList.contains("container");
    const group = kids.length >= 2 && kids.length <= 24 && /(grid|flex)/.test(cs.display);
    const tall = kids.length >= 2 && el.offsetHeight > viewportH * 0.9;

    if (structural) return kids.forEach((k) => visit(k, depth + 1, 0)); // sections: look inside
    if (group && plain) return kids.forEach((k, i) => consider(k, i));   // layout grid: stagger its items
    if (tall && plain) return kids.forEach((k) => visit(k, depth + 1, 0)); // tall wrapper: look inside
    consider(el, index);                                                   // a card or block: move as one
  };
  [...main.children].forEach((child) => visit(child, 0, 0));
  if (!targets.size) return;

  const KEYFRAMES = [
    { opacity: 0, translate: "0 26px" },
    { opacity: 1, translate: "0 0" },
  ];
  const animations = new Map();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const anim = animations.get(entry.target);
      io.unobserve(entry.target);
      if (!anim) return;
      anim.play();
      anim.finished.then(() => anim.cancel()).catch(() => {});
      animations.delete(entry.target);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });

  targets.forEach((index, el) => {
    const anim = el.animate(KEYFRAMES, {
      duration: 750,
      delay: Math.min(index, 6) * 80,
      easing: "cubic-bezier(.22,.8,.24,1)",
      fill: "both",
    });
    anim.pause(); // holds the first frame until the block scrolls into view
    animations.set(el, anim);
    io.observe(el);
  });

  // Never leave content hidden when printing or if something goes wrong.
  const revealAll = () => {
    animations.forEach((anim) => anim.cancel());
    animations.clear();
    io.disconnect();
  };
  window.addEventListener("beforeprint", revealAll);
  window.addEventListener("pagehide", revealAll);
})();
