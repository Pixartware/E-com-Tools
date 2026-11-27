// E-com Tools Toolbar Popup Script (100% Free Local Storage Mode)
const $ = (id) => document.getElementById(id);
const send = (msg) =>
  new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (r) => resolve(r || { ok: false, error: 'Please try again.' }));
  });
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const show = (id, on = true) => {
  $(id).hidden = !on;
};

const TILES = [['#ffe0d3', '#c2410c'], ['#dcfce7', '#15803d'], ['#e0f2fe', '#0369a1'], ['#ede9fe', '#6d28d9'], ['#fef3c7', '#b45309'], ['#fce7f3', '#be185d']];
const TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';

let tab = null;
let site = null;
let onAmazon = false;
let templates = [];
let amazonRecent = [];
let market = 'all';
let shop = '';
let shops = [];

const MARKETS = { amazon: ['Amazon', 'a'], flipkart: ['Flipkart', 'F'], meesho: ['Meesho', 'M'] };
const ADD_AMAZON = 'https://sellercentral.amazon.in/abis/listing/create/product_identity';
const mark = (m) => `<span class="mk ${m}" aria-hidden="true">${MARKETS[m][1]}</span>`;
const marketOf = (t) => (/^flipkart\b/i.test(t.category || '') ? 'flipkart' : 'meesho');
const shopName = (key) => shops.find((s) => `${s.market}:${s.id}` === key)?.name || '';

function toPage(msg) {
  return new Promise((resolve) => {
    if (!tab) return resolve(null);
    chrome.tabs.sendMessage(tab.id, msg, (r) => {
      void chrome.runtime.lastError;
      resolve(r || null);
    });
  });
}

function note(html, bad = false) {
  $('msg').innerHTML = html;
  $('msg').className = `alert${bad ? ' bad' : ''}`;
  show('msg', !!html);
}

async function start() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  tab = tabs[0] || null;
  site = /^https:\/\/supplier\.meesho\.com\//.test(tab?.url || '')
    ? 'meesho'
    : /^https:\/\/seller\.flipkart\.com\//.test(tab?.url || '')
      ? 'flipkart'
      : null;
  onAmazon = /^https:\/\/sellercentral\.amazon\.in\//.test(tab?.url || '');
  market = onAmazon ? 'amazon' : site || 'all';
  if (!site) tab = null;

  const page = await toPage({ type: 'ping' });
  show('not-meesho', !page && !onAmazon);
  show('growth-off', !page);
  show('on-amazon', onAmazon);
  show('save-btn', !onAmazon);
  $('save-btn').disabled = !page;
  shop = page?.shop || '';
  show('combo-btn', !!page);

  const { etGeminiKey = '' } = await chrome.storage.local.get(['etGeminiKey']);
  $('gemini-key').value = etGeminiKey;

  await Promise.all([loadTemplates(), loadShop(page?.shopHint || ''), showHealth(), showSavedIdeas()]);
}

async function loadTemplates() {
  const [r, local] = await Promise.all([send({ type: 'listTemplates' }), chrome.storage.local.get('amazonRecent')]);
  amazonRecent = local.amazonRecent || [];
  if (r.ok) templates = r.data;
  show('search-box', templates.length + amazonRecent.length > 5);
  render();
}

function renderFilter() {
  const count = { all: templates.length + amazonRecent.length, amazon: amazonRecent.length, flipkart: 0, meesho: 0 };
  for (const t of templates) count[marketOf(t)]++;
  $('market-filter').innerHTML = ['all', 'amazon', 'flipkart', 'meesho']
    .map(
      (m) =>
        `<button type="button" data-market="${m}" aria-pressed="${m === market}">${m === 'all' ? 'All' : `${mark(m)}${MARKETS[m][0]}`}${count[m] ? ` <em>${count[m]}</em>` : ''}</button>`
    )
    .join('');
}

function render() {
  renderFilter();
  const q = $('search').value.trim().toLowerCase();
  const shownT = market === 'amazon' ? [] : templates.filter((t) => market === 'all' || marketOf(t) === market);
  const shownA = market === 'all' || market === 'amazon' ? amazonRecent : [];
  const match = shownT.filter((t) => !q || `${t.name} ${t.category}`.toLowerCase().includes(q));
  const matchA = shownA.filter((a) => !q || `${a.title} ${a.hint}`.toLowerCase().includes(q));

  const row = (t) => {
    const [bg, fg] = TILES[[...t.name].reduce((h, c) => h + c.charCodeAt(0), 0) % TILES.length];
    const m = marketOf(t);
    const about = String(t.category || `${t.fields.length} fields`).replace(/^flipkart\s*·?\s*/i, '') || MARKETS[m][0];
    const can = tab && m === site;
    return `<div class="tpl">
      <span class="tile" style="background:${bg};color:${fg}">${esc(t.name.trim().charAt(0).toUpperCase() || 'T')}</span>
      <div class="n"><b>${esc(t.name)}</b><small>${mark(m)}${shopName(t.shop) ? `${esc(shopName(t.shop))} · ` : ''}${esc(about)} · used ${t.useCount || 0}×</small></div>
      <button type="button" class="btn green" data-fill="${t._id}" ${can ? '' : `disabled title="Open a ${MARKETS[m][0]} form"`}>⚡ Fill</button>
      <button type="button" class="del" data-del="${t._id}" aria-label="Delete template">${TRASH}</button>
    </div>`;
  };

  const rowA = (a) => `<div class="tpl">
    <span class="tile" style="background:#fff3e0;color:#b45309">⚡</span>
    <div class="n"><b>${esc(a.title)}</b><small>${mark('amazon')}${new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${a.filled} fields</small></div>
    <button type="button" class="btn green" data-reuse="${a.at}">Use again</button>
    <button type="button" class="del" data-del-amazon="${a.at}" aria-label="Remove">${TRASH}</button>
  </div>`;

  if (market === 'amazon') {
    $('lists').innerHTML = matchA.length
      ? `<p class="sec"><span class="dot"></span>Recent Amazon Autofills</p>${matchA.map(rowA).join('')}`
      : `<div class="empty"><b>No Amazon runs yet</b>Open <a href="${ADD_AMAZON}" target="_blank">Amazon Add Product</a> and click the orange <b>⚡ E-com Tools Autofill</b> button.</div>`;
    return;
  }

  const recent = q
    ? []
    : [...match.filter((t) => t.lastUsedAt).map((t) => ({ at: new Date(t.lastUsedAt).getTime(), html: row(t) })), ...matchA.map((a) => ({ at: a.at, html: rowA(a) }))]
        .sort((a, b) => b.at - a.at)
        .slice(0, 3);

  $('lists').innerHTML =
    (recent.length ? `<p class="sec"><span class="dot"></span>Recently used</p>${recent.map((x) => x.html).join('')}` : '') +
    (shownT.length ? `<p class="sec">${q ? 'Results' : `All templates · ${shownT.length}`}</p>` : '') +
    (match.map(row).join('') ||
      (q
        ? matchA.length ? '' : '<p class="empty">Nothing matches your search.</p>'
        : recent.length
          ? ''
          : '<div class="empty"><b>No templates saved yet</b>Fill one Meesho or Flipkart form and click <b>Save current form as template</b>.</div>'));
}

$('search').addEventListener('input', render);
$('market-filter').addEventListener('click', (e) => {
  const m = e.target.closest('[data-market]')?.dataset.market;
  if (m) {
    market = m;
    render();
  }
});

$('lists').addEventListener('click', async (e) => {
  const fillId = e.target.closest('[data-fill]')?.dataset.fill;
  const delId = e.target.closest('[data-del]')?.dataset.del;
  const reuse = Number(e.target.closest('[data-reuse]')?.dataset.reuse);
  const delAmazon = Number(e.target.closest('[data-del-amazon]')?.dataset.delAmazon);

  if (reuse) {
    await chrome.storage.local.set({ amazonHint: amazonRecent.find((a) => a.at === reuse)?.hint || '' });
    if (onAmazon) window.close();
    else chrome.tabs.create({ url: ADD_AMAZON });
  }
  if (delAmazon) {
    amazonRecent = amazonRecent.filter((a) => a.at !== delAmazon);
    await chrome.storage.local.set({ amazonRecent });
    render();
  }
  if (delId) {
    const t = templates.find((x) => x._id === delId);
    if (!confirm(`Delete template “${t.name}”?`)) return;
    await send({ type: 'deleteTemplate', id: delId });
    templates = templates.filter((x) => x._id !== delId);
    render();
  }
  if (fillId) {
    const fillBtn = e.target.closest('[data-fill]');
    fillBtn.disabled = true;
    note('Filling form… keep this tab open.');
    const r = await toPage({ type: 'fill', template: templates.find((x) => x._id === fillId) });
    fillBtn.disabled = false;
    if (!r) return note('Reload the Meesho / Flipkart page and try again.', true);
    if (!r.ok) return note(esc(r.error), true);
    const skipped = r.data.skipped.length
      ? `<br>${r.data.skipped.length} not filled — fill manually:<ul>${r.data.skipped.map((s) => `<li><b>${esc(s.label)}</b> — ${esc(s.reason)}</li>`).join('')}</ul>`
      : '';
    note(`<b>✓ ${r.data.filled} field(s) filled.</b>${skipped}`);
    await loadTemplates();
  }
});

async function loadShop(hint) {
  const r = await send({ type: 'listShops' });
  if (r.ok) shops = r.data;
  render();
  if (!shop) return show('shop-box', false);
  const name = shopName(shop);
  const [mkt, id] = shop.split(':');
  show('shop-box');
  if (!name) return shopForm(hint);
  $('shop-box').innerHTML = `<div class="shop-row">${mark(mkt)}<div class="n"><b>${esc(name)}</b><small>${MARKETS[mkt][0]} ${esc(id)}</small></div><button type="button" class="link" id="shop-rename">Rename</button></div>`;
  $('shop-rename').addEventListener('click', () => shopForm(name));
}

function shopForm(value) {
  const [mkt, id] = shop.split(':');
  $('shop-box').innerHTML = `<b>Name this ${MARKETS[mkt][0]} shop</b> <small class="muted">· ${esc(id)}</small>
    <form id="shop-form"><input id="shop-name" maxlength="40" placeholder="e.g. Kurti Store" value="${esc(value)}" required /><button class="btn green" type="submit">Save</button></form>`;
  $('shop-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const [m, sid] = shop.split(':');
    await send({ type: 'saveShop', market: m, id: sid, name: $('shop-name').value.trim() });
    await loadShop('');
  });
}

async function showHealth() {
  const data = await chrome.storage.local.get('health');
  const h = shop && data.health?.[shop];
  if (!h?.items?.length) return show('health-box', false);
  const warn = h.items.filter((i) => i.warn).length;
  $('health-box').innerHTML = `<div class="health-top"><b>🩺 Account health ${warn ? `· ${warn} warning(s)` : '· all good'}</b><small>${new Date(h.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small></div>
    <ul>${h.items.map((i) => `<li class="${i.warn ? 'w' : ''}"><span>${esc(i.name)}</span><b>${esc(i.value)}</b></li>`).join('')}</ul>`;
  show('health-box');
}

const WHERE = {
  flipkart: '<b>Growth → Traffic Report</b> (Last 30 Days) or <b>Listings</b>',
  meesho: '<b>Business Dashboard → Business Insights</b> (Last 30 Days)',
};
const comboTip = () => `<p class="empty">📊 Open ${WHERE[site] || 'your seller product table'} and reload/scroll through items, then refresh here.</p>`;
const askConsent = () => `<div class="card combo"><b>Read product performance locally?</b>
  <p class="small-p muted">Reads order, return &amp; view counts from your open ${MARKETS[site]?.[0] || 'seller'} table strictly inside this browser to suggest Pack-of-2 &amp; Combo bundles.</p>
  <button type="button" class="btn green" data-consent>Yes, read locally</button></div>`;

function showIdeas(saved) {
  show('combo-box');
  $('combo-box').innerHTML =
    `<div class="sec"><span class="dot"></span>${saved.ideas.length} Free Combo Ideas (${saved.count} products)</div>` +
    (saved.ideas
      .map(
        (i) => `<div class="card ci">
        <div class="ci-top"><span class="ci-kind">${i.kind === 'pack_of_2' ? 'Pack of 2' : 'Combo Bundle'}</span>${i.itemsPrice ? `<span style="margin-left:auto;font-weight:800">Suggested ₹${i.itemsPrice}</span>` : ''}</div>
        <div class="ci-title">${esc(i.title)}</div>
        <div class="ci-why">💡 ${esc(i.why)}</div>
        ${i.listingTitle ? `<div class="ci-ltitle"><span>${esc(i.listingTitle)}</span><button type="button" class="ci-copy" data-copy="${esc(i.listingTitle)}">Copy</button></div>` : ''}
        ${i.checks?.length ? `<ul class="ci-checks">${i.checks.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      </div>`
      )
      .join('') || comboTip());
}

async function comboIdeas(fresh) {
  const { perfConsent, perf, comboSaved = {} } = await chrome.storage.local.get(['perfConsent', 'perf', 'comboSaved']);
  show('combo-box');
  if (!perfConsent) {
    $('combo-box').innerHTML = askConsent();
    return;
  }
  const saved = shop && comboSaved[shop];
  if (!fresh && saved && Date.now() - saved.at < 7 * 864e5) return showIdeas(saved);
  const items = (shop && perf?.[shop]?.items) || [];
  if (items.length < 2) {
    $('combo-box').innerHTML = comboTip();
    return;
  }
  $('combo-btn').disabled = true;
  const r = await send({ type: 'generateCombos', market: site, products: items });
  $('combo-btn').disabled = false;
  if (!r.ok) return note(esc(r.error), true);
  const next = { at: Date.now(), ideas: r.data.ideas, count: items.length };
  await chrome.storage.local.set({ comboSaved: { ...comboSaved, [shop]: next } });
  showIdeas(next);
}

async function showSavedIdeas() {
  const { comboSaved = {}, perfConsent } = await chrome.storage.local.get(['comboSaved', 'perfConsent']);
  if (shop && perfConsent && comboSaved[shop]) await comboIdeas(false);
}

$('combo-btn').addEventListener('click', () => comboIdeas(true));
$('combo-box').addEventListener('click', async (e) => {
  if (e.target.closest('[data-consent]')) {
    await chrome.storage.local.set({ perfConsent: Date.now() });
    $('combo-box').innerHTML = comboTip();
    return;
  }
  const b = e.target.closest('[data-copy]');
  if (b) {
    await navigator.clipboard.writeText(b.dataset.copy).catch(() => {});
    b.textContent = 'Copied ✓';
  }
});

async function openPane(name) {
  for (const b of document.querySelectorAll('.ptab')) {
    const on = b.dataset.ptab === name;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  }
  show('pane-listing', name === 'listing');
  show('pane-growth', name === 'growth');
  show('pane-settings', name === 'settings');
}

document.querySelectorAll('.ptab').forEach((b) =>
  b.addEventListener('click', async () => {
    await openPane(b.dataset.ptab);
    await chrome.storage.local.set({ popupPane: b.dataset.ptab }).catch(() => {});
  })
);

(async () => {
  const v = await chrome.storage.local.get('popupPane').catch(() => ({}));
  if (v.popupPane) await openPane(v.popupPane);
})();

$('save-btn').addEventListener('click', async () => {
  const r = await toPage({ type: 'scan' });
  if (!r) return note('Reload the Meesho / Flipkart page and try again.', true);
  if (!r.data.fields.length) return note('No filled fields found. Fill the form first.', true);
  note(`Form scanned! ${r.data.fields.length} field(s) found.`);
  $('t-cat').value = r.data.category || '';
  show('save-btn', false);
  show('save-form');
  $('t-name').focus();
});

$('save-cancel').addEventListener('click', () => {
  show('save-form', false);
  show('save-btn');
  note('');
});

$('save-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  const r = await toPage({ type: 'save', name: $('t-name').value.trim(), category: $('t-cat').value.trim() });
  btn.disabled = false;
  if (!r?.ok) return note(esc(r?.error || 'Reload the marketplace page and try again.'), true);
  note(`Template “${esc(r.data.name)}” saved locally (${r.data.fields.length} fields).`);
  $('t-name').value = '';
  show('save-form', false);
  show('save-btn');
  await loadTemplates();
});

$('export-json').addEventListener('click', async () => {
  const r = await send({ type: 'listTemplates' });
  const blob = new Blob([JSON.stringify(r.data || [], null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ecom-tools-templates-backup.json';
  a.click();
  URL.revokeObjectURL(url);
  note(`Exported ${(r.data || []).length} templates to JSON.`);
});

$('import-json').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const res = await send({ type: 'importTemplates', templates: Array.isArray(parsed) ? parsed : [] });
    if (res.ok) {
      note(`Imported ${res.data.imported} template(s)! Total saved: ${res.data.total}.`);
      await loadTemplates();
    }
  } catch {
    note('Invalid JSON backup file.', true);
  }
});

$('ai-key-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  await chrome.storage.local.set({ etGeminiKey: $('gemini-key').value.trim() });
  note('Optional Gemini key saved locally in extension storage.');
});

$('clear-key').addEventListener('click', async () => {
  $('gemini-key').value = '';
  await chrome.storage.local.remove('etGeminiKey');
  note('Cleared Gemini key.');
});

start();
