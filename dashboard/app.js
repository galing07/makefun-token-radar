const R = window.RADAR;
const $ = (id) => document.getElementById(id);
const money = (n) => {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n;
};
const pct = (n) => (n === null ? '—' : (n >= 0 ? '+' : '') + n.toFixed(1) + '%');

$('meta').innerHTML = 'Snapshot <b>' + R.as_of + '</b> · model <b>' + R.model_version + '</b><br>' + R.source;
$('stats').innerHTML = [
  [R.scanned, 'protocols scanned'],
  [R.board_size, 'pre-token protocols ranked'],
  [R.watchlist_size + ' / ' + R.watchlist_size, 'watchlist covered'],
  [R.early_size, 'early finds below the $' + (R.floor_usd / 1e6) + 'M floor'],
].map(([n, l]) => '<div class="stat"><div class="n">' + n + '</div><div class="l">' + l + '</div></div>').join('');
$('mults').innerHTML = R.category_multiples.slice(0, 10).map((m) =>
  '<span class="mult">' + m.category + ' <b>' + m.multiple.toFixed(2) + '×</b> (' + m.comps + ' comps)</span>').join('') +
  '<span class="mult">All other categories <b>' + R.overall_multiple.toFixed(2) + '×</b></span>';
$('foot').textContent = 'Board of ' + R.board_size + ' rows from ' + R.scanned + ' protocols · snapshot ' + R.as_of + ' · ' + R.source;

const cats = [...new Set(R.rows.map((r) => r.category || 'Other'))].sort();
$('cat').innerHTML = '<option value="">All categories</option>' + cats.map((c) => '<option>' + c + '</option>').join('');
const chains = [...new Set(R.rows.flatMap((r) => r.chains))].sort();
$('chain').innerHTML = '<option value="">All chains</option>' + chains.map((c) => '<option>' + c + '</option>').join('');

let selected = null;
function detail(r) {
  selected = r.slug;
  const bar = (label, v, max) => '<div class="blabel">' + label + ': ' + v.toFixed(2) + '×</div><div class="bar"><i style="width:' + Math.min(100, (v / max) * 100) + '%"></i></div>';
  $('detail').innerHTML =
    '<h3>#' + r.rank + ' ' + r.name + '</h3>' +
    '<div class="sub">' + (r.category || 'Other') + ' · ' + r.chains.join(', ') + ' · ' + (r.tier === 'watchlist' ? 'Watchlist' : 'Early radar') + '</div>' +
    '<div class="kv"><span>Implied value</span><b>' + money(r.implied_value_usd) + '</b></div>' +
    '<div class="kv"><span>TVL</span><span>' + money(r.tvl_usd) + '</span></div>' +
    '<div class="kv"><span>7-day TVL change</span><span>' + pct(r.change_7d) + '</span></div>' +
    '<div class="kv"><span>Age</span><span>' + (r.age_days === null ? 'unknown' : r.age_days + ' days') + '</span></div>' +
    bar('Category multiple', r.category_multiple, 1.5) +
    bar('Growth', r.model.growth_multiplier, 1.6) +
    bar('Maturity', r.model.maturity_multiplier, 1) +
    bar('Chain breadth', r.breadth, 1.15) +
    '<h2 style="margin-top:12px">Farm plan</h2><ol>' + r.farm_steps.map((s) => '<li>' + s + '</li>').join('') + '</ol>';
  document.querySelectorAll('#rows tr').forEach((tr) => tr.classList.toggle('sel', tr.dataset.slug === r.slug));
}

function render() {
  const q = $('q').value.toLowerCase();
  const cat = $('cat').value, chain = $('chain').value, tier = $('tier').value, sort = $('sort').value;
  let rows = R.rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q) || r.slug.includes(q)) &&
    (!cat || (r.category || 'Other') === cat) &&
    (!chain || r.chains.includes(chain)) &&
    (tier === 'all' || r.tier === tier));
  rows = [...rows].sort((a, b) => sort === 'tvl' ? b.tvl_usd - a.tvl_usd : sort === 'growth' ? (b.change_7d ?? -999) - (a.change_7d ?? -999) : b.implied_value_usd - a.implied_value_usd);
  $('count').textContent = rows.length + ' protocols';
  $('rows').innerHTML = rows.slice(0, 200).map((r) =>
    '<tr data-slug="' + r.slug + '"><td>' + r.rank + '</td><td><b>' + r.name + '</b></td><td>' + (r.category || 'Other') + '</td><td>' + r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td><td class="num">' + money(r.tvl_usd) + '</td><td class="num ' + ((r.change_7d ?? 0) >= 0 ? 'up' : 'down') + '">' + pct(r.change_7d) + '</td><td class="num"><b>' + money(r.implied_value_usd) + '</b></td><td><span class="badge ' + (r.tier === 'watchlist' ? 'w' : 'e') + '">' + (r.tier === 'watchlist' ? 'Watchlist' : 'Early') + '</span></td></tr>').join('');
  document.querySelectorAll('#rows tr').forEach((tr) => tr.addEventListener('click', () => detail(R.rows.find((r) => r.slug === tr.dataset.slug))));
  if (rows.length && !rows.some((r) => r.slug === selected)) detail(rows[0]);
}

$('cards').innerHTML = R.rows.slice(0, 5).map((r) =>
  '<div class="card" data-slug="' + r.slug + '"><div class="r">#' + r.rank + ' · ' + (r.category || 'Other') + '</div><div class="nm">' + r.name + '</div><div class="iv">' + money(r.implied_value_usd) + '</div><div class="sub">TVL ' + money(r.tvl_usd) + ' · ' + pct(r.change_7d) + ' 7d · ' + r.chains.slice(0, 2).join(', ') + '</div></div>').join('');
document.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => detail(R.rows.find((r) => r.slug === c.dataset.slug))));
['q', 'cat', 'chain', 'tier', 'sort'].forEach((id) => $(id).addEventListener('input', render));

// Deep links for screenshots and sharing: ?detail=<slug>&cat=<category>&tier=<tier>
const params = new URLSearchParams(location.search);
if (params.get('cat')) $('cat').value = params.get('cat');
if (params.get('tier')) $('tier').value = params.get('tier');
if (params.get('q')) $('q').value = params.get('q');
render();
const want = params.get('detail');
if (want) { const r = R.rows.find((x) => x.slug === want); if (r) detail(r); }
