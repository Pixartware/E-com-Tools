// Runs in MAIN world on sellercentral.amazon.in to read and fill kat-* web component fields.
(() => {
  if (window.ET_AMAZON) return;

  const TABS = [
    ['Product Identity', 'product_identity'],
    ['Description', 'description'],
    ['Product Details', 'product_details'],
    ['Offer', 'offer'],
    ['Safety & Compliance', 'safety_and_compliance'],
  ];
  const FILLABLE = /^KAT-(INPUT|TEXTAREA|DROPDOWN|PREDICTIVE-INPUT)$/;
  const NEVER = /externally_assigned_product_identifier|contribution_sku|merchant_shipping_group/;
  const REWRITE = /^item_name-/;
  const MULTI = /^bullet_point-0-/;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const labels = () => [...document.querySelectorAll('kat-label[data-testid=fieldKatLabel]')];
  const onTab = (slug) => location.pathname.endsWith(`/${slug}`);

  async function openTab([name, slug]) {
    const oldFirst = labels()[0]?.getAttribute('for');
    const moving = !onTab(slug);
    if (moving) {
      const item = [...document.querySelectorAll('div,span,a,button,li')].find((e) => !e.children.length && e.textContent.trim() === name);
      if (!item) return false;
      item.click();
    }
    let last = -1;
    for (let t = 0; t < 10000; t += 300) {
      await sleep(300);
      const count = labels().length;
      if (onTab(slug) && count && count === last && !(moving && labels()[0].getAttribute('for') === oldFirst)) return true;
      last = count;
    }
    return false;
  }

  const shown = (el) =>
    String((el.tagName === 'KAT-DROPDOWN' && (el.options || []).find((o) => o.value === el.value)?.name) || (el.value ?? ''));

  function readFields() {
    const out = [];
    for (const l of labels()) {
      const id = l.getAttribute('for') || '';
      const el = document.getElementById(id);
      if (!el || !FILLABLE.test(el.tagName) || NEVER.test(id) || el.disabled) continue;
      const dropdown = el.tagName === 'KAT-DROPDOWN';
      out.push({
        id,
        label: l.getAttribute('text') || id,
        required: !!l.closest('[data-testid=requiredFieldLabel]'),
        multi: MULTI.test(id),
        strict: dropdown,
        value: shown(el),
        options: (el.options || []).map((o) => (dropdown ? o.name : o)).slice(0, 100),
      });
    }
    return out;
  }

  async function scan() {
    const all = new Map();
    for (const tab of TABS) {
      if (!(await openTab(tab))) return { error: `Could not open the ${tab[0]} tab. Reload this page and try again.` };
      for (const f of readFields()) all.set(f.id, f);
    }
    await openTab(TABS[0]);
    return { fields: [...all.values()] };
  }

  function setText(el, value) {
    const inner = el.shadowRoot?.querySelector('input,textarea');
    if (!inner) return false;
    inner.focus();
    const proto = inner instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(inner, value);
    inner.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    inner.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    inner.blur();
    return inner.value === value;
  }

  function setDropdown(el, name) {
    const want = (el.options || []).find((o) => same(o.name, name));
    const option =
      want &&
      [...el.shadowRoot.querySelectorAll('kat-option')].find((k) => (k.value ?? k.getAttribute('value')) === want.value);
    if (!option) return false;
    option.click();
    return el.value === want.value;
  }

  const setField = (el, value) => (el.tagName === 'KAT-DROPDOWN' ? setDropdown(el, value) : setText(el, value));

  async function row(firstId, index) {
    const id = firstId.replace('-0-', `-${index}-`);
    for (let tries = 0; tries < 2; tries++) {
      const el = document.getElementById(id);
      if (el) return el;
      const label = labels().find((l) => l.getAttribute('for') === firstId);
      let box = label;
      let more = null;
      for (let d = 0; box && d < 8 && !more; d++, box = box.parentElement) {
        more = [...box.querySelectorAll('kat-link,kat-button,button,a')].find((b) =>
          same(b.getAttribute('label') || b.textContent, 'Add more')
        );
      }
      if (!more) return null;
      (more.shadowRoot?.querySelector('a,button') || more).click();
      await sleep(400);
    }
    return document.getElementById(id);
  }

  async function fill(values) {
    const todo = new Map();
    for (const v of values) todo.set(v.id, [...(todo.get(v.id) || []), v]);
    const filled = [];
    const failed = [];
    const changed = [];
    const blanks = [];
    for (const tab of TABS) {
      if (!(await openTab(tab))) continue;
      for (let round = 0; round < 2; round++) {
        for (const f of readFields()) {
          const want = todo.get(f.id);
          if (!want) continue;
          todo.delete(f.id);
          let ok = true;
          let wrote = false;
          for (let i = 0; i < want.length; i++) {
            const el = i ? await row(f.id, i) : document.getElementById(f.id);
            if (el?.value && !want[i].replace && !REWRITE.test(f.id)) continue;
            const before = el?.value ? shown(el) : '';
            if (el && setField(el, want[i].value)) {
              wrote = true;
              if (want[i].replace) changed.push({ label: f.label, from: before, to: shown(el) });
            } else ok = false;
            await sleep(60);
          }
          if (!ok) failed.push(f.label);
          else if (wrote) filled.push(f.label);
        }
        await sleep(400);
      }
      for (const l of labels()) {
        if (!l.closest('[data-testid=requiredFieldLabel]')) continue;
        const id = l.getAttribute('for') || '';
        const el = document.getElementById(id);
        const needed = el ? !el.value && (el.getAttribute('state') === 'error' || !/-\d+-(?!value)/.test(id)) : false;
        const radios = el ? [] : [...document.querySelectorAll(`kat-radiobutton[name="medeaForm-${CSS.escape(id)}"]`)];
        if (needed || (radios.length && !radios.some((r) => r.checked))) blanks.push(l.getAttribute('text') || id);
      }
    }
    await openTab(TABS[0]);
    return { filled, failed: [...failed, ...todo.keys()], changed, blanks: [...new Set(blanks)] };
  }

  window.ET_AMAZON = { scan, fill };
})();
