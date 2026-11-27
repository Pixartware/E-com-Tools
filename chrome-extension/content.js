// E-com Tools Floating Bar & Shadow DOM Panels on supplier.meesho.com and seller.flipkart.com.
(() => {
  if (window.ET_CONTENT) return;
  window.ET_CONTENT = true;
  const E = window.ET_ENGINE;
  const H = window.ET_HEALTH;
  const PLATFORM = E.site === 'flipkart' ? 'Flipkart' : 'Meesho';
  const FORM = E.site === 'flipkart' ? 'listing' : 'catalog';
  const forHere = (t) => (E.site === 'flipkart') === /^flipkart\b/i.test(t.category || '');

  let meeshoShop = '';
  (async () => {
    try {
      const v = await chrome.storage.local.get('meeshoShop');
      meeshoShop = meeshoShop || v.meeshoShop || '';
    } catch {
      // Ignore storage error
    }
  })();

  function shopId() {
    if (E.site === 'flipkart') {
      const m = document.cookie.match(/(?:^|;\s*)sellerId=([A-Za-z0-9_-]{1,40})/);
      return m ? `flipkart:${m[1]}` : '';
    }
    const m = location.pathname.match(/\/panel\/v3\/new\/(?!root\/)[a-z_-]+\/([A-Za-z0-9]{3,40})(?:\/|$)/);
    if (m && `meesho:${m[1]}` !== meeshoShop) {
      meeshoShop = `meesho:${m[1]}`;
      chrome.storage.local.set({ meeshoShop }).catch(() => {});
    }
    return meeshoShop;
  }

  const shopHint = () =>
    E.site === 'meesho' ? (document.body.innerText.match(/Welcome back,\s*([^\n]{1,40})/)?.[1] || '').trim() : '';
  const otherShop = (t, shop) => !!(t.shop && shop && t.shop !== shop);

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

  let busy = false;
  async function runFill(template) {
    if (busy) return { ok: false, error: 'Already filling — please wait.' };
    busy = true;
    try {
      const resUsed = await send({ type: 'markTemplateUsed', id: template._id });
      const t = resUsed.ok ? resUsed.data : template;
      showStatus(`Filling form from “${t.name}”…`);
      const result = await E.fill(t, (label) => showStatus(`Filling: ${label}`));
      showReport(t, result);
      return { ok: true, data: result };
    } finally {
      busy = false;
    }
  }

  let lastScan = null;
  async function scan() {
    lastScan = { at: Date.now(), data: await E.scan() };
    return lastScan.data;
  }

  async function runSave(name, category) {
    const { fields, category: pageCat } =
      lastScan && Date.now() - lastScan.at < 10 * 60e3 ? lastScan.data : await scan();
    if (!fields.length) {
      return { ok: false, error: `No filled fields found. Fill the ${FORM} form first, then save it as a template.` };
    }
    let cat = category || pageCat;
    if (E.site === 'flipkart' && !/^flipkart\b/i.test(cat)) cat = cat ? `Flipkart · ${cat}` : 'Flipkart';
    const r = await send({ type: 'saveTemplate', name, category: cat.slice(0, 120), fields, shop: shopId() });
    if (r.ok) {
      lastScan = null;
      toast(`Template “${r.data.name}” saved locally with ${r.data.fields.length} fields.`);
    }
    return r;
  }

  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg?.type === 'ping') {
      reply({ ok: true, fields: E.readFields().length, site: E.site, shop: shopId(), shopHint: shopHint() });
      return false;
    }
    if (msg?.type === 'scan') {
      (async () => reply({ ok: true, data: await scan() }))();
      return true;
    }
    if (msg?.type === 'save') {
      (async () => reply(await runSave(msg.name, msg.category)))();
      return true;
    }
    if (msg?.type === 'fill') {
      (async () => reply(await runFill(msg.template)))();
      return true;
    }
    return false;
  });

  const host = document.createElement('div');
  host.id = 'et-listing-root';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;left:0;top:0;width:0;height:0;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host{all:initial}
      *{box-sizing:border-box;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
      @keyframes up{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
      @keyframes spin{to{transform:rotate(360deg)}}
      .bar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:999px;background:rgba(255,255,255,.97);backdrop-filter:blur(8px);box-shadow:0 14px 34px -10px rgba(15,30,38,.45),0 0 0 1px rgba(15,30,38,.08);animation:up .25s ease-out}
      .bar.hidden{display:none}
      .logo{width:32px;height:32px;border-radius:50%;padding:2px;background:#0f1e26;margin-right:2px}
      .sep{width:1px;height:22px;background:#e2e8f0;margin:0 2px}
      button{cursor:pointer;border:0;border-radius:999px;font-weight:700;font-size:13px;padding:9px 16px;line-height:1;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px}
      button:disabled{opacity:.55;cursor:default}
      .fill{background:#16a34a;color:#fff}.fill:hover:not(:disabled){background:#15803d}
      .save{background:linear-gradient(90deg,#f26430,#d95322);color:#fff}
      .x{background:transparent;color:#94a3b8;padding:0;width:30px;height:30px;font-size:18px}.x:hover{background:#f1f5f9;color:#0f1e26}
      .ghost{background:#f1f5f9;color:#0f1e26}
      .panel{position:fixed;left:50%;bottom:78px;transform:translateX(-50%);width:min(390px,calc(100vw - 24px));max-height:min(520px,calc(100vh - 110px));display:flex;flex-direction:column;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 30px 70px -20px rgba(15,30,38,.55),0 0 0 1px rgba(15,30,38,.08);color:#0f172a;font-size:13px;line-height:1.45;animation:up .2s ease-out}
      .head{display:flex;align-items:center;gap:10px;padding:14px 16px;color:#fff;background:linear-gradient(155deg,#0f1e26,#182c37)}
      .head .ico{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.14);font-size:16px;flex:none}
      .head b{display:block;font-size:14.5px}
      .head small{display:block;color:rgba(255,255,255,.72);font-size:12px}
      .head .x{margin-left:auto;color:rgba(255,255,255,.75)}
      .body{padding:12px 14px;overflow:auto}
      .foot{display:flex;gap:8px;padding:10px 14px 14px;border-top:1px solid #f1f5f9}.foot button{flex:1;padding:11px}
      .muted{color:#64748b}
      .sec{display:flex;align-items:center;gap:6px;margin:12px 2px 6px;font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#64748b}
      .sec:first-child{margin-top:2px}
      .sec::after{content:'';flex:1;height:1px;background:#e2e8f0}
      .dot{width:6px;height:6px;border-radius:50%;background:#f26430}
      .row{display:flex;align-items:center;gap:10px;padding:8px 9px;border:1px solid #e2e8f0;border-radius:14px;margin-top:6px}
      .tile{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;font-weight:800;font-size:14px}
      .row .n{flex:1;min-width:0}.row .n b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .row .n small{display:block;color:#64748b;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .row button{padding:7px 12px;font-size:12px}
      label{display:block;margin-top:10px;font-size:12px;font-weight:700}
      input{display:block;width:100%;border:1px solid #cbd5e1;border-radius:11px;padding:10px 12px;font-size:13px;margin-top:5px;outline:none;color:#0f172a;background:#fff}
      input:focus{border-color:#f26430;box-shadow:0 0 0 3px rgba(242,100,48,.18)}
      .note{display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border-radius:12px;font-size:12.5px;margin-top:10px}
      .note.ok{background:#f0fdf4;color:#14532d}.note.warn{background:#fffbeb;color:#78350f}.note.bad{background:#fef2f2;color:#b91c1c}
      .stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .stat{border-radius:14px;padding:10px 12px}
      .stat b{display:block;font-size:22px;line-height:1.1}.stat span{font-size:12px;font-weight:600}
      .stat.g{background:#f0fdf4;color:#15803d}.stat.a{background:#fffbeb;color:#b45309}
      .skips{list-style:none;margin:8px 0 0;padding:0}
      .skips li{display:flex;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:10px;background:#f8fafc;margin-top:4px}
      .skips li span{color:#b45309;font-size:11.5px}
      .empty{padding:18px 12px;text-align:center;border:1.5px dashed #cbd5e1;border-radius:16px;color:#64748b}
      .toast{position:fixed;left:50%;bottom:78px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#0f1e26;color:#fff;padding:11px 18px;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 14px 34px -12px rgba(0,0,0,.5)}
      .toast .spin{width:15px;height:15px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#f26430;animation:spin .8s linear infinite;flex:none}
      .toast .tick{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#22c55e;font-size:11px;flex:none}
      .health{position:fixed;right:16px;top:16px;width:min(320px,calc(100vw - 32px));background:#fff;border-radius:16px;overflow:hidden;color:#0f172a;font-size:12.5px;box-shadow:0 24px 60px -18px rgba(15,30,38,.55),0 0 0 1px rgba(15,30,38,.08)}
      .health .head{padding:11px 12px}.health ul{list-style:none;margin:0;padding:8px 12px 12px}
      .health li{display:flex;justify-content:space-between;gap:10px;padding:6px 8px;border-radius:9px;margin-top:3px;background:#f8fafc}
      .health li.w{background:#fffbeb;color:#92400e;font-weight:700}
    </style>
    <div class="bar hidden">
      <img class="logo" alt="E-com Tools" title="E-com Tools Free Autofill" />
      <button class="fill" data-act="pick">⚡ Autofill</button>
      <button class="save" data-act="save">＋ Save template</button>
      <span class="sep"></span>
      <button class="x" data-act="hide" title="Hide until reload" aria-label="Hide">×</button>
    </div>
    <div class="slot"></div>
    <div class="hslot"></div>`;
  root.querySelector('.logo').src = chrome.runtime.getURL('icons/icon48.png');
  const bar = root.querySelector('.bar');
  const slot = root.querySelector('.slot');
  (document.body || document.documentElement).appendChild(host);

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const TILES = [['#ffe0d3', '#c2410c'], ['#dcfce7', '#15803d'], ['#e0f2fe', '#0369a1'], ['#ede9fe', '#6d28d9'], ['#fef3c7', '#b45309'], ['#fce7f3', '#be185d']];
  const tile = (name) => {
    const [bg, fg] = TILES[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % TILES.length];
    return `<span class="tile" style="background:${bg};color:${fg}">${esc(name.trim().charAt(0).toUpperCase() || 'T')}</span>`;
  };

  let toastTimer;
  function toast(text) {
    clearTimeout(toastTimer);
    slot.innerHTML = `<div class="toast"><span class="tick">✓</span>${esc(text)}</div>`;
    toastTimer = setTimeout(() => slot.querySelector('.toast')?.remove(), 3500);
  }
  const showStatus = (text) => {
    clearTimeout(toastTimer);
    slot.innerHTML = `<div class="toast"><span class="spin"></span>${esc(text)}</div>`;
  };
  const close = () => {
    slot.innerHTML = '';
  };
  const CLOSE_BTN = '<button class="ghost" data-act="close">Close</button>';

  function panel({ icon, title, sub = '', body = '', foot = '' }) {
    clearTimeout(toastTimer);
    slot.innerHTML = `<div class="panel" role="dialog" aria-label="${esc(title)}">
      <div class="head"><span class="ico">${icon}</span><div><b>${esc(title)}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="x" data-act="close" aria-label="Close">×</button></div>
      <div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
    const p = slot.querySelector('.panel');
    p.addEventListener('click', (e) => {
      if (e.target.closest('[data-act=close]')) close();
    });
    return p;
  }

  function showReport(t, { filled, skipped }) {
    panel({
      icon: skipped.length ? '📝' : '✅',
      title: skipped.length ? 'Almost done!' : 'Form filled (Free)',
      sub: `From template “${esc(t.name)}”`,
      body: `
        <div class="stats">
          <div class="stat g"><b>${filled}</b><span>fields filled</span></div>
          <div class="stat a"><b>${skipped.length}</b><span>fill yourself</span></div>
        </div>
        ${skipped.length ? `<p class="sec">Not filled</p><ul class="skips">${skipped.map((s) => `<li><b>${esc(s.label)}</b><span>${esc(s.reason)}</span></li>`).join('')}</ul>` : ''}
        <p class="note warn">✍️ <span>Add this product's own <b>title, description, SKU &amp; images</b>, then submit yourself.</span></p>`,
      foot: '<button class="fill" data-act="close">Got it</button>',
    });
  }

  async function pickPanel() {
    const head = { icon: '⚡', title: `Autofill this ${FORM}`, sub: '100% Free & Unlimited local templates' };
    const p = panel({ ...head, body: '<p class="muted">Loading saved templates…</p>' });
    const r = await send({ type: 'listTemplates' });
    if (!r.ok) {
      panel({ ...head, body: `<p class="note bad">${esc(r.error)}</p>`, foot: CLOSE_BTN });
      return;
    }
    const shop = shopId();
    const all = r.data.filter(forHere);
    const list = all.filter((t) => !otherShop(t, shop));
    const others = all.filter((t) => otherShop(t, shop));
    const render = (q = '') => {
      const match = list.filter((t) => !q || `${t.name} ${t.category}`.toLowerCase().includes(q.toLowerCase()));
      const row = (t) =>
        `<div class="row">${tile(t.name)}<div class="n"><b>${esc(t.name)}</b><small>${esc(t.category || `${t.fields.length} fields`)} · used ${t.useCount || 0}×</small></div><button class="fill" data-id="${t._id}">Fill</button></div>`;
      const recent = q ? [] : [...match].filter((t) => t.lastUsedAt).sort((a, b) => new Date(b.lastUsedAt) - new Date(a.lastUsedAt)).slice(0, 3);
      if (!list.length && !others.length) {
        return `<div class="empty">🗂️<b>No ${PLATFORM} templates yet</b>Fill one ${FORM} completely, then click “Save template”.</div>`;
      }
      return (
        (recent.length ? `<p class="sec"><span class="dot"></span>Recently used</p>${recent.map(row).join('')}` : '') +
        `<p class="sec">${q ? 'Results' : `All templates · ${list.length}`}</p>${match.map(row).join('') || '<p class="muted">No matching templates.</p>'}` +
        (others.length && !q ? `<p class="sec">Saved on other ${PLATFORM} accounts · ${others.length}</p>${others.map(row).join('')}` : '')
      );
    };
    p.querySelector('.body').innerHTML = `${list.length > 5 ? '<input placeholder="Search templates" class="q" />' : ''}<div class="list">${render()}</div>`;
    p.querySelector('.q')?.addEventListener('input', (e) => {
      p.querySelector('.list').innerHTML = render(e.target.value);
    });
    p.addEventListener('click', async (e) => {
      const id = e.target.closest('button[data-id]')?.dataset.id;
      if (!id) return;
      const res = await runFill(all.find((t) => t._id === id));
      if (!res.ok) panel({ icon: '⚠️', title: 'Could not fill', body: `<p class="note bad">${esc(res.error)}</p>`, foot: CLOSE_BTN });
    });
  }

  async function savePanel() {
    if (busy) return;
    busy = true;
    showStatus(E.site === 'flipkart' ? 'Reading every tab of the form…' : 'Reading the form…');
    let fields = [];
    let category = '';
    try {
      ({ fields, category } = await scan());
    } finally {
      busy = false;
    }
    const p = panel({
      icon: '💾',
      title: 'Save as free template',
      sub: `Fill your next ${FORM}s in one click`,
      body: `
        ${fields.length ? `<p class="note ok">✓ <span><b>Form scanned!</b> ${fields.length} field(s) found. Title, SKU &amp; images are skipped automatically.</span></p>` : `<p class="note warn">⚠️ <span>No filled fields found yet — fill the ${FORM} form first.</span></p>`}
        <label>Template name<input class="name" placeholder="e.g. Women Cotton Kurti" maxlength="80" /></label>
        <label>Category (optional)<input class="cat" maxlength="120" value="${esc(category)}" /></label>
        <div class="msg"></div>`,
      foot: '<button class="ghost" data-act="close">Cancel</button><button class="fill" data-act="ok">Save locally</button>',
    });
    p.querySelector('.name').focus();
    const submit = async () => {
      const name = p.querySelector('.name').value.trim();
      if (!name) {
        p.querySelector('.msg').innerHTML = '<p class="note bad">Please enter a template name.</p>';
        return;
      }
      p.querySelector('[data-act=ok]').disabled = true;
      const r = await runSave(name, p.querySelector('.cat').value.trim());
      if (!r.ok) {
        p.querySelector('[data-act=ok]').disabled = false;
        p.querySelector('.msg').innerHTML = `<p class="note bad">${esc(r.error)}</p>`;
      }
    };
    p.querySelector('[data-act=ok]').addEventListener('click', submit);
    p.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
  }

  const today = () => new Date().toLocaleDateString('en-CA');
  let healthKey = '';
  async function checkHealth() {
    const shop = shopId();
    const key = `${shop}|${location.pathname}${location.hash}`;
    if (!shop || !H?.isHealthPage(E.site, location) || key === healthKey) return;
    const items = H.read(E.site, document.body.innerText.split('\n').map((x) => x.trim()).filter(Boolean));
    if (items.length < 2) return;
    healthKey = key;
    const { health = {}, healthShown = {} } = await chrome.storage.local.get(['health', 'healthShown']);
    health[shop] = {
      at: Date.now(),
      items: [...items, ...(health[shop]?.items || []).filter((o) => !items.some((n) => n.name === o.name))].slice(0, 14),
    };
    const warn = items.filter((i) => i.warn);
    const shown = healthShown[shop] === today();
    if (warn.length && !shown) healthShown[shop] = today();
    await chrome.storage.local.set({ health, healthShown });
    if (!warn.length || shown) return;
    const box = root.querySelector('.hslot');
    box.innerHTML = `<div class="health" role="status">
      <div class="head"><span class="ico">🩺</span><div><b>Account health</b><small>${warn.length} metric(s) need attention</small></div><button class="x" aria-label="Close">×</button></div>
      <ul>${items.map((i) => `<li class="${i.warn ? 'w' : ''}"><span>${i.warn ? '⚠️ ' : ''}${esc(i.name)}</span><b>${esc(i.value)}</b></li>`).join('')}</ul></div>`;
    box.querySelector('.x').addEventListener('click', () => {
      box.innerHTML = '';
    });
  }
  setInterval(() => {
    checkHealth().catch(() => {});
  }, 3000);

  let productsKey = '';
  async function checkProducts() {
    const shop = shopId();
    if (!shop || !H) return;
    const { perfConsent, perf = {} } = await chrome.storage.local.get(['perfConsent', 'perf']);
    if (!perfConsent) return;
    const found = H.productsOnPage(E.site, document);
    const key = found.map((p) => p.key + p.units + p.returns).join('|');
    if (!found.length || key === productsKey) return;
    productsKey = key;
    perf[shop] = { at: Date.now(), items: H.mergeProducts(perf[shop]?.items || [], found) };
    await chrome.storage.local.set({ perf });
  }
  setInterval(() => {
    checkProducts().catch(() => {});
  }, 4000);

  let hidden = false;
  bar.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'pick') pickPanel();
    if (act === 'save') savePanel();
    if (act === 'hide') {
      hidden = true;
      bar.classList.add('hidden');
      close();
    }
  });

  const onCatalogPage = () =>
    E.site === 'flipkart'
      ? E.isForm()
      : /catalog/i.test(location.pathname) && document.querySelectorAll('input:not([type=hidden]),textarea,select,[role=combobox]').length >= 3;
  let last = null;
  setInterval(() => {
    if (hidden) return;
    const show = onCatalogPage();
    if (show !== last) {
      bar.classList.toggle('hidden', !show);
      if (!show) close();
      last = show;
    }
  }, 1500);
})();
