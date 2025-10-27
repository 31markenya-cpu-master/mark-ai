<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Mark AI — Search Preview</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
<style>
  :root{--bg1:#03041a;--bg2:#0b0920;--accent1:#7ee1ff;--accent2:#9b7bff;--glass:rgba(255,255,255,0.04)}
  html,body{height:100%;margin:0;font-family:Inter,system-ui,Arial,sans-serif;background:radial-gradient(1200px 600px at 10% 10%, rgba(156,99,255,0.14), transparent), radial-gradient(1000px 500px at 90% 80%, rgba(126,225,255,0.06), transparent), linear-gradient(180deg,var(--bg1),var(--bg2));color:#e6eef8}
  .center{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px}
  .logo{font-size:56px;font-weight:700;letter-spacing:1px;background:linear-gradient(90deg,var(--accent1),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 6px 18px rgba(123,85,255,0.12)}
  .sub{margin-top:6px;color:rgba(230,238,248,0.75);font-size:14px}
  .searchbar{margin-top:26px;display:flex;align-items:center;gap:10px;width:min(900px,92vw)}
  .input{flex:1;padding:16px 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.06);background:rgba(255,255,255,0.02);outline:none;color:inherit;font-size:18px;box-shadow:0 6px 30px rgba(11,10,26,0.6)}
  .btn{padding:12px 18px;border-radius:999px;border:0;background:linear-gradient(90deg,var(--accent1),var(--accent2));color:#021;cursor:pointer;font-weight:700}
  .controls{position:fixed;right:18px;top:18px;background:rgba(5,6,16,0.6);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.03)}
  .small{font-size:13px;color:rgba(230,238,248,0.7)}
  .resultsWrap{width:78%;max-width:1100px;margin:28px auto 80px;display:none}
  .result{background:linear-gradient(180deg,rgba(255,255,255,0.02),transparent);padding:16px;border-radius:10px;margin-bottom:12px;border:1px solid rgba(255,255,255,0.03)}
  .r-title{font-size:18px;color:var(--accent1);text-decoration:none;font-weight:600}
  .r-url{font-size:13px;color:#a2f0ff;margin-top:6px}
  .r-snippet{margin-top:8px;color:rgba(230,238,248,0.9)}
  .settings{display:flex;flex-direction:column;gap:8px;margin-top:8px}
  .field{display:flex;flex-direction:column}
  .field input{padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.04);background:transparent;color:inherit}
  .hint{font-size:12px;color:rgba(230,238,248,0.6)}
  @media(max-width:900px){.resultsWrap{width:92%}}
</style>
</head>
<body>
  <div class="controls">
    <div class="small"><strong>Preview Mode</strong></div>
    <div class="hint">You can paste your <em>Google API key</em> and <em>Search Engine ID (cx)</em> here for a local preview. Keys entered here are stored only in your browser session.</div>
    <div class="settings">
      <div class="field"><label class="small">Google API Key</label><input id="apiKey" placeholder="Enter API key (optional for preview)" /></div>
      <div class="field"><label class="small">Search Engine ID (cx)</label><input id="cx" placeholder="Enter your cx (required for real results)" /></div>
      <div style="display:flex;gap:8px;margin-top:6px"><button id="save" class="btn">Save</button><button id="useProxy" class="btn" style="background:linear-gradient(90deg,#ffffff14,#ffffff08);color:var(--accent1);">Use /api/search</button></div>
    </div>
  </div>

  <div class="center">
    <div class="logo">Mark AI</div>
    <div class="sub">A futuristic search preview — enter a query and connect your Google Custom Search keys to fetch live results.</div>

    <div class="searchbar">
      <input id="q" class="input" placeholder="Search the web — try: astronomy, chess, Node.js" />
      <button id="go" class="btn">Search</button>
    </div>
  </div>

  <div id="resultsWrap" class="resultsWrap">
    <div id="results"></div>
  </div>

<script>
// Preview frontend for Google Custom Search integration
// Two ways to fetch results:
// 1) Direct client call to Google Custom Search API (requires API key & cx entered below). WARNING: exposing API keys in client-side code is not secure — for production use the server proxy option.
// 2) Call a server proxy at /api/search?q=... which keeps keys secret. Click "Use /api/search" to toggle.

let useProxy = false;
const apiKeyInput = document.getElementById('apiKey');
const cxInput = document.getElementById('cx');
const saveBtn = document.getElementById('save');
const proxyBtn = document.getElementById('useProxy');
const qInput = document.getElementById('q');
const goBtn = document.getElementById('go');
const resultsWrap = document.getElementById('resultsWrap');
const resultsEl = document.getElementById('results');

// Load from sessionStorage if previously saved (local preview convenience)
if(sessionStorage.getItem('markai_key')) apiKeyInput.value = sessionStorage.getItem('markai_key');
if(sessionStorage.getItem('markai_cx')) cxInput.value = sessionStorage.getItem('markai_cx');

saveBtn.addEventListener('click', ()=>{
  sessionStorage.setItem('markai_key', apiKeyInput.value.trim());
  sessionStorage.setItem('markai_cx', cxInput.value.trim());
  alert('Saved to browser session. For production, put keys on your server and use a proxy.');
});

proxyBtn.addEventListener('click', ()=>{
  useProxy = !useProxy;
  proxyBtn.textContent = useProxy ? 'Using /api/search (proxy)' : 'Use /api/search';
  proxyBtn.style.background = useProxy ? 'linear-gradient(90deg,#ffffff14,#ffffff08)' : 'linear-gradient(90deg,#ffffff14,#ffffff08)';
});

async function search(query){
  if(!query || query.trim()==='') return;
  resultsWrap.style.display = 'block';
  resultsEl.innerHTML = '<div class="small" style="color:rgba(230,238,248,0.7)">Searching…</div>';

  try{
    let json;
    if(useProxy){
      // expects server at /api/search?q= that returns { items: [...] } or Google's JSON
      const r = await fetch('/api/search?q='+encodeURIComponent(query));
      if(!r.ok) throw new Error('Proxy error: '+r.status);
      json = await r.json();
      // if using Google proxy, you might get full Google response — normalize below
    } else {
      const key = sessionStorage.getItem('markai_key') || apiKeyInput.value.trim();
      const cx = sessionStorage.getItem('markai_cx') || cxInput.value.trim();
      if(!key || !cx) throw new Error('API key and cx are required for direct Google requests. Enter them in the top-right controls.');
      const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(key)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(query)}&num=10`;
      const r = await fetch(url);
      if(!r.ok){
        const txt = await r.text();
        throw new Error('Google API error: ' + r.status + ' — ' + txt);
      }
      json = await r.json();
    }

    // Normalize into { items: [{title, link, snippet, displayLink, image}] }
    let items = [];
    if(json.items) items = json.items.map(it => ({ title: it.title, link: it.link || it.formattedUrl || (it.url && it.url), snippet: it.snippet || it.htmlSnippet || '', displayLink: it.displayLink || it.formattedUrl || (it.link? new URL(it.link).hostname : '') , image: (it.pagemap && it.pagemap.cse_image && it.pagemap.cse_image[0] && it.pagemap.cse_image[0].src) || null }));
    else if(json.results) items = json.results; // some proxies
    else if(json.organic_results) items = (json.organic_results||[]).map(o=>({title:o.title,link:o.link,snippet:o.snippet,displayLink:o.displayed_link||''}));

    render(items);
  }catch(err){
    resultsEl.innerHTML = '<div style="color:#ff9ea4">'+err.message+'</div>';
  }
}

function render(items){
  if(!items || items.length===0){ resultsEl.innerHTML = '<div class="small" style="color:rgba(230,238,248,0.7)">No results</div>'; return; }
  resultsEl.innerHTML = '';
  items.forEach(it=>{
    const r = document.createElement('div'); r.className='result';
    const a = document.createElement('a'); a.className='r-title'; a.href = it.link || '#'; a.target='_blank'; a.rel='noopener'; a.textContent = it.title || '(no title)';
    const url = document.createElement('div'); url.className='r-url'; url.textContent = it.displayLink || it.link || '';
    const snip = document.createElement('div'); snip.className='r-snippet'; snip.innerHTML = it.snippet || '';
    r.appendChild(a); r.appendChild(url); r.appendChild(snip);
    resultsEl.appendChild(r);
  });
}

goBtn.addEventListener('click', ()=> search(qInput.value));
qInput.addEventListener('keydown', e=>{ if(e.key==='Enter') search(e.target.value); });

// Helpful demo content if user presses Ctrl+K
window.addEventListener('keydown', e=>{ if(e.ctrlKey && e.key.toLowerCase()==='k'){ e.preventDefault(); qInput.focus(); } });
</script>

</body>
</html>
