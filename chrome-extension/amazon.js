// E-com Tools Free Smart Autofill on Amazon Seller Central (sellercentral.amazon.in).
(() => {
  if (window.ET_AMAZON_UI) return;
  window.ET_AMAZON_UI = true;

  const send = (msg) =>
    new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (r) =>
          resolve(r || { ok: false, error: chrome.runtime.lastError?.message || 'Extension updated — reload this page.' })
        );
      } catch {
        resolve({ ok: false, error: 'Extension updated — reload this page.' });
      }
    });
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const host = document.createElement('div');
  host.id = 'et-amazon-root';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;left:0;top:0;width:0;height:0;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host{all:initial}
      *{box-sizing:border-box;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}
      button{cursor:pointer;border:0;border-radius:999px;font-weight:700;font-size:13px;padding:10px 16px;line-height:1}
      button:disabled{opacity:.55;cursor:default}
      .open{position:fixed;left:50%;transform:translateX(-50%);bottom:20px;background:linear-gradient(90deg,#f26430,#d95322);color:#fff;box-shadow:0 14px 34px -10px rgba(15,30,38,.55)}
      .open[hidden],.panel[hidden]{display:none}
      .panel{position:fixed;left:50%;transform:translateX(-50%);bottom:70px;width:min(410px,calc(100vw - 48px));max-height:calc(100vh - 110px);display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 30px 70px -20px rgba(15,30,38,.55),0 0 0 1px rgba(15,30,38,.08);color:#0f172a;font-size:13px;line-height:1.45}
      .head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;color:#fff;background:#0f1e26;font-weight:700;font-size:14px}
      .x{background:transparent;color:#fff;padding:2px 8px;font-size:18px}
      .body{padding:12px 14px;overflow:auto}
      textarea{display:block;width:100%;min-height:96px;margin-top:6px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:11px;font-size:13px;color:#0f172a;resize:vertical;outline:none}
      textarea:focus{border-color:#f26430;box-shadow:0 0 0 3px rgba(242,100,48,.18)}
      .go{width:100%;margin-top:10px;background:#16a34a;color:#fff;padding:12px}
      .note{padding:9px 11px;border-radius:12px;margin-top:10px;font-size:12.5px}
      .info{background:#f0f9ff;color:#0c4a6e}.ok{background:#f0fdf4;color:#14532d}.warn{background:#fffbeb;color:#78350f}.bad{background:#fef2f2;color:#b91c1c}
      ul{margin:4px 0 0;padding-left:18px}
    </style>
    <button class="open" hidden>⚡ E-com Tools Autofill</button>
    <div class="panel" role="dialog" aria-label="E-com Tools Amazon Autofill" hidden>
      <div class="head"><span>⚡ Free Smart Autofill (Amazon)</span><button class="x" aria-label="Close">×</button></div>
      <div class="body">
        <label for="hint"><b>About your product</b> (English or Hinglish)</label>
        <textarea id="hint" maxlength="1500" placeholder="e.g. Women cotton printed kurti, red, size M, pack of 1. Price 499, MRP 999, weight 250 g, box 25x20x4 cm, HSN 6204"></textarea>
        <p class="note info">100% free &amp; unlimited. Include price, MRP, weight, box dimensions, and HSN above (or connect a free Gemini key in popup Settings for full AI mapping).</p>
        <button class="go">Fill this form</button>
        <div class="out" aria-live="polite"></div>
      </div>
    </div>`;
  (document.body || document.documentElement).appendChild(host);

  const $ = (s) => root.querySelector(s);
  const out = (cls, html) => ($('.out').innerHTML = `<div class="note ${cls}">${html}</div>`);
  const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

  $('.open').addEventListener('click', () => {
    $('.panel').hidden = !$('.panel').hidden;
  });
  $('.x').addEventListener('click', () => {
    $('.panel').hidden = true;
  });

  const form = (action, payload) => send({ type: 'amazonForm', action, payload });

  async function run() {
    const hint = $('#hint').value.trim();
    if (hint.length < 10) return out('bad', 'Write a short description of your product first.');
    const go = $('.go');
    go.disabled = true;
    try {
      out('info', 'Scanning Amazon form tabs… keep this tab open.');
      const scan = await form('scan');
      if (!scan.ok) return out('bad', esc(scan.error));
      if (scan.data.error) return out('bad', esc(scan.data.error));
      const { fields } = scan.data;
      out('info', 'Mapping product details to Amazon fields…');
      const mapped = await send({ type: 'amazonAutofill', hint, fields });
      if (!mapped.ok) return out('bad', esc(mapped.error));

      out('info', 'Filling fields across tabs…');
      const done = await form('fill', mapped.data.values);
      if (!done.ok) return out('bad', esc(done.error));
      const { filled, failed, changed, blanks } = done.data;

      const title =
        mapped.data.values.find((v) => /^item_name-/.test(v.id))?.value ||
        fields.find((f) => /^item_name-/.test(f.id))?.value ||
        'Amazon listing';
      const { amazonRecent = [] } = await chrome.storage.local.get('amazonRecent');
      await chrome.storage.local.set({
        amazonRecent: [{ at: Date.now(), title, hint, filled: filled.length }, ...amazonRecent].slice(0, 20),
      });

      const touched = new Set(mapped.data.values.map((v) => v.id));
      const saved = fields
        .filter((f) => f.value && !touched.has(f.id) && !/^item_name-/.test(f.id))
        .map((f) => `${f.label}: ${f.value}`);
      const notFilled = failed.map((x) => fields.find((f) => f.id === x)?.label || x);
      $('.out').innerHTML =
        `<div class="note ok"><b>✓ ${filled.length} field(s) filled</b> (${mapped.data.source === 'gemini' ? 'Gemini AI' : 'Free Smart Engine'}). Review tabs, upload photos, and press Submit yourself.</div>` +
        (blanks.length ? `<div class="note warn"><b>Fill these yourself:</b>${list(blanks)}</div>` : '') +
        (changed.length ? `<div class="note info"><b>Updated from saved profile:</b>${list(changed.map((c) => `${c.label}: ${c.from} → ${c.to}`))}</div>` : '') +
        (saved.length ? `<div class="note warn"><b>Kept from your saved profile — check fit:</b>${list(saved)}</div>` : '') +
        (notFilled.length ? `<div class="note bad"><b>Could not fill:</b>${list(notFilled)}</div>` : '');
    } finally {
      go.disabled = false;
    }
  }
  $('.go').addEventListener('click', run);

  const takeHint = async () => {
    const { amazonHint } = await chrome.storage.local.get('amazonHint');
    if (!amazonHint) return;
    $('#hint').value = amazonHint;
    $('.panel').hidden = $('.open').hidden;
    await chrome.storage.local.remove('amazonHint');
  };
  takeHint();
  chrome.storage.onChanged.addListener((c) => {
    if (c.amazonHint?.newValue && document.visibilityState === 'visible') takeHint();
  });

  setInterval(() => {
    const show =
      (/\/listing\/workflow\//.test(location.pathname) || /\/abis\/listing\//.test(location.pathname)) &&
      (new URLSearchParams(location.search).has('productType') || document.querySelectorAll('kat-label[data-testid=fieldKatLabel]').length > 0);
    $('.open').hidden = !show;
    if (!show) $('.panel').hidden = true;
  }, 1500);
})();
