// Paste this into the browser DevTools console (F12 → Console tab)
// while on any certificates.dev lesson page.
// Run it once per lesson page, download the JSON, move on to the next.

(function () {
  var old = document.getElementById('__fc_extractor');
  if (old) { old.remove(); return; }

  var params  = new URLSearchParams(location.search);
  var chapter = params.get('chapter') || 'unknown';
  var part    = params.get('part')    || '0';
  var label   = chapter + '-part' + part;

  // Find the main content area — try several selectors used by course platforms
  var contentRoot =
    document.querySelector('main') ||
    document.querySelector('[class*="lesson"]') ||
    document.querySelector('[class*="content"]') ||
    document.querySelector('[class*="chapter"]') ||
    document.querySelector('article') ||
    document.body;

  // Collect external links
  var seen  = {};
  var found = [];
  contentRoot.querySelectorAll('a[href]').forEach(function (el) {
    var href = (el.getAttribute('href') || '').trim();
    var text = (el.innerText || el.title || '').trim();
    if (!href.startsWith('http')) return;
    if (href.includes(location.hostname)) return;
    if (seen[href]) return;
    seen[href] = true;
    found.push({ text: text || href, href: href });
  });

  // Also log to console for quick inspection
  console.log('[Extractor] Found ' + found.length + ' external links on ' + label);
  found.forEach(function (l) { console.log('  ' + l.text + '\n  ' + l.href); });

  // Build overlay
  var ov = document.createElement('div');
  ov.id = '__fc_extractor';
  ov.style.cssText = [
    'position:fixed','top:16px','right:16px','z-index:2147483647',
    'background:#1e1e2e','color:#cdd6f4','font-family:monospace','font-size:13px',
    'border:1px solid #6c7086','border-radius:10px','padding:16px',
    'max-width:500px','max-height:80vh','overflow-y:auto',
    'box-shadow:0 8px 32px rgba(0,0,0,.7)'
  ].join(';');

  ov.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
      '<b style="color:#cba6f7">📥 ' + label + '</b>' +
      '<span id="__fc_x" style="cursor:pointer;color:#f38ba8;padding:0 4px">✕</span>' +
    '</div>';

  if (found.length === 0) {
    ov.innerHTML +=
      '<p style="color:#f38ba8;margin:0">No external links detected in the content area.<br><br>' +
      '<b>Try:</b> right-click the lesson text → Inspect, find a wrapper element, ' +
      'then re-run after setting <code>contentRoot</code> manually in the console.</p>';
  } else {
    ov.innerHTML +=
      '<p style="color:#a6e3a1;margin:0 0 10px">' + found.length + ' link(s) — uncheck to exclude:</p>';
    found.forEach(function (link, i) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;align-items:flex-start;margin-bottom:8px';
      row.innerHTML =
        '<input type="checkbox" id="__fc_cb_' + i + '" checked style="margin-top:3px;flex-shrink:0">' +
        '<label for="__fc_cb_' + i + '" style="cursor:pointer;line-height:1.4">' +
          '<span style="color:#89b4fa">' + (link.text.length > 70 ? link.text.slice(0, 70) + '…' : link.text) + '</span><br>' +
          '<span style="color:#585b70;font-size:11px;word-break:break-all">' + link.href + '</span>' +
        '</label>';
      ov.appendChild(row);
    });
  }

  var btns = document.createElement('div');
  btns.style.cssText = 'display:flex;gap:8px;margin-top:14px';

  var dlBtn = document.createElement('button');
  dlBtn.textContent = '⬇ Download JSON';
  dlBtn.style.cssText = 'background:#cba6f7;color:#1e1e2e;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-weight:bold;font-family:monospace;font-size:13px';
  dlBtn.onclick = function () {
    var selected = found.filter(function (_, i) {
      var cb = document.getElementById('__fc_cb_' + i);
      return cb && cb.checked;
    });
    var out = {
      url: location.href,
      chapter: chapter,
      part: part,
      title: document.title,
      timestamp: new Date().toISOString(),
      links: selected
    };
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.download = 'extracted-' + label + '.json';
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    ov.remove();
  };

  var skipBtn = document.createElement('button');
  skipBtn.textContent = 'Skip page';
  skipBtn.style.cssText = 'background:#313244;color:#cdd6f4;border:none;padding:7px 14px;border-radius:6px;cursor:pointer;font-family:monospace;font-size:13px';
  skipBtn.onclick = function () { ov.remove(); };

  btns.appendChild(dlBtn);
  btns.appendChild(skipBtn);
  ov.appendChild(btns);
  document.body.appendChild(ov);
  document.getElementById('__fc_x').onclick = function () { ov.remove(); };
})();
