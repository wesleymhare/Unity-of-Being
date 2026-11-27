/* ============================================================================
   TPF SAVES — the hollow star, site-wide.

   Sits next to the share control on every entry the site renders and gives the
   reader two things to do with it:

     favourites   a plain bookmark. Shows up in Saved on the front page.
     checklist    a thing to actually do, with an optional repeat — uncheck
                  itself again after a day, two days, a week or a month, so a
                  recurring task comes back round instead of being done once
                  and forgotten.

   Two deliberate constraints, both of which are the point rather than a
   limitation:

   1. NOTHING LEAVES THE BROWSER. No account, no server, no sync, no analytics.
      Opt Out tells people to de-Google; a site that then kept a server-side
      record of their activism would be indefensible. Everything is in this
      one visitor's localStorage, they can export it, and they can wipe it in
      one click.

   2. THE STAR LEDGER ONLY EVER COUNTS UP. The total of things done here
      never resets and never shows a red number. A blank fortnight is a
      blank fortnight, not a failure.
      The optional game (tpf_game.js, the controller in the topbar) is a
      separate thing with its own storage key. It gives points when an item
      here is checked off, and it has a day streak that restarts after a
      missed day. Turning the game off, or wiping it, leaves this ledger as
      it is. This file only tells the game that an item was done; it does
      not change how anything here is stored.

   Wiring a tool is one line, because the hook is the share button that tool
   already renders rather than anything about its own markup:

     <script src="tpf_saves.js"></script>
     TPFSaves.autoPaint("dcha", {nameSel:".org-name"});

   A MutationObserver handles re-renders, so a tool that repaints on every
   keystroke needs no further cooperation.
   ========================================================================= */
(function () {
  "use strict";

  var KEY = "tpf-saves";
  var EVERY = [
    {v: 0,        t: "Doesn't repeat"},
    {v: 86400,    t: "Comes back daily"},
    {v: 172800,   t: "Comes back every 2 days"},
    {v: 604800,   t: "Comes back weekly"},
    {v: 2592000,  t: "Comes back monthly"}
  ];

  var store = null;
  var painted = 0;

  /* ── storage ─────────────────────────────────────────────────────────────
     Every read and write is wrapped: a private window, cleared site data or
     blocked storage all throw, and none of them should take a page down.   */
  function blank() { return {v: 1, favs: {}, checks: {}, done: 0, days: {}}; }

  function load() {
    if (store) return store;
    try {
      var raw = localStorage.getItem(KEY);
      store = raw ? JSON.parse(raw) : blank();
    } catch (e) { store = blank(); }
    if (!store || typeof store !== "object") store = blank();
    ["favs", "checks", "days"].forEach(function (k) { if (!store[k]) store[k] = {}; });
    if (typeof store.done !== "number") store.done = 0;
    remap();
    sweep();
    return store;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); }
    catch (e) { /* full, blocked, or private — the session still works */ }
  }

  /* Records get merged, and eleven were merged in 2.2 alone. entities.json
     already carries the retired->canonical map for ?share= redirects, so run
     saved ids through it rather than letting bookmarks quietly vanish. */
  function remap() {
    var reg = window.TPFRegistry && TPFRegistry.raw && TPFRegistry.raw();
    var m = reg && reg.registry && reg.registry._merged;
    if (!m) return;
    ["favs", "checks"].forEach(function (coll) {
      Object.keys(store[coll]).forEach(function (k) {
        var rec = store[coll][k];
        if (!rec || !m[rec.id]) return;
        var moved = Object.assign({}, rec, {id: m[rec.id]});
        var nk = key(moved.tool, moved.id);
        delete store[coll][k];
        if (!store[coll][nk]) store[coll][nk] = moved;
      });
    });
    save();
  }

  /* The repeat. A checked item whose interval has elapsed comes back. */
  function sweep() {
    var now = Date.now(), changed = false;
    Object.keys(store.checks).forEach(function (k) {
      var c = store.checks[k];
      if (!c || !c.done || !c.every) return;
      if (now - (c.doneAt || 0) >= c.every * 1000) { c.done = false; c.doneAt = 0; changed = true; }
    });
    if (changed) { save(); emit(); }
  }

  function key(tool, id) { return tool + "|" + id; }

  /* ── names ───────────────────────────────────────────────────────────────
     Prefer the name the tool put on screen. Failing that, entities.json.
     Failing that, un-slug the id, because every slug on this site is a
     slugified name and "food-bank-of-wyoming" is not a useful bookmark.    */
  var SMALL = {of: 1, the: 1, and: 1, for: 1, a: 1, an: 1, to: 1, in: 1, on: 1, at: 1, by: 1};
  function unslug(id) {
    return String(id).replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim()
      .split(" ").map(function (w, i) {
        if (i && SMALL[w.toLowerCase()]) return w.toLowerCase();
        return w.charAt(0).toUpperCase() + w.slice(1);
      }).join(" ");
  }
  function nameFor(id, btn, nameSel) {
    if (nameSel && btn) {
      var card = btn.closest ? btn.closest("*") : null, hop = btn, found = null;
      for (var i = 0; i < 6 && hop; i++) {
        hop = hop.parentElement;
        if (!hop) break;
        found = hop.querySelector(nameSel);
        if (found) break;
      }
      if (found) {
        var t = (found.textContent || "").replace(/\s+/g, " ").replace(/^[★☆\s]+/, "").trim();
        if (t) return t;
      }
    }
    var e = window.TPFRegistry && TPFRegistry.entity && TPFRegistry.entity(id);
    if (e && e.name) return e.name;
    return unslug(id);
  }

  /* ── public reads ────────────────────────────────────────────────────── */
  function isFav(tool, id)   { load(); return !!store.favs[key(tool, id)]; }
  function isCheck(tool, id) { load(); return !!store.checks[key(tool, id)]; }
  function favs()   { load(); return Object.keys(store.favs).map(function (k) { return store.favs[k]; }); }
  function checks() { load(); return Object.keys(store.checks).map(function (k) { return store.checks[k]; }); }
  function counts() {
    load();
    var c = checks();
    return {
      favs: favs().length,
      checks: c.length,
      open: c.filter(function (x) { return !x.done; }).length,
      done: store.done,
      week: weekMarks()
    };
  }
  function weekMarks() {
    load();
    var out = [], d = new Date();
    for (var i = 6; i >= 0; i--) {
      var t = new Date(d.getTime() - i * 86400000);
      var k = t.toISOString().slice(0, 10);
      out.push({day: "MTWTFSS".charAt((t.getDay() + 6) % 7), on: !!store.days[k]});
    }
    return out;
  }

  /* ── writes ──────────────────────────────────────────────────────────── */
  function addFav(tool, id, name) {
    load();
    store.favs[key(tool, id)] = {tool: tool, id: id, name: name, added: Date.now()};
    save(); emit();
  }
  function addCheck(tool, id, name, every) {
    load();
    var k = key(tool, id), prev = store.checks[k];
    store.checks[k] = {
      tool: tool, id: id, name: name, added: prev ? prev.added : Date.now(),
      done: prev ? !!prev.done : false, doneAt: prev ? (prev.doneAt || 0) : 0,
      every: typeof every === "number" ? every : (prev ? prev.every || 0 : 0)
    };
    save(); emit();
  }
  function remove(coll, tool, id) { load(); delete store[coll][key(tool, id)]; save(); emit(); }

  function setDone(tool, id, done) {
    load();
    var c = store.checks[key(tool, id)];
    if (!c) return;
    c.done = !!done;
    c.doneAt = done ? Date.now() : 0;
    if (done) {
      store.done += 1;                                  // only ever up
      store.days[new Date().toISOString().slice(0, 10)] = 1;
    }
    save(); emit();
    if (done) gameDone(tool, id, c.name);
  }
  /* Tell the optional game (tpf_game.js) an item was checked off. Points are
     its business; nothing here depends on it, and a page without it, or a
     game that is switched off, just ignores this. */
  function gameDone(tool, id, name) {
    try {
      if (window.TPFGame && TPFGame.award) TPFGame.award("check", tool + "|" + id, {name: name ? "Checked off: " + name : ""});
    } catch (e) {}
    try { document.dispatchEvent(new CustomEvent("tpf-saves-done", {detail: {tool: tool, id: id}})); } catch (e) {}
  }
  function setEvery(tool, id, every) {
    load();
    var c = store.checks[key(tool, id)];
    if (!c) return;
    c.every = every || 0;
    save(); emit();
  }
  function wipe() { store = blank(); save(); emit(); }

  function exportBlob() {
    load();
    var data = JSON.stringify(store, null, 2);
    try {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], {type: "application/json"}));
      a.download = "tpf-saved.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    } catch (e) { prompt("Copy your saved items:", data); }
  }

  var listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function emit() {
    listeners.forEach(function (f) { try { f(counts()); } catch (e) {} });
    document.querySelectorAll(".tpf-sv").forEach(function (b) { restate(b); });
  }

  /* ── keeping separate documents in step ──────────────────────────────────
     load() caches the parsed store for the life of the document, which is
     right for one page and wrong for this site: every tool runs in an iframe
     on the front page, so there are always at least two copies of this file
     running, each with its own cache, over one shared localStorage.

     Starring something inside a tool therefore wrote to storage correctly and
     the front page's Yours panel went on reading its own stale copy from page
     load, showing "Nothing saved yet" over a store that was not empty. It
     looked like saving did nothing at all.

     The storage event fires on every same-origin document except the one that
     wrote, which is exactly the signal needed: drop the cache and re-read.  */
  function refresh() { store = null; load(); emit(); }

  window.addEventListener("storage", function (e) {
    if (e.key && e.key !== KEY) return;
    refresh();
  });

  /* The same staleness bites within one document when a tool is opened and
     closed in the frame, so re-read whenever the page is looked at again. */
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refresh();
  });

  /* ── the control ─────────────────────────────────────────────────────── */
  function styles() {
    if (document.getElementById("tpf-saves-style")) return;
    var css =
      ".tpf-sv{background:transparent;border:1px solid currentColor;color:inherit;opacity:.42;" +
      "cursor:pointer;font:inherit;font-size:11px;line-height:1;padding:4px 6px;margin-right:4px;" +
      "border-radius:3px;transition:opacity .12s,color .12s;vertical-align:middle;}" +
      ".tpf-sv:hover,.tpf-sv:focus{opacity:1;outline:none;}" +
      ".tpf-sv.is-on{opacity:1;color:#d9a520;border-color:currentColor;}" +
      "*:hover>.tpf-sv,.tpf-sv:focus{opacity:.85;}" +
      /* phones: no hover to reveal it, so show it plainly and give a thumb room */
      "@media (hover:none){.tpf-sv{opacity:.75;padding:8px 10px;min-height:34px;min-width:34px;font-size:13px;}" +
      ".tpf-sv-mi{padding-top:12px !important;padding-bottom:12px !important;}}" +
      ".tpf-sv-menu{position:fixed;z-index:10000;min-width:214px;background:#fffbf0;color:#4a4030;" +
      "border:1px solid #c4b180;box-shadow:0 8px 26px rgba(0,0,0,.34);font-size:12px;" +
      "font-family:inherit;padding:5px;}" +
      ".tpf-sv-menu[data-dark='1']{background:#13161e;color:#b8bfcc;border-color:#2c3348;}" +
      ".tpf-sv-mi{display:block;width:100%;text-align:left;background:none;border:none;" +
      "padding:8px 9px;cursor:pointer;color:inherit;font:inherit;line-height:1.4;}" +
      ".tpf-sv-mi:hover{background:rgba(127,127,127,.14);}" +
      ".tpf-sv-mi b{font-weight:600;}" +
      ".tpf-sv-mh{font-size:8.5px;letter-spacing:.13em;text-transform:uppercase;opacity:.6;" +
      "padding:7px 9px 4px;}" +
      ".tpf-sv-sel{width:100%;margin:2px 0 4px;padding:6px 7px;font:inherit;font-size:11.5px;" +
      "background:transparent;color:inherit;border:1px solid rgba(127,127,127,.4);}" +
      ".tpf-sv-note{font-size:10px;opacity:.65;line-height:1.55;padding:4px 9px 7px;}";
    var st = document.createElement("style");
    st.id = "tpf-saves-style";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function restate(btn) {
    var tool = btn.getAttribute("data-sv-tool"), id = btn.getAttribute("data-sv-id");
    var f = isFav(tool, id), c = isCheck(tool, id);
    btn.classList.toggle("is-on", f || c);
    btn.innerHTML = (f || c) ? "★" : "☆";
    btn.title = f && c ? "Saved, and on your checklist"
      : f ? "In your favourites"
      : c ? "On your checklist"
      : "Save this — favourites or checklist";
    btn.setAttribute("aria-label", btn.title);
  }

  function closeMenu() {
    var m = document.getElementById("tpf-sv-menu");
    if (m) m.remove();
  }

  function isDarkPage() {
    try {
      var bg = getComputedStyle(document.body).backgroundColor || "";
      var n = bg.match(/\d+/g);
      if (!n) return true;
      return (parseInt(n[0], 10) * 0.299 + parseInt(n[1], 10) * 0.587 + parseInt(n[2], 10) * 0.114) < 128;
    } catch (e) { return true; }
  }

  function openMenu(btn) {
    closeMenu();
    styles();
    var tool = btn.getAttribute("data-sv-tool"), id = btn.getAttribute("data-sv-id");
    var name = btn.getAttribute("data-sv-name") || id;
    var f = isFav(tool, id), c = isCheck(tool, id);
    var rec = store.checks[key(tool, id)];

    var m = document.createElement("div");
    m.className = "tpf-sv-menu";
    m.id = "tpf-sv-menu";
    if (isDarkPage()) m.setAttribute("data-dark", "1");

    var html = '<div class="tpf-sv-mh">' + esc(name.length > 44 ? name.slice(0, 43) + "…" : name) + "</div>";
    html += f
      ? '<button class="tpf-sv-mi" data-act="unfav">★ <b>In favourites</b> &mdash; remove</button>'
      : '<button class="tpf-sv-mi" data-act="fav">☆ Save to <b>favourites</b></button>';
    if (c) {
      html += '<button class="tpf-sv-mi" data-act="uncheck">☑ <b>On your checklist</b> &mdash; remove</button>';
      html += '<div class="tpf-sv-mh">Bring it back round</div>';
      html += '<div style="padding:0 9px 2px;"><select class="tpf-sv-sel" data-act="every">' +
        EVERY.map(function (o) {
          return '<option value="' + o.v + '"' + (rec && (rec.every || 0) === o.v ? " selected" : "") + ">" + o.t + "</option>";
        }).join("") + "</select></div>";
      html += '<div class="tpf-sv-note">Tick it off and it stays ticked until the interval passes, then it comes back on its own.</div>';
    } else {
      html += '<button class="tpf-sv-mi" data-act="check">☐ Add to <b>checklist</b></button>';
    }
    m.innerHTML = html;
    document.body.appendChild(m);

    var r = btn.getBoundingClientRect(), mr = m.getBoundingClientRect();
    var top = r.bottom + 6, left = r.left;
    if (top + mr.height > window.innerHeight - 8) top = Math.max(8, r.top - mr.height - 6);
    if (left + mr.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - mr.width - 8);
    m.style.top = top + "px";
    m.style.left = left + "px";

    m.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!t || t.tagName === "SELECT") return;
      e.stopPropagation();
      var act = t.getAttribute("data-act");
      if (act === "fav")     addFav(tool, id, name);
      if (act === "unfav")   remove("favs", tool, id);
      if (act === "check")   addCheck(tool, id, name, 0);
      if (act === "uncheck") remove("checks", tool, id);
      closeMenu();
    });
    var sel = m.querySelector("select[data-act='every']");
    if (sel) sel.addEventListener("change", function (e) {
      setEvery(tool, id, parseInt(e.target.value, 10) || 0);
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c];
    });
  }

  document.addEventListener("click", function (e) {
    var m = document.getElementById("tpf-sv-menu");
    if (m && !m.contains(e.target) && !(e.target.classList && e.target.classList.contains("tpf-sv"))) closeMenu();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  window.addEventListener("resize", closeMenu);
  window.addEventListener("scroll", closeMenu, true);

  /* ── the hook ────────────────────────────────────────────────────────────
     Every tool already renders a share button carrying the entry's id. That
     is a better anchor than any per-tool selector: it exists exactly where an
     entry-level control belongs, and it means wiring a tool needs no
     knowledge of that tool's markup.                                       */
  var RX = /TPFShare\.share\(\s*['"]([^'"]+)['"]/;

  /* The editorial flame (highest leverage), from the registry in entities.json.
     Painted beside the star so every tool shows it the same way; skipped where
     the tool already paints its own flame on that entry. */
  function flame(tool, id, starBtn) {
    var R = window.TPFRegistry;
    if (!R || !R.isStarred || !R.isStarred(tool, id)) return;
    /* a star record can opt out of the flame beside the entry (it still counts for Best Foot Forward) */
    if (R.starsFor && R.starsFor(tool).some(function (x) { return x.id === id && x.noMark; })) return;
    if (tool === "fof" || tool === "bkbt" || tool === "ddex") return;   /* these paint their own */
    if (starBtn.parentElement && starBtn.parentElement.querySelector("span.tpf-mark")) return;
    starBtn.insertAdjacentHTML("beforebegin", R.markHTML ? R.markHTML() : '<span class="tpf-mark">\uD83D\uDD25</span>');
  }

  function autoPaint(tool, opts) {
    var o = opts || {};
    styles();
    function paint() {
      var shares = document.querySelectorAll('[onclick*="TPFShare.share"]');
      for (var i = 0; i < shares.length; i++) {
        var sb = shares[i];
        if (sb.previousElementSibling && sb.previousElementSibling.classList.contains("tpf-sv")) continue;
        var m = RX.exec(sb.getAttribute("onclick") || "");
        if (!m) continue;
        var id = m[1];
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tpf-sv";
        b.setAttribute("data-sv-tool", tool);
        b.setAttribute("data-sv-id", id);
        b.setAttribute("data-sv-name", nameFor(id, sb, o.nameSel));
        b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openMenu(this); });
        restate(b);
        sb.parentNode.insertBefore(b, sb);
        flame(tool, id, b);
        painted++;
      }
    }
    function start() {
      load();
      paint();
      if (window.MutationObserver) {
        var pending = false;
        new MutationObserver(function () {
          if (pending) return;
          pending = true;
          setTimeout(function () { pending = false; paint(); }, 60);
        }).observe(document.body, {childList: true, subtree: true});
      }
      setInterval(sweep, 60000);
    }
    if (window.TPFRegistry && TPFRegistry.ready) TPFRegistry.ready(start);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }

  window.TPFSaves = {
    autoPaint: autoPaint,
    favs: favs, checks: checks, counts: counts, weekMarks: weekMarks,
    isFav: isFav, isCheck: isCheck,
    addFav: addFav, addCheck: addCheck, remove: remove,
    setDone: setDone, setEvery: setEvery,
    wipe: wipe, exportBlob: exportBlob, onChange: onChange, refresh: refresh,
    intervals: EVERY, painted: function () { return painted; },
    raw: function () { return load(); }
  };
})();
