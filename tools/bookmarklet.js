javascript: (function () {
  // Remove any previous overlay
  var old = document.getElementById("__fc_extractor");
  if (old) {
    old.remove();
    return;
  }

  // Heuristic: find the main content container (avoid nav/header/footer/sidebar)
  var contentRoot =
    document.querySelector("main") ||
    document.querySelector('[class*="content"]') ||
    document.querySelector('[class*="chapter"]') ||
    document.querySelector('[class*="lesson"]') ||
    document.querySelector("article") ||
    document.body;

  // Collect external links only from content area
  var seen = {};
  var found = [];
  contentRoot.querySelectorAll("a[href]").forEach(function (el) {
    var href = el.href;
    var text = (el.innerText || el.title || "").trim();
    if (!href || !href.startsWith("http")) return;
    if (href.indexOf(location.hostname) !== -1) return;
    if (seen[href]) return;
    seen[href] = true;
    found.push({ text: text || href, href: href, el: el });
  });

  // Build overlay UI
  var overlay = document.createElement("div");
  overlay.id = "__fc_extractor";
  overlay.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:999999;background:#1e1e2e;color:#cdd6f4;font-family:monospace;font-size:13px;border:1px solid #6c7086;border-radius:10px;padding:16px;max-width:480px;max-height:80vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,.6)";

  var chapter = new URLSearchParams(location.search).get("chapter") || "page";
  overlay.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="color:#cba6f7">Extract: ' +
    chapter +
    '</b><span id="__fc_close" style="cursor:pointer;color:#f38ba8;font-size:16px">✕</span></div>';

  if (found.length === 0) {
    overlay.innerHTML +=
      '<p style="color:#f38ba8">No external links found in main content.<br>Try clicking a more specific container first.</p>';
  } else {
    overlay.innerHTML +=
      '<p style="color:#a6e3a1;margin:0 0 10px">' +
      found.length +
      " external link(s) found — uncheck any to exclude:</p>";
    found.forEach(function (link, i) {
      var row = document.createElement("div");
      row.style.cssText =
        "display:flex;gap:8px;align-items:flex-start;margin-bottom:8px";
      row.innerHTML =
        '<input type="checkbox" id="__fc_cb_' +
        i +
        '" checked style="margin-top:2px;flex-shrink:0">' +
        '<label for="__fc_cb_' +
        i +
        '" style="cursor:pointer"><span style="color:#89b4fa">' +
        (link.text.length > 60 ? link.text.slice(0, 60) + "…" : link.text) +
        '</span><br><span style="color:#585b70;font-size:11px">' +
        link.href +
        "</span></label>";
      overlay.appendChild(row);
    });
  }

  var btnRow = document.createElement("div");
  btnRow.style.cssText = "display:flex;gap:8px;margin-top:14px";

  var dlBtn = document.createElement("button");
  dlBtn.innerText = "Download JSON";
  dlBtn.style.cssText =
    "background:#cba6f7;color:#1e1e2e;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-weight:bold;font-family:monospace";
  dlBtn.onclick = function () {
    var selected = found
      .filter(function (_, i) {
        var cb = document.getElementById("__fc_cb_" + i);
        return cb && cb.checked;
      })
      .map(function (l) {
        return { text: l.text, href: l.href };
      });

    var out = {
      url: location.href,
      chapter: chapter,
      title: document.title,
      timestamp: new Date().toISOString(),
      links: selected,
    };
    var blob = new Blob([JSON.stringify(out, null, 2)], {
      type: "application/json",
    });
    var a = document.createElement("a");
    a.download = "extracted-" + chapter + ".json";
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    overlay.remove();
  };

  var cancelBtn = document.createElement("button");
  cancelBtn.innerText = "Cancel";
  cancelBtn.style.cssText =
    "background:#313244;color:#cdd6f4;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-family:monospace";
  cancelBtn.onclick = function () {
    overlay.remove();
  };

  btnRow.appendChild(dlBtn);
  btnRow.appendChild(cancelBtn);
  overlay.appendChild(btnRow);
  document.body.appendChild(overlay);

  document.getElementById("__fc_close").onclick = function () {
    overlay.remove();
  };
})();
