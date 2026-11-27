// E-com Tools Listing Engine: scans Meesho "Add catalog" and Flipkart "Add a single listing" forms
// and autofills saved templates cleanly across dynamic React/MUI dropdowns, tables, and multi-tab forms.
(() => {
  if (window.ET_ENGINE) return;

  const SKIP = /product\s*name|^title|description|style\s*code|product\s*id|\bsku\b|image|photo|video|search|key\s*features|model\s*(name|number)|\bean\b/i;
  const PLACEHOLDER = /^(select|choose|search|--|select an option|select\.\.\.)$/i;
  const OWN_UI = '#et-listing-root';

  const SITE = /(^|\.)flipkart\.com$/.test(location.hostname) ? 'flipkart' : 'meesho';
  const NOT_FORM = '[class*="copilot" i],[class*="ChatContainer" i],header,nav,.grecaptcha-badge';
  const formTabs = () =>
    SITE === 'flipkart'
      ? [...document.querySelectorAll('[role=tab]')].filter(
          (t) => /\(\d+\s*\/\s*\d+\)/.test(t.textContent) && !/image/i.test(t.textContent) && visible(t)
        )
      : [];
  const formScope = () =>
    (SITE === 'flipkart' &&
      [...document.querySelectorAll('[role=tabpanel]')].find(
        (p) => p.getClientRects().length && p.querySelector('input,textarea,[role=combobox]')
      )) ||
    document;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || '').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  const norm = (s) => clean(s).replace(/[*ⓘ]/g, '').replace(/\(optional\)/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const same = (a, b) => norm(a) === norm(b);

  function visible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest(OWN_UI)) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }

  const CONTROL_SEL = [
    'input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]):not([type=image]):not([type=reset])',
    'textarea',
    'select',
    '[role=combobox]',
    '[aria-haspopup=listbox]',
    '[class*="select__control" i]',
    '[class*="Select-control" i]',
  ].join(',');

  function fieldRoot(el) {
    const ctl = el.closest('[class*="select__control" i],[class*="Select-control" i],[aria-haspopup=listbox],[role=combobox]:not(input)');
    return ctl && ctl !== el && ctl.contains(el) ? ctl : el;
  }

  function controls(scope = formScope()) {
    const seen = new Set();
    const out = [];
    for (const el of scope.querySelectorAll(CONTROL_SEL)) {
      const root = fieldRoot(el);
      if (seen.has(root)) continue;
      seen.add(root);
      if (root.closest('[role=listbox],[role=menu],[popover],[role=dialog][aria-modal="true"] [role=listbox]')) continue;
      if (root.closest(NOT_FORM)) continue;
      if (!visible(root) && !(root.matches('input[type=checkbox],input[type=radio]') && visible(root.parentElement))) continue;
      out.push(root);
    }
    return out;
  }

  function countControls(node) {
    const roots = new Set();
    for (const el of node.querySelectorAll(CONTROL_SEL)) {
      if (el.closest('[popover]')) continue;
      if (el.getClientRects().length || el.matches('input[type=checkbox],input[type=radio]')) roots.add(fieldRoot(el));
    }
    return roots.size;
  }

  const isPicker = (el) =>
    el.matches('input[readonly]:not([disabled]),input[aria-haspopup]') && !el.matches('input[type=checkbox],input[type=radio]');

  function kindOf(el) {
    if (el.matches('input[type=checkbox],input[type=radio]')) return 'check';
    if (el.matches('select')) return el.multiple ? 'multi' : 'select';
    if (isPicker(el)) return 'select';
    if (el.matches('textarea') || (el.matches('input') && !el.matches('[role=combobox]'))) return 'text';
    return chips(el).length ? 'multi' : 'select';
  }

  function textBefore(root, el) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let out = '';
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (el.contains(n)) break;
      if (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) break;
      const p = n.parentElement;
      if (!p || p.closest('script,style,svg,title,[role=tooltip],[class*="helper" i]') || !p.getClientRects().length) continue;
      out += ` ${n.nodeValue}`;
    }
    return clean(out);
  }

  function labelOf(el) {
    const by = el.getAttribute('aria-labelledby');
    if (by) {
      const t = clean(by.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' '));
      if (t && !PLACEHOLDER.test(t)) return t;
    }
    const inner = el.matches('input,textarea,select') ? el : el.querySelector('input,textarea,select');
    if (inner?.id) {
      const l = document.querySelector(`label[for="${CSS.escape(inner.id)}"]`);
      if (l && clean(l.textContent)) return clean(l.textContent);
    }
    if (el.matches('input[type=checkbox],input[type=radio]')) {
      const l = el.closest('label');
      const own = clean(l?.textContent) || clean(el.parentElement?.textContent) || el.getAttribute('aria-label') || el.value;
      const box = el.closest('[role=radiogroup],[role=group],fieldset');
      const group = box ? clean(box.querySelector('legend,[class*=label i]')?.textContent || textBefore(box, el)) : '';
      return group && group !== own ? `${group} › ${own}` : own;
    }
    const aria = el.getAttribute('aria-label') || inner?.getAttribute('aria-label');
    if (aria && !PLACEHOLDER.test(aria)) return clean(aria);
    const g = groupLabel(el.parentElement, el) || gridLabel(el);
    if (g) return g;
    return clean(inner?.getAttribute('placeholder') || el.getAttribute('name') || '');
  }

  function groupLabel(start, el) {
    let node = start;
    for (let depth = 0; node && node !== document.body && depth < 10; depth++, node = node.parentElement) {
      const count = countControls(node);
      const t = textBefore(node, el);
      if (count === 2 && !el.matches('input[type=checkbox],input[type=radio]')) {
        if (t && t.length <= 90) return t;
        if (!t) continue;
      }
      if (count > 1 && !el.matches('input[type=checkbox],input[type=radio]')) return '';
      if (t && t.length <= 90) return t;
      if (t.length > 90) return clean(t.slice(-90));
    }
    return '';
  }

  function gridLabel(el) {
    let row = el.parentElement;
    for (let d = 0; row && row !== document.body && d < 8 && countControls(row) < 2; d++) row = row.parentElement;
    if (!row || row === document.body || countControls(row) < 2) return '';
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    let rowName = '';
    for (let n = walker.nextNode(); n && !rowName; n = walker.nextNode()) {
      if (!n.parentElement?.closest('button,svg')) rowName = clean(n.nodeValue);
    }
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    const rows = [...(row.parentElement?.children || [])].filter((c) => c !== row && countControls(c));
    let box = row.parentElement;
    let head = '';
    for (let d = 0; box && box !== document.body && d < 4 && !head; d++, box = box.parentElement) {
      let best = -Infinity;
      const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const text = clean(n.nodeValue.replace(/[*ⓘ]/g, ' '));
        if (!text || row.contains(n) || rows.some((o) => o.contains(n)) || n.parentElement?.closest('script,style,svg,[role=tooltip]')) continue;
        range.selectNodeContents(n);
        const tr = range.getBoundingClientRect();
        if (tr.bottom > r.top + 1 || r.top - tr.bottom > 400 || tr.right < r.left || tr.left > r.right) continue;
        if (tr.bottom > best) {
          best = tr.bottom;
          head = text;
        }
      }
    }
    return head ? clean(`${rowName ? `${rowName} › ` : ''}${head.replace(/[*ⓘ]/g, ' ')}`) : '';
  }

  function chips(el) {
    const box = el.closest('[class*="select__control" i],[class*="MuiAutocomplete" i],[class*="multi" i]') || el;
    return [...box.querySelectorAll('[class*="chip" i] [class*="label" i],[class*="multi-value__label" i],[class*="multiValue" i] > div:first-child,[class*="tag" i]')]
      .map((c) => clean(c.textContent))
      .filter(Boolean);
  }

  function shownText(el) {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let out = '';
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.parentElement?.closest('svg,title,[role=tooltip]')) out += ` ${n.nodeValue}`;
    }
    return out;
  }

  function valueOf(el, kind) {
    if (kind === 'check') return el.checked;
    if (el.matches('select')) return kind === 'multi' ? [...el.selectedOptions].map((o) => clean(o.text)) : clean(el.selectedOptions[0]?.text);
    if (kind === 'multi') return chips(el);
    if (el.matches('input,textarea')) return el.value;
    const list = el.parentElement?.querySelector(':scope > [popover]');
    if (list?.querySelector('input[type=checkbox]')) {
      return [...list.querySelectorAll('input[type=checkbox]:checked')]
        .map((i) => clean(shownText(i.closest('li,label,[class*="option" i]') || i.parentElement)))
        .filter((t) => t && !/^select all$/i.test(t))
        .join(', ');
    }
    const input = el.querySelector('input:not([type=hidden])');
    if (input?.value) return clean(input.value);
    const single = el.querySelector('[class*="single-value" i],[class*="singleValue" i]');
    const t = clean(shownText(single || el).replace(/[▾▼▿⌄⌵⏷⯆▴▲⌃]/g, ' '));
    return PLACEHOLDER.test(t) ? '' : t;
  }

  const empty = (v, kind) => (kind === 'check' ? false : kind === 'multi' ? !v.length : !clean(v));

  function readFields() {
    const counts = {};
    return controls()
      .map((el) => {
        const kind = kindOf(el);
        const label = clean(labelOf(el).replace(/[*ⓘ]/g, ' '));
        const base = norm(label);
        counts[base] = (counts[base] || 0) + 1;
        return { key: counts[base] > 1 ? `${base} #${counts[base]}` : base, label, kind, value: valueOf(el, kind), el };
      })
      .filter((f) => f.key);
  }

  const scanHere = () =>
    readFields()
      .filter((f) => !SKIP.test(f.label) && !empty(f.value, f.kind) && !(f.kind === 'check' && f.value === false))
      .map(({ key, label, kind, value }) => ({ key, label, kind, value }));

  async function openTab(i) {
    const tab = formTabs()[i];
    if (!tab) return false;
    if (tab.getAttribute('aria-selected') !== 'true') {
      press(tab);
      for (let t = 0; t < 2000 && tab.getAttribute('aria-selected') !== 'true'; t += 100) await sleep(100);
      let last = -1;
      for (let t = 0; t < 4000; t += 350) {
        await sleep(350);
        const n = readFields().length;
        if (n && n === last) break;
        last = n;
      }
    }
    return true;
  }

  async function scan() {
    const tabs = formTabs();
    if (!tabs.length) return { fields: scanHere(), category: pageCategory() };
    const start = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    const all = new Map();
    for (let i = 0; i < tabs.length; i++) {
      if (await openTab(i)) {
        for (const f of scanHere()) {
          if (!all.has(f.key)) all.set(f.key, f);
        }
      }
    }
    if (start >= 0) await openTab(start);
    return { fields: [...all.values()], category: pageCategory() };
  }

  function pageCategory() {
    if (SITE === 'flipkart') {
      const v = new URLSearchParams(location.hash.split('?')[1] || location.search).get('vertical') || '';
      return `Flipkart · ${v.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`.trim().slice(0, 120);
    }
    const crumb = document.querySelector('[class*="breadcrumb" i],[class*="category-path" i],[class*="selectedCategory" i]');
    return clean(crumb?.textContent).slice(0, 120);
  }

  const setNative = (el, value) => {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : el instanceof HTMLSelectElement
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  };

  function typeInto(el, value) {
    el.focus();
    setNative(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function press(el) {
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    el.dispatchEvent(new MouseEvent('mousedown', o));
    el.dispatchEvent(new PointerEvent('pointerup', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
    el.dispatchEvent(new MouseEvent('click', o));
  }

  const OPTION_SEL = '[role=option],[role=menuitem],[class*="select__option" i],[class*="Select-option" i],[role=listbox] li,[class*="dropdown" i] li,[class*="menu" i] li,[class*="option" i]:not(select *)';

  function openOptions() {
    return [...document.querySelectorAll(OPTION_SEL)].filter((o) => visible(o) && !o.closest(OWN_UI) && !o.querySelector(OPTION_SEL));
  }

  async function waitOptions(ms = 1500, pop = null) {
    for (let t = 0; t < ms; t += 100) {
      const list = pop?.isConnected ? optionsIn(pop) : openOptions();
      if (list.length) return list;
      await sleep(100);
    }
    return [];
  }

  const POPUP_SEL = '[role=presentation],[role=listbox],[role=menu],[role=dialog],[popover],[class*="popover" i],[class*="popper" i]';
  const popups = () => [...document.querySelectorAll(POPUP_SEL)].filter((p) => visible(p));

  async function waitPopup(before, ms, field) {
    for (let t = 0; t < ms; t += 100) {
      const own = field?.parentElement?.querySelector(':scope > [popover]');
      if (own && visible(own)) return own;
      const fresh = popups().filter((p) => !before.has(p) && optionsIn(p).length);
      const outer = fresh.find((p) => !fresh.some((q) => q !== p && q.contains(p)));
      if (outer) return outer;
      await sleep(100);
    }
    return null;
  }

  function optionsIn(pop) {
    const listed = [...pop.querySelectorAll(OPTION_SEL)].filter((o) => visible(o) && !o.querySelector(OPTION_SEL));
    if (listed.length) return listed;
    return [...pop.querySelectorAll('p,span,label,div')].filter((o) => {
      const t = clean(o.textContent);
      return t && t.length <= 80 && visible(o) && !o.closest('button,[role=button]') && ![...o.children].some((c) => clean(c.textContent));
    });
  }

  const toggleOf = (opt) =>
    opt.querySelector('label,[role=checkbox]') ||
    (!opt.matches('li') && opt.parentElement?.querySelector('input[type=checkbox],[role=checkbox],svg')) ||
    opt;

  function ticked(opt) {
    const box = opt.closest('li,[role=option],[class*="option" i]') || opt.parentElement;
    if (box?.querySelector('input[type=checkbox]:checked,[aria-checked=true],[aria-selected=true]')) return true;
    if (box?.querySelector('input[type=checkbox],[aria-checked]')) return false;
    const svg = box?.querySelector('svg');
    return !!svg && !svg.querySelector('rect') && !!svg.querySelector('path');
  }

  async function chooseMany(pop, apply, value) {
    let ok = true;
    for (const v of String(value).split(/\s*,\s*/).filter(Boolean)) {
      const opt = pickOption(optionsIn(pop), v);
      if (!opt) {
        ok = false;
        continue;
      }
      if (!ticked(opt)) press(toggleOf(opt));
      await sleep(120);
    }
    if (apply) press(apply);
    else closeDropdown();
    await sleep(300);
    return ok;
  }

  function popupSearch(field, pop) {
    const own = pop?.querySelector('input[type=text],input[type=search],input:not([type])');
    if (own && visible(own)) return own;
    const a = document.activeElement;
    if (a?.matches?.('input') && !a.closest(OWN_UI) && (!field.contains(a) || field.matches('[class*="select__control" i]'))) return a;
    const boxes = [...document.querySelectorAll('[role=listbox],[role=presentation],[class*="popover" i],[class*="dropdown" i],[class*="menu" i]')].filter(visible);
    for (const b of boxes) {
      const i = b.querySelector('input[type=text],input[type=search],input:not([type])');
      if (i && visible(i) && !field.contains(i)) return i;
    }
    return null;
  }

  function pickOption(options, value) {
    const v = norm(value);
    const text = (o) => norm(shownText(o));
    return (
      options.find((o) => text(o) === v) ||
      options.find((o) => norm(o.getAttribute('aria-label') || '') === v) ||
      options.find((o) => text(o).startsWith(v) && v.length >= 3)
    );
  }

  function closeDropdown() {
    const a = document.activeElement || document.body;
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
  }

  async function choose(el, value) {
    const input = el.matches('input') ? el : el.querySelector('input:not([type=hidden])');
    el.scrollIntoView({ block: 'center' });
    const before = new Set(popups());
    press(el);
    if (input && input !== el) input.focus();
    let pop = await waitPopup(before, 900, el);
    if (!pop) {
      press(el);
      pop = await waitPopup(before, 900, el);
    }
    const apply = pop && [...pop.querySelectorAll('button')].find((b) => /^(apply|done|ok)$/i.test(clean(b.textContent)));
    if (apply || pop?.querySelector('input[type=checkbox]')) return chooseMany(pop, apply, value);
    let options = await waitOptions(900, pop);
    const search = popupSearch(el, pop) || (input && !input.readOnly ? input : null);
    if (search) {
      typeInto(search, value);
      await sleep(350);
      options = await waitOptions(1200, pop);
    }
    const opt = pickOption(options, value);
    if (!opt) {
      if (search) typeInto(search, '');
      closeDropdown();
      await sleep(150);
      return false;
    }
    opt.scrollIntoView({ block: 'nearest' });
    press(opt.querySelector('label') || opt);
    await sleep(250);
    if (openOptions().length && !el.matches('[aria-multiselectable=true]')) closeDropdown();
    return true;
  }

  async function fillOne(f, saved) {
    const el = f.el;
    if (saved.kind === 'check') {
      if (el.checked !== saved.value) el.click();
      return el.checked === saved.value;
    }
    if (el.matches('select')) {
      const want = saved.kind === 'multi' ? saved.value : [saved.value];
      let ok = true;
      for (const v of want) {
        const o = [...el.options].find((x) => same(x.text, v) || x.value === v);
        if (!o) ok = false;
        else if (el.multiple) o.selected = true;
        else setNative(el, o.value);
      }
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return ok;
    }
    if (f.kind === 'text' && saved.kind === 'text') {
      typeInto(el, saved.value);
      el.blur();
      return el.value === saved.value;
    }
    const want = saved.kind === 'multi' ? saved.value : [saved.value];
    let ok = true;
    for (const v of want) {
      const now = valueOf(el, f.kind);
      if (Array.isArray(now) ? now.some((x) => same(x, v)) : same(now, v)) continue;
      if (!(await choose(el, v))) ok = false;
    }
    return ok;
  }

  const REASON = {
    missing: 'field not found on this page',
    option: 'dropdown option not available',
    failed: 'could not be set',
  };

  async function fill(template, onProgress) {
    const todo = new Map(template.fields.filter((f) => !SKIP.test(f.label)).map((f) => [f.key, f]));
    const done = new Set();
    const failed = new Map();
    const tabs = formTabs().length;
    if (!tabs) await fillChecked(todo, done, failed, onProgress);
    for (let i = 0; i < tabs && todo.size; i++) {
      if (await openTab(i)) await fillChecked(todo, done, failed, onProgress);
    }
    const skipped = [...failed.values(), ...[...todo.values()].map((f) => ({ label: f.label, reason: REASON.missing }))];
    return { filled: done.size, skipped };
  }

  const asSet = (v) =>
    (Array.isArray(v) ? v.join(',') : String(v))
      .split(/\s*,\s*/)
      .map(norm)
      .filter(Boolean)
      .sort();

  function holds(f, saved) {
    if (saved.kind === 'check') return f.value === saved.value;
    const now = asSet(f.value);
    const want = asSet(saved.value);
    return now.length === want.length && want.every((w, i) => now[i] === w || (w.length >= 3 && now[i].startsWith(w)));
  }

  async function fillChecked(todo, done, failed, onProgress) {
    const asked = new Map(todo);
    await fillHere(todo, done, failed, onProgress);
    await sleep(700);
    const again = new Map();
    for (const f of readFields()) {
      const saved = asked.get(f.key);
      if (saved && ((done.has(f.key) && !holds(f, saved)) || failed.has(f.key))) {
        done.delete(f.key);
        failed.delete(f.key);
        again.set(f.key, saved);
      }
    }
    if (again.size) await fillHere(again, done, failed, onProgress);
    for (const f of again.values()) failed.set(f.key, { label: f.label, reason: REASON.failed });
  }

  async function fillHere(todo, done, failed, onProgress) {
    for (let round = 0; round < 3 && todo.size; round++) {
      const page = readFields();
      let progressed = false;
      let redrawn = false;
      for (const f of page) {
        const saved = todo.get(f.key);
        if (!saved) continue;
        if (!f.el.isConnected) {
          redrawn = true;
          continue;
        }
        todo.delete(f.key);
        onProgress?.(saved.label);
        try {
          if (await fillOne(f, saved)) {
            done.add(saved.key);
            failed.delete(saved.key);
            progressed = true;
          } else {
            failed.set(saved.key, { label: saved.label, reason: saved.kind === 'text' ? REASON.failed : REASON.option });
          }
        } catch {
          failed.set(saved.key, { label: saved.label, reason: REASON.failed });
        }
        await sleep(60);
      }
      if (!progressed && !redrawn) break;
      await sleep(500);
    }
  }

  window.ET_ENGINE = {
    scan,
    fill,
    readFields,
    norm,
    site: SITE,
    isForm: () => (SITE === 'flipkart' ? formTabs().length > 0 : null),
  };
})();
