/* ============================================================================
   TPF SHARE — shared "share this specific card" utility, across every tool.

   Lets a tool register two callbacks once its own data/render is ready:
     - getEntity(id) -> {name, desc}   used to build the share text
     - focus(id)                       opens/scrolls to/highlights that card

   On load, if the URL has ?share=<id>, the registered focus() runs
   automatically, so a shared link lands the recipient on the exact card,
   not just the tool's homepage.

   Include on any tool page with:
     <script src="tpf_share.js"></script>
   Register once your own data/render is ready (after any async hydration):
     TPFShare.init({ tool:"bkbt", getEntity:function(id){...}, focus:function(id){...} });
   Wire a share button to:
     onclick="TPFShare.share('some_id', event)"
   ============================================================================ */
(function () {
  var registered = null;

  function buildUrl(id) {
    return location.origin + location.pathname + "?share=" + encodeURIComponent(id);
  }

  function toast(msg, btn) {
    if (btn) {
      var orig = btn.innerHTML;
      btn.innerHTML = msg;
      btn.disabled = true;
      setTimeout(function () { btn.innerHTML = orig; btn.disabled = false; }, 1600);
      return;
    }
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;bottom:22px;left:50%;transform:translateX(-50%);" +
      "background:#13161e;color:#e8ecf4;border:1px solid #2c3348;padding:9px 18px;" +
      "border-radius:6px;font-size:12px;z-index:9999;font-family:sans-serif;" +
      "box-shadow:0 4px 16px rgba(0,0,0,.4);";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  function share(id, evt) {
    var url = buildUrl(id);
    var entity = registered && registered.getEntity ? (registered.getEntity(id) || {}) : {};
    var name = entity.name || "this";
    var desc = entity.desc || "";
    var toolLabel = registered && registered.toolLabel ? registered.toolLabel : "The Path Forward";
    var entityLine = desc ? name + " — " + desc : name;
    var shareText = "Check out this entry from " + toolLabel + ":\n" + entityLine;
    var btn = evt && evt.currentTarget ? evt.currentTarget : null;
    if (evt) evt.stopPropagation();

    if (navigator.share) {
      navigator.share({ title: name, text: shareText, url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText + "\n" + url)
        .then(function () { toast("Copied!", btn); })
        .catch(function () { prompt("Copy link:", url); });
    } else {
      prompt("Copy link:", url);
    }
  }

  function init(opts) {
    registered = opts || {};
    try {
      var params = new URLSearchParams(location.search);
      var id = params.get("share");
      if (id && typeof registered.focus === "function") {
        registered.focus(id);
      }
    } catch (e) {}
  }

  window.TPFShare = { init: init, share: share };
})();
