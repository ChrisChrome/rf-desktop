// Sanity check for the assembled app/: serve it with the app's own server and fetch the pages.
// usage: node scripts/check.js app
const path = require('path');
const { startServer } = require('../server');

(async () => {
  const root = path.resolve(process.argv[2] || 'app');
  const { server, port } = await startServer(root);
  const get = async (p) => { const r = await fetch(`http://127.0.0.1:${port}${p}`); return { status: r.status, text: await r.text() }; };
  let failed = false;
  const fail = (m) => { console.error('FAIL ' + m); failed = true; };
  const warn = (m) => console.warn('WARN ' + m);
  for (const page of ['/codeplug/', '/flash/']) {
    const r = await get(page);
    if (r.status !== 200) { fail(`${page} -> ${r.status}`); continue; }
    if (!r.text.includes('/__shell/app.css') || !r.text.includes('/__shell/app.js')) fail(`${page}: shell tags not injected`);
    for (const cls of ['site-header', 'site-footer', 'page-head'])
      if (!r.text.includes(cls)) warn(`${page}: no '${cls}' any more; upstream may have renamed it, so shell/app-shell.css may need updating`);
    // every script and stylesheet the page loads must be served
    for (const m of r.text.matchAll(/(?:src|href)="(\.\.?\/[^"#]+?)(?:\?[^"]*)?"/g)) {
      const url = new URL(m[1], `http://x${page}`).pathname;
      if (!/\.(js|css|json)$/.test(url)) continue;
      const a = await get(url);
      if (a.status !== 200) fail(`${page} references ${url} -> ${a.status}`);
    }
  }
  for (const p of ['/__shell/app.css', '/__shell/app.js']) if ((await get(p)).status !== 200) fail(p);
  server.close();
  if (failed) process.exit(1);
  console.log('app check passed');
})();
