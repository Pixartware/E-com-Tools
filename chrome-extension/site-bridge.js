// Bridges E-com Tools web pages (localhost / *.vercel.app) with the E-com Tools Chrome Extension.
window.addEventListener('message', async (e) => {
  if (e.source !== window || e.origin !== location.origin || e.data?.etBridge !== 'ask') return;
  const answer = (data) => window.postMessage({ etBridge: 'answer', id: e.data.id, data }, location.origin);
  const { type, url, market, query, templates } = e.data;
  try {
    if (type === 'ping') {
      answer({ ok: true, version: chrome.runtime.getManifest().version });
    } else if (type === 'readListing' || type === 'readSearch' || type === 'listTemplates' || type === 'importTemplates') {
      const response = await chrome.runtime.sendMessage({ type, url, market, query, templates });
      answer(response || { ok: false, error: 'Extension did not reply. Reload this page and try again.' });
    }
  } catch (err) {
    answer({ ok: false, error: String(err?.message || err) });
  }
});
