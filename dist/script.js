// CBSE English Complete: loads metadata.json, builds sidebar + homepage, fetches chapters/*.md in the browser.
const SITE = 'https://cgcb-01.github.io/Englishopeadia/';
const CHAPTERS_DIR = './chapters/';
const POPULAR_IDS = ['1', '36'];
const STRUCTURE = [
  ['11', 'Class 11', ['Hornbill', 'Snapshots', 'Grammar & Writing', 'Syllabus']],
  ['12', 'Class 12', ['Flamingo', 'Vistas', 'Grammar & Writing', 'Syllabus']],
];
const ALLROUNDER = 'Grammar Allrounder';
const SECTION_HEADS = ['justification of title','theme','summary','character','characters','important questions','notice','grammar','exercise'];

let META = {};
let AVAIL = new Set();   // ids whose .md file exists; the rest stay 'coming soon' (dead link)
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clean = t => t.replace(/\s*\(\s*\d+\s*pages?\s*\)/gi, '');
const slugify = t => clean(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const itemsIn = (cls, book) => Object.values(META).filter(i => i.class === cls && i.book === book);
const href = id => `?id=${id}`;

/* ---------- sidebar ---------- */
function buildSidebar(activeId) {
  const icon = '<span class="nav-icon"><i class="fas fa-feather-alt"></i></span>';
  const entry = i => AVAIL.has(i.id)
    ? `<a class="nav-item${i.id === activeId ? ' active' : ''}" href="${href(i.id)}" data-id="${i.id}">${icon}<span>${esc(clean(i.title))}</span></a>`
    : `<span class="nav-item nav-disabled${i.id === activeId ? ' active' : ''}" title="Coming soon" aria-disabled="true">${icon}<span>${esc(clean(i.title))} <em style="opacity:.7;font-size:.85em;">(soon)</em></span></span>`;
  let h = '';
  STRUCTURE.forEach(([cls, label, books]) => {
    h += `<div class="nav-section"><div class="nav-section-title">${label}</div>`;
    books.forEach(b => {
      const l = itemsIn(cls, b);
      if (l.length) h += `<div class="nav-group"><div class="nav-book-title">${esc(b)}</div>${l.map(entry).join('')}</div>`;
    });
    h += '</div>';
  });
  const all = itemsIn('all', ALLROUNDER);
  if (all.length) h += `<div class="nav-section"><div class="nav-section-title">Class 11 &amp; 12</div><div class="nav-group"><div class="nav-book-title">${ALLROUNDER}</div>${all.map(entry).join('')}</div></div>`;
  $('#sidebarNav').innerHTML = h;
  filterSidebar($('#sidebarSearch').value);
}
function filterSidebar(val) {
  val = (val || '').toLowerCase().trim();
  document.querySelectorAll('.nav-item').forEach(el => {
    el.style.display = el.textContent.toLowerCase().includes(val) ? 'flex' : 'none';
  });
  document.querySelectorAll('.nav-group, .nav-section').forEach(g => {
    g.style.display = [...g.querySelectorAll('.nav-item')].some(e => e.style.display !== 'none') ? '' : 'none';
  });
}

/* ---------- homepage: Class 11 first, then Class 12, grammar separate ---------- */
function renderHome() {
  const li = i => AVAIL.has(i.id)
    ? `<li><a href="${href(i.id)}" data-id="${i.id}">${esc(clean(i.title))}</a></li>`
    : `<li><span style="opacity:.55;">${esc(clean(i.title))} <em style="font-size:.85em;">(coming soon)</em></span></li>`;
  const block = (cls, book, anchor = true) => {
    const l = itemsIn(cls, book);
    if (!l.length) return '';
    return `<h3 class="home-book"${anchor ? ` id="class-${cls}-${slugify(book)}"` : ''}>${esc(book)}</h3><ul class="home-list">${l.map(li).join('')}</ul>`;
  };
  const split = (a, b) => `<div class="col-split-wrap"><div class="col-left">${a}</div><div class="col-right">${b}</div></div>`;
  const pop = POPULAR_IDS.filter(id => META[id] && AVAIL.has(id)).map(id => `<a href="${href(id)}" data-id="${id}">${esc(clean(META[id].title))}</a>`)
    .concat(['<a href="#class-12-flamingo">Class 12 English Flamingo</a>', '<a href="#class-12-vistas">Class 12 English Vistas</a>']).join(' | ');

  $('#contentArea').innerHTML = `
    <div class="page-header"><h1>CBSE English Notes — Class 11 &amp; 12</h1></div>
    <div class="page-body">
      <p>Chapter summaries, themes, characters, important questions with answers, grammar and writing formats. Class 11 first, then Class 12.</p>
      <p class="home-popular"><strong>Most searched:</strong> ${pop}</p>
      <div class="book-section-heading">Literature by Book</div>
      ${split('<h2 class="home-class">Class 11</h2>' + ['Hornbill','Snapshots','Syllabus'].map(b => block('11', b)).join(''),
              '<h2 class="home-class">Class 12</h2>' + ['Flamingo','Vistas','Syllabus'].map(b => block('12', b)).join(''))}
      <div class="book-section-heading">Grammar &amp; Writing Skills</div>
      ${split('<h2 class="home-class">Class 11</h2>' + block('11', 'Grammar & Writing', false),
              '<h2 class="home-class">Class 12</h2>' + block('12', 'Grammar & Writing', false))}
      <div class="book-section-heading">Grammar Allrounder (Class 11 &amp; 12)</div>
      <ul class="home-list home-list-wide">${itemsIn('all', ALLROUNDER).map(li).join('')}</ul>
    </div>`;
  setMeta('CBSE Class 11 & 12 English Notes, Summaries & Answers | CBSE English Complete',
          'Free CBSE Class 11 & 12 English study material: Hornbill, Snapshots, Flamingo and Vistas summaries, important questions with answers, grammar and writing formats.', SITE);
  $('#breadcrumb').textContent = 'Home';
  buildSidebar(null);
}

/* ---------- [C] [B] [U] [[split]] [Q] blockquote formatting (port of build.py) ---------- */
function toBookFormat(html) {
  html = html.replace(/\[C\]([\s\S]*?)\[\/C\]/gi, '<div class="qa-center">$1</div>')
             .replace(/\[B\]([\s\S]*?)\[\/B\]/gi, '<span class="qa-standout-bold">$1</span>')
             .replace(/\[U\]([\s\S]*?)\[\/U\]/gi, '<span class="qa-underline">$1</span>');
  const src = document.createElement('div'); src.innerHTML = html;
  const wrap = document.createElement('div');
  const mk = c => { const d = document.createElement('div'); d.className = c; return d; };
  let cur = mk('book-columns'); wrap.appendChild(cur);

  [...src.childNodes].forEach(node => {
    if (node.nodeType !== 1) { cur.appendChild(node); return; }
    const raw = node.textContent.trim(), txt = clean(raw), tag = node.tagName;
    if (/^H[1-3]$/.test(tag) || SECTION_HEADS.includes(txt.toLowerCase())) {
      const h = mk('book-section-heading'); h.textContent = txt; wrap.appendChild(h);
      cur = mk('book-columns'); wrap.appendChild(cur);
    } else if (txt.toLowerCase() === '[[split]]') {
      const grid = mk('col-split-wrap'), L = mk('col-left'), R = mk('col-right');
      [...cur.childNodes].forEach(c => L.appendChild(c));
      if (cur.parentNode === wrap) wrap.removeChild(cur);
      grid.append(L, R); wrap.appendChild(grid); cur = R;
    } else if (tag === 'BLOCKQUOTE') {
      const box = mk('book-answer-box');
      box.innerHTML = node.innerHTML.replace(/<strong>([\s\S]*?)<\/strong>/g, '<div class="box-title-center">$1</div>');
      cur.appendChild(box);
    } else if (/^\[Q\]/i.test(raw) && /\[\/Q\]/i.test(raw)) {
      const q = mk('qa-q'); q.innerHTML = node.innerHTML.replace(/\[Q\]/gi, '').replace(/\[\/Q\]/gi, ''); cur.appendChild(q);
    } else if (/^(A:|ANS:)/i.test(raw)) {
      const a = mk('qa-a'); a.innerHTML = node.innerHTML; cur.appendChild(a);
    } else cur.appendChild(node);
  });
  return wrap.innerHTML.replace(/\[br\]/g, '<br>');
}

/* ---------- chapter page ---------- */
function setMeta(title, desc, url) {
  document.title = title;
  const set = (s, v, a = 'content') => { const e = $(s); if (e) e.setAttribute(a, v); };
  set('meta[name=description]', desc); set('#canonicalLink', url, 'href');
  set('#ogTitle', title); set('#ogDesc', desc); set('#ogUrl', url); set('#twTitle', title); set('#twDesc', desc);
}
async function renderChapter(id) {
  const item = META[id];
  if (!item) return renderHome();
  const title = clean(item.title);
  const bk = item.section === 'Literature' ? ' ' + item.book : '';
  const cls = item.class === 'all' ? '11 & 12' : item.class;
  $('#breadcrumb').textContent = title;
  $('#contentArea').innerHTML = `<div class="page-header"><h1>${esc(title)}</h1></div><div class="page-body">Loading…</div>`;
  buildSidebar(id);
  setMeta(`${title} - CBSE Class ${cls} English${bk} | CBSE English Complete`,
          `CBSE Class ${cls} English${bk}: ${title} - summary, important questions with answers, themes and analysis. Free notes.`,
          `${SITE}?id=${id}`);
  let body;
  if (!AVAIL.has(id)) body = '<p style="font-size:1.05rem;">This chapter\'s notes are <strong>coming soon</strong>. We are preparing the summary, important questions with answers, themes and character analysis.</p><p style="margin-top:1rem;">In the meantime, explore other chapters from the menu, or check back later.</p>';
  else try {
    const r = await fetch(CHAPTERS_DIR + item.file);
    if (!r.ok) throw 0;
    body = toBookFormat(marked.parse(await r.text()));
  } catch (e) {
    body = '<p><strong>Coming soon.</strong> Notes for this chapter are being prepared.</p>';
  }
  $('#contentArea').innerHTML = `<div class="page-header"><h1>${esc(title)}</h1></div><div class="page-body">${body}</div>
    <a class="back-to-top" href="#" data-top>Back to top ↑</a>`;
  window.scrollTo(0, 0);
}

/* ---------- routing ---------- */
function route() {
  const id = new URLSearchParams(location.search).get('id');
  id && META[id] ? renderChapter(id) : renderHome();
  closeSidebar();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  if (a.dataset.id) { e.preventDefault(); history.pushState({}, '', href(a.dataset.id)); route(); }
  else if (a.dataset.top !== undefined) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (a.getAttribute('href') === SITE) { e.preventDefault(); history.pushState({}, '', location.pathname); route(); }
  else if ((a.getAttribute('href') || '').startsWith('#') && a.getAttribute('href').length > 1) {
    const t = document.querySelector(a.getAttribute('href')); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
  }
});
window.addEventListener('popstate', route);

/* ---------- sidebar toggle + search ---------- */
function openSidebar() { $('#sidebar').classList.add('open'); $('#sidebarOverlay').classList.add('active'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sidebarOverlay').classList.remove('active'); }
$('#hamburgerBtn').addEventListener('click', openSidebar);
$('#closeSidebar').addEventListener('click', closeSidebar);
$('#sidebarOverlay').addEventListener('click', closeSidebar);
$('#sidebarSearch').addEventListener('input', e => filterSidebar(e.target.value));

function showError(msg) {
  $('#contentArea').innerHTML = `<div style="padding:40px;font-weight:700;line-height:1.6;">${msg}</div>`;
}
(async () => {
  let data;
  try {
    const r = await fetch('./metadata.json');
    if (!r.ok) throw new Error(`metadata.json not found (HTTP ${r.status}). Is it in the same folder as index.html and committed to GitHub?`);
    data = await r.json();
  } catch (e) {
    const hint = location.protocol === 'file:'
      ? 'You opened index.html directly from your disk. Browsers block that. Run <code>python3 -m http.server</code> in the folder and open http://localhost:8000, or use the GitHub Pages link.'
      : esc(e.message);
    return showError('Could not load metadata.json.<br>' + hint);
  }
  META = data;
  try {
    // a chapter is "available" only if its .md file really exists
    await Promise.all(Object.values(META).map(i =>
      fetch(CHAPTERS_DIR + i.file, { method: 'HEAD' }).then(r => { if (r.ok) AVAIL.add(i.id); }).catch(() => {})));
    route();
  } catch (e) {
    console.error(e);
    showError('metadata.json loaded, but the page failed to render:<br>' + esc(e.message));
  }
})();
