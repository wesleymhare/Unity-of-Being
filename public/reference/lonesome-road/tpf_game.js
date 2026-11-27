/* ============================================================================
   TPF GAME: points, a day streak, levels, unlocks and leagues. (2.5)

   Just for fun. Everything lives in this browser's storage and nothing is
   sent anywhere. Browser storage can be edited by whoever uses the browser,
   and nothing public rides on a score, so the rules below aim to be fair
   rather than tamper-proof.

   Storage, two keys:
     tpf-game     {v:1, ...} points, days, streak, cooldowns, pending
                  "did you do it?" items, settings (on, ask, prompt)
     tpf-league   {v:1, id, nick, rows:[...]} a random 6-character ID made
                  once in this browser, the nickname picked for links, and
                  friends added from their links

   How points come in (the table is TABLE below, and the Game panel prints
   it from the same table so the two cannot drift apart):
     - an outside action opened from a link with data-tpf-act, then a "Yes"
       on the "Did you do it?" popup when the reader comes back to the tab
     - "Not this time" on that popup: one point for checking in
     - a star checklist item checked off (tpf_saves.js calls award)
     - a Middle Path item marked done (lonesome-road.html calls award)
   Fairness: per-kind daily caps, a 20-hour cooldown on repeating the same
   action, less for a very quick return, a daily cap on all points, and a
   cap of 150 on the weekly score a league link can carry. Boosted picks
   (BOOSTS) earn a flat x2, never more.

   Streaks count days. A day counts when it has at least one action worth 5
   points or more on the table; a check-in alone does not. A missed day
   restarts the count quietly. A streak freeze is earned at 7 days, covers
   one missed day, and only one is held at a time. The longest run and the
   lifetime total never go down.

   Hooking an outside action from any page: put data-tpf-act="<id>" (and
   optionally data-tpf-title, data-tpf-src) on the link. Or call
   TPFGame.opened(id, title, source).

   Works inside the front page's iframe and opened on its own. Inside the
   frame it hands every write and every popup to the copy running in the
   front page (when the browser allows that), so toasts show in the shell.
   Every storage call is wrapped, so blocked storage just means progress is
   kept for this page load only.
   ========================================================================= */
(function () {
  "use strict";
  if (window.TPFGame) return;

  /* ── ⚡ BOOSTED PICKS ─────────────────────────────────────────────────────
     This update's top picks earn double points until their date. The list is
     empty on purpose: the picks are still being chosen. Add them here, one
     object each:
       {id: "boycott:thiel", label: "Boycott Book: Peter Thiel", until: "2026-12-31"}
       {id: "dono:eff",      label: "Dono-Dex: EFF",             until: "2026-12-31"}
     "boycott:<id>" is a Boycott Book card id, "dono:<id>" a Dono-Dex entry id.
     They pay out when that entry is checked off on the star checklist, or
     when a link carrying data-tpf-act="boycott:<id>" is claimed. Any other
     data-tpf-act id ("ii:<slug>", say) can be boosted the same way. */
  var BOOSTS = [
  ];

  /* ── 🔦 SPOTLIGHT ─────────────────────────────────────────────────────────
     One tool is spotlighted for the update, with a one-line quest. Finishing
     the quest pays a flat 15 points, once per spotlight id (change the id to
     start a new one). It is self-reported, like the Daily Ritual: the page
     that hosts the quest calls TPFGame.spotDone(id) when the reader marks it
     done. To change the spotlight, edit this object. Set it to null to hide.
       id     unique per spotlight, for the once-only rule
       tool   name shown in the Game panel
       title  short heading
       quest  what to do
       url    where the quest lives (opened from the Game panel)
       until  last day it is active, "YYYY-MM-DD" (optional) */
  var SPOTLIGHT = null;
  function activeSpot() {
    if (!SPOTLIGHT || !SPOTLIGHT.id) return null;
    return (!SPOTLIGHT.until || SPOTLIGHT.until >= dayKey(now())) ? SPOTLIGHT : null;
  }


  var KEY = "tpf-game", LKEY = "tpf-league";
  var TABLE = {
    act:     {pts: 10, day: 10, label: "Outside action done",     how: "Yes on “Did you do it?” after opening an action"},
    check:   {pts: 5,  day: 10, label: "Checklist item done",     how: "A star checklist item checked off"},
    mp:      {pts: 10, day: 6,  label: "Middle Path item done",   how: "An item marked done on The Middle Path"},
    spot:    {pts: 15, day: 15, once: 1, label: "Spotlight quest done", how: "The spotlight quest, once for each spotlight"},
    checkin: {pts: 1,  day: 3,  label: "Checked in",              how: "“Not this time” on the popup"}
  };
  var REPEAT_MS = 20 * 3600000, REPEAT_PTS = 1;   /* same action again within 20 hours */
  var QUICK_MS = 20000, QUICK_PTS = 3;            /* back within 20 seconds */
  var DAY_CAP = 100, WEEK_CAP = 150;
  var PENDING_MS = 3 * 86400000;
  var LEVELS = [0, 50, 120, 250, 500, 800, 1200, 1700, 2300, 3000];
  var UNLOCKS = [
    {cmd: "confetti", lvl: 2, d: "Throws confetti across the terminal."},
    {cmd: "rain",     lvl: 5, d: "Green code rain behind the terminal."},
    {cmd: "prompt",   lvl: 6, d: "Prompt styles: change the > to another symbol."}
  ];
  /* Theme rewards: ids match the THEMES list in index.html (names there). */
  var THEME_REWARDS = [
    {id: "nocturne", name: "Azul",              lvl: 3},
    {id: "stencil",  name: "Parchment",         lvl: 4},
    {id: "verdant",  name: "Capital Wasteland", lvl: 7},
    {id: "heritage", name: "Corinthian",        lvl: 8},
    {id: "bloodline", name: "Bloodline",        lvl: 9}
  ];
  function themeRewardsAt(n) { return THEME_REWARDS.filter(function (r) { return r.lvl === n; }); }
  var PROMPTS = [">", "$", "»", "λ", "#", "tpf>"];
  var TIERS = [[100, "Diamond"], [60, "Gold"], [30, "Silver"], [0, "Bronze"]];

  /* ── time ────────────────────────────────────────────────────────────── */
  function now() { return Date.now(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayNum(k) { var p = String(k).split("-"); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function isoWeek(t) {
    var d = new Date(t), u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    u.setUTCDate(u.getUTCDate() + 3 - ((u.getUTCDay() + 6) % 7));
    var y = u.getUTCFullYear(), f = new Date(Date.UTC(y, 0, 4));
    var w = 1 + Math.round(((u - f) / 86400000 - 3 + ((f.getUTCDay() + 6) % 7)) / 7);
    return y + "-W" + pad(w);
  }
  function weekDays(offset) {   /* the 7 local day keys, Monday first */
    var d = new Date(now()), out = [];
    var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) - 7 * (offset || 0));
    for (var i = 0; i < 7; i++) out.push(dayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i).getTime()));
    return out;
  }
  function weekMonday(wk) {   /* "2026-W40" -> a Date for its Monday */
    var m = /^(\d{4})-W(\d{2})$/.exec(wk || ""); if (!m) return null;
    var f = new Date(Date.UTC(+m[1], 0, 4)), dn = (f.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(+m[1], 0, 4 - dn + (+m[2] - 1) * 7));
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function longDate(t) { var d = new Date(t); return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }

  /* ── storage ─────────────────────────────────────────────────────────── */
  var mem = {};
  function sget(k) { try { return window.localStorage.getItem(k); } catch (e) { return mem.hasOwnProperty(k) ? mem[k] : null; } }
  function sset(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  function sdel(k) { delete mem[k]; try { window.localStorage.removeItem(k); } catch (e) {} }
  function parse(s) { try { var o = JSON.parse(s); return o && typeof o === "object" ? o : null; } catch (e) { return null; } }
  function obj(x) { return x && typeof x === "object" && !Array.isArray(x) ? x : {}; }
  function num(x) { x = +x; return isFinite(x) && x > 0 ? Math.floor(x) : 0; }

  function blank() {
    return {v: 1, on: true, ask: true, pts: 0, acts: 0, days: {}, qd: {}, cur: 0, last: "", best: 0,
      freeze: 0, cool: {}, cnt: {d: "", k: {}}, pending: [], once: {}, first: 0, lvl: 1, prompt: ">"};
  }
  function exists() { return sget(KEY) != null; }
  function load() {
    var o = parse(sget(KEY)) || {}, b = blank();
    b.on = o.on !== false; b.ask = o.ask !== false;
    b.pts = num(o.pts); b.acts = num(o.acts); b.cur = num(o.cur); b.best = num(o.best);
    b.freeze = o.freeze ? 1 : 0; b.first = num(o.first); b.lvl = Math.max(1, num(o.lvl));
    b.last = /^\d{4}-\d\d-\d\d$/.test(o.last || "") ? o.last : "";
    b.days = obj(o.days); b.qd = obj(o.qd); b.cool = obj(o.cool); b.once = obj(o.once);
    b.cnt = obj(o.cnt); if (!b.cnt.k || typeof b.cnt.k !== "object") b.cnt = {d: "", k: {}};
    b.pending = Array.isArray(o.pending) ? o.pending.filter(function (p) { return p && typeof p.id === "string"; }).slice(0, 8) : [];
    b.prompt = PROMPTS.indexOf(o.prompt) >= 0 ? o.prompt : ">";
    return b;
  }
  function prune(st) {
    var t = now(), cut = dayNum(dayKey(t)) - 70;
    ["days", "qd"].forEach(function (k) { Object.keys(st[k]).forEach(function (d) { if (dayNum(d) < cut) delete st[k][d]; }); });
    Object.keys(st.cool).forEach(function (k) { if (t - st.cool[k] > 2 * REPEAT_MS) delete st.cool[k]; });
    st.pending = st.pending.filter(function (p) { return t - (p.at || 0) < PENDING_MS; });
  }
  function save(st) { prune(st); sset(KEY, JSON.stringify(st)); }

  /* ── league storage ──────────────────────────────────────────────────── */
  var ID_RE = /^[A-Z0-9]{6}$/;
  function clean(n) {   /* nicknames are untrusted: plain characters only, 16 at most */
    var s = String(n == null ? "" : n).replace(/[\u0000-\u001f\u007f-\u009f<>.#&"'`\\\/%=]/g, "").replace(/\s+/g, " ").trim();
    var a = Array.from ? Array.from(s) : s.split("");
    return a.slice(0, 16).join("").trim();
  }
  function rid() {
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", o = "", r = [];
    try { var u = new Uint8Array(6); (window.crypto || window.msCrypto).getRandomValues(u); r = Array.prototype.slice.call(u); }
    catch (e) { for (var j = 0; j < 6; j++) r.push(Math.floor(Math.random() * 256)); }
    for (var i = 0; i < 6; i++) o += abc.charAt(r[i] % abc.length);
    return o;
  }
  function lload() {
    var o = parse(sget(LKEY)) || {};
    var rows = Array.isArray(o.rows) ? o.rows : [];
    return {v: 1, id: ID_RE.test(o.id || "") ? o.id : "", nick: clean(o.nick),
      rows: rows.filter(function (r) { return r && ID_RE.test(r.id || ""); }).slice(0, 40).map(function (r) {
        return {id: r.id, nick: clean(r.nick) || "Friend", pts: Math.min(num(r.pts), WEEK_CAP),
          wk: /^\d{4}-W\d\d$/.test(r.wk || "") ? r.wk : "", at: num(r.at)};
      })};
  }
  function lsave(L) { sset(LKEY, JSON.stringify(L)); }
  function ensureId(L) { if (!L.id) { L.id = rid(); lsave(L); } return L; }

  /* ── the frame: inside the front page, the shell's copy does the work ── */
  function isShell() { return !!document.getElementById("game-dropdown"); }
  function host() {
    if (window.top === window) return API;
    try {
      var g = window.top.TPFGame;
      if (g && g !== API && typeof g.isShell === "function" && g.isShell()) return g;
    } catch (e) {}
    return API;
  }

  /* ── the points rules ────────────────────────────────────────────────── */
  function boostKey(kind, id) {
    id = String(id || "");
    if (kind === "check") {
      var p = id.split("|"), t = p[0], rest = p.slice(1).join("|");
      return ({bkbt: "boycott", ddex: "dono"}[t] || t) + ":" + rest;
    }
    if (kind === "mp") return "mp:" + id;
    return id;
  }
  function boostOf(key) {
    var today = dayKey(now());
    for (var i = 0; i < BOOSTS.length; i++) {
      var b = BOOSTS[i];
      if (b && b.id === key && (!b.until || b.until >= today)) return b;
    }
    return null;
  }
  function activeBoosts() {
    var today = dayKey(now());
    return BOOSTS.filter(function (b) { return b && b.id && (!b.until || b.until >= today); });
  }
  /* What an action would pay right now, without writing anything. */
  function quote(st, kind, id, o) {
    var T = TABLE[kind]; o = o || {};
    if (!T || !st.on) return {pts: 0, why: "off"};
    var t = now(), dk = dayKey(t), ck = kind + ":" + id;
    if (T.once && st.once[ck]) return {pts: 0, why: "once"};
    var used = st.cnt.d === dk ? (st.cnt.k[kind] || 0) : 0;
    var repeat = !!(st.cool[ck] && t - st.cool[ck] < REPEAT_MS);
    var pts = T.pts, why = "", boost = false;
    if (repeat) { pts = REPEAT_PTS; why = "repeat"; }
    else if (o.quick) { pts = QUICK_PTS; why = "quick"; }
    if (T.day && used >= T.day) { pts = 0; why = "kind"; }
    if (pts && !repeat && boostOf(boostKey(kind, id))) { pts *= 2; boost = true; }
    var today = num(st.days[dk]);
    if (today + pts > DAY_CAP) { pts = Math.max(0, DAY_CAP - today); if (!pts) why = "day"; }
    return {pts: pts, why: why, boost: boost, repeat: repeat, base: T.pts};
  }
  function levelOf(p) {
    var n = 1, lo = 0, hi = LEVELS[1];
    for (var i = 1; ; i++) {
      var th = i < LEVELS.length ? LEVELS[i] : LEVELS[LEVELS.length - 1] + 800 * (i - LEVELS.length + 1);
      if (p >= th) { n = i + 1; lo = th; } else { hi = th; break; }
    }
    return {n: n, lo: lo, next: hi};
  }
  function unlockAt(n) { return UNLOCKS.filter(function (u) { return u.lvl === n; }); }
  function qualify(st, dk) {   /* a streak day; returns a toast or null */
    if (st.qd[dk]) return null;
    st.qd[dk] = 1;
    var gap = st.last ? dayNum(dk) - dayNum(st.last) : 99, msg = null;
    if (gap <= 0) return null;   /* the clock went backwards: leave the streak alone */
    if (gap === 1) st.cur += 1;
    else if (gap === 2 && st.freeze) {
      st.freeze = 0; st.cur += 1;
      msg = {t: "🗓️ A streak freeze covered a missed day", d: "Your streak is " + st.cur + " days."};
    } else st.cur = 1;
    st.last = dk;
    if (st.cur > st.best) st.best = st.cur;
    if (st.cur % 7 === 0) {
      var got = !st.freeze; st.freeze = 1;
      msg = {t: "🗓️ " + st.cur + "-day streak", d: (got ? "A streak freeze is yours. " : "") + "Your longest is " + st.best + "."};
    }
    return msg;
  }
  function streakNow(st) {
    if (!st.last) return 0;
    var g = dayNum(dayKey(now())) - dayNum(st.last);
    return (g <= 1 || (g === 2 && st.freeze)) ? st.cur : 0;
  }
  function weekPts(st, offset) {
    var s = 0; weekDays(offset).forEach(function (d) { s += num(st.days[d]); });
    return s;
  }
  function tierOf(p) { for (var i = 0; i < TIERS.length; i++) if (p >= TIERS[i][0]) return TIERS[i][1]; return "Bronze"; }

  /* ── writes ──────────────────────────────────────────────────────────── */
  function award(kind, id, o) {
    var h = host(); if (h !== API) return h.award(kind, id, o);
    o = o || {}; id = String(id == null ? "" : id);
    var st = load(), T = TABLE[kind];
    if (!T || !st.on) return 0;
    var q = quote(st, kind, id, o), t = now(), dk = dayKey(t), ck = kind + ":" + id;
    if (q.why === "once") return 0;
    if (st.cnt.d !== dk) st.cnt = {d: dk, k: {}};
    st.cnt.k[kind] = (st.cnt.k[kind] || 0) + 1;
    if (!q.repeat) st.cool[ck] = t;
    if (T.once) st.once[ck] = t;
    st.days[dk] = num(st.days[dk]) + q.pts;
    st.pts += q.pts;
    if (kind !== "checkin" && !q.repeat) { st.acts += 1; if (!st.first) st.first = t; }
    var sMsg = T.pts >= 5 ? qualify(st, dk) : null;
    var lv = levelOf(st.pts).n, up = lv > st.lvl ? lv : 0, from = st.lvl;
    if (up) st.lvl = lv;
    save(st);

    var label = o.name ? String(o.name) : T.label;
    if (kind === "checkin") label = "Checked in";
    var d = q.why === "repeat" ? "Done again within a day, so it pays 1 point."
          : q.why === "quick" ? "A very quick return pays a little less."
          : q.why === "kind" ? "Today's points for this kind of action are used up. It still counts as done."
          : q.why === "day" ? "Today's points cap is reached. It still counts as done."
          : q.boost ? "⚡ Boosted pick, double points." : "";
    toast({t: (kind === "checkin" ? "" : "✅ ") + label, d: d, pts: q.pts});
    if (up) {
      var un = [], th = [];
      for (var n = from + 1; n <= up; n++) {
        unlockAt(n).forEach(function (u) { un.push(u.cmd); });
        themeRewardsAt(n).forEach(function (r) { th.push(r.name); });
      }
      var msg = [];
      if (un.length) msg.push("You unlocked the Terminal command " + un.join(" and ") + ". It is in The Middle Path, Terminal tab.");
      if (th.length) msg.push("You unlocked the theme " + th.join(" and ") + ". Pick it in the 🎨 menu.");
      toast({t: "🎉 Level " + up, d: msg.join(" ")});
    }
    if (sMsg) toast(sMsg);
    refreshUI();
    return q.pts;
  }
  function opened(id, title, src) {
    var h = host(); if (h !== API) return h.opened(id, title, src);
    var st = load(); if (!st.on || !id) return;
    id = String(id).slice(0, 80);
    st.pending = st.pending.filter(function (p) { return p.id !== id; });
    st.pending.unshift({id: id, t: String(title || "an action").replace(/\s+/g, " ").trim().slice(0, 90), s: String(src || "").slice(0, 40), at: now(), shown: 0});
    st.pending = st.pending.slice(0, 8);
    save(st);
    refreshUI();
  }
  function claim(id, yes, viaPanel) {
    var h = host(); if (h !== API) return h.claim(id, yes, viaPanel);
    var st = load(), p = null;
    st.pending = st.pending.filter(function (x) { if (x.id === id && !p) { p = x; return false; } return true; });
    save(st);
    if (!p) return 0;
    if (yes) return award("act", p.id, {quick: p.ret && p.ret - p.at < QUICK_MS, name: p.t});
    if (viaPanel) { refreshUI(); return 0; }
    return award("checkin", p.id);
  }
  /* A self-report made on the page itself (the Daily Ritual tick boxes). */
  function claimNow(id, title, src) {
    var h = host(); if (h !== API) return h.claimNow(id, title, src);
    var st = load(), had = false;
    st.pending = st.pending.filter(function (x) { if (x.id === id) { had = x; return false; } return true; });
    save(st);
    return award("act", id, {name: title || (had && had.t), quick: had && had.at && now() - had.at < QUICK_MS});
  }
  function setPref(k, v) {
    var h = host(); if (h !== API) return h.setPref(k, v);
    var st = load();
    if (k === "on") st.on = !!v;
    else if (k === "ask") st.ask = !!v;
    else if (k === "prompt" && PROMPTS.indexOf(v) >= 0) st.prompt = v;
    else return;
    save(st);
    if (k === "on" && !v) { closeToasts(); closePopup(); }
    refreshUI();
  }

  /* ── leaving and coming back to the tab ──────────────────────────────── */
  var LOADED = now(), lastAway = 0;
  function noteAway() { var h = host(); if (h !== API) { try { h.noteAway(); } catch (e) {} return; } lastAway = now(); }
  function checkReturn() {
    var h = host(); if (h !== API) { try { h.checkReturn(); } catch (e) {} return; }
    if (popupOpen() || inviteOpen) return;
    var st = load(); if (!st.on || !st.ask) return;
    var t = now(), p = null;
    st.pending.forEach(function (x) {
      if (!p && !x.shown && t - x.at >= 3000 && t - x.at < PENDING_MS && (x.at < lastAway || x.at < LOADED)) p = x;
    });
    if (!p) return;
    p.shown = t; p.ret = t;
    save(st);
    showPopup(p);
  }

  /* ── UI: everything below draws into the shell when there is one ────── */
  var CSS =
    ".tg-toasts{position:fixed;right:14px;bottom:14px;z-index:2147483000;display:flex;flex-direction:column;gap:8px;width:300px;max-width:calc(100vw - 28px);pointer-events:none;font-family:'Plus Jakarta Sans',system-ui,sans-serif;}" +
    ".tg-toast{pointer-events:auto;background:var(--panel,#13161e);border:1px solid var(--border-hi,#2c3348);border-radius:5px;box-shadow:0 6px 18px rgba(0,0,0,.35);padding:10px 12px;color:var(--hi,#e8ecf4);font-size:12px;line-height:1.45;opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s;}" +
    ".tg-toast.on{opacity:1;transform:none;}" +
    ".tg-toast .tg-tr{display:flex;justify-content:space-between;gap:10px;align-items:baseline;}" +
    ".tg-toast .tg-td{font-size:10.5px;color:var(--dim,#6a768c);color:color-mix(in srgb,var(--text,#b8bfcc) 70%,var(--dim,#6a768c));margin-top:3px;}" +
    ".tg-pts{color:var(--amber,#f59e0b);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600;}" +
    ".tg-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;}" +
    ".tg-pop{position:relative;width:340px;max-width:100%;background:var(--panel,#13161e);border:1px solid var(--border-hi,#2c3348);border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.5);padding:16px;color:var(--text,#b8bfcc);}" +
    ".tg-pop-q{font-size:15px;color:var(--hi,#e8ecf4);font-weight:600;padding-right:22px;}" +
    ".tg-pop-w{font-size:12px;color:var(--text,#b8bfcc);margin-top:6px;line-height:1.5;}" +
    ".tg-pop-b{display:flex;flex-direction:column;gap:7px;margin-top:14px;}" +
    ".tg-pop-b button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;background:transparent;border:1px solid var(--border-hi,#2c3348);border-radius:4px;padding:9px 11px;font:inherit;font-size:12.5px;color:var(--hi,#e8ecf4);cursor:pointer;text-align:left;}" +
    ".tg-pop-b button:hover,.tg-pop-b button:focus-visible{border-color:var(--hi,#e8ecf4);}" +
    ".tg-pop-b button.tg-yes{border-color:var(--green,#3ecf8e);color:var(--green,#3ecf8e);}" +
    ".tg-pop-b button.tg-pri{border-color:var(--blue,#4f8ef7);color:var(--blue,#4f8ef7);}" +
    ".tg-pop-x{position:absolute;top:8px;right:10px;background:none;border:0;color:var(--dim,#6a768c);font-size:18px;line-height:1;cursor:pointer;padding:2px 4px;}" +
    ".tg-pop-x:hover{color:var(--hi,#e8ecf4);}" +
    ".tg-ck{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:11.5px;color:var(--text,#b8bfcc);cursor:pointer;}" +
    ".tg-ck input{width:15px;height:15px;margin:0;accent-color:var(--blue,#4f8ef7);flex-shrink:0;}" +
    ".tg-fine{font-size:10px;color:var(--dim,#6a768c);color:color-mix(in srgb,var(--text,#b8bfcc) 70%,var(--dim,#6a768c));margin-top:10px;line-height:1.55;}" +
    /* the Game panel */
    "#game-body.tg-body{color:var(--text);line-height:1.5;}" +
    ".tg-lvl{display:flex;align-items:center;gap:12px;}" +
    ".tg-ring{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;}" +
    ".tg-ring i{width:44px;height:44px;border-radius:50%;background:var(--panel);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;font-weight:600;color:var(--hi);}" +
    ".tg-big{font-size:15px;color:var(--hi);font-weight:600;}" +
    ".tg-mt{font-size:10.5px;color:var(--dim);color:color-mix(in srgb,var(--text) 70%,var(--dim));margin-top:2px;line-height:1.55;}" +
    ".tg-bar{height:6px;background:var(--border);border-radius:3px;overflow:hidden;margin-top:8px;}" +
    ".tg-bar i{display:block;height:100%;background:var(--amber);}" +
    ".tg-stats{display:flex;gap:18px;flex-wrap:wrap;margin-top:14px;}" +
    ".tg-stats .n{font-size:21px;font-weight:600;color:var(--hi);line-height:1;font-variant-numeric:tabular-nums;}" +
    ".tg-stats .l{font-size:9.5px;color:var(--dim);color:color-mix(in srgb,var(--text) 70%,var(--dim));margin-top:4px;}" +
    ".tg-wk{display:flex;gap:4px;margin-top:12px;}" +
    ".tg-wk i{flex:1;height:22px;border:1px solid var(--border);background:var(--row);border-radius:3px;font-style:normal;font-size:8.5px;color:var(--dim);display:flex;align-items:center;justify-content:center;}" +
    ".tg-wk i.on{background:color-mix(in srgb,var(--amber) 18%,transparent);border-color:var(--amber);color:var(--amber);}" +
    ".tg-wk i.today{outline:1px solid var(--border-hi);outline-offset:1px;}" +
    ".tg-h{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);color:color-mix(in srgb,var(--text) 60%,var(--dim));margin:18px 0 6px;padding-bottom:7px;border-bottom:1px solid var(--border-hi);display:flex;align-items:center;gap:6px;flex-wrap:wrap;}" +
    ".tg-x2{font-size:8.5px;letter-spacing:.06em;color:var(--bg);background:var(--amber);padding:1px 5px;border-radius:3px;}" +
    ".tg-row{padding:8px 0;border-top:1px solid var(--border);}" +
    ".tg-h + .tg-row{border-top:none;}" +
    ".tg-nm{font-size:12px;color:var(--hi);line-height:1.45;display:flex;justify-content:space-between;align-items:center;gap:10px;}" +
    ".tg-un{display:flex;gap:8px;align-items:center;margin-top:7px;font-size:11px;color:var(--text);}" +
    ".tg-un.lk{color:var(--dim);color:color-mix(in srgb,var(--text) 60%,var(--dim));}" +
    ".tg-un code,.tg-id{background:var(--row);border:1px solid var(--border);border-radius:3px;padding:1px 6px;color:var(--hi);font-family:'DM Mono',monospace;font-size:10.5px;}" +
    ".tg-rec{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;}" +
    ".tg-rec>div{border:1px solid var(--border);background:var(--row);border-radius:4px;padding:8px 8px 7px;min-width:0;}" +
    ".tg-rec .n{font-size:19px;font-weight:600;color:var(--hi);line-height:1;font-variant-numeric:tabular-nums;}" +
    ".tg-rec .l{font-size:9.5px;color:var(--hi);margin-top:5px;line-height:1.3;}" +
    ".tg-rec .d{font-size:9px;color:var(--dim);color:color-mix(in srgb,var(--text) 65%,var(--dim));margin-top:2px;line-height:1.35;}" +
    ".tg-tg{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--border);}" +
    ".tg-h + .tg-tg{border-top:none;}" +
    ".tg-tg .t{font-size:12px;color:var(--hi);line-height:1.35;}" +
    ".tg-tg .t small{display:block;font-size:10px;color:var(--dim);color:color-mix(in srgb,var(--text) 65%,var(--dim));margin-top:2px;}" +
    ".tg-sw{width:34px;height:20px;border-radius:10px;background:var(--border-hi);position:relative;flex-shrink:0;border:0;cursor:pointer;padding:0;}" +
    ".tg-sw::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:var(--dim);transition:left .15s;}" +
    ".tg-sw[aria-checked='true']{background:color-mix(in srgb,var(--green) 40%,transparent);}" +
    ".tg-sw[aria-checked='true']::after{left:17px;background:var(--green);}" +
    ".tg-sw:focus-visible{outline:2px solid var(--accent,var(--blue));outline-offset:2px;}" +
    ".tg-b{background:transparent;border:1px solid var(--border-hi);color:var(--text);font-family:'Plus Jakarta Sans',sans-serif;font-size:10.5px;padding:5px 9px;border-radius:3px;cursor:pointer;white-space:nowrap;}" +
    ".tg-b:hover{color:var(--hi);border-color:var(--hi);}" +
    ".tg-b.pri{border-color:var(--blue);color:var(--blue);}" +
    ".tg-b.dng:hover{border-color:var(--red);color:var(--red);}" +
    ".tg-acts{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;}" +
    ".tg-in{background:var(--bg);color:var(--hi);border:1px solid var(--border-hi);border-radius:3px;padding:5px 8px;font-family:inherit;font-size:12px;width:100%;min-width:0;box-sizing:border-box;}" +
    "textarea.tg-in{height:74px;resize:vertical;font-size:11px;line-height:1.45;}" +
    ".tg-lt{width:100%;border-collapse:collapse;font-size:12px;margin-top:2px;}" +
    ".tg-lt td{padding:6px 0;border-top:1px solid var(--border);color:var(--hi);vertical-align:top;}" +
    ".tg-lt tr:first-child td{border-top:none;}" +
    ".tg-lt td.s{text-align:right;color:var(--amber);font-variant-numeric:tabular-nums;white-space:nowrap;padding-left:8px;}" +
    ".tg-lt td.w{color:var(--dim);color:color-mix(in srgb,var(--text) 65%,var(--dim));font-size:10px;text-align:right;padding-left:10px;white-space:nowrap;}" +
    ".tg-lt td.x{width:18px;text-align:right;}" +
    ".tg-lt tr.you td{color:var(--blue);}" +
    ".tg-rm{background:none;border:0;color:var(--dim);cursor:pointer;font-size:13px;line-height:1;padding:0 2px;}" +
    ".tg-rm:hover{color:var(--red);}" +
    ".tg-msg{font-size:10.5px;color:var(--amber);margin-top:6px;min-height:0;}" +
    ".tg-det{margin-top:12px;font-size:10.5px;color:var(--text);}" +
    ".tg-det summary{cursor:pointer;color:var(--blue);font-size:10.5px;}" +
    ".tg-det ul{margin:6px 0 0 16px;padding:0;line-height:1.6;}" +
    ".tg-off{font-size:12px;color:var(--text);line-height:1.6;margin-bottom:6px;}";

  function doc() { return document; }
  function styles() {
    var d = doc();
    if (d.getElementById("tpf-game-css") || !d.head) return;
    var s = d.createElement("style"); s.id = "tpf-game-css"; s.textContent = CSS; d.head.appendChild(s);
  }
  function el(tag, cls, text) {
    var e = doc().createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* toasts: a few seconds each, never block the page, off with the game */
  var toastBox = null;
  function toast(m) {
    if (!m || !load().on || !doc().body) return;
    styles();
    if (!toastBox || !toastBox.parentNode) {
      toastBox = el("div", "tg-toasts"); toastBox.setAttribute("aria-live", "polite"); toastBox.setAttribute("role", "status");
      doc().body.appendChild(toastBox);
    }
    var t = el("div", "tg-toast"), r = el("div", "tg-tr");
    r.appendChild(el("span", "", m.t || ""));
    if (m.pts != null) r.appendChild(el("span", "tg-pts", "+" + m.pts));
    t.appendChild(r);
    if (m.d) t.appendChild(el("div", "tg-td", m.d));
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.removeChild(toastBox.firstChild);
    setTimeout(function () { t.classList.add("on"); }, 20);
    setTimeout(function () { t.classList.remove("on"); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300); }, 4200);
  }
  function closeToasts() { if (toastBox) toastBox.innerHTML = ""; }

  /* a small dialog: the "did you do it?" popup and the league prompts */
  var ov = null, ovBack = null, ovEsc = null;
  function popupOpen() { return !!(ov && ov.parentNode); }
  function closePopup() {
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
    if (ovEsc) { doc().removeEventListener("keydown", ovEsc, true); ovEsc = null; }
    try { if (ovBack && ovBack.focus) ovBack.focus(); } catch (e) {}
    ovBack = null;
  }
  /* spec: {q, w, buttons:[{t, pts, cls, fn}], check, fine, onClose} */
  function dialog(spec) {
    if (!doc().body) return;
    styles(); closePopup();
    ovBack = doc().activeElement;
    ov = el("div", "tg-ov");
    var box = el("div", "tg-pop"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    var q = el("div", "tg-pop-q", spec.q); q.id = "tg-pop-q"; box.setAttribute("aria-labelledby", "tg-pop-q");
    var x = el("button", "tg-pop-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Close");
    box.appendChild(x); box.appendChild(q);
    if (spec.w) box.appendChild(el("div", "tg-pop-w", spec.w));
    var bb = el("div", "tg-pop-b"), cb = null;
    function finish(fn) { var c = cb && cb.checked; closePopup(); if (fn) fn(c); }
    spec.buttons.forEach(function (b) {
      var bt = el("button", b.cls || ""); bt.type = "button";
      bt.appendChild(el("span", "", b.t));
      bt.appendChild(el("span", "tg-pts", b.pts != null ? "+" + b.pts : ""));
      bt.addEventListener("click", function () { finish(b.fn); });
      bb.appendChild(bt);
    });
    box.appendChild(bb);
    if (spec.check) {
      var lab = el("label", "tg-ck"); cb = el("input"); cb.type = "checkbox";
      lab.appendChild(cb); lab.appendChild(doc().createTextNode(spec.check));
      box.appendChild(lab);
    }
    if (spec.fine) box.appendChild(el("div", "tg-fine", spec.fine));
    x.addEventListener("click", function () { finish(spec.onClose); });
    ov.addEventListener("click", function (e) {
      e.stopPropagation();   /* so the front page's menus don't read it as an outside click */
      if (e.target === ov) finish(spec.onClose);
    });
    ovEsc = function (e) { if (e.key === "Escape") { e.stopPropagation(); finish(spec.onClose); } };
    doc().addEventListener("keydown", ovEsc, true);
    ov.appendChild(box);
    doc().body.appendChild(ov);
    var first = bb.querySelector("button"); try { if (first) first.focus(); } catch (e) {}
  }
  function ago(t) {
    var m = Math.round((now() - t) / 60000);
    if (m < 2) return "just now";
    if (m < 60) return m + " minutes ago";
    var h = Math.round(m / 60); if (h < 24) return h === 1 ? "an hour ago" : h + " hours ago";
    var d = Math.round(h / 24); return d === 1 ? "yesterday" : d + " days ago";
  }
  function showPopup(p) {
    var st = load();
    var yes = quote(st, "act", p.id, {quick: p.ret && p.ret - p.at < QUICK_MS}).pts;
    var no = quote(st, "checkin", p.id).pts;
    function off(c) { if (c) { setPref("ask", false); toast({t: "The popup is off", d: "Turn it back on in the 🎮 Game panel. Actions you open still wait there."}); } }
    dialog({
      q: "Did you do it?",
      w: "You opened “" + p.t + "”" + (p.s ? " from " + p.s : "") + " " + ago(p.at) + ".",
      buttons: [
        {t: "✅ Yes, I did it", pts: yes, cls: "tg-yes", fn: function (c) { claim(p.id, true); off(c); }},
        {t: "Not this time", pts: no, fn: function (c) { claim(p.id, false); off(c); }}
      ],
      check: "Don’t show this again (turn it back on in the Game panel)",
      fine: "Honor system. TPF can’t see what you do on other sites. Repeats of the same action, or very quick returns, pay less. Closing this keeps it under Recent actions in the Game panel.",
      onClose: function (c) { off(c); refreshUI(); }
    });
  }

  /* ── the badge and the Game panel (front page only) ──────────────────── */
  function shell() { return window.TPFShell || null; }
  function paintBadge() {
    var S = shell(); if (!S || !S.setGameBadge) return;
    var st = load();
    S.setGameBadge(st.on ? st.pending.length : 0);
  }
  function panelOpen() { var d = doc().getElementById("game-dropdown"); return !!(d && d.classList.contains("open")); }
  function refreshUI() {
    if (host() !== API) return;
    paintBadge();
    if (typeof window.tpfGamePaint === "function") { try { window.tpfGamePaint(); } catch (e) {} }
    if (panelOpen()) {
      var a = doc().activeElement, body = doc().getElementById("game-body");
      if (a && body && body.contains(a) && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return;
      render();
    }
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]; }); }
  function sw(name, on, label) {
    return '<button type="button" class="tg-sw" role="switch" aria-checked="' + (on ? "true" : "false") + '" aria-label="' + esc(label) + '" data-g="' + name + '"></button>';
  }
  function record() {
    var mp = [], sv = null;
    try { mp = JSON.parse(sget("tpf-mp-done")) || []; } catch (e) {}
    if (!Array.isArray(mp)) mp = [];
    sv = parse(sget("tpf-saves"));
    var checked = sv && typeof sv.done === "number" ? sv.done : 0;
    var starred = sv && sv.favs ? Object.keys(sv.favs).length : 0;
    var first = mp.reduce(function (m, d) { return d && d.ts && d.ts < m ? d.ts : m; }, Infinity);
    var h = '<div class="tg-h">📈 Your record</div><div class="tg-rec">' +
      '<div><div class="n">' + mp.length + '</div><div class="l">Done on The Middle Path</div><div class="d">Things you took on and finished</div></div>' +
      '<div><div class="n">' + checked + '</div><div class="l">Checked off</div><div class="d">Steps ticked across the tools</div></div>' +
      '<div><div class="n">' + starred + '</div><div class="l">Saved for later</div><div class="d">Entries you starred</div></div></div>';
    h += '<div class="tg-mt" style="margin-top:8px">' + ((mp.length || checked)
      ? (isFinite(first) ? "Your first one was marked done on " + longDate(first) + ". " : "") + "Only this browser knows it."
      : "Nothing yet. Clearing this browser’s site data clears this too.") + '</div>';
    return h;
  }
  var lgMsg = "", invite = null, backup = null;
  function leagueHtml(st) {
    var L = ensureId(lload()), wk = isoWeek(now());
    var mine = Math.min(weekPts(st, 0), WEEK_CAP), last = Math.min(weekPts(st, 1), WEEK_CAP);
    var rows = L.rows.map(function (r, i) { return {i: i, nick: r.nick, pts: r.wk === wk ? r.pts : 0, old: r.wk !== wk, at: r.at}; });
    var h = '<div class="tg-h">🏅 Your league' + (rows.length ? " &middot; resets Monday" : "") + '</div>';
    if (!rows.length) {
      h += '<div class="tg-nm"><span>You are alone in this league.</span></div>';
    } else {
      var all = rows.concat([{me: true, nick: L.nick, pts: mine}]);
      all.sort(function (a, b) { return b.pts - a.pts; });
      h += '<table class="tg-lt">' + all.map(function (r, n) {
        var when = r.me ? "Live" : (r.old ? "No score yet this week" : "Shared " + WD[new Date(r.at || now()).getDay()]);
        return '<tr class="' + (r.me ? "you" : "") + '"><td>' + (n + 1) + ' &middot; <span data-nick="' + (r.me ? "me" : r.i) + '"></span></td>' +
          '<td class="s">' + r.pts + '</td><td class="w">' + when + '</td><td class="x">' +
          (r.me ? "" : '<button type="button" class="tg-rm" data-g="rm" data-i="' + r.i + '" aria-label="Remove from league">×</button>') + '</td></tr>';
      }).join("") + '</table>';
    }
    h += '<div class="tg-mt" style="margin-top:6px">This week: ' + mine + ' points &middot; Tier: ' + tierOf(mine) + ' &middot; Last week: ' + tierOf(last) + '</div>' +
      '<div class="tg-bar"><i style="width:' + Math.round(mine / WEEK_CAP * 100) + '%"></i></div>' +
      '<div class="tg-mt">' + mine + ' of ' + WEEK_CAP + ' weekly points</div>';
    if (rows.length) h += '<div class="tg-mt" style="margin-top:6px">Scores update when a friend sends you a fresh link. Remove anyone at any time.</div>';
    h += '<div class="tg-row" style="border-top:none;padding-top:10px"><div class="tg-nm" style="gap:8px"><label for="tg-nick" style="flex-shrink:0">Nickname</label>' +
      '<input id="tg-nick" class="tg-in" maxlength="16" autocomplete="off" placeholder="Pick a name that isn’t your real one" value="' + esc(L.nick) + '"></div>' +
      '<div class="tg-mt">Your ID is <span class="tg-id">' + L.id + '</span>. It was made in this browser. Links show a nickname and a weekly score to whoever holds them.</div></div>';
    h += '<div class="tg-acts"><button type="button" class="tg-b" data-g="copylink">Copy my own friend link</button>' +
      '<button type="button" class="tg-b pri" data-g="invite">Invite to The Path Forward</button>' +
      (rows.length ? '<button type="button" class="tg-b dng" data-g="leave">Leave league</button>' : '') + '</div>';
    if (invite != null) {
      h += '<div style="margin-top:8px"><textarea id="tg-inv" class="tg-in" aria-label="Invite message">' + esc(invite) + '</textarea>' +
        '<div class="tg-acts" style="margin-top:6px">' + (navigator.share ? '<button type="button" class="tg-b pri" data-g="share">Share</button>' : '') +
        '<button type="button" class="tg-b" data-g="copyinv">Copy message</button></div></div>';
    }
    h += '<div class="tg-mt" style="margin-top:12px;color:var(--hi)">Add to league</div>' +
      '<div class="tg-acts" style="margin-top:4px"><input id="tg-paste" class="tg-in" style="flex:1 1 150px;width:auto" placeholder="Paste a friend’s link here" autocomplete="off">' +
      '<button type="button" class="tg-b" data-g="paste">Paste</button><button type="button" class="tg-b pri" data-g="add">Add to league</button></div>';
    if (lgMsg) h += '<div class="tg-msg" role="status">' + esc(lgMsg) + '</div>';
    return h;
  }
  function render() {
    var body = doc().getElementById("game-body"), sub = doc().getElementById("game-sub");
    if (!body) return;
    styles();
    body.classList.add("tg-body");
    if (sub) sub.textContent = "Progress lives in this browser only. Export it or wipe it any time.";
    var st = load(), h = "";
    if (!st.on) {
      h += '<div class="tg-off">The game is off. Nothing is counted, and there are no popups or toasts.</div>';
      h += '<div class="tg-tg" style="border-top:none"><div class="t">Enable game mode<small>Turn it on to count points and a day streak again. Earlier progress is kept.</small></div>' + sw("on", false, "Enable game mode") + '</div>';
      h += record();
      body.innerHTML = h;
      return;
    }
    var lv = levelOf(st.pts), pct = Math.min(100, Math.round(st.pts / lv.next * 100));
    var cur = streakNow(st), today = dayKey(now());
    h += '<div class="tg-lvl"><div class="tg-ring" style="background:conic-gradient(var(--amber) 0 ' + pct + '%,var(--border) 0)"><i>' + lv.n + '</i></div>' +
      '<div style="flex:1;min-width:0"><div class="tg-big">Level ' + lv.n + '</div><div class="tg-mt">' + st.pts + ' of ' + lv.next + ' points to Level ' + (lv.n + 1) + '</div>' +
      '<div class="tg-bar"><i style="width:' + pct + '%"></i></div></div></div>';
    h += '<div class="tg-stats"><div><div class="n">🗓️ ' + cur + '</div><div class="l">day streak</div></div>' +
      '<div><div class="n">' + st.best + '</div><div class="l">longest streak</div></div>' +
      '<div><div class="n">' + st.acts + '</div><div class="l">actions done</div></div></div>';
    h += '<div class="tg-wk" aria-label="This week">' + weekDays(0).map(function (d, i) {
      return '<i class="' + (st.qd[d] ? "on" : "") + (d === today ? " today" : "") + '" title="' + d + '">' + "MTWTFSS".charAt(i) + '</i>';
    }).join("") + '</div>';
    h += '<div class="tg-mt" style="margin-top:6px">Streaks count days. A missed day resets quietly, and a streak freeze can cover one. A freeze is earned at 7 days.' +
      (st.freeze ? " You have one now." : "") + '</div>';

    var SP = activeSpot();
    if (SP) {
      var spDone = !!st.once["spot:" + SP.id];
      h += '<div class="tg-h">🔦 Spotlight <span class="tg-x2">+' + TABLE.spot.pts + ' POINTS</span></div>' +
        '<div class="tg-row"><div class="tg-nm"><span>' + esc(SP.title) + '</span><span class="tg-pts">' + (spDone ? "done" : "+" + TABLE.spot.pts) + '</span></div>' +
        '<div class="tg-mt">' + esc(SP.tool) + '. ' + esc(SP.quest) + '</div>' +
        '<div class="tg-mt" style="margin-top:6px">' + (spDone ? "Finished. A new spotlight replaces this one with the next update." : '<a href="' + esc(SP.url) + '" target="_top" style="color:var(--hi);text-decoration:underline">Open it</a>' + (SP.until ? " &middot; ends " + longDate(new Date(SP.until + "T12:00:00").getTime()) : "")) + '</div></div>';
    }
    var B = activeBoosts();
    h += '<div class="tg-h">⚡ Boosted this update <span class="tg-x2">×2 POINTS</span></div>';
    if (!B.length) h += '<div class="tg-mt">No boosted picks right now. They are still being chosen for this update.</div>';
    B.forEach(function (b) {
      var kind = /^(boycott|dono):/.test(b.id) ? "check" : "act";
      h += '<div class="tg-row"><div class="tg-nm"><span>' + esc(b.label || b.id) + '</span><span class="tg-pts">+' + TABLE[kind].pts * 2 + '</span></div>' +
        '<div class="tg-mt">' + (b.until ? "Boost ends " + longDate(new Date(b.until + "T12:00:00").getTime()) : "") + '</div></div>';
    });
    if (B.length) h += '<div class="tg-mt" style="margin-top:6px">Boosted ones earn double until the date shown. A 🔥 marks the picks that do the most, a ⚡ marks a current boost, and an action can carry both.</div>';

    h += '<div class="tg-h">🎨 Unlocks</div>';
    var allUn = UNLOCKS.map(function (u) { return {lvl: u.lvl, text: "Terminal command " + u.cmd}; })
      .concat(THEME_REWARDS.map(function (r) { return {lvl: r.lvl, text: "Theme " + r.name}; }))
      .sort(function (a, b) { return a.lvl - b.lvl; });
    var nx = allUn.filter(function (u) { return u.lvl > lv.n; })[0];
    h += '<div class="tg-mt">' + (nx ? "Next at Level " + nx.lvl + ": " + nx.text.toLowerCase().replace(/^theme /, "the theme ").replace(/^terminal command /, "the Terminal command ") + "." : "Every unlock so far is yours.") +
      ' Commands are typed in the Terminal tab of The Middle Path. Themes are picked in the 🎨 menu.</div>';
    UNLOCKS.forEach(function (u) {
      var ok = lv.n >= u.lvl;
      h += '<div class="tg-un' + (ok ? "" : " lk") + '">⌨️ Terminal <code>' + u.cmd + '</code> <span>' + (ok ? "unlocked" : "at Level " + u.lvl) + '</span></div>';
    });
    THEME_REWARDS.forEach(function (r) {
      var ok = lv.n >= r.lvl;
      h += '<div class="tg-un' + (ok ? "" : " lk") + '">🎨 Theme <b>' + r.name + '</b> <span>' + (ok ? "unlocked" : "at Level " + r.lvl) + '</span></div>';
    });

    h += leagueHtml(st);
    h += record();

    h += '<details class="tg-det"><summary>How points work</summary><ul>' +
      ["act", "check", "mp", "spot", "checkin"].map(function (k) {
        var T = TABLE[k];
        return '<li>' + esc(T.how) + ': ' + T.pts + (T.pts === 1 ? " point" : " points") + (T.day ? ", up to " + T.day + " a day" : "") + '</li>';
      }).join("") +
      '<li>The same action again within 20 hours: ' + REPEAT_PTS + ' point. Back within 20 seconds: ' + QUICK_PTS + ' points.</li>' +
      '<li>⚡ Boosted picks: double. At most ' + DAY_CAP + ' points a day. A league link carries at most ' + WEEK_CAP + ' for the week.</li>' +
      '<li>A streak day needs one action worth 5 points or more. A check-in alone does not count.</li></ul></details>';

    h += '<div class="tg-h">⚙️ Settings</div>';
    h += '<div class="tg-tg"><div class="t">Enable game mode<small>Off hides points, streaks, and popups, and logs nothing.</small></div>' + sw("on", true, "Enable game mode") + '</div>';
    h += '<div class="tg-tg"><div class="t">Ask “did you do it?” after an action<small>Off stops the popup. Recent actions wait below so you can claim them here.</small></div>' + sw("ask", st.ask, "Ask did you do it") + '</div>';
    st.pending.forEach(function (p, i) {
      h += '<div class="tg-tg"><div class="t"><span data-pt="' + i + '"></span><small>' + (i === 0 ? "Recent actions &middot; " : "") + 'opened ' + ago(p.at) + '</small></div>' +
        '<span style="display:flex;gap:6px"><button type="button" class="tg-b pri" data-g="did" data-i="' + i + '">I did it</button>' +
        '<button type="button" class="tg-b" data-g="drop" data-i="' + i + '" aria-label="Remove">×</button></span></div>';
    });
    h += '<div class="tg-acts" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">' +
      '<button type="button" class="tg-b pri" data-g="card">Make a share card</button>' +
      '<button type="button" class="tg-b" data-g="export">Export</button><button type="button" class="tg-b" data-g="import">Import</button>' +
      '<button type="button" class="tg-b dng" data-g="wipe">Wipe progress</button></div>';
    if (backup != null) h += '<textarea id="tg-bk" class="tg-in" style="margin-top:8px" aria-label="Backup code" placeholder="Paste a backup code here, then press Import.">' + esc(backup) + '</textarea>' +
      '<div class="tg-mt">The code holds your points, streak, ID and league. Keep it private, because it restores your ID.</div>';
    body.innerHTML = h;
    /* nicknames and action titles are someone else's text: textContent only */
    var L = lload();
    Array.prototype.forEach.call(body.querySelectorAll("[data-nick]"), function (s) {
      var k = s.getAttribute("data-nick");
      s.textContent = k === "me" ? "You" + (L.nick ? " (" + L.nick + ")" : "") : ((L.rows[+k] || {}).nick || "Friend");
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-pt]"), function (s) {
      var p = st.pending[+s.getAttribute("data-pt")]; s.textContent = p ? p.t : "";
    });
  }

  /* ── leagues ─────────────────────────────────────────────────────────── */
  function base() {
    var u = String(location.href).split("#")[0].split("?")[0];
    if (!/\/$|\/index\.html$/.test(u)) u = u.replace(/[^\/]*$/, "index.html");
    return u;
  }
  function myLink() {
    var L = ensureId(lload()), st = load();
    return base() + "#lg=1." + L.id + "." + encodeURIComponent(L.nick || "Friend") + "." + Math.min(weekPts(st, 0), WEEK_CAP) + "." + isoWeek(now());
  }
  function inviteText() {
    var s = streakNow(load()), link = myLink();
    return "I'm using a free democracy tool site called The Path Forward. No account, no cost, no ads. " +
      (s >= 2 ? "I'm on a " + s + "-day streak. Want to add me? " + link : "Join my league: " + link);
  }
  function parseLink(s) {
    var m = /#lg=1\.([A-Z0-9]{6})\.([^.#\s]*)\.(\d{1,6})\.(\d{4}-W\d{2})/.exec(String(s || ""));
    if (!m) return null;
    var n = ""; try { n = decodeURIComponent(m[2]); } catch (e) { n = ""; }
    return {id: m[1], nick: clean(n) || "Friend", pts: Math.min(parseInt(m[3], 10) || 0, WEEK_CAP), wk: m[4]};
  }
  function weekLabel(wk) {
    var d = weekMonday(wk); if (!d) return "a week";
    return "the week of " + MONTHS[d.getUTCMonth()] + " " + d.getUTCDate();
  }
  function putRow(L, d, replaceId) {
    if (replaceId) L.rows = L.rows.filter(function (r) { return r.id !== replaceId; });
    L.rows = L.rows.filter(function (r) { return r.id !== d.id; });
    L.rows.push({id: d.id, nick: d.nick, pts: d.pts, wk: d.wk, at: now()});
    lsave(L);
  }
  /* returns a short message for the panel, or opens a prompt */
  function addLink(d, done) {
    var L = lload();
    if (d.id === L.id) return "That’s your own link.";
    var same = L.rows.filter(function (r) { return r.id === d.id; })[0];
    if (same) { putRow(L, d); return "Updated " + d.nick + "’s score."; }
    var nick = L.rows.filter(function (r) { return r.nick.toLowerCase() === d.nick.toLowerCase(); })[0];
    var fine = "Links show a nickname and a weekly score to whoever holds them. Pick a nickname that isn’t your real name.";
    if (nick) {
      dialog({q: "New person, or the same as " + nick.nick + "?",
        w: "This link has an ID you haven’t seen, but the nickname matches someone in your league. This can happen after they clear their browser or switch devices.",
        buttons: [
          {t: "Same person", cls: "tg-pri", fn: function () { putRow(lload(), d, nick.id); done("Marked as the same person."); }},
          {t: "New person", fn: function () { putRow(lload(), d); done("Added " + d.nick + "."); }},
          {t: "Ignore", fn: function () { done("Nothing was added."); }}
        ], fine: fine, onClose: function () { done(""); }});
      return null;
    }
    dialog({q: "Add " + d.nick + " to your league?",
      w: d.nick + " shared " + d.pts + " points for " + weekLabel(d.wk) + ". This is only what the link says, and TPF can’t check it.",
      buttons: [
        {t: "Add " + d.nick, cls: "tg-yes", fn: function () { putRow(lload(), d); done("Added " + d.nick + ". Only this browser has this row."); }},
        {t: "Not now", fn: function () { done("Nothing was added."); }}
      ], fine: fine, onClose: function () { done(""); }});
    return null;
  }
  function copy(text, ok) {
    function fallback() {
      try {
        var t = el("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
        doc().body.appendChild(t); t.select(); doc().execCommand("copy"); doc().body.removeChild(t); ok(true);
      } catch (e) { ok(false); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { ok(true); }, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }
  function say(m) { lgMsg = m || ""; render(); }

  /* A visitor opening someone's league link. Read once, then taken out of
     the address bar, so it is not kept in history or copied on by accident. */
  var inviteOpen = false, linkData = null;
  function readHash() {
    if (!isShell()) return;
    var h = String(location.hash || "");
    if (h.indexOf("#lg=") !== 0) return;
    linkData = parseLink(h);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (linkData) inviteOpen = true;
  }
  function afterInvite() {
    inviteOpen = false;
    try { if (window.TPF_TOUR && TPF_TOUR.maybeWelcome) TPF_TOUR.maybeWelcome(); } catch (e) {}
  }
  function showInvite() {
    var d = linkData; linkData = null;
    if (!d) { inviteOpen = false; return; }
    var cold = !exists() && !sget(LKEY);
    if (!cold && !load().on) { afterInvite(); return; }
    if (cold) {
      dialog({q: d.nick + " wants to add you to their weekly league.",
        w: "The Path Forward is a free site with no account needed. Add " + d.nick + ", or just look around.",
        buttons: [
          {t: "Add " + d.nick, cls: "tg-yes", fn: function () {
            var L = ensureId(lload()); putRow(L, d);
            toast({t: d.nick + " is in your league", d: "Open the 🎮 at the top to see the table."});
            afterInvite(); }},
          {t: "Just look around", fn: afterInvite}
        ],
        fine: "Adding " + d.nick + " saves one row in this browser only. Links show a nickname and a weekly score to whoever holds them.",
        onClose: afterInvite});
      return;
    }
    var m = addLink(d, function (msg) { if (msg) toast({t: msg}); afterInvite(); });
    if (m) { toast({t: m}); afterInvite(); }
  }
  function willInvite() { return inviteOpen; }

  /* ── the share card: a picture drawn here and saved as a file ────────── */
  function shareCard() {
    var st = load(), lv = levelOf(st.pts), s = streakNow(st);
    try {
      var c = doc().createElement("canvas"); c.width = 1200; c.height = 630;
      var x = c.getContext("2d");
      x.fillStyle = "#0e1017"; x.fillRect(0, 0, 1200, 630);
      x.fillStyle = "#f59e0b"; x.fillRect(0, 0, 1200, 10);
      x.fillStyle = "#e8ecf4"; x.font = "64px Georgia, serif"; x.fillText("The Path Forward", 80, 150);
      x.font = "600 96px system-ui, sans-serif"; x.fillText("Level " + lv.n, 80, 320);
      x.fillStyle = "#b8bfcc"; x.font = "44px system-ui, sans-serif";
      x.fillText(st.acts + " action" + (st.acts === 1 ? "" : "s") + " done" + (s >= 2 ? "  ·  " + s + "-day streak" : ""), 80, 410);
      x.fillStyle = "#6a768c"; x.font = "30px system-ui, sans-serif";
      x.fillText("Free tools, no account. pathfwd.netlify.app", 80, 560);
      var a = doc().createElement("a"); a.href = c.toDataURL("image/png"); a.download = "tpf-game-card.png";
      a.addEventListener("click", function (e) { e.stopPropagation(); });   /* keep the panel open */
      doc().body.appendChild(a); a.click(); doc().body.removeChild(a);
      say("Share card saved as a picture. It shows your level and actions, nothing else.");
    } catch (e) { say("This browser couldn’t make the picture."); }
  }

  /* ── panel clicks ────────────────────────────────────────────────────── */
  function onPanelClick(e) {
    var b = e.target.closest ? e.target.closest("[data-g]") : null;
    if (!b) return;
    e.stopPropagation();
    var g = b.getAttribute("data-g"), i = +b.getAttribute("data-i"), st = load(), L;
    if (g === "on") {
      /* Gamify is the game's own look, so it goes off with the game */
      if (st.on && typeof window.tpfSetGamify === "function") window.tpfSetGamify(false);
      setPref("on", !st.on); render();
    }
    else if (g === "gamify") { if (typeof window.tpfSetGamify === "function") window.tpfSetGamify(!window.tpfGamifyOn()); render(); }
    else if (g === "ask") { setPref("ask", !st.ask); render(); }
    else if (g === "did" || g === "drop") { var p = st.pending[i]; if (p) claim(p.id, g === "did", true); render(); }
    else if (g === "rm") { L = lload(); var r = L.rows[i]; if (r) { L.rows.splice(i, 1); lsave(L); } say(r ? "Removed " + r.nick + "." : ""); }
    else if (g === "leave") {
      if (!window.confirm("Remove everyone from your league? Their rows are deleted from this browser. Your ID stays.")) return;
      L = lload(); L.rows = []; lsave(L); say("You left the league. It is a league of one again.");
    }
    else if (g === "invite") { invite = inviteText(); lgMsg = ""; render(); var t = doc().getElementById("tg-inv"); if (t) t.focus(); }
    else if (g === "copyinv" || g === "share") {
      var ta = doc().getElementById("tg-inv"), msg = ta ? ta.value : inviteText();
      invite = msg;
      if (g === "share" && navigator.share) {
        try { navigator.share({text: msg}).then(function () { say("Sent. It went through the app you picked, not through TPF."); }, function () {}); } catch (x) {}
      } else copy(msg, function (ok) { say(ok ? "Message copied. Paste it into any chat app." : "Copy didn’t work here. Select the text and copy it."); });
    }
    else if (g === "copylink") copy(myLink(), function (ok) { say(ok ? "Your link is copied. It holds your ID, nickname, this week’s points and the week." : "Copy didn’t work here."); });
    else if (g === "paste") {
      var pin = doc().getElementById("tg-paste");
      try {
        navigator.clipboard.readText().then(function (t) { if (pin) { pin.value = t; pin.focus(); } }, function () { say("This browser didn’t allow pasting. Paste into the box with your keyboard."); });
      } catch (x) { say("This browser didn’t allow pasting. Paste into the box with your keyboard."); }
    }
    else if (g === "add") {
      var v = (doc().getElementById("tg-paste") || {}).value || "";
      if (!v.trim()) return say("Paste a friend’s link first.");
      var d = parseLink(v); if (!d) return say("That isn’t a TPF league link.");
      var m = addLink(d, function (msg) { say(msg); });
      if (m != null) say(m);
    }
    else if (g === "card") shareCard();
    else if (g === "export") {
      var code = "";
      try { code = btoa(unescape(encodeURIComponent(JSON.stringify({tpf: "game", g: load(), l: lload()})))); } catch (x) {}
      backup = code; lgMsg = ""; render();
      var bk = doc().getElementById("tg-bk"); if (bk) { bk.focus(); bk.select(); }
    }
    else if (g === "import") {
      var box = doc().getElementById("tg-bk");
      if (!box) { backup = ""; render(); return; }
      try {
        var o = JSON.parse(decodeURIComponent(escape(atob(box.value.trim()))));
        if (!o || o.tpf !== "game" || !o.g || !o.l || !ID_RE.test(o.l.id || "")) throw 0;
        if (!window.confirm("Replace the progress in this browser with the one in the code?")) return;
        sset(KEY, JSON.stringify(o.g)); var nl = o.l; sset(LKEY, JSON.stringify(nl));
        sset(KEY, JSON.stringify(load())); lsave(lload());
        backup = null; say("Imported. Same ID as before, so friends see the same person.");
      } catch (x) { say("That code didn’t work."); }
      refreshUI();
    }
    else if (g === "wipe") {
      if (!window.confirm("Wipe your points, streak and level from this browser? Your league and ID stay. This cannot be undone.")) return;
      sdel(KEY); backup = null; say("Progress wiped.");
      paintBadge();
    }
  }
  function onPanelInput(e) {
    if (e.target && e.target.id === "tg-nick") {
      var L = lload(), n = clean(e.target.value); L.nick = n; lsave(L);
      if (invite != null) invite = null;
    }
  }

  /* ── hooks on every page ─────────────────────────────────────────────── */
  doc().addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = t.closest("[data-tpf-act]");
    if (a) {
      opened(a.getAttribute("data-tpf-act"), a.getAttribute("data-tpf-title") || (a.textContent || "").trim(), a.getAttribute("data-tpf-src") || "");
    }
  }, true);
  /* middle-click and ctrl-click open a link too */
  doc().addEventListener("auxclick", function (e) {
    var a = e.target && e.target.closest && e.target.closest("[data-tpf-act]");
    if (a && e.button === 1) opened(a.getAttribute("data-tpf-act"), a.getAttribute("data-tpf-title") || (a.textContent || "").trim(), a.getAttribute("data-tpf-src") || "");
  }, true);
  doc().addEventListener("visibilitychange", function () {
    if (doc().hidden) noteAway(); else setTimeout(checkReturn, 350);
  });
  window.addEventListener("blur", noteAway);
  window.addEventListener("focus", function () { setTimeout(checkReturn, 350); });
  window.addEventListener("storage", function (e) {
    if (!e.key || e.key === KEY || e.key === LKEY) refreshUI();
  });

  function init() {
    if (!isShell()) {
      /* opened on its own: a pending item from an earlier visit still asks */
      if (host() === API) setTimeout(checkReturn, 1500);
      return;
    }
    var S = shell();
    if (S) {
      S.onGameOpen = function () { ensureId(lload()); lgMsg = ""; render(); };
      if (S.describeKey) {
        S.describeKey(KEY, "The 🎮 game: points, the day streak, level, settings, and actions waiting for a “did you do it?” answer. Only in this browser.");
        S.describeKey(LKEY, "Your league: the random ID made in this browser, your nickname, and friends added from their links with the score each link carried.");
      }
    }
    var body = doc().getElementById("game-body");
    if (body) {
      body.textContent = "";
      body.addEventListener("click", onPanelClick);
      body.addEventListener("input", onPanelInput);
    }
    paintBadge();
    if (inviteOpen) setTimeout(showInvite, 400);
    else setTimeout(checkReturn, 1500);
  }

  var API = {
    isShell: isShell,
    award: award,
    opened: opened,
    claim: claim,
    claimNow: claimNow,
    setPref: setPref,
    noteAway: noteAway,
    checkReturn: checkReturn,
    willInvite: willInvite,
    /* reads, used by the Terminal and the panel */
    on: function () { return load().on; },
    level: function () { return levelOf(load().pts).n; },
    points: function () { return load().pts; },
    streak: function () { return streakNow(load()); },
    /* one read for the Gamify top bar and level card: the same numbers the panel shows */
    progress: function () { var st = load(), lv = levelOf(st.pts); return {on: st.on, pts: st.pts, level: lv.n, next: lv.next, streak: streakNow(st)}; },
    unlocks: function () { return UNLOCKS.slice(); },
    themeRewards: function () { return THEME_REWARDS.slice(); },
    themeLevel: function (id) { for (var i = 0; i < THEME_REWARDS.length; i++) if (THEME_REWARDS[i].id === id) return THEME_REWARDS[i].lvl; return 0; },
    themeUnlocked: function (id) {
      var lv = levelOf(load().pts).n;
      for (var i = 0; i < THEME_REWARDS.length; i++) if (THEME_REWARDS[i].id === id) return lv >= THEME_REWARDS[i].lvl;
      return true;
    },
    unlocked: function (cmd) {
      var lv = levelOf(load().pts).n;
      for (var i = 0; i < UNLOCKS.length; i++) if (UNLOCKS[i].cmd === cmd) return lv >= UNLOCKS[i].lvl;
      return true;
    },
    unlockLevel: function (cmd) { for (var i = 0; i < UNLOCKS.length; i++) if (UNLOCKS[i].cmd === cmd) return UNLOCKS[i].lvl; return 0; },
    prompt: function () { return load().prompt; },
    prompts: function () { return PROMPTS.slice(); },
    render: render,
    parseLink: parseLink,
    link: myLink,
    table: TABLE,
    boosts: BOOSTS,
    spotlight: function () { return activeSpot(); },
    spotDone: function (id) { var sp = activeSpot(); if (!sp || String(id) !== sp.id) return 0; return award("spot", sp.id, {name: "Spotlight: " + sp.title}); }
  };
  window.TPFGame = API;

  readHash();
  if (doc().readyState === "loading") doc().addEventListener("DOMContentLoaded", init); else init();
})();
