{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const GH = 'https://github.com/QuietMutant05/';

// VIEWS: after you sign up at goatcounter.com, put your site code here, for example 'sahilkulhari'.
// In GoatCounter's settings, turn on "Allow adding visitor counts on your website" and
// make the dashboard public, so the count and the "where visitors come from" link work.
const GOATCOUNTER = '';

// Five more projects. Every figure comes from the repository's own results files.
const projects = [
  { repo: 'two-stage-recommender', why: "Shortlist-then-rank is how big streaming and shopping apps recommend at scale. Who'd use it: OTT, music and e-commerce apps.", title: 'Two-stage recommender system', tag: 'Recommender systems · PyTorch · LightGBM', c: 'var(--orange)',
    text: 'Four models shortlist movies, including a SASRec transformer, then a LambdaMART ranker orders the shortlist. Evaluated against the full catalogue of 3,706 movies on MovieLens-1M.',
    stat: '0.262', statText: 'HR@10, 11% better NDCG than the best single model' },
  { repo: 'product-search-ltr', why: "When search shows the wrong products, shoppers leave. Who'd use it: any online store with a search bar.", title: 'Product search with learning to rank', tag: 'Search · BM25 · LambdaMART', c: 'var(--blue)',
    text: 'Search for a furniture store over Wayfair\'s public WANDS data, judged against 233k human relevance labels, with ablations and per-query error analysis.',
    stat: '0.707 → 0.760', statText: 'NDCG@10 after re-ranking, 5-fold cross-validation' },
  { repo: 'scam-shield', why: "Scam texts are built to slip past filters with tricks like fr33. Who'd use it: banks, telecoms and messaging apps.", title: 'Scam Shield: SMS scam detector', tag: 'NLP · scikit-learn · FastAPI', c: 'var(--pink)',
    text: 'Undoes the tricks scammers use to slip past filters (fr33, look-alike letters, hidden characters) and explains in plain words why a message looks dangerous.',
    stat: '96%', statText: 'of scams caught with zero false alarms, and still 95%+ when disguised' },
  { repo: 'review-insights', why: "Sellers can't read thousands of reviews. Who'd use it: marketplace sellers, restaurants and D2C brands.", title: 'Review Insights: what customers complain about', tag: 'Aspect-based sentiment · CRF', c: 'var(--green)',
    text: 'Finds the product features people mention in reviews, scores the sentiment toward each, and builds a seller report of top complaints.',
    stat: '78%', statText: 'sentiment accuracy on SemEval-2014 restaurants, on par with a published LSTM' },
  { repo: 'receipt-reader', why: "Typing receipts into expense apps is slow and error-prone. Who'd use it: expense, accounting and finance apps.", title: 'Receipt Reader: expense auto-fill', tag: 'Information extraction · LightGBM', c: 'var(--mute)',
    text: 'Reads a receipt\'s OCR text and fills the shop, date, address and total, with a confidence score so an app knows which fields to double-check.',
    stat: '92%', statText: 'of totals read correctly, against 47% for hand-written rules (SROIE)' },
];

$('#more').innerHTML = projects.map(p => `
  <a class="row" href="${GH + p.repo}" target="_blank" rel="noopener">
    <div><h4>${p.title}</h4><span class="tag" style="--c:${p.c}">${p.tag}</span></div>
    <div class="stat"><b>${p.stat}</b><span>${p.statText}</span></div>
    <p>${p.text}</p>
    <p class="why"><b>Why it matters:</b> ${p.why}</p>
  </a>`).join('');

// Market sentiment preview: test accuracy from results/metrics.json
const acc = [
  ['Always guess the common class', 51.3, 'var(--mute)'],
  ['LightGBM, price only', 52.0, 'var(--mute)'],
  ['LightGBM, tweets only', 52.7, 'var(--blue)'],
  ['LightGBM, price + tweets', 52.8, 'var(--blue)'],
  ['GRU, price + tweets', 54.3, 'var(--green)'],
];
const lo = 48, hi = 56;
$('#msp-bars').innerHTML = acc.map(([n, v, c]) =>
  `<div class="hbar" style="--c:${c}"><span>${n}</span><div class="track"><div class="fill" style="width:${((v - lo) / (hi - lo)) * 100}%"></div></div><b>${v.toFixed(1)}%</b></div>`).join('') +
  `<div class="score"><span class="pill ok">+0.89 bullish</span><span class="small">"breakout today, buying calls, very bullish" · plain VADER scores it 0.00</span></div>`;

// ForgetMe preview: membership-attack AUC from results/benchmark.json (calibrated attack, 100 forgotten users)
const auc = [
  ['Files deleted, model untouched', 0.984, 'var(--orange)'],
  ['After unlearning, one model', 0.539, 'var(--green)'],
  ['After unlearning, 5 shards', 0.567, 'var(--green)'],
  ['Pure guessing', 0.5, 'var(--mute)'],
];
$('#fm-bars').innerHTML = auc.map(([n, v, c]) =>
  `<div class="hbar" style="--c:${c}"><span>${n}</span><div class="track"><div class="fill" style="width:${((v - 0.4) / 0.6) * 100}%"></div></div><b>${v.toFixed(2)}</b></div>`).join('') +
  `<div class="score"><span class="pill ok">5 s per deletion</span><span class="small">with 5 shards, against 27 s to retrain one model · 90.5% vs 93.1% accuracy</span></div>`;

// PolicyLens preview: per-category F1 from results/eval.json (20 test policies)
const pl = [
  ['Do Not Track', 0.923], ['Policy changes', 0.875], ['First-party collection', 0.819],
  ['Third-party sharing', 0.764], ['Access, edit, delete', 0.758], ['Data retention', 0.511],
];
$('#pl-bars').innerHTML = pl.map(([n, v]) =>
  `<div class="hbar" style="--c:${v > 0.7 ? 'var(--green)' : 'var(--orange)'}"><span>${n}</span><div class="track"><div class="fill" style="width:${v * 100}%"></div></div><b>${v.toFixed(2)}</b></div>`).join('') +
  `<div class="score"><span class="pill ok">0.759 average</span><span class="small">across all 9 practice categories, 497 test paragraphs</span></div>`;

const skills = [
  ['Machine learning', 'var(--blue)', ['PyTorch', 'scikit-learn', 'LightGBM', 'TensorFlow', 'pandas', 'NumPy']],
  ['GenAI and NLP', 'var(--pink)', ['RAG', 'Claude API', 'Gemini API', 'LangChain', 'Structured outputs', 'Transformers', 'Sentiment analysis']],
  ['Search and recommendations', 'var(--orange)', ['Learning to rank', 'BM25', 'Recommender systems', 'CRF', 'Information extraction']],
  ['Engineering', 'var(--green)', ['Python', 'Java', 'FastAPI', 'Spring Boot', 'REST APIs', 'pytest', 'GitHub Actions', 'Git']],
  ['Data and analytics', 'var(--mute)', ['SQL (Presto / Trino)', 'Databricks', 'Google Apps Script', 'Google Sheets', 'Tableau', 'Statistics']],
];
$('#skillgrid').innerHTML = skills.map(([h, c, items]) =>
  `<div class="sk"><h3><i style="--c:${c}"></i>${h}</h3><div class="chips">${items.map(s => `<span class="chip">${s}</span>`).join('')}</div></div>`).join('');

// Photos: show the image once it loads, keep the placeholder if the file isn't there yet
for (const box of $$('.photo')) {
  const img = $('img', box);
  const ok = () => { box.classList.add('has-img'); $('#t-pics').hidden = false; };
  const miss = () => { img.style.display = 'none'; };
  if (img.complete) { img.naturalWidth ? ok() : miss(); }
  img.addEventListener('load', ok);
  img.addEventListener('error', miss);
}

// Demo buttons stay inactive until a real link is added
for (const a of $$('.demo[aria-disabled=true]')) a.addEventListener('click', e => e.preventDefault());

// Theme switch, remembered on this device
const root = document.documentElement;
const themeBtn = $('#theme');
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
const paint = () => { $('use', themeBtn).setAttribute('href', isDark() ? '#i-sun' : '#i-moon'); };
themeBtn.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  paint();
});
paint();

// Menu bar clock
const clock = $('#clock');
const tick = () => { clock.textContent = new Date().toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
tick(); setInterval(tick, 30000);

// Tabbed windows (About, Myntra, Projects): each list of tabs works on its own
for (const list of $$('[role=tablist]')) {
  const tabs = $$('[role=tab]', list);
  const select = t => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute('aria-selected', on);
      x.tabIndex = on ? 0 : -1;
      const p = document.getElementById(x.getAttribute('aria-controls'));
      p.hidden = !on; p.classList.toggle('on', on);
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      select(t);
      if (t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = tabs[(i + d + tabs.length) % tabs.length];
      select(n); n.focus();
    });
  });
  select(tabs[0]);
}

// Site views from GoatCounter (counts visits, never names)
if (GOATCOUNTER && /^[a-z0-9-]+$/.test(GOATCOUNTER)) {
  const base = `https://${GOATCOUNTER}.goatcounter.com`;
  const gc = document.createElement('script');
  gc.async = true; gc.src = 'https://gc.zgo.at/count.js';
  gc.dataset.goatcounter = base + '/count';
  document.body.appendChild(gc);
  const link = $('#views-link');
  link.href = base; link.hidden = false;
  fetch(base + '/counter/TOTAL.json')
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(d => {
      $('#views-n').textContent = String(d.count ?? '—').trim();
      $('#views-s').textContent = 'visits since the site went live';
    })
    .catch(() => { $('#views-s').textContent = 'The count will show here soon.'; });
}

// Reveal on scroll
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealer = 'IntersectionObserver' in window && !reduce
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } }), { threshold: .12 })
  : null;
for (const el of $$('.rv')) revealer ? revealer.observe(el) : el.classList.add('in');


}
