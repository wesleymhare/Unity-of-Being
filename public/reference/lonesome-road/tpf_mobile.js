/* Shared phone fixes, loaded by every page. Two jobs, both on phones only.

   1. Sticky hover. A phone has no hover, so the browser fakes one: after a
      tap, the tapped element keeps its :hover style until something else is
      tapped. Every page here styles :hover (lighter backgrounds, white fills,
      inverted pills), so on a phone things went bright white after a tap and
      stayed that way. On touch-only screens this drops the purely visual
      :hover rules. Rules that reveal something on hover (display, visibility,
      opacity, height) are left alone, so nothing that only opens on hover
      stops opening.

   2. Text too small to read. The desktop design uses 7-10px labels. On a
      narrow screen every font size under 13px is raised a little (7.5px
      becomes 11.5px, 9px becomes 11.5px, 12px becomes 12.6px), in the
      stylesheets and in inline styles, including content drawn later.
      Sizes of 13px and over are untouched.

   Nothing here is stored or sent anywhere. */
(function () {
  var TOUCH = window.matchMedia && matchMedia('(hover: none)').matches;
  var NARROW_Q = '(max-width: 760px)';
  var narrow = function () { return window.matchMedia && matchMedia(NARROW_Q).matches; };

  function bump(px) {
    if (!(px > 0) || px >= 13) return px;
    var v = px + (13 - px) * 0.55;
    return Math.round(Math.max(11.5, v) * 10) / 10;
  }

  /* Split a selector list on top-level commas only (not inside :is(...)). */
  function splitSel(s) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  var REVEAL = /(^|;)\s*(display|visibility|opacity|max-height|height|pointer-events|clip-path)\s*:/i;

  function rulesOf(sheet) { try { return sheet.cssRules || null; } catch (e) { return null; } }

  function stripHover(list) {
    for (var i = list.length - 1; i >= 0; i--) {
      var r = list[i];
      if (r.cssRules && !r.selectorText) { stripHover(r.cssRules); continue; }
      if (!r.selectorText || r.selectorText.indexOf(':hover') < 0) continue;
      if (REVEAL.test(r.style.cssText)) continue;
      var keep = splitSel(r.selectorText).filter(function (x) { return x.indexOf(':hover') < 0; });
      try {
        if (keep.length) r.selectorText = keep.join(', ');
        else (r.parentRule || r.parentStyleSheet).deleteRule(i);
      } catch (e) {}
    }
  }

  var out = null, seen = [];
  function fontRules(list, acc) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.media && r.cssRules) {
        var inner = [];
        fontRules(r.cssRules, inner);
        if (inner.length) acc.push('@media ' + r.media.mediaText + '{' + inner.join('') + '}');
        continue;
      }
      if (r.cssRules && r.conditionText !== undefined) {
        var inner2 = []; fontRules(r.cssRules, inner2);
        if (inner2.length) acc.push('@supports ' + r.conditionText + '{' + inner2.join('') + '}');
        continue;
      }
      if (!r.selectorText || !r.style) continue;
      var fs = r.style.getPropertyValue('font-size');
      var m = /^([\d.]+)px$/.exec((fs || '').trim());
      if (!m) continue;
      var imp = r.style.getPropertyPriority('font-size') ? ' !important' : '';
      acc.push(r.selectorText + '{font-size:' + bump(parseFloat(m[1])) + 'px' + imp + '}');
    }
  }

  function processSheets() {
    var sheets = document.styleSheets;
    var acc = [];
    for (var i = 0; i < sheets.length; i++) {
      var s = sheets[i];
      if (s.ownerNode === out) continue;
      var list = rulesOf(s);
      if (!list) continue;
      if (TOUCH && seen.indexOf(s) < 0) stripHover(list);
      if (seen.indexOf(s) < 0) seen.push(s);
      fontRules(list, acc);
    }
    if (!out) {
      out = document.createElement('style');
      out.id = 'tpf-mobile-type';
      out.media = NARROW_Q;
      (document.body || document.head).appendChild(out);
    }
    out.textContent = acc.join('\n');
  }

  function fixInline(root) {
    if (!narrow()) return;
    var els = (root.querySelectorAll ? root.querySelectorAll('[style*="font-size"]') : []);
    var list = [];
    if (root.nodeType === 1 && root.getAttribute('style') && root.getAttribute('style').indexOf('font-size') >= 0) list.push(root);
    for (var i = 0; i < els.length; i++) list.push(els[i]);
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      var v = el.style.fontSize;
      var m = /^([\d.]+)px$/.exec(v || '');
      if (!m || el.getAttribute('data-tpf-fs') === v) continue;
      var n = bump(parseFloat(m[1]));
      if (n !== parseFloat(m[1])) el.style.fontSize = n + 'px';
      el.setAttribute('data-tpf-fs', el.style.fontSize);
    }
  }

  /* 3. Grey-on-black too faint to read on a phone outdoors. The secondary
     text colours (--dim and friends) sit around 2.3:1 against the page on
     several palettes. On narrow screens each one that falls short is mixed
     toward the page's own text colour until it reads (4.5:1 for secondary
     text, 3:1 for the faintest tier), so every palette and theme keeps its
     hue. Re-run when the theme changes. */
  var VARS = [['--dim', 4.5], ['--tpf-dim', 4.5], ['--dim2', 4.5], ['--ink-dim', 4.5], ['--muted', 4.5], ['--text-dim', 4.5], ['--ink-faint', 3], ['--faint', 3]];
  var lift = null;
  function rgb(str) {
    if (!str) return null;
    var probe = document.createElement('i');
    probe.style.color = str.trim();
    if (!probe.style.color) return null;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    var c = getComputedStyle(probe).color; probe.remove();
    var m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    var v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
    return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 };
  }
  function L(c) { var f = function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
  function ratio(a, b) { var x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function over(c, bg) { return { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a), a: 1 }; }
  function liftDims() {
    if (!document.body) return;
    if (lift) lift.media = 'not all';
    var cs = getComputedStyle(document.documentElement);
    var bg = rgb(cs.getPropertyValue('--bg')) || rgb(getComputedStyle(document.body).backgroundColor);
    if (!bg || bg.a < 1) bg = rgb(getComputedStyle(document.body).backgroundColor);
    if (!bg || bg.a === 0) bg = { r: 8, g: 9, b: 12, a: 1 };
    var ink = rgb(cs.getPropertyValue('--text')) || rgb(cs.getPropertyValue('--ink')) || rgb(getComputedStyle(document.body).color);
    if (!ink) return;
    var decl = [];
    VARS.forEach(function (pair) {
      var raw = cs.getPropertyValue(pair[0]);
      var c = rgb(raw); if (!c) return;
      var base = over(c, bg);
      if (ratio(base, bg) >= pair[1]) return;
      for (var t = 0.05; t <= 1.001; t += 0.05) {
        var m = { r: base.r + (ink.r - base.r) * t, g: base.g + (ink.g - base.g) * t, b: base.b + (ink.b - base.b) * t, a: 1 };
        if (ratio(m, bg) >= pair[1] || t > 0.99) {
          decl.push(pair[0] + ':rgb(' + [m.r, m.g, m.b].map(Math.round).join(',') + ')');
          break;
        }
      }
    });
    if (!lift) { lift = document.createElement('style'); lift.id = 'tpf-mobile-contrast'; document.body.appendChild(lift); }
    lift.textContent = decl.length ? 'html:root{' + decl.join(';') + '}' : '';
    lift.media = NARROW_Q;
  }

  function start() {
    liftDims();
    new MutationObserver(liftDims).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tpf-theme', 'class'] });
    processSheets();
    fixInline(document.body);
    var pendingSheets = false;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType !== 1 || n === out) continue;
          if (n.tagName === 'STYLE' || (n.tagName === 'LINK' && /stylesheet/i.test(n.rel))) pendingSheets = true;
          else fixInline(n);
        }
      }
      if (pendingSheets) { pendingSheets = false; setTimeout(processSheets, 0); }
    }).observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('load', processSheets);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
