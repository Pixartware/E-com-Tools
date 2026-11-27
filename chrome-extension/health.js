// Account health & product performance table reader for Meesho & Flipkart seller panels.
(() => {
  const MEESHO = [
    ['Dispatch Performance & Insights', 'Dispatch performance', 'verdict'],
    ['Pending Orders', 'Pending orders', 'info'],
    ['Download Labels', 'Labels to download', 'info'],
    ['Out of Stock', 'Out of stock', 'count'],
    ['Low Stock', 'Low stock', 'count'],
    ['Reduce RTO', 'RTO', 'info'],
    ['Reduce Returns', 'Returns', 'info'],
  ];
  const FLIPKART = [
    ['Buyer Returns', 'Buyer returns', 'info'],
    ['Pre Dispatch Cancellations', 'Cancellations before dispatch', 'info'],
    ['Logistics Returns (RTO)', 'RTO', 'info'],
    ['Listings scored Average or Bad', 'Listings scored Average / Bad', 'info'],
    ['Out of Stock Listings', 'Out of stock listings', 'count'],
    ['Low in Stock Listings', 'Low in stock listings', 'count'],
  ];
  const NUM = /^[\d.,₹%/() a-zA-Z]{1,40}$/;

  function read(site, lines) {
    const out = [];
    for (const [label, name, judge] of site === 'flipkart' ? FLIPKART : MEESHO) {
      const i = lines.indexOf(label);
      const value = lines[i + 1];
      if (i < 0 || !value || !/\d/.test(value) || !NUM.test(value)) continue;
      const said = judge === 'verdict' ? (lines[i + 2] || '').slice(0, 40) : '';
      const verdict = said.match(/^(good|at risk|blocked)\b/i)?.[1] || said;
      const warn = judge === 'verdict' ? !/^good\b/i.test(said) : judge === 'count' ? parseInt(value, 10) > 0 : false;
      out.push({ name, value: verdict ? `${value} · ${verdict}` : value, warn });
    }
    return out;
  }

  const isHealthPage = (site, loc) =>
    site === 'flipkart'
      ? /section=business_health|dashboard\/home-page/.test(loc.hash)
      : /\/growth\/[A-Za-z0-9]+\/home\b/.test(loc.pathname);

  function readProducts(site, head, rows, period = '') {
    const col = (re) => head.findIndex((h) => re.test(h));
    const product = col(/product|listing name|catalog|sku/i);
    const returns = col(/return/i);
    const rating = col(/rating/i);
    const quality = col(/quality/i);
    const price = col(/price/i);
    const stock = col(/^stock/i);
    const units = period ? col(/orders|units/i) : -1;
    const sales = period ? col(/sales/i) : -1;
    const views = period ? col(/views|impressions/i) : -1;
    if (product < 0 || [returns, rating, quality, units, sales, views].every((c) => c < 0)) return [];
    const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const cell = (r, c) => (c < 0 ? '' : String(r[c] || ''));
    const num = (s) => (s || '').replace(/,/g, '');
    return rows
      .map((r) => {
        const l = lines(r[product]);
        const id = l.map((x) => x.match(/^Product ID:\s*(\d{3,20})$/i)?.[1]).find(Boolean);
        const sku = site === 'flipkart' && l.length >= 2 ? l.at(-1) : '';
        const counts = units >= 0 || sales >= 0 || views >= 0;
        return {
          key: id ? 'id:' + id : sku ? 'sku:' + sku.slice(0, 60) : '',
          title: ((site === 'flipkart' ? l.at(-2) : l[0]) || '').slice(0, 150),
          category: site === 'flipkart' && l.length >= 3 ? l[0].slice(0, 60) : '',
          returns: cell(r, returns).match(/\d+(\.\d+)?%/)?.[0] || '',
          rating: (rating < 0 ? l.find((x) => /^[1-5]\.\d$/.test(x)) : cell(r, rating).match(/\b[1-5](\.\d)?\b/)?.[0]) || '',
          quality: (lines(cell(r, quality))[0] || '').match(/^(excellent|good|average|bad|poor)$/i)?.[0] || '',
          price: num(cell(r, price).match(/₹\s*([\d,]+)/)?.[1]),
          stock: cell(r, stock).match(/(\d+)\s*units?/i)?.[1] || '',
          units: num(cell(r, units).match(/^\s*([\d,]+)/)?.[1]),
          sales: num(cell(r, sales).match(/₹\s*([\d,]+)/)?.[1]),
          views: num(cell(r, views).match(/^\s*([\d,]+)/)?.[1]),
          period: counts ? period.slice(0, 40) : '',
        };
      })
      .filter((p) => p.key && p.title && (p.returns || p.rating || p.quality || p.units || p.sales || p.views))
      .slice(0, 50);
  }

  const periodOf = (text) =>
    (text.match(/Showing for duration:\s*([^\n]+)/)?.[1] ||
      text.match(/Product Performance\s*\n\s*([^\n]*\d[^\n]*)/)?.[1] ||
      '').trim();

  function productsOnPage(site, doc) {
    const period = periodOf(doc.body.innerText);
    for (const t of doc.querySelectorAll('table')) {
      const head = [...t.querySelectorAll('thead th, thead td')].map((c) => c.innerText.trim());
      const rows = [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.innerText));
      const got = readProducts(site, head, rows, period);
      if (got.length) return got;
    }
    return [];
  }

  const cut = (s) => /(\.\.\.|…)$/.test(s);
  function mergeProducts(old, found) {
    const out = old.map((o) => ({ ...o }));
    for (const n of found) {
      const stem = (k) => k.replace(/(\.\.\.|…)$/, '');
      const o = out.find(
        (x) =>
          x.key === n.key ||
          (cut(n.key) && x.key.startsWith(stem(n.key))) ||
          (cut(x.key) && n.key.startsWith(stem(x.key)))
      );
      if (!o) {
        out.unshift({ ...n });
        continue;
      }
      for (const [k, v] of Object.entries(n)) {
        if (v && !((k === 'title' || k === 'key') && cut(v) && o[k] && !cut(o[k]))) o[k] = v;
      }
    }
    return out.slice(0, 150);
  }

  window.ET_HEALTH = { read, isHealthPage, readProducts, productsOnPage, periodOf, mergeProducts };
})();
