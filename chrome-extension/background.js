// E-com Tools Service Worker (Manifest V3)
// 100% free & local: stores templates, shop names, health & combo data in chrome.storage.local.

const store = {
  get: (keys) => chrome.storage.local.get(keys),
  set: (v) => chrome.storage.local.set(v),
  remove: (keys) => chrome.storage.local.remove(keys),
};

const READ_HOSTS = {
  'www.amazon.in': 'amazon',
  'amazon.in': 'amazon',
  'amzn.in': 'amazon',
  'www.flipkart.com': 'flipkart',
  'flipkart.com': 'flipkart',
  'dl.flipkart.com': 'flipkart',
  'www.meesho.com': 'meesho',
  'meesho.com': 'meesho',
};

const SEARCH = {
  amazon: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`,
  flipkart: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`,
  meesho: (q) => `https://www.meesho.com/search?q=${encodeURIComponent(q)}`,
};

const isAllowedBridge = (sender) => {
  try {
    const u = new URL(sender.url || '');
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function readPage(url) {
  const tab = await chrome.tabs.create({ url, active: false });
  let deadline = Date.now() + 25e3;
  let shown = false;
  try {
    while (Date.now() < deadline) {
      await sleep(1200);
      const exists = await chrome.tabs.get(tab.id).catch(() => null);
      if (!exists) return { ok: false, error: 'The marketplace tab was closed before it could be read.' };
      const hits = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['listing-reader.js'] }).catch(() => []);
      const page = hits?.[0]?.result;
      if (page?.kind === 'product' || page?.kind === 'search') return { ok: true, data: page };
      if (page?.kind === 'blocked' && !shown) {
        shown = true;
        deadline = Date.now() + 120e3;
        await chrome.tabs.update(tab.id, { active: true });
      }
    }
    return {
      ok: false,
      error: shown
        ? 'The marketplace asked for a human check that was not finished. Try again later.'
        : 'Could not read this page. Verify the URL opens a product page.',
    };
  } finally {
    await chrome.tabs.remove(tab.id).catch(() => {});
  }
}

async function callGeminiOptional(prompt) {
  const { etGeminiKey } = await store.get(['etGeminiKey']);
  const key = String(etGeminiKey || '').trim();
  if (!key) return null;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildLocalAmazonValues(hint, fields) {
  const text = String(hint || '').trim();
  const lower = text.toLowerCase();

  const priceM = text.match(/(?:price|selling\s*price|sp|rate)\s*[:=-]?\s*(?:rs\.?|₹)?\s*(\d{2,6})/i);
  const mrpM = text.match(/(?:mrp|max\s*retail)\s*[:=-]?\s*(?:rs\.?|₹)?\s*(\d{2,6})/i);
  const weightM = text.match(/(?:weight|wt)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|gram|grams)?/i);
  const hsnM = text.match(/(?:hsn|sac)\s*[:=-]?\s*(\d{4,8})/i);
  const dimM = text.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(cm|mm|inch|in)?/i);
  const packM = text.match(/(?:pack\s*of|set\s*of|qty|quantity)\s*[:=-]?\s*(\d{1,3})/i);
  const colorM = text.match(/\b(red|blue|navy|black|white|green|yellow|pink|maroon|gold|silver|beige|brown|grey|purple|orange|multicolor)\b/i);
  const matM = text.match(/\b(cotton|silk|rayon|polyester|stainless steel|steel|plastic|wood|wooden|glass|leather|silicone|brass|alloy|lac|ceramic|jute)\b/i);
  const sizeM = text.match(/(?:size)\s*[:=-]?\s*([A-Za-z0-9./-]{1,12})/i);

  const cleanSubject = text
    .split(/[,.\n]/)[0]
    .replace(/\b(price|mrp|weight|box|hsn)\b.*$/i, '')
    .trim();
  const titleBase = cleanSubject.length >= 8 ? cleanSubject : text.slice(0, 85);
  const capTitle = titleBase.charAt(0).toUpperCase() + titleBase.slice(1);
  const seoTitle = `${capTitle}${colorM ? ` (${colorM[1].charAt(0).toUpperCase() + colorM[1].slice(1)})` : ''}${packM ? ` — Pack of ${packM[1]}` : ''}`.slice(0, 190);

  const bullets = [
    `Crafted with ${matM ? matM[1] : 'durable quality material'} designed for everyday Indian usage and long-lasting performance.`,
    `${packM ? `Value pack includes ${packM[1]} unit(s)` : 'Ready-to-use single pack'} carefully quality-checked before dispatch.`,
    `${colorM ? `Attractive ${colorM[1]} finish` : 'Clean modern finish'} suitable for daily wear, home use, or thoughtful gifting.`,
    `${sizeM ? `Accurate size (${sizeM[1]})` : 'Compact, ergonomic sizing'} — verify product dimensions before placing your order.`,
    `Easy care and secure protective packaging for safe doorstep delivery across India.`,
  ];

  const weightGrams = weightM
    ? /kg/i.test(weightM[2] || '')
      ? Math.round(parseFloat(weightM[1]) * 1000)
      : Math.round(parseFloat(weightM[1]))
    : null;

  const pickMatch = (options, candidates) => {
    for (const c of candidates) {
      const hit = (options || []).find((o) => String(o).toLowerCase() === c.toLowerCase());
      if (hit) return hit;
    }
    for (const c of candidates) {
      const hit = (options || []).find((o) => String(o).toLowerCase().includes(c.toLowerCase()));
      if (hit) return hit;
    }
    return '';
  };

  const values = [];
  for (const f of fields) {
    const lbl = `${f.label} ${f.id}`.toLowerCase();
    const put = (val, replace = false) => {
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        values.push({ id: f.id, value: String(val), replace });
      }
    };

    if (/^item_name-|product name|title/.test(lbl)) {
      put(seoTitle, true);
    } else if (/^bullet_point-0-/.test(f.id)) {
      bullets.forEach((b) => values.push({ id: f.id, value: b, replace: true }));
    } else if (/product_description|description/.test(lbl)) {
      put(`${seoTitle}. ${text}. Ideal for everyday use with reliable build quality and careful packaging.`);
    } else if (/generic_keyword|search terms|keywords/.test(lbl)) {
      const kws = [...new Set(lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2))].slice(0, 18).join(' ');
      put(kws);
    } else if (/country.*origin/.test(lbl)) {
      put(f.strict ? pickMatch(f.options, ['India']) : 'India');
    } else if (/condition_type|item condition/.test(lbl)) {
      put(f.strict ? pickMatch(f.options, ['New']) : 'New');
    } else if (/your price|standard_price|purchasable_offer/.test(lbl) && priceM) {
      put(priceM[1]);
    } else if (/list_price|maximum retail price|mrp/.test(lbl) && mrpM) {
      put(mrpM[1]);
    } else if (/external_product_tax_code|hsn/.test(lbl) && hsnM) {
      put(hsnM[1]);
    } else if (/number_of_items|unit_count|pack/.test(lbl) && packM && !/unit/.test(lbl)) {
      put(packM[1]);
    } else if (/color/.test(lbl) && colorM) {
      put(f.strict ? pickMatch(f.options, [colorM[1]]) : colorM[1]);
    } else if (/material/.test(lbl) && matM) {
      put(f.strict ? pickMatch(f.options, [matM[1]]) : matM[1]);
    } else if (/\bsize\b/.test(lbl) && sizeM && !/unit/.test(lbl)) {
      put(f.strict ? pickMatch(f.options, [sizeM[1]]) : sizeM[1]);
    } else if (/item_weight|package_weight/.test(lbl) && weightGrams) {
      if (f.strict || /unit/.test(lbl)) put(pickMatch(f.options, ['Grams', 'grams', 'Gram', 'g']));
      else put(weightGrams);
    } else if (/length/.test(lbl) && dimM) {
      if (f.strict || /unit/.test(lbl)) put(pickMatch(f.options, ['Centimeters', 'Centimeter', 'cm']));
      else put(dimM[1]);
    } else if (/width/.test(lbl) && dimM) {
      if (f.strict || /unit/.test(lbl)) put(pickMatch(f.options, ['Centimeters', 'Centimeter', 'cm']));
      else put(dimM[2]);
    } else if (/height/.test(lbl) && dimM) {
      if (f.strict || /unit/.test(lbl)) put(pickMatch(f.options, ['Centimeters', 'Centimeter', 'cm']));
      else put(dimM[3]);
    } else if (/fulfillment_availability|quantity/.test(lbl) && !f.strict) {
      put('10');
    }
  }

  return values;
}

function buildLocalCombos(market, products) {
  const scored = [...products]
    .map((p) => {
      const orders = parseFloat(String(p.orders || '0').replace(/,/g, '')) || 0;
      const views = parseFloat(String(p.views || '0').replace(/,/g, '')) || 0;
      const retPct = parseFloat(String(p.returns || '0').replace('%', '')) || 0;
      const rating = parseFloat(String(p.rating || '4.0')) || 4.0;
      const price = parseFloat(String(p.price || '0').replace(/,/g, '')) || 0;
      const score = orders * 3 + views * 0.02 + rating * 5 - retPct * 2;
      return { ...p, _orders: orders, _ret: retPct, _price: price, _score: score };
    })
    .sort((a, b) => b._score - a._score);

  const ideas = [];
  const topForPack = scored.find((p) => p._ret < 14) || scored[0];
  if (topForPack) {
    const itemName = topForPack.name.split(' · ').slice(-2, -1)[0] || topForPack.name.split(' · ')[0];
    const twoPrice = topForPack._price ? Math.round(topForPack._price * 1.9) : 0;
    ideas.push({
      kind: 'pack_of_2',
      title: `Pack of 2 — ${itemName}`,
      products: [topForPack],
      why: `Your strong performer (${topForPack.orders || 'top'} orders${topForPack.returns ? `, ${topForPack.returns} returns` : ''}). Selling a 2-pack lowers shipping cost per unit and raises average order value.`,
      listingTitle: `${itemName} (Pack of 2, Value Saver Combo)`.slice(0, 120),
      itemsPrice: twoPrice,
      checks: [
        'Double-check total packed weight against the next 500g shipping slab.',
        'Create a clear "PACK OF 2" main image badge using E-com Tools Photo Maker.',
        'Use a unique SKU ID for the 2-pack variant.',
      ],
    });
  }

  if (scored.length >= 2) {
    const p1 = scored[0];
    const p2 = scored.find((p) => p.name !== p1.name && p._ret < 15) || scored[1];
    const n1 = p1.name.split(' · ').slice(0, 2)[0];
    const n2 = p2.name.split(' · ').slice(0, 2)[0];
    const comboPrice = p1._price && p2._price ? Math.round((p1._price + p2._price) * 0.92) : 0;
    ideas.push({
      kind: 'combo',
      title: `Bestseller Duo: ${n1.slice(0, 32)} + ${n2.slice(0, 32)}`,
      products: [p1, p2],
      why: `Pairing two popular ${market} catalog items gives buyers free-shipping value while protecting margin on single-parcel dispatch.`,
      listingTitle: `Combo Set of 2: ${n1.slice(0, 48)} & ${n2.slice(0, 48)}`.slice(0, 120),
      itemsPrice: comboPrice,
      checks: [
        'Confirm both items share the same GST slab (or list HSN of higher-value item per rules).',
        'Verify stock availability on both SKUs before publishing.',
      ],
    });
  }

  return ideas;
}

const handlers = {
  readListing: async (m, sender) => {
    if (!isAllowedBridge(sender)) return { ok: false, error: 'Not allowed.' };
    let u = null;
    try {
      u = new URL(m.url);
    } catch {
      u = null;
    }
    if (u?.protocol !== 'https:' || !READ_HOSTS[u.hostname]) {
      return { ok: false, error: 'Use an Amazon.in, Flipkart.com, or Meesho.com product link.' };
    }
    return readPage(u.href);
  },

  readSearch: async (m, sender) => {
    if (!isAllowedBridge(sender) || !SEARCH[m.market] || !String(m.query || '').trim()) {
      return { ok: false, error: 'Not allowed.' };
    }
    return readPage(SEARCH[m.market](String(m.query).trim().slice(0, 100)));
  },

  listTemplates: async () => {
    const { etTemplates = [] } = await store.get(['etTemplates']);
    return { ok: true, data: etTemplates };
  },

  saveTemplate: async (m) => {
    const { etTemplates = [] } = await store.get(['etTemplates']);
    const item = {
      _id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(m.name || 'Untitled Template').trim().slice(0, 80),
      category: String(m.category || '').trim().slice(0, 120),
      fields: Array.isArray(m.fields) ? m.fields : [],
      shop: String(m.shop || ''),
      useCount: 0,
      lastUsedAt: null,
      createdAt: Date.now(),
    };
    const next = [item, ...etTemplates];
    await store.set({ etTemplates: next });
    return { ok: true, data: item };
  },

  importTemplates: async (m) => {
    const incoming = Array.isArray(m.templates) ? m.templates : [];
    const { etTemplates = [] } = await store.get(['etTemplates']);
    const existingIds = new Set(etTemplates.map((t) => t._id));
    const normalized = incoming
      .filter((t) => t && t.name && Array.isArray(t.fields))
      .map((t) => ({
        ...t,
        _id: t._id && !existingIds.has(t._id) ? t._id : `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        useCount: Number(t.useCount) || 0,
        lastUsedAt: t.lastUsedAt || null,
      }));
    const next = [...normalized, ...etTemplates];
    await store.set({ etTemplates: next });
    return { ok: true, data: { imported: normalized.length, total: next.length } };
  },

  markTemplateUsed: async (m) => {
    const { etTemplates = [] } = await store.get(['etTemplates']);
    let found = null;
    const next = etTemplates.map((t) => {
      if (t._id !== m.id) return t;
      found = { ...t, useCount: (t.useCount || 0) + 1, lastUsedAt: new Date().toISOString() };
      return found;
    });
    if (!found) return { ok: false, error: 'Template not found.' };
    await store.set({ etTemplates: next });
    return { ok: true, data: found };
  },

  deleteTemplate: async (m) => {
    const { etTemplates = [] } = await store.get(['etTemplates']);
    const next = etTemplates.filter((t) => t._id !== m.id);
    await store.set({ etTemplates: next });
    return { ok: true };
  },

  listShops: async () => {
    const { etShops = [] } = await store.get(['etShops']);
    return { ok: true, data: etShops };
  },

  saveShop: async (m) => {
    const { etShops = [] } = await store.get(['etShops']);
    const rest = etShops.filter((s) => !(s.market === m.market && s.id === m.id));
    const next = [{ market: m.market, id: m.id, name: String(m.name || '').trim().slice(0, 40) }, ...rest];
    await store.set({ etShops: next });
    return { ok: true, data: next };
  },

  generateCombos: async (m) => {
    const products = Array.isArray(m.products) ? m.products : [];
    const aiIdeas = await callGeminiOptional(
      `You are an Indian e-commerce catalog strategist for ${m.market}. Given these seller products JSON, suggest up to 3 high-converting "pack_of_2" or "combo" listings as JSON: { "ideas": [{ "kind": "pack_of_2" | "combo", "title": string, "productNames": string[], "why": string, "listingTitle": string, "itemsPrice": number, "checks": string[] }] }. Never invent fake SKUs.\n\nProducts:\n${JSON.stringify(products.slice(0, 30))}`
    );
    if (aiIdeas?.ideas?.length) {
      const mapped = aiIdeas.ideas.map((idea) => ({
        ...idea,
        products: (idea.productNames || [])
          .map((pn) => products.find((p) => p.name.toLowerCase().includes(String(pn).toLowerCase().slice(0, 20))))
          .filter(Boolean),
      }));
      if (mapped.every((i) => i.products.length > 0)) {
        return { ok: true, data: { ideas: mapped, source: 'gemini' } };
      }
    }
    return { ok: true, data: { ideas: buildLocalCombos(m.market, products), source: 'local' } };
  },

  amazonAutofill: async (m) => {
    const fields = Array.isArray(m.fields) ? m.fields : [];
    const hint = String(m.hint || '');
    const compactFields = fields.map((f) => ({
      id: f.id,
      label: f.label,
      required: f.required,
      strict: f.strict,
      multi: f.multi,
      options: f.options?.slice(0, 25),
    }));
    const aiRes = await callGeminiOptional(
      `Map the seller's product description into Amazon India Seller Central form fields. Return JSON: { "values": [{ "id": string, "value": string, "replace": boolean }] }. Never guess numbers (price/MRP/weight/dimensions) not stated in the hint. For strict dropdown fields, pick an exact string from options.\n\nSeller hint:\n${hint}\n\nFields:\n${JSON.stringify(compactFields)}`
    );
    if (aiRes?.values?.length) {
      return { ok: true, data: { values: aiRes.values, source: 'gemini' } };
    }
    return { ok: true, data: { values: buildLocalAmazonValues(hint, fields), source: 'local' } };
  },

  amazonForm: async (m, sender) => {
    if (new URL(sender.url).origin !== 'https://sellercentral.amazon.in' || !['scan', 'fill'].includes(m.action)) {
      return { ok: false, error: 'Not allowed.' };
    }
    const target = { tabId: sender.tab.id };
    await chrome.scripting.executeScript({ target, world: 'MAIN', files: ['amazon-form.js'] });
    const hits = await chrome.scripting.executeScript({
      target,
      world: 'MAIN',
      func: (action, payload) => window.ET_AMAZON[action](payload),
      args: [m.action, m.payload ?? null],
    });
    return { ok: true, data: hits[0].result };
  },
};

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const h = handlers[msg?.type];
  if (!h) return false;
  (async () => {
    try {
      const res = await h(msg, sender);
      reply(res);
    } catch (e) {
      reply({ ok: false, error: String(e?.message || e) });
    }
  })();
  return true;
});
