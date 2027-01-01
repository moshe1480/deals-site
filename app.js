// ===== הגדרות כלליות - ערכו כאן =====
const WHATSAPP_URL = ''; // כשיהיה קישור לקבוצה, הדביקו אותו כאן והכפתורים יופיעו אוטומטית
const CURRENCY = '₪';

const CATEGORIES = [
  { id: 'all', name: 'הכל', icon: '✨' },
  { id: 'recommended', name: 'מומלצים', icon: '⭐' },
  { id: 'gadgets', name: `גאדג'טים`, icon: '📱' },
  { id: 'home', name: 'לבית ולמטבח', icon: '🏠' },
  { id: 'car', name: 'רכב', icon: '🚗' },
  { id: 'fashion', name: 'אופנה', icon: '👗' },
  { id: 'kids', name: 'ילדים', icon: '🧸' },
  { id: 'gifts', name: 'מתנות', icon: '🎁' },
  { id: 'media', name: 'צילום ואודיו', icon: '🎧' },
];

const state = { deals: [], category: 'all', query: '', sort: 'new' };
const $ = (id) => document.getElementById(id);

// ----- עזרים -----
function esc(str) {
  return String(str ?? '').replace(/[&<>'`"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '`': '&#96;', '"': '&quot;',
  }[c]));
}

function discountOf(d) {
  return d.discount ?? Math.round((1 - d.price / d.originalPrice) * 100);
}

function money(n) {
  return CURRENCY + Number(n).toFixed(2);
}

function shareUrl(d) {
  const text = `${d.title} - רק ${money(d.price)} במקום ${money(d.originalPrice)}: ${d.link}`;
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ----- תבנית כרטיס דיל -----
function card(d) {
  const disc = discountOf(d);
  return `
  <article class='card'>
    <div class='card-img'>
      <span class='tag'>-${disc}%</span>
      ${d.badge ? `<span class='badge'>${esc(d.badge)}</span>` : ''}
      <img src='${esc(d.image)}' alt='${esc(d.title)}' loading='lazy'>
    </div>
    <div class='card-body'>
      ${d.freeShipping ? `<span class='ship'>🚚 משלוח חינם</span>` : ''}
      <h3 class='card-title'>${esc(d.title)}</h3>
      <p class='card-desc'>${esc(d.description)}</p>
      <div class='prices'>
        <span class='price-new'>${money(d.price)}</span>
        <span class='price-old'>${money(d.originalPrice)}</span>
      </div>
      <div class='card-actions'>
        ${d.coupon ? `<button class='btn-sm copy-btn' data-coupon='${esc(d.coupon)}'>העתק קופון: ${esc(d.coupon)}</button>` : ''}
        <button class='btn-sm share-btn' data-share='${esc(shareUrl(d))}'>שתף בוואטסאפ</button>
        <a class='btn-sm ali-btn btn-primary' href='${esc(d.link)}' target='_blank' rel='noopener noreferrer nofollow'>למעבר לאליאקספרס</a>
      </div>
    </div>
  </article>`;
}

// ----- רינדור -----
function renderHero() {
  const hero = state.deals.find((d) => d.hero) || state.deals[0];
  if (!hero) return;
  $('heroTitle').textContent = hero.title;
  $('heroDesc').textContent = hero.description;
  $('heroDiscount').textContent = `-${discountOf(hero)}%`;
  $('heroImg').src = hero.image;
  $('heroImg').alt = hero.title;
  $('heroBtn').href = hero.link;
}

function renderCategories() {
  $('categories').innerHTML = CATEGORIES.map((c) => `
    <button class='cat ${c.id === state.category ? 'active' : ''}' data-cat='${c.id}'>
      <span class='i'>${c.icon}</span>${esc(c.name)}
    </button>`).join('');
}

function renderSections() {
  const hot = state.deals.filter((d) => d.hot).slice(0, 8);
  const flash = state.deals.filter((d) => d.flash);
  $('hotRow').innerHTML = hot.map(card).join('');
  $('flashRow').innerHTML = flash.map(card).join('');
  $('flashRow').parentElement.style.display = flash.length ? '' : 'none';
}

function filtered() {
  let list = state.deals.slice();

  if (state.category === 'recommended') {
    list = list.filter((d) => d.recommended);
  } else if (state.category !== 'all') {
    list = list.filter((d) => d.category === state.category);
  }

  const q = state.query.trim().toLowerCase();
  if (q) {
    list = list.filter((d) => (d.title + ' ' + d.description).toLowerCase().includes(q));
  }

  const sorters = {
    new: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
    discount: (a, b) => discountOf(b) - discountOf(a),
    price: (a, b) => a.price - b.price,
  };
  return list.sort(sorters[state.sort]);
}

function renderGrid() {
  const list = filtered();
  $('count').textContent = `נמצאו ${list.length} דילים`;
  $('grid').innerHTML = list.length
    ? list.map(card).join('')
    : `<p class='empty'>לא נמצאו דילים. נסו מילת חיפוש אחרת 🙂</p>`;
}

function renderAll() {
  renderHero();
  renderCategories();
  renderSections();
  renderGrid();
}

// ----- אירועים -----
$('categories').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  state.category = btn.dataset.cat;
  renderCategories();
  renderGrid();
  $('grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  state.query = $('searchInput').value;
  renderGrid();
  $('grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('searchInput').addEventListener('input', (e) => {
  state.query = e.target.value;
  renderGrid();
});

$('sortSelect').addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderGrid();
});

document.addEventListener('click', async (e) => {
  const copy = e.target.closest('[data-coupon]');
  if (copy) {
    const code = copy.dataset.coupon;
    try {
      await navigator.clipboard.writeText(code);
      toast(`הקופון ${code} הועתק ✅`);
    } catch {
      toast(`קוד הקופון: ${code}`);
    }
    return;
  }
  const share = e.target.closest('[data-share]');
  if (share) {
    window.open(share.dataset.share, '_blank', 'noopener,noreferrer');
  }
});

// ----- אתחול -----
if (WHATSAPP_URL) {
  $('waBtn').href = WHATSAPP_URL;
  $('footerWa').href = WHATSAPP_URL;
} else {
  $('waBtn').hidden = true;
  $('footerWa').parentElement.hidden = true;
}
$('year').textContent = new Date().getFullYear();

fetch('deals.json', { cache: 'no-cache' })
  .then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  })
  .then((data) => {
    state.deals = data;
    renderAll();
  })
  .catch(() => {
    $('grid').innerHTML = `<p class='empty'>לא הצלחנו לטעון את הדילים. ודאו שהאתר רץ דרך שרת (למשל GitHub Pages או Netlify) ושהקובץ deals.json נמצא באותה תיקייה.</p>`;
  });
