// Reads public product & search pages on Amazon.in, Flipkart.com, or Meesho.com when requested from E-com Tools.
(async () => {
  const host = location.hostname;
  const market = host.endsWith('amazon.in') ? 'amazon' : host.endsWith('flipkart.com') ? 'flipkart' : 'meesho';
  const clean = (s) => String(s || '').replace(/[\u200E\u200F]/g, '').replace(/\s+/g, ' ').trim();
  const all = (sel) => [...document.querySelectorAll(sel)];
  const text = (sel) => clean(document.querySelector(sel)?.innerText);
  const body = document.body?.innerText || '';

  if (
    document.querySelector('form[action*="validateCaptcha"]') ||
    (body.length < 3000 &&
      /enter the characters you see|are you a human|verify you are human|access denied|unusual traffic/i.test(body))
  ) {
    return { market, kind: 'blocked' };
  }

  const isSearch = market === 'amazon' ? location.pathname.startsWith('/s') : location.pathname.startsWith('/search');
  if (isSearch) {
    let titles = [];
    if (market === 'amazon') {
      titles = all('[data-component-type="s-search-result"]').map((c) => clean([...c.querySelectorAll('h2')].pop()?.innerText));
    } else if (market === 'flipkart') {
      titles = all('a[href*="/p/itm"]').map((a) => clean(a.title) || clean(a.innerText)).filter((t) => t.length > 20 && !t.includes('₹'));
    } else {
      titles = all('a[href*="/p/"]').map((a) => clean(a.getAttribute('href').split('/p/')[0].replace(/[/-]/g, ' ')));
    }
    titles = [...new Set(titles.filter(Boolean))].slice(0, 10);
    return titles.length ? { market, kind: 'search', titles } : { market, kind: 'loading' };
  }

  const attrs = {};
  const put = (k, v) => {
    k = clean(k).replace(/:$/, '');
    v = clean(v);
    if (k && v && !(k in attrs)) attrs[k] = v;
  };

  if (market === 'amazon') {
    const title = text('#productTitle');
    if (!title) return { market, kind: 'loading' };
    all('#productOverview_feature_div tr').forEach((r) => put(r.cells[0]?.innerText, r.cells[1]?.innerText));
    all('#productFactsDesktopExpander .a-fixed-left-grid').forEach((g) =>
      put(g.querySelector('.a-col-left')?.innerText, g.querySelector('.a-col-right')?.innerText)
    );
    all('[id^="productDetails_"] tr').forEach((r) =>
      put(r.cells[0]?.innerText || r.querySelector('th')?.innerText, r.querySelector('td')?.innerText)
    );
    all('#detailBullets_feature_div li').forEach((li) => {
      const [k, ...v] = clean(li.innerText).split(' : ');
      if (v.length) put(k, v.join(' : '));
    });
    const landing = document.querySelector('#landingImage');
    const thumbs = all('#altImages li.imageThumbnail img').map((i) => i.src.replace(/\._[^/]*_\./, '.'));
    const bullets = all('#feature-bullets li span.a-list-item, #productFactsDesktopExpander ul li, #pov2FeatureBulletsExpanderContent li')
      .map((e) => clean(e.textContent))
      .filter(Boolean);
    return {
      market,
      kind: 'product',
      title,
      brand: text('#bylineInfo').replace(/^(Brand:|Visit the)\s*/i, '').replace(/\s*Store$/i, ''),
      bullets: [...new Set(bullets)],
      description: text('#productDescription'),
      images: thumbs.length,
      imageUrls: [...new Set([landing?.dataset.oldHires || landing?.src, ...thumbs.slice(1)].filter(Boolean))],
      attrs,
      crumbs: all('#wayfinding-breadcrumbs_feature_div li a').map((a) => clean(a.innerText)),
    };
  }

  if (market === 'flipkart') {
    const h1 = document.querySelector('h1');
    if (!h1) return { market, kind: 'loading' };
    const more = [...h1.querySelectorAll('*')].find((e) => e.textContent === 'more');
    if (more) {
      more.click();
      return { market, kind: 'loading' };
    }
    const ld = all('script[type="application/ld+json"]')
      .flatMap((s) => {
        try {
          return [JSON.parse(s.textContent)].flat();
        } catch {
          return [];
        }
      })
      .find((x) => x['@type'] === 'Product');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const leaf = (t) => all('body *').find((e) => !e.children.length && e.textContent.trim() === t);
    const NOT_DATA = new Set(['All details', 'Features, description and more', 'Showcase', 'Specifications', 'Description', 'Warranty', 'Manufacturer info', 'See more', 'See less', 'Show More', 'Show Less', 'General Details']);
    const readTab = async (name) => {
      const tab = leaf(name);
      if (!tab) return [];
      tab.click();
      await wait(700);
      const open = leaf('See more') || leaf('Show More');
      if (open) {
        open.click();
        await wait(400);
      }
      const page = document.body.innerText;
      const from = page.slice(Math.max(0, page.indexOf('All details')));
      const stop = from.search(/\n(Ratings and reviews|Questions and Answers|Similar Products)\n/);
      return (stop > 0 ? from.slice(0, stop) : '').split('\n').map(clean).filter((l) => l && !NOT_DATA.has(l));
    };
    const pairs = (rows) => {
      for (let i = 0; i + 1 < rows.length; i += 2) put(rows[i], rows[i + 1]);
    };
    const readRows = (tabLines) => {
      all('body *').forEach((el) => {
        if (el.children.length < 2 || el.children.length > 3 || el.firstElementChild.children.length) return;
        const lines = (el.innerText || '').split('\n').map(clean).filter(Boolean);
        if (lines.length !== 2 || NOT_DATA.has(lines[0])) return;
        const at = tabLines.indexOf(lines[0]);
        if (at >= 0 && tabLines[at + 1] === lines[1]) put(lines[0], lines[1]);
      });
    };
    const top = body.slice(body.indexOf('Product highlights') + 18, body.indexOf('All details')).split('\n').map(clean).filter(Boolean);
    const isList = top[0] === 'Key product attributes and feature details';
    if (body.includes('Product highlights') && !isList) pairs(top);
    leaf('All details')?.click();
    await wait(700);
    const specs = await readTab('Specifications');
    readRows(specs);
    const description = (await readTab('Description')).join('\n');
    const warranty = (await readTab('Warranty')).join(' ');
    if (warranty) put('Warranty', warranty);
    readRows(await readTab('Manufacturer info'));
    const imageUrls = [ld?.image].flat().filter(Boolean);
    return {
      market,
      kind: 'product',
      title: clean(h1.textContent),
      brand: clean(ld?.brand?.name || ld?.brand),
      bullets: isList ? top.slice(1) : [],
      description,
      specs: specs.join('\n'),
      images: imageUrls.length,
      imageUrls,
      attrs,
      crumbs: all('a[href*="pr?sid"]')
        .filter((a) => a.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)
        .map((a) => clean(a.innerText)),
    };
  }

  let d = null;
  try {
    d = JSON.parse(document.getElementById('__NEXT_DATA__').textContent).props.pageProps.initialState.product.details.data;
  } catch {
    /* Meesho DOM fallback */
  }
  if (!d?.name) return { market, kind: 'loading' };
  Object.values(d.product_details || {}).forEach((g) => (g?.attributes || []).forEach((a) => put(a.display_name, a.value)));
  return {
    market,
    kind: 'product',
    title: clean(d.name),
    brand: '',
    bullets: [],
    description: String(d.description || '').trim(),
    images: (d.images || []).length,
    imageUrls: (d.images || []).filter((u) => typeof u === 'string'),
    attrs,
    crumbs: (d.breadcrumb || []).map((c) => clean(c.title)),
  };
})();
