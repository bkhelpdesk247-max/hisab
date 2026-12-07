import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, getDoc, onSnapshot } from 'firebase/firestore';
import { firebaseConfig } from './firebase-config.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
let now = new Date();
const todayS = () => { now = new Date(); return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()); };
const inr = (n, d = 0) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const inr2 = n => inr(n, Number.isInteger(n) ? 0 : 2);
const cmp = n => n >= 1e7 ? '₹' + (n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? '₹' + (n / 1e5).toFixed(1) + 'L' : n >= 1e3 ? '₹' + Math.round(n / 1e3) + 'k' : '₹' + Math.round(n);

const CATS = {
  expense: ['Food & Dining', 'Groceries', 'Fuel & Transport', 'Shopping', 'Bills & Utilities', 'Phone & Internet', 'Rent', 'EMI & Loans', 'Insurance', 'Health', 'Education', 'Entertainment', 'Travel', 'Business Expense', 'Taxes & Fees', 'Personal Care', 'Gifts & Donations', 'Household', 'Other'],
  income: ['Salary', 'Business Income', 'Interest & Dividends', 'Rent Received', 'Refund', 'Other Income']
};
const KW = [
  [/swiggy|zomato|restaurant|cafe|dhaba|pizza|burger|biryani|domino|mcdonald|kfc|bakery|sweets|mithai|chai|samosa|nashta|khana|lunch|dinner|breakfast|food|खाना|नाश्ता|चाय|समोसा|मिठाई|होटल में खाना|रेस्टोरेंट/, 'Food & Dining'],
  [/grocer|kirana|bigbasket|blinkit|zepto|dmart|d-mart|reliance fresh|vegetable|sabji|sabzi|subzi|doodh|milk|dairy|ration|anda|eggs|dal|chawal|fruit|phal|किराना|सब्जी|सब्ज़ी|दूध|राशन|अंडे|दाल|चावल|फल/, 'Groceries'],
  [/petrol|diesel|fuel|indian oil|iocl|hpcl|bharat petroleum|bpcl|uber|ola|rapido|metro|bus|auto|toll|fastag|parking|cng|पेट्रोल|डीजल|डीज़ल|ऑटो|बस|टोल|पार्किंग/, 'Fuel & Transport'],
  [/amazon|flipkart|myntra|meesho|ajio|nykaa|shopping|mall|cloth|kapde|kapda|joote|chappal|कपड़े|कपड़ा|जूते|चप्पल|शॉपिंग/, 'Shopping'],
  [/electric|bijli|bses|tata power|mseb|water bill|paani ka bill|gas cylinder|lpg|indane|piped gas|maintenance|बिजली|पानी का बिल|गैस|सिलेंडर/, 'Bills & Utilities'],
  [/jio|airtel|vodafone|\bvi\b|bsnl|broadband|wifi|recharge|internet|dth|tata play|mobile bill|रिचार्ज|मोबाइल|इंटरनेट|वाईफाई/, 'Phone & Internet'],
  [/\brent\b|landlord|kiraya|kiraaya|bhada|किराया|भाड़ा|भाडा/, 'Rent'],
  [/emi|loan|kist|credit card bill|किस्त|लोन/, 'EMI & Loans'],
  [/insurance|\blic\b|premium|policy|bima|बीमा|पॉलिसी/, 'Insurance'],
  [/medic|pharma|chemist|hospital|doctor|clinic|apollo|lab test|dental|dawai|dawa|davai|dava|दवाई|दवा|डॉक्टर|डाक्टर|अस्पताल|जांच/, 'Health'],
  [/school|college|tuition|fees|fee\b|course|books|kitab|coaching|स्कूल|कॉलेज|फीस|ट्यूशन|किताब|कोचिंग/, 'Education'],
  [/netflix|prime video|hotstar|spotify|movie|picture|pvr|inox|youtube|फिल्म|मूवी/, 'Entertainment'],
  [/irctc|train|flight|indigo|air india|makemytrip|hotel|oyo|goibibo|ticket|ट्रेन|टिकट|होटल|फ्लाइट/, 'Travel'],
  [/gst|income tax|\btds\b|challan|stamp|court|fine|bank charge|टैक्स|चालान|जीएसटी/, 'Taxes & Fees'],
  [/salon|parlour|parlor|barber|nai\b|hair ?cut|spa|gym|नाई|पार्लर|जिम/, 'Personal Care'],
  [/donation|daan|temple|gurudwara|church|mandir|gift|shagun|दान|मंदिर|गुरुद्वारा|शगुन|गिफ्ट/, 'Gifts & Donations'],
  [/wheat|gehu|gehun|raw material|labour|mazdoor|majdoor|mazduri|mill|chakki|machine|repair|transport charge|freight|packing|bardana|bori|godown|गेहूं|गेहूँ|मजदूर|मजदूरी|चक्की|बोरी|बारदाना|मशीन|मरम्मत|भाड़ा गाड़ी/, 'Business Expense'],
  [/furniture|utensil|bartan|appliance|plumber|electrician|mistri|carpenter|cleaning|maid|kaamwali|bai\b|बर्तन|मिस्त्री|प्लंबर|कामवाली|सफाई/, 'Household']
];
const KWI = [[/salary|payroll|wages|tankhwah|tankha|सैलरी|तनख्वाह|वेतन/, 'Salary'], [/interest|dividend|\bfd\b|byaj|ब्याज/, 'Interest & Dividends'], [/rent|kiraya|किराया/, 'Rent Received'], [/refund|cashback|reversal|वापस/, 'Refund'], [/sale|sales|bikri|atta|aata|choker|chokar|customer|business|invoice|order|आटा|चोकर|बिक्री|ग्राहक/, 'Business Income']];
const keyOf = d => String(d || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2).slice(0, 2).join(' ');
const FM = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };

let txns = [], rules = {}, cards = [], custom = { expense: [], income: [] }, col = null, rcol = null, bookRef = null, unsub = [];
let cur = { y: now.getFullYear(), m: now.getMonth() };
const allCats = type => [...new Set([...CATS[type], ...(custom[type] || []), ...txns.filter(t => t.type === type).map(t => t.cat)])];
const findCat = (name, type) => { const n = String(name || '').trim().toLowerCase(); return n ? allCats(type).find(c => c.toLowerCase() === n) || '' : ''; };
function addCustom(type, name) {
  name = String(name).trim().replace(/\s+/g, ' ').slice(0, 40); if (!name || findCat(name, type)) return findCat(name, type) || name;
  custom = { ...custom, [type]: [...(custom[type] || []), name] }; if (bookRef) setDoc(bookRef, { cats: custom }, { merge: true }).catch(() => {}); refreshCatFilter(); return name;
}
function guess(desc, type) {
  const k = keyOf(desc); if (k && rules[type + ':' + k]) return rules[type + ':' + k];
  const d = ' ' + String(desc || '').toLowerCase() + ' ';
  for (const c of custom[type] || []) if (c.length > 2 && d.includes(c.toLowerCase())) return c;
  for (const [r, c] of (type === 'income' ? KWI : KW)) if (r.test(d)) return c;
  return type === 'income' ? 'Other Income' : 'Other';
}
function refreshCatFilter() { const f = $('#fcat'), v = f.value; f.innerHTML = '<option value="">All categories</option>' + [...new Set([...allCats('expense'), ...allCats('income')])].map(c => `<option>${esc(c)}</option>`).join(''); f.value = v; }
const st = t => { $('#st').textContent = t || ''; };
function toast(msg, undo, editFn) { const b = $('#toastBox'); b.innerHTML = '<div class="toast"><span></span>' + (editFn ? '<button type="button" data-k="e">Edit</button>' : '') + (undo ? '<button type="button" data-k="u">Undo</button>' : '') + '</div>'; b.querySelector('span').textContent = msg; if (undo) b.querySelector('[data-k=u]').onclick = () => { b.innerHTML = ''; undo(); }; if (editFn) b.querySelector('[data-k=e]').onclick = () => { b.innerHTML = ''; editFn(); }; clearTimeout(toast.t); toast.t = setTimeout(() => b.innerHTML = '', 7000); }
const ymS = () => cur.y + '-' + pad(cur.m + 1);
const inPer = (t, p) => p === 'a' || (p === 'y' ? t.date.startsWith(cur.y + '-') : t.date.startsWith(ymS()));
const tot = (arr, type) => arr.reduce((s, t) => s + (t.type === type ? t.amount : 0), 0);
const cardName = id => { const c = cards.find(c => c.id === id); return c ? c.name + (c.last4 ? ' ••' + c.last4 : '') : 'Card'; };
const payLabel = t => t.card ? cardName(t.card) : t.mode;
const row = t => `<button type="button" class="tx ${t.type}" data-id="${esc(t.id)}"><span class="ic">${t.type === 'cardpay' ? '⇄' : esc((t.cat || '?').slice(0, 1))}</span><span class="tm"><b>${esc(t.desc || t.cat)}</b><small>${t.type === 'cardpay' ? 'Card bill paid · from ' + esc(t.mode) : esc(t.cat) + ' · ' + esc(payLabel(t))}${t.rec ? ' · repeats ' + esc(t.rec) : ''}${t.receipt ? ' · receipt' : ''}</small></span><span class="amt ${t.type}">${t.type === 'income' ? '+' : t.type === 'cardpay' ? '' : '−'}${inr2(t.amount)}</span></button>`;
const dlabel = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: y === now.getFullYear() ? undefined : 'numeric' }); };

/* ---------- receipt images (stored as compressed JPEG in Firestore) ---------- */
const imgCache = new Map();
async function receiptURL(id) {
  if (imgCache.has(id)) return imgCache.get(id);
  const p = getDoc(doc(rcol, id)).then(s => (s.exists() && s.data().data) || '').catch(() => '');
  imgCache.set(id, p); return p;
}
function fillImgs(root) { for (const im of root.querySelectorAll('img[data-rid]:not([src])')) receiptURL(im.dataset.rid).then(u => { if (u && u.startsWith('data:image/')) im.src = u; }); }

function catBars(list, el, n) {
  const by = {}; for (const t of list) if (t.type === 'expense') by[t.cat] = (by[t.cat] || 0) + t.amount;
  const e = Object.entries(by).sort((a, b) => b[1] - a[1]); const max = e[0]?.[1] || 1, sum = e.reduce((s, x) => s + x[1], 0);
  el.innerHTML = e.length ? e.slice(0, n).map(([c, v]) => `<div class="br"><span>${esc(c)}</span><span class="t"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span>${inr(v)} <small>${Math.round(v / sum * 100)}%</small></span></div>`).join('') : '<div class="empty">No expenses this month yet. Tap <b>Add expense</b> or <b>Scan receipt</b> to start.</div>';
}

function renderMonth() {
  const L = txns.filter(t => inPer(t, 'm')); const i = tot(L, 'income'), x = tot(L, 'expense'), net = i - x; const today = todayS();
  $('#hlab').textContent = net >= 0 ? 'Saved in ' + MN[cur.m] + ' ' + cur.y : 'Overspent in ' + MN[cur.m] + ' ' + cur.y;
  $('#hnet').textContent = (net < 0 ? '−' : '') + inr(Math.abs(net)); $('#hin').textContent = inr(i); $('#hex').textContent = inr(x);
  const pm = cur.m ? cur.y + '-' + pad(cur.m) : (cur.y - 1) + '-12'; const px = txns.reduce((s, t) => s + (t.type === 'expense' && t.date.startsWith(pm) ? t.amount : 0), 0);
  $('#hcmp').textContent = px && x ? `Spending ${x >= px ? 'up' : 'down'} ${Math.abs(Math.round((x - px) / px * 100))}% vs last month (${inr(px)})` : '';
  catBars(L, $('#mcat'), 8);
  const R = [...L].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts).slice(0, 8);
  $('#mrec').innerHTML = R.length ? R.map(row).join('') + (L.length > 8 ? '<p><a href="#txns">See all ' + L.length + ' transactions</a></p>' : '') : '<div class="empty">Nothing recorded for this month.</div>';
  const modes = {}; for (const t of L) if (t.type === 'expense') modes[t.mode] = (modes[t.mode] || 0) + t.amount;
  const days = new Date(cur.y, cur.m + 1, 0).getDate(), el = ymS() === today.slice(0, 7) ? now.getDate() : days;
  const rec = L.filter(t => t.type === 'expense' && t.rec).reduce((s, t) => s + t.amount, 0); const big = L.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const kv = [['Transactions', L.length], ['Average spend per day', inr(x / el)], ['Recurring bills paid', inr(rec)], ['Biggest expense', big ? inr(big.amount) + ' · ' + (big.desc || big.cat) : '—'], ['Savings rate', i ? Math.round(net / i * 100) + '%' : '—'], ...Object.entries(modes).sort((a, b) => b[1] - a[1]).map(([m, v]) => ['Paid by ' + m, inr(v)]), ['Card bills paid', inr(L.filter(t => t.type === 'cardpay').reduce((a, t) => a + t.amount, 0))], ['Receipts attached', L.filter(t => t.receipt).length]];
  $('#mglance').innerHTML = kv.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
}

function renderTxns() {
  const q = $('#q').value.trim().toLowerCase(), p = $('#fper').value, ty = $('#ftype').value, c = $('#fcat').value;
  const L = txns.filter(t => inPer(t, p) && (!ty || t.type === ty) && (!c || t.cat === c) && (!q || (t.desc + ' ' + t.note + ' ' + t.cat + ' ' + t.mode + ' ' + (t.card ? cardName(t.card) : '')).toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  $('#tsum').innerHTML = `<span>${L.length} entries</span><span>In <b>${inr(tot(L, 'income'))}</b></span><span>Out <b>${inr(tot(L, 'expense'))}</b></span>`;
  let h = '', d = ''; for (const t of L.slice(0, 400)) { if (t.date !== d) { d = t.date; const ds = L.filter(x => x.date === d && x.type === 'expense').reduce((s, x) => s + x.amount, 0); h += `<div class="day"><span>${esc(dlabel(d))}</span><span>${ds ? '−' + inr(ds) : ''}</span></div>`; } h += row(t); }
  $('#tlist').innerHTML = h || '<div class="empty">No transactions match.</div>';
  if (L.length > 400) $('#tlist').insertAdjacentHTML('beforeend', '<p class="mute">Showing the latest 400. Narrow the search to see older ones.</p>');
  $('#aicat').hidden = true;
}

function renderRec() {
  const from = new Date(now.getFullYear(), now.getMonth() - 11, 1); const fromS = from.getFullYear() + '-' + pad(from.getMonth() + 1);
  const g = {}; for (const t of txns) { if (t.type !== 'expense' || t.date.slice(0, 7) < fromS) continue; const k = keyOf(t.desc) || ('#' + t.cat); (g[k] = g[k] || []).push(t); }
  const rows = [];
  for (const [k, L] of Object.entries(g)) {
    L.sort((a, b) => a.date.localeCompare(b.date)); const months = new Set(L.map(t => t.date.slice(0, 7))).size; const flag = [...L].reverse().find(t => t.rec);
    if (!flag && (months < 3 || k.startsWith('#'))) continue;
    const last = L[L.length - 1], avg = L.reduce((s, t) => s + t.amount, 0) / L.length; const fr = flag?.rec || (months >= 6 || months >= L.length * .8 ? 'monthly' : 'irregular');
    const perM = fr === 'irregular' ? L.reduce((s, t) => s + t.amount, 0) / 12 : avg * FM[fr]; let next = '';
    if (FM[fr]) { const [y, m, d] = last.date.split('-').map(Number); const add = { weekly: [0, 7], monthly: [1, 0], quarterly: [3, 0], yearly: [12, 0] }[fr]; next = new Date(y, m - 1 + add[0], d + add[1]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    rows.push({ name: last.desc || last.cat, cat: last.cat, fr, flag: !!flag, n: L.length, months, avg, last: last.amount, lastD: last.date, perM, year: perM * 12, next });
  }
  rows.sort((a, b) => b.year - a.year); const m = rows.reduce((s, r) => s + r.perM, 0);
  $('#rsum').innerHTML = rows.length ? `<span>${rows.length} repeating items</span><span>About <b>${inr(m)}</b> a month</span><span>About <b>${inr(m * 12)}</b> a year</span>` : '';
  $('#rtab').className = rows.length ? 'stack' : '';
  $('#rtab').innerHTML = rows.length ? '<thead><tr><th>Payee</th><th>How often</th><th class="n">Usual amount</th><th class="n">Last paid</th><th>Next due</th><th class="n">Per year</th></tr></thead><tbody>' + rows.map(r => `<tr><td><b>${esc(r.name)}</b><br><small>${esc(r.cat)} · ${r.n} payments in ${r.months} months</small></td><td><span class="tag ${r.flag ? 'y' : ''}">${esc(r.fr)}</span>${r.flag ? '' : ' <small>detected</small>'}</td><td class="n">${inr(r.avg)}</td><td class="n">${inr2(r.last)}<br><small>${esc(dlabel(r.lastD))}</small></td><td>${esc(r.next || '—')}</td><td class="n"><b>${inr(r.year)}</b></td></tr>`).join('') + '</tbody>' : '<tbody><tr><td><div class="empty">No repeating expenses yet. Set <b>Repeats</b> on a bill (rent, EMI, recharge) or keep recording — anything paid in 3+ months shows up here automatically.</div></td></tr></tbody>';
}

let yData = { inc: [], exp: [] };
function renderYear() {
  const y = cur.y, L = txns.filter(t => t.date.startsWith(y + '-')); const inc = Array(12).fill(0), exp = Array(12).fill(0);
  for (const t of L) (t.type === 'income' ? inc : exp)[+t.date.slice(5, 7) - 1] += t.amount; yData = { inc, exp };
  const i = tot(L, 'income'), x = tot(L, 'expense'), mc = y === now.getFullYear() ? now.getMonth() + 1 : 12;
  $('#ytitle').textContent = y + ' — the year so far';
  $('#ylead').innerHTML = [['Income', inr(i)], ['Expenses', inr(x)], ['Saved', (i - x < 0 ? '−' : '') + inr(Math.abs(i - x))], ['Avg monthly spend', inr(x / mc)]].map(([k, v]) => `<div><small>${k}</small><span class="num">${v}</span></div>`).join('');
  const by = {}; for (const t of L) if (t.type === 'expense') by[t.cat] = (by[t.cat] || 0) + t.amount; const e = Object.entries(by).sort((a, b) => b[1] - a[1]);
  $('#ycat').innerHTML = e.length ? '<thead><tr><th>Category</th><th class="n">Total</th><th class="n">Share</th><th class="n">Per month</th></tr></thead><tbody>' + e.map(([c, v]) => `<tr><td>${esc(c)}</td><td class="n"><b>${inr(v)}</b></td><td class="n">${Math.round(v / x * 100)}%</td><td class="n">${inr(v / mc)}</td></tr>`).join('') + '</tbody>' : '<tbody><tr><td><div class="empty">No expenses recorded in ' + y + '.</div></td></tr></tbody>';
  drawYear();
}
const ych = $('#ych');
function drawYear() {
  const W = ych.clientWidth, H = ych.clientHeight; if (!W || !H) return; const { inc, exp } = yData; if (!inc.length) return;
  const max = Math.max(1, ...inc, ...exp); const sm = W < 520, pl = sm ? 6 : 56, pb = 26, pt = 10, cw = (W - pl - 6) / 12, bw = Math.max(3, Math.min(22, cw * .34)); const sy = v => pt + (H - pt - pb) * (1 - v / max); let s = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4, y = sy(v); s += `<line x1="${pl}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/>`; if (!sm) s += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${cmp(v)}</text>`; }
  for (let m = 0; m < 12; m++) { const cx = pl + m * cw + cw / 2; if (inc[m]) s += `<rect x="${cx - bw - 1}" y="${sy(inc[m])}" width="${bw}" height="${H - pb - sy(inc[m])}" rx="3" fill="var(--acc)"><title>${MN[m]} income ${inr(inc[m])}</title></rect>`; if (exp[m]) s += `<rect x="${cx + 1}" y="${sy(exp[m])}" width="${bw}" height="${H - pb - sy(exp[m])}" rx="3" fill="var(--ink)"><title>${MN[m]} expenses ${inr(exp[m])}</title></rect>`; s += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--mute)">${sm ? MN[m][0] : MN[m]}</text>`; }
  ych.innerHTML = s;
}
const ro = new ResizeObserver(drawYear); ro.observe(ych);

function renderReceipts() {
  const p = $('#rper').value; const L = txns.filter(t => t.receipt && inPer(t, p)).sort((a, b) => b.date.localeCompare(a.date));
  $('#rgrid').innerHTML = L.length ? L.map(t => `<button type="button" class="rc tx-open" data-id="${esc(t.id)}"><span class="im"><img data-rid="${esc(t.receipt.id)}" alt=""></span><div class="c"><b>${inr2(t.amount)}</b><span>${esc(t.desc || t.cat)}</span><small>${esc(dlabel(t.date))} · ${esc(t.cat)}</small></div></button>`).join('') : '<div class="empty">No receipts for this period. Attach a photo when adding a transaction, or use <b>Scan receipt</b>.</div>';
  fillImgs($('#rgrid'));
}

const VIEWS = ['month', 'txns', 'recurring', 'cards', 'year', 'receipts'];
function view() { const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'month'; for (const n of VIEWS) $('#v-' + n).hidden = n !== v; $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + v)); return v; }
function render() { $('#ml').textContent = MN[cur.m] + ' ' + cur.y; const v = view(); ({ month: renderMonth, txns: renderTxns, recurring: renderRec, cards: renderCards, year: renderYear, receipts: renderReceipts })[v](); }
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
$('#pm').onclick = () => { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } render(); };
$('#nm').onclick = () => { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } render(); };
['#q', '#fper', '#ftype', '#fcat'].forEach(s => $(s).addEventListener('input', renderTxns)); $('#rper').onchange = renderReceipts;
refreshCatFilter();

/* ---------- form ---------- */
let edit = null, ftype = 'expense', pend = null, dropR = false;
$('#ffile').accept = 'image/*';
function fillCats(sel) { $('#fcatin').value = sel || ''; $('#fsug').hidden = true; }
function setType(t, keep) { ftype = t; $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); fillCats(keep); hint(); }
function hint() { const d = $('#fdesc').value; $('#fhint').textContent = !$('#fcatin').value.trim() && d.trim() ? 'Will file under: ' + guess(d, ftype) : ''; }
function rPrev() {
  const r = $('#rprev'); const has = pend || (edit?.receipt && !dropR); $('#frm-r').hidden = !has; $('#fscan').hidden = !pend;
  if (pend) { r.innerHTML = ''; const im = new Image(); im.alt = 'Receipt preview'; im.src = pend; r.append(im); }
  else if (has) { r.innerHTML = `<img data-rid="${esc(edit.receipt.id)}" alt="Receipt">`; fillImgs(r); }
  else r.textContent = 'No receipt attached';
}
function openForm(id, type, pick, pre) {
  const ex = id ? txns.find(t => t.id === id) : null; if (ex?.type === 'cardpay') { openPay(null, ex); return; }
  edit = ex; const v = edit || pre || {}; fillModes(); pend = null; dropR = false; const today = todayS();
  $('#ftitle').textContent = edit ? 'Edit transaction' : 'Add transaction'; $('#famt').value = v.amount || ''; $('#fdate').value = v.date || (ymS() === today.slice(0, 7) ? today : ymS() + '-01');
  $('#fdesc').value = v.desc || ''; $('#fnote').value = v.note || ''; $('#fmode').value = v.card && cards.some(c => c.id === v.card) ? 'card:' + v.card : (v.mode || (v.amount ? 'UPI' : lastModeVal())); cardHint(); $('#frec').value = v.rec || ''; setType(v.type || type || 'expense', v.cat);
  $('#fdel').hidden = !edit; $('#fdel').textContent = 'Delete'; $('#ferr').textContent = ''; $('#ffile').value = ''; rPrev();
  if ($('#ov').hidden) history.pushState({ sheet: 1 }, '', location.href);
  $('#ov').hidden = false; document.body.style.overflow = 'hidden';
  if (pick) $('#ffile').click(); else if (!NATIVE && !v.amount) setTimeout(() => $('#famt').focus(), 50);
}
const lastTx = () => [...txns].filter(t => t.type !== 'cardpay').sort((a, b) => b.ts - a.ts)[0];
const lastMode = () => lastTx()?.mode || 'UPI';
const lastModeVal = () => { const t = lastTx(); return t?.card && cards.some(c => c.id === t.card) ? 'card:' + t.card : (t?.mode || 'UPI'); };
const modeOf = v => String(v).startsWith('card:') ? 'Card' : v;
const cardOf = v => String(v).startsWith('card:') ? v.slice(5) : '';
function fillModes() { const sel = $('#fmode'), v = sel.value; sel.innerHTML = ['UPI', 'Cash'].map(m => `<option>${m}</option>`).join('') + cards.map(c => `<option value="card:${esc(c.id)}">${esc(c.name)}${c.last4 ? ' ••' + esc(c.last4) : ''}</option>`).join('') + `<option value="Card">${cards.length ? 'Other card' : 'Card'}</option><option>Bank transfer</option><option>Cheque</option>`; if (v) sel.value = v; }

function closeForm(fromPop) { if ($('#ov').hidden) return; $('#ov').hidden = true; document.body.style.overflow = ''; if (!fromPop && history.state?.sheet) history.back(); }
addEventListener('popstate', () => closeForm(true));
document.addEventListener('click', e => { const t = e.target.closest('.tx,.tx-open'); if (t) openForm(t.dataset.id); const a = e.target.closest('[data-add]'); if (a) openForm(null, a.dataset.add); });
$('#fab').onclick = () => openForm(null, 'expense'); $('#scanTop').onclick = () => openForm(null, 'expense', true);
$$('.seg button').forEach(b => b.onclick = () => setType(b.dataset.t)); $('#fdesc').oninput = hint;
$('#fcancel').onclick = () => closeForm(); $('#ov').addEventListener('click', e => { if (e.target.id === 'ov') closeForm(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeForm(); });

// Shrink a photo to a JPEG data URL that fits comfortably in one Firestore document (< ~700 KB).
async function shrink(f) {
  const u = URL.createObjectURL(f), im = new Image();
  try { await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  let side = 1400, q = .78, out = '';
  for (let i = 0; i < 6; i++) {
    const s = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', q); if (out.length < 700000) return out; side *= .8; q = Math.max(.5, q - .08);
  }
  return out.length < 950000 ? out : '';
}
$('#ffile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; $('#ferr').textContent = 'Preparing photo…';
  try { pend = await shrink(f); if (!pend) throw 0; } catch { pend = null; $('#ferr').textContent = 'Could not open that photo. Try another one.'; return; }
  dropR = false; $('#ferr').textContent = ''; rPrev(); if (!$('#famt').value) scan();
};
$('#frm-r').onclick = () => { pend = null; dropR = true; $('#ffile').value = ''; rPrev(); };

/* ---------- on-device receipt reading (Tesseract OCR, free) ---------- */
let ocrWorker = null;
function loadScript(src) { return new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = j; document.head.append(s); }); }
async function getWorker() {
  if (ocrWorker) return ocrWorker;
  if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js');
  ocrWorker = await window.Tesseract.createWorker('eng'); return ocrWorker;
}
const num = s => parseFloat(String(s).replace(/,/g, ''));
function parseReceipt(text) {
  const lines = text.split(/\n/).map(l => l.trim()).filter(Boolean); const out = {};
  const amtRe = /(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+\.\d{2}|\d{2,7})/g;
  const keyRe = /(grand\s*total|net\s*(amount|payable|total)|total\s*(amount|payable|due)|amount\s*(payable|paid|due)|bill\s*amount|to\s*pay|\btotal\b|\bamount\b|\bamt\b|\bnet\b)/i;
  let best = 0;
  for (const l of lines) if (keyRe.test(l) && !/sub\s*total|total\s*(qty|items?)|saving/i.test(l)) for (const m of l.match(amtRe) || []) { const v = num(m); if (v > best && v < 1e7) best = v; }
  if (!best) for (const l of lines) for (const m of l.match(/\d{1,3}(?:,\d{2,3})*\.\d{2}/g) || []) { const v = num(m); if (v > best && v < 1e7) best = v; }
  if (best) out.amount = Math.round(best * 100) / 100;
  const t = text.replace(/\s+/g, ' ');
  let m = t.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (m) { let [, d, mo, y] = m.map(Number); if (y < 100) y += 2000; if (mo > 12 && d <= 12) [d, mo] = [mo, d]; if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y > 2000 && y < 2100) out.date = y + '-' + pad(mo) + '-' + pad(d); }
  else if ((m = t.match(/\b(\d{1,2})[\s\-]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-,]*(\d{2,4})\b/i))) { let y = +m[3]; if (y < 100) y += 2000; out.date = y + '-' + pad(MN.findIndex(x => x.toLowerCase() === m[2].toLowerCase()) + 1) + '-' + pad(+m[1]); }
  const name = lines.find(l => /[a-z]{3,}/i.test(l) && !/tax\s*invoice|invoice|receipt|bill\s*no|gstin|gst|phone|ph[:.]|mob|date|cash\s*memo|welcome|^\W*$/i.test(l));
  if (name) out.merchant = name.replace(/[^\w &.'-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  out.cat = guess(text, 'expense');
  return out;
}
async function scan() {
  if (!pend) return; const b = $('#fscan'); b.disabled = true; $('#ferr').textContent = 'Reading the receipt… (first time takes ~20 seconds)';
  try {
    const w = await getWorker(); const { data } = await w.recognize(pend); const r = parseReceipt(data.text || '');
    let got = 0;
    if (r.amount) { $('#famt').value = r.amount; got++; }
    if (r.date) { $('#fdate').value = r.date; got++; }
    if (r.merchant && !$('#fdesc').value) { $('#fdesc').value = r.merchant; got++; }
    if (r.cat && r.cat !== 'Other' && ftype === 'expense' && !$('#fcatin').value) $('#fcatin').value = r.cat;
    hint(); $('#ferr').textContent = got ? 'Filled from the receipt — please check the amount before saving.' : 'Could not read this receipt clearly. Fill it in by hand.';
  } catch { $('#ferr').textContent = 'Receipt reading needs internet the first time. Fill it in by hand or try again.'; }
  b.disabled = false;
}
$('#fscan').onclick = scan;

$('#frm').onsubmit = async e => {
  e.preventDefault(); const amount = +$('#famt').value; if (!(amount > 0)) { $('#ferr').textContent = 'Enter an amount above zero.'; return; }
  if (!col) { $('#ferr').textContent = 'Not signed in.'; return; }
  const desc = $('#fdesc').value.trim(), typed = $('#fcatin').value.trim(), chosen = typed ? (findCat(typed, ftype) || addCustom(ftype, typed)) : '', cat = chosen || guess(desc, ftype); const sv = $('#fsave'); sv.disabled = true;
  try {
    let receipt = dropR ? null : (edit?.receipt || null);
    if (pend) { const rref = doc(rcol); const w = setDoc(rref, { data: pend, ts: Date.now() }); imgCache.set(rref.id, Promise.resolve(pend)); receipt = { id: rref.id, ct: 'image/jpeg' }; w.catch(() => toast('Receipt photo could not be saved.')); }
    if (edit?.receipt && (dropR || pend)) deleteDoc(doc(rcol, edit.receipt.id)).catch(() => {});
    const data = { type: ftype, amount: Math.round(amount * 100) / 100, date: $('#fdate').value || todayS(), desc, cat, mode: modeOf($('#fmode').value), card: cardOf($('#fmode').value), note: $('#fnote').value.trim(), rec: $('#frec').value, receipt, ts: edit?.ts || Date.now() };
    const ref = edit ? doc(col, edit.id) : doc(col);
    // Firestore applies writes locally at once and syncs when online, so don't wait for the server.
    setDoc(ref, data).catch(err => toast(err?.code === 'resource-exhausted' ? 'Free storage limit reached.' : 'Saving failed — check your connection.'));
    const k = keyOf(desc); if (chosen && k && rules[ftype + ':' + k] !== chosen) { rules = { ...rules, [ftype + ':' + k]: chosen }; setDoc(bookRef, { rules }, { merge: true }).catch(() => {}); }
    const wasEdit = !!edit; closeForm(); toast(wasEdit ? 'Updated' : 'Saved ' + inr2(data.amount) + ' · ' + cat);
  } catch (err) { $('#ferr').textContent = err?.message || 'Could not save. Try again.'; }
  sv.disabled = false;
};
$('#fdel').onclick = async () => {
  const b = $('#fdel'); if (b.textContent === 'Delete') { b.textContent = 'Tap again to delete'; return; }
  const t = edit; closeForm(); const { id, ...d } = t;
  deleteDoc(doc(col, id)).catch(() => toast('Could not delete. Try again.'));
  toast('Deleted ' + inr2(t.amount), () => setDoc(doc(col, id), d));
};

/* ---------- category box: type, see matching suggestions, or create new ---------- */
let sugIdx = -1;
function showSug() {
  const inp = $('#fcatin'), box = $('#fsug'), q = inp.value.trim().toLowerCase(); const list = allCats(ftype);
  const starts = list.filter(c => c.toLowerCase().startsWith(q)), has = list.filter(c => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q));
  const items = [...starts, ...has].slice(0, 12).map(c => ({ c, add: false }));
  if (q && !findCat(q, ftype)) items.push({ c: inp.value.trim(), add: true });
  sugIdx = q && items.length ? 0 : -1;
  box.innerHTML = items.map((it, i) => `<button type="button" role="option" class="${it.add ? 'add' : ''}${i === sugIdx ? ' on' : ''}" data-c="${esc(it.c)}">${it.add ? '+ New category: ' : ''}${esc(it.c)}</button>`).join('');
  box.hidden = !items.length;
}
function pickSug(c) { $('#fcatin').value = c; $('#fsug').hidden = true; hint(); }
$('#fcatin').addEventListener('focus', showSug);
$('#fcatin').addEventListener('input', () => { showSug(); hint(); });
$('#fcatin').addEventListener('blur', () => setTimeout(() => { $('#fsug').hidden = true; }, 180));
$('#fsug').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); pickSug(b.dataset.c); } });
$('#fcatin').addEventListener('keydown', e => {
  const bs = $$('#fsug button'); if ($('#fsug').hidden || !bs.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('on', i === sugIdx)); bs[sugIdx].scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); pickSug(bs[sugIdx].dataset.c); }
  else if (e.key === 'Escape') { e.stopPropagation(); $('#fsug').hidden = true; }
});

/* ---------- quick entry: speak or type "petrol 500 cash", "kal sabji 120", "salary 25000 mili" ---------- */
const DEV = '०१२३४५६७८९';
const W = list => new RegExp('(?:^|\\s)(?:' + list + ')(?=$|\\s|[,.!?])', 'gi');
const R_INCOME = W('mila|mili|mile|milaa|aaya|aya|aayi|aai|aaye|received|receive|got|income|salary|tankhwah|sale|bikri|becha|bechi|beche|jama|credit|credited|byaj|interest|refund|मिला|मिली|मिले|आया|आई|आए|सैलरी|तनख्वाह|बिक्री|बेचा|बेची|जमा|ब्याज');
const R_MODES = [[W('cash|nakad|nagad|naqad|kesh|नकद|नगद|कैश'), 'Cash'], [W('upi|gpay|g pay|google pay|phonepe|phone pe|paytm|bhim|online|यूपीआई|फोनपे|फ़ोनपे|पेटीएम|गूगल पे|ऑनलाइन'), 'UPI'], [W('card|credit card|debit card|कार्ड'), 'Card'], [W('bank|neft|rtgs|imps|transfer|bank transfer|बैंक|ट्रांसफर'), 'Bank transfer'], [W('cheque|check|chek|चेक'), 'Cheque']];
const R_FILL = W('ka|ki|ke|ko|me|mein|main|se|par|pe|diya|diye|di|de|diye hai|liya|liye|li|kiya|kiye|kharcha|kharch|kharche|paid|pay|payment|spent|spend|for|the|of|on|to|in|by|rs|rs\\.|inr|rupaye|rupaiye|rupay|rupees|rupee|rupya|rupiya|ruppe|ne|maine|hamne|hai|hain|tha|the|thi|hua|hue|gaya|gaye|gayi|wala|wali|kharid|kharida|kharidi|ka bill|का|की|के|को|में|से|पर|पे|दिया|दिए|दी|लिया|लिए|ली|किया|किए|खर्च|खर्चा|खर्चे|रुपये|रुपए|रुपया|रुपैया|ने|मैंने|हमने|है|हैं|था|थे|थी|हुआ|हुए|गया|गए|गई|वाला|वाली|खरीदा|खरीदी');
function parseQuick(raw) {
  let s = ' ' + String(raw || '').replace(/[०-९]/g, d => DEV.indexOf(d)).replace(/₹/g, ' rs ').replace(/(\d),(\d)/g, '$1$2') + ' ';
  const out = { type: 'expense', amount: 0, date: todayS(), mode: '', cat: '', catNew: false };
  // explicit category: "#travel" or "... category ghar ka saman"
  let catTxt = ''; let m = s.match(/(?:category|catagory|categary|कैटेगरी|श्रेणी)\s*[:\-]?\s*(.+)$/i);
  if (m) { catTxt = m[1].trim(); s = s.slice(0, m.index) + ' '; }
  else if ((m = s.match(/#([^\s#,]+(?:[ _][^\s#,\d]+)?)/))) { catTxt = m[1].replace(/_/g, ' '); s = s.replace(m[0], ' '); }
  // date words
  const off = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const dw = [[W('aaj|today|आज'), 0], [W('kal|yesterday|कल'), 1], [W('parso|parson|parsoon|day before yesterday|परसों|परसो'), 2]];
  for (const [r, n] of dw) if (r.test(s)) { out.date = off(n); s = s.replace(r, ' '); break; }
  // "5 December", "5th dec 2026", "December 5", "5 दिसंबर"
  const MON = 'jan|january|janvari|जनवरी|feb|february|farvari|फरवरी|mar|march|मार्च|apr|april|अप्रैल|may|mai|मई|jun|june|जून|jul|july|जुलाई|aug|august|agast|अगस्त|sep|sept|september|सितंबर|सितम्बर|oct|october|अक्टूबर|nov|november|नवंबर|नवम्बर|dec|december|दिसंबर|दिसम्बर';
  const monIdx = w => { w = w.toLowerCase(); const g = [['jan', 'जन'], ['feb', 'far', 'फर'], ['mar', 'मा'], ['apr', 'अप'], ['may', 'mai', 'मई'], ['jun', 'जून'], ['jul', 'जुल'], ['aug', 'aga', 'अग'], ['sep', 'सित'], ['oct', 'अक'], ['nov', 'नव'], ['dec', 'दिस']]; return g.findIndex(a => a.some(p => w.startsWith(p))); };
  let dm = s.match(new RegExp('(?:^|\\s)(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?(' + MON + ')(?=$|\\s|[,.])\\s*,?\\s*(20\\d\\d)?', 'i')), dd, mi, yy;
  if (dm) { dd = +dm[1]; mi = monIdx(dm[2]); yy = dm[3] ? +dm[3] : 0; }
  else if ((dm = s.match(new RegExp('(?:^|\\s)(' + MON + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=$|\\s|[,.])\\s*,?\\s*(20\\d\\d)?', 'i')))) { mi = monIdx(dm[1]); dd = +dm[2]; yy = dm[3] ? +dm[3] : 0; }
  if (dm && mi >= 0 && dd >= 1 && dd <= 31) {
    const t = new Date(); if (!yy) { yy = t.getFullYear(); if (new Date(yy, mi, dd) > t) yy--; }
    out.date = yy + '-' + pad(mi + 1) + '-' + pad(Math.min(dd, new Date(yy, mi + 1, 0).getDate())); s = s.replace(dm[0], ' ');
  }
  if (dm) { /* date already found */ } else if ((m = s.match(/(\d{1,2})\s*(?:tarikh|tareekh|tarik|tarakh|date|तारीख|तारीख़)/i))) {
    const d = +m[1]; if (d >= 1 && d <= 31) { const t = new Date(); let y = t.getFullYear(), mo = t.getMonth(); if (d > t.getDate()) { mo--; if (mo < 0) { mo = 11; y--; } } out.date = y + '-' + pad(mo + 1) + '-' + pad(Math.min(d, new Date(y, mo + 1, 0).getDate())); s = s.replace(m[0], ' '); }
  } else if ((m = s.match(/(?:^|\s)(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?(?=\s)/))) {
    let [d, mo, y] = [+m[1], +m[2], m[3] ? +m[3] : new Date().getFullYear()]; if (y < 100) y += 2000;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) { out.date = y + '-' + pad(mo) + '-' + pad(d); s = s.replace(m[0], ' '); }
  }
  // which card? match a card's name word ("hdfc", "millennia") or its last 4 digits
  const lowS = ' ' + s.toLowerCase().replace(/[,.!?]/g, ' ') + ' '; let card = null;
  for (const c of cards) {
    const toks = [...String(c.name).toLowerCase().split(/\s+/).filter(w => w.length >= 3 && !/^(card|credit|debit|bank|the)$/.test(w)), ...(c.last4 ? [c.last4] : [])];
    const hit = toks.find(tk => lowS.includes(' ' + tk + ' ')); if (hit) { card = c; s = s.replace(new RegExp('(^|\\s)' + hit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$|[,.!?])', 'gi'), ' '); break; }
  }
  const payBill = /(card|कार्ड)[^0-9]{0,14}(bill|payment|pay|bhara|bhari|bharna|bhar diya|outstanding|due|बिल|पेमेंट|भुगतान|भरा)/i.test(raw) || (card && /(bill|payment|बिल|पेमेंट)/i.test(raw));
  // amount: biggest number, with hazar / lakh / sau / k
  const cands = [];
  for (const a of s.matchAll(/(\d+(?:\.\d+)?)\s*(k|hazaar|hazar|hajar|hajaar|thousand|हजार|हज़ार|lakh|lac|lakhs|लाख|sau|so|hundred|सौ)?(?=$|\s|[,.!?])/gi)) {
    const u = (a[2] || '').toLowerCase(); const mult = /^(k|haz|haj|thou|हज)/.test(u) ? 1000 : /^(lak|lac|ला)/.test(u) ? 1e5 : /^(sau|so|hun|सौ)$/.test(u) ? 100 : 1;
    const v = parseFloat(a[1]) * mult, before = s.slice(Math.max(0, a.index - 8), a.index), after = s.slice(a.index + a[0].length, a.index + a[0].length + 12);
    const money = /(rs\.?|inr|₹)\s*$/i.test(before) || /^\s*(rs|rupa|rupe|rupi|rupy|rupp|रुप|₹|\/-)/i.test(after);
    const yearLike = !mult || mult === 1 ? (v >= 2000 && v <= 2099 && Number.isInteger(v)) : false;
    cands.push({ v, txt: a[0], money, yearLike });
  }
  const pool = cands.some(c => c.money) ? cands.filter(c => c.money) : cands.some(c => !c.yearLike) ? cands.filter(c => !c.yearLike) : cands;
  const top = pool.sort((x, y) => y.v - x.v)[0]; let best = top?.v || 0, bestTxt = top?.txt || '';
  if (best) { out.amount = Math.round(best * 100) / 100; s = s.replace(bestTxt, ' '); }
  if (payBill && (card || cards.length === 1)) {
    const c = card || cards[0]; let from = '';
    for (const [r, md] of R_MODES) { r.lastIndex = 0; if (md !== 'Card' && r.test(s)) from = md; r.lastIndex = 0; }
    return { ...out, type: 'cardpay', card: c.id, mode: from || 'UPI', desc: 'Card bill · ' + cardName(c.id), cat: 'Card payment', catNew: false };
  }
  // income or expense, payment mode
  if (R_INCOME.test(s)) out.type = 'income'; R_INCOME.lastIndex = 0;
  const kwText = s.toLowerCase();
  for (const [r, md] of R_MODES) { r.lastIndex = 0; if (r.test(s)) { out.mode = md; r.lastIndex = 0; s = s.replace(r, ' '); break; } }
  // narration = what is left
  let desc = s.replace(R_INCOME, ' ').replace(R_FILL, ' ').replace(R_FILL, ' ').replace(/[,.!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  desc = desc.replace(/^[a-z]/, c => c.toUpperCase());
  out.desc = desc.slice(0, 80);
  if (out.type === 'expense' && !desc && /salary|सैलरी/.test(kwText)) out.type = 'income';
  if (catTxt) { const f = findCat(catTxt, out.type); out.cat = f || catTxt.replace(/^[a-z]/, c => c.toUpperCase()); out.catNew = !f; }
  else out.cat = guess(desc + ' ' + kwText, out.type);
  if (card) { out.mode = 'Card'; out.card = card.id; }
  else if (out.mode === 'Card' && cards.length === 1) out.card = cards[0].id;
  if (!out.mode) { const lt = lastTx(); out.mode = lt?.mode || 'UPI'; if (lt?.card && lt.mode === 'Card' && cards.some(c => c.id === lt.card)) out.card = lt.card; }
  return out;
}
function qPreview() {
  const v = $('#qin').value.trim(), el = $('#qprev'); if (!v) { el.innerHTML = ''; return null; }
  const p = parseQuick(v);
  el.innerHTML = [p.amount ? (p.type === 'income' ? '+' : p.type === 'cardpay' ? '' : '−') + inr2(p.amount) : 'Amount?', p.desc || '(no narration)', p.cat, p.type === 'cardpay' ? 'from ' + p.mode : p.card ? cardName(p.card) : p.mode, p.date === todayS() ? 'Today' : dlabel(p.date)]
    .map((x, i) => `<span class="${i === 2 && p.catNew ? 'new' : ''}">${esc(i === 2 && p.catNew ? 'New: ' + x : x)}</span>`).join('');
  return p;
}
$('#qin').addEventListener('input', qPreview);
window.hisabParse = parseQuick;
function quickSave(text) {
  const parts = String(text).split(/\s*(?:,|;|\saur\s|\sand\s|\sऔर\s|\sphir\s)\s*/i).map(x => x.trim()).filter(Boolean);
  if (parts.length > 1 && parts.every(x => parseQuick(x).amount)) {
    const shared = parseQuick(text); // a date or mode said once applies to all parts
    const refs = parts.map(x => { const p = parseQuick(x); if (p.date === todayS()) p.date = shared.date; if (p.type !== 'cardpay' && !p.card && !R_MODES.some(([r]) => { r.lastIndex = 0; const h = r.test(x); r.lastIndex = 0; return h; })) { p.mode = shared.mode; p.card = shared.card || ''; } if (p.catNew) p.cat = addCustom(p.type, p.cat); const ref = doc(col); setDoc(ref, { type: p.type, amount: p.amount, date: p.date, desc: p.desc, cat: p.cat, mode: p.mode, card: p.card || '', note: '', rec: '', receipt: null, ts: Date.now(), via: 'quick' }).catch(() => toast('Saving failed — check your connection.')); return [ref, p]; });
    $('#qin').value = ''; $('#qprev').innerHTML = '';
    toast(`Saved ${refs.length} entries · ${inr2(refs.reduce((t, [, p]) => t + p.amount, 0))}`, () => refs.forEach(([r]) => deleteDoc(r)));
    return;
  }
  const p = parseQuick(text); if (!p.amount) { openForm(null, p.type, false, { ...p, desc: p.desc }); return; }
  if (!col) { toast('Not signed in.'); return; }
  if (p.catNew) p.cat = addCustom(p.type, p.cat);
  const data = { type: p.type, amount: p.amount, date: p.date, desc: p.desc, cat: p.cat, mode: p.mode, card: p.card || '', note: '', rec: '', receipt: null, ts: Date.now(), via: 'quick' };
  const ref = doc(col); setDoc(ref, data).catch(() => toast('Saving failed — check your connection.'));
  $('#qin').value = ''; $('#qprev').innerHTML = '';
  toast(`Saved ${p.type === 'income' ? '+' : p.type === 'cardpay' ? 'card bill ' : '−'}${inr2(p.amount)} · ${p.desc || p.cat} · ${p.cat}`, () => deleteDoc(ref), () => openForm(ref.id));
}
$('#qform').onsubmit = e => { e.preventDefault(); const v = $('#qin').value.trim(); if (v) quickSave(v); else $('#qin').focus(); };

/* ---------- voice ---------- */
let vLang = 'en-IN'; try { vLang = localStorage.getItem('hisab-lang') || 'en-IN'; } catch { }
const setLangBtn = () => { $('#qlang').textContent = vLang === 'hi-IN' ? 'हिं' : 'EN'; $('#qlang').title = vLang === 'hi-IN' ? 'Voice: Hindi' : 'Voice: English / Hinglish'; };
setLangBtn();
$('#qlang').onclick = () => { vLang = vLang === 'hi-IN' ? 'en-IN' : 'hi-IN'; try { localStorage.setItem('hisab-lang', vLang); } catch { } setLangBtn(); toast(vLang === 'hi-IN' ? 'Voice language: Hindi' : 'Voice language: English / Hinglish'); };
let rec = null;
const micOn = on => $('#qmic').classList.toggle('on', on);
function heard(text) { text = String(text || '').trim(); if (!text) { toast('Kuch sunai nahi diya. Dobara boliye.'); return; } $('#qin').value = text; const p = qPreview(); if (p?.amount) quickSave(text); else { toast('Amount samajh nahi aaya — form me bhar dijiye.'); openForm(null, p?.type, false, p); } }
$('#qmic').onclick = async () => {
  if (NATIVE) {
    try {
      const av = await SpeechRecognition.available(); if (!av?.available) { toast('Voice is not available on this phone. Use the keyboard mic instead.'); $('#qin').focus(); return; }
      const perm = await SpeechRecognition.requestPermissions(); if (perm?.speechRecognition !== 'granted') { toast('Allow microphone permission to speak entries.'); return; }
      micOn(true); const r = await SpeechRecognition.start({ language: vLang, maxResults: 1, prompt: 'Boliye: petrol 500 cash', partialResults: false, popup: true }); micOn(false);
      heard(r?.matches?.[0]);
    } catch (e) { micOn(false); toast('Voice stopped. Try again or type the entry.'); }
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice typing works in Chrome. Or just type the entry.'); $('#qin').focus(); return; }
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = vLang; rec.interimResults = true; rec.maxAlternatives = 1; let final = '';
  rec.onresult = e => { let t = ''; for (const r of e.results) { t += r[0].transcript; } $('#qin').value = t; qPreview(); if (e.results[e.results.length - 1].isFinal) final = t; };
  rec.onerror = e => { if (e.error === 'not-allowed') toast('Allow microphone access in the browser to speak entries.'); };
  rec.onend = () => { micOn(false); rec = null; if (final) heard(final); };
  micOn(true); try { rec.start(); } catch { micOn(false); rec = null; }
};

/* ---------- credit cards: outstanding, due dates, which card to use ---------- */
const DAY = 864e5;
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const onDay = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const lastStmt = (c, ref) => { let d = onDay(ref.getFullYear(), ref.getMonth(), c.stmt); if (d > ref) d = onDay(ref.getFullYear(), ref.getMonth() - 1, c.stmt); return d; };
const nextStmt = (c, ref) => { let d = onDay(ref.getFullYear(), ref.getMonth(), c.stmt); if (d < ref) d = onDay(ref.getFullYear(), ref.getMonth() + 1, c.stmt); return d; };
const dueAfter = (c, sd) => { let d = onDay(sd.getFullYear(), sd.getMonth(), c.due); if (d <= sd) d = onDay(sd.getFullYear(), sd.getMonth() + 1, c.due); return d; };
const fmtD = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
function cardStats(c) {
  const t0 = today0(), ls = lastStmt(c, t0), lsS = dstr(ls); let out = 0, unbilled = 0, monthSpend = 0;
  for (const t of txns) {
    if (t.card !== c.id) continue; const v = t.type === 'expense' ? t.amount : -t.amount; out += v;
    if (t.type !== 'cardpay' && t.date > lsS) unbilled += v;
    if (t.type === 'expense' && t.date.startsWith(dstr(t0).slice(0, 7))) monthSpend += t.amount;
  }
  const billed = Math.max(0, out - Math.max(0, unbilled)), due = dueAfter(c, ls), daysLeft = Math.round((due - t0) / DAY);
  const ns = nextStmt(c, t0), nd = dueAfter(c, ns), free = Math.round((nd - t0) / DAY);
  return { out, unbilled: Math.max(0, unbilled), billed, due, daysLeft, ns, nd, free, avail: c.limit ? c.limit - out : Infinity, util: c.limit ? out / c.limit : 0, monthSpend };
}
function bestCards(amount) {
  return cards.map(c => ({ c, ...cardStats(c) })).filter(x => x.avail >= (amount || 0)).sort((a, b) => b.free - a.free || b.avail - a.avail);
}
function cardHint() {
  const el = $('#fcardhint'); if (!el) return; const v = $('#fmode').value, amt = +$('#famt').value || 0;
  if (!cards.length || ftype !== 'expense') { el.textContent = ''; return; }
  if (v.startsWith('card:')) { const c = cards.find(c => c.id === v.slice(5)); if (!c) { el.textContent = ''; return; } const st = cardStats(c); el.textContent = `${st.free} days interest-free${c.limit ? ' · ' + inr(st.avail) + ' available' : ''}${amt && st.avail < amt ? ' · over limit!' : ''}`; return; }
  const b = bestCards(amt)[0]; el.textContent = b && (v === 'Card' || v === 'UPI') ? `Best card today: ${b.c.name} (${b.free} days free)` : '';
}
$('#fmode').addEventListener('change', cardHint); $('#famt').addEventListener('input', cardHint);

function renderCards() {
  const best = bestCards(0);
  if (!cards.length) { $('#cbest').innerHTML = ''; $('#clist').innerHTML = '<div class="empty">No cards yet. Add your credit cards to see what you owe on each, when the bill is due, and which card gives the most interest-free days today.</div>'; return; }
  const b = best[0];
  $('#cbest').innerHTML = b ? `<div class="best"><small>Best card to use today</small><span class="num">${esc(b.c.name)}${b.c.last4 ? ' ••' + esc(b.c.last4) : ''}</span><span>${b.free} days interest-free — today's spend goes in the ${esc(fmtD(b.ns))} bill, payable by ${esc(fmtD(b.nd))}.</span>${best.length > 1 ? `<small>Next: ${best.slice(1, 4).map(x => esc(x.c.name) + ' (' + x.free + ' days)').join(', ')}</small>` : ''}</div>` : '<div class="best"><small>Best card to use today</small><span>All cards are at their limit.</span></div>';
  $('#clist').innerHTML = cards.map(c => {
    const s = cardStats(c); const late = s.billed > 0 && s.daysLeft < 0;
    const dueTxt = s.billed > 0 ? (late ? `overdue since ${fmtD(s.due)}` : s.daysLeft === 0 ? 'due today' : `due ${fmtD(s.due)} · in ${s.daysLeft} days`) : 'nothing due';
    return `<div class="cc"><div class="top"><h3>${esc(c.name)}</h3><small>${c.last4 ? '••' + esc(c.last4) : ''}</small></div>
      <div><small>Total outstanding</small><div class="out">${inr2(Math.max(0, s.out))}</div></div>
      ${c.limit ? `<div class="util"><i class="${s.util > .7 ? 'hi' : ''}" style="width:${Math.min(100, Math.max(0, s.util * 100)).toFixed(1)}%"></i></div><small>${inr(Math.max(0, s.avail))} available of ${inr(c.limit)} · ${Math.round(s.util * 100)}% used</small>` : ''}
      <div><div class="kv"><span>Bill to pay</span><b>${inr2(s.billed)} <span class="due ${late ? 'late' : ''}">${esc(dueTxt)}</span></b></div>
      <div class="kv"><span>Unbilled (next bill ${esc(fmtD(s.ns))})</span><b>${inr2(s.unbilled)}</b></div>
      <div class="kv"><span>Interest-free if used today</span><b>${s.free} days</b></div>
      <div class="kv"><span>Spent this month</span><b>${inr2(s.monthSpend)}</b></div></div>
      <div class="acts"><button class="btn pri" type="button" data-pay="${esc(c.id)}">Pay bill</button><button class="btn" type="button" data-cedit="${esc(c.id)}">Edit</button><button class="btn" type="button" data-cq="${esc(c.name)}">Transactions</button></div></div>`;
  }).join('');
}
$('#clist').addEventListener('click', e => {
  const p = e.target.closest('[data-pay]'), ed = e.target.closest('[data-cedit]'), q = e.target.closest('[data-cq]');
  if (p) openPay(p.dataset.pay); if (ed) openCard(ed.dataset.cedit);
  if (q) { $('#q').value = q.dataset.cq; $('#fper').value = 'a'; $('#ftype').value = ''; $('#fcat').value = ''; location.hash = '#txns'; }
});
$('#cadd').onclick = () => openCard();

// card sheet (add / edit card, or record a bill payment)
let cEdit = null, cMode = 'card', pEdit = null;
$('#cstmt').innerHTML = $('#cdue').innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
function showSheet2() { if ($('#ov2').hidden) history.pushState({ sheet: 2 }, '', location.href); $('#ov2').hidden = false; document.body.style.overflow = 'hidden'; $('#cerr').textContent = ''; $('#cdel').textContent = 'Delete'; }
function closeSheet2(fromPop) { if ($('#ov2').hidden) return; $('#ov2').hidden = true; document.body.style.overflow = ''; if (!fromPop && history.state?.sheet) history.back(); }
addEventListener('popstate', () => closeSheet2(true));
$('#ccancel').onclick = () => closeSheet2(); $('#ov2').addEventListener('click', e => { if (e.target.id === 'ov2') closeSheet2(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet2(); });
function openCard(id) {
  cMode = 'card'; cEdit = id ? cards.find(c => c.id === id) : null; $('#cfCard').hidden = false; $('#cfPay').hidden = true;
  $('#ctitle').textContent = cEdit ? 'Edit card' : 'Add card'; $('#cname').value = cEdit?.name || ''; $('#clast').value = cEdit?.last4 || ''; $('#climit').value = cEdit?.limit || '';
  $('#cstmt').value = String(cEdit?.stmt || 15); $('#cdue').value = String(cEdit?.due || 5); $('#cdel').hidden = !cEdit; $('#csave').textContent = 'Save card'; showSheet2(); if (!NATIVE) setTimeout(() => $('#cname').focus(), 50);
}
function openPay(cardId, txn) {
  if (!cards.length && !txn) { toast('Add a card first.'); openCard(); return; }
  cMode = 'pay'; pEdit = txn || null; $('#cfCard').hidden = true; $('#cfPay').hidden = false; $('#ctitle').textContent = pEdit ? 'Card bill payment' : 'Pay card bill';
  $('#pcard').innerHTML = cards.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${c.last4 ? ' ••' + esc(c.last4) : ''}</option>`).join('') + (pEdit && !cards.some(c => c.id === pEdit.card) ? `<option value="${esc(pEdit.card)}">Deleted card</option>` : '');
  $('#pcard').value = pEdit?.card || cardId || cards[0]?.id || ''; $('#pdate').value = pEdit?.date || todayS(); $('#pfrom').value = pEdit?.mode || 'UPI';
  payHint(!pEdit); if (pEdit) $('#pamt').value = pEdit.amount; $('#cdel').hidden = !pEdit; $('#csave').textContent = 'Save payment'; showSheet2();
}
function payHint(fill) { const c = cards.find(c => c.id === $('#pcard').value); if (!c) { $('#phint').textContent = ''; return; } const s = cardStats(c); $('#phint').textContent = `Bill ${inr2(s.billed)} due ${fmtD(s.due)} · total outstanding ${inr2(Math.max(0, s.out))}`; if (fill) $('#pamt').value = s.billed > 0 ? s.billed : (s.out > 0 ? s.out : ''); }
$('#pcard').onchange = () => payHint(!pEdit);
$('#cform').onsubmit = e => {
  e.preventDefault(); if (!bookRef || !col) { $('#cerr').textContent = 'Not signed in.'; return; }
  if (cMode === 'card') {
    const name = $('#cname').value.trim().replace(/\s+/g, ' '); if (!name) { $('#cerr').textContent = 'Give the card a name.'; return; }
    const last4 = $('#clast').value.replace(/\D/g, '').slice(-4); const c = { id: cEdit?.id || 'c' + Date.now().toString(36), name, last4, limit: Math.max(0, +$('#climit').value || 0), stmt: +$('#cstmt').value, due: +$('#cdue').value };
    cards = cEdit ? cards.map(x => x.id === c.id ? c : x) : [...cards, c];
    setDoc(bookRef, { cards }, { merge: true }).catch(() => toast('Card could not be saved.')); closeSheet2(); fillModes(); render(); toast(cEdit ? 'Card updated' : 'Card added: ' + name);
  } else {
    const amount = +$('#pamt').value; if (!(amount > 0)) { $('#cerr').textContent = 'Enter the amount you paid.'; return; }
    const cid = $('#pcard').value, data = { type: 'cardpay', amount: Math.round(amount * 100) / 100, date: $('#pdate').value || todayS(), desc: 'Card bill · ' + cardName(cid), cat: 'Card payment', mode: $('#pfrom').value, card: cid, note: '', rec: '', receipt: null, ts: pEdit?.ts || Date.now() };
    const ref = pEdit ? doc(col, pEdit.id) : doc(col); setDoc(ref, data).catch(() => toast('Saving failed — check your connection.'));
    closeSheet2(); toast((pEdit ? 'Updated · ' : 'Paid ') + inr2(data.amount) + ' to ' + cardName(cid), pEdit ? null : () => deleteDoc(ref));
  }
};
$('#cdel').onclick = () => {
  const b = $('#cdel'); if (b.textContent === 'Delete') { b.textContent = 'Tap again to delete'; return; }
  if (cMode === 'card' && cEdit) { cards = cards.filter(c => c.id !== cEdit.id); setDoc(bookRef, { cards }, { merge: true }).catch(() => {}); closeSheet2(); fillModes(); render(); toast('Card removed. Its past entries stay.'); }
  else if (pEdit) { const { id, ...d } = pEdit; deleteDoc(doc(col, id)).catch(() => {}); closeSheet2(); toast('Payment deleted', () => setDoc(doc(col, id), d)); }
};

/* ---------- export ---------- */
$('#exp').onclick = async () => {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; const L = [...txns].sort((a, b) => a.date.localeCompare(b.date));
  const csv = ['Date,Type,Amount,Category,Description,Paid by,Repeats,Note,Receipt'].concat(L.map(t => [t.date, t.type, t.amount, t.cat, t.desc, t.type === 'cardpay' ? 'Card bill: ' + cardName(t.card) + ' (from ' + t.mode + ')' : payLabel(t), t.rec, t.note, t.receipt ? 'yes' : ''].map(q).join(','))).join('\n');
  if (!NATIVE) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'hisab-' + todayS() + '.csv'; document.body.append(a); a.click(); a.remove(); return; }
  try { await navigator.clipboard.writeText(csv); toast('CSV copied — paste into Excel or WhatsApp. On computer it downloads as a file.'); } catch { toast('Open Hisab on your computer to download the CSV file.'); }
};

/* ---------- Firebase: sign in + live data ---------- */
const configured = !Object.values(firebaseConfig).some(v => String(v).includes('PASTE'));
const show = who => { $('#boot')?.remove(); $('#login').hidden = who !== 'login'; $('#appw').hidden = who !== 'app'; };
let auth = null, fs = null;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  try { fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch { fs = initializeFirestore(app, {}); }
}
let signup = false;
const errText = c => ({ 'auth/invalid-credential': 'Email or password is wrong.', 'auth/wrong-password': 'Email or password is wrong.', 'auth/user-not-found': 'No account with this email — create one.', 'auth/email-already-in-use': 'This email already has an account — sign in instead.', 'auth/weak-password': 'Use at least 6 characters.', 'auth/invalid-email': 'That email address looks wrong.', 'auth/network-request-failed': 'No internet connection.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.' }[c] || 'Something went wrong. Try again.');
$('#lswap').onclick = () => { signup = !signup; $('#ltitle').textContent = signup ? 'Create your account' : 'Sign in'; $('#lgo').textContent = signup ? 'Create account' : 'Sign in'; $('#lswap').textContent = signup ? 'Already have an account? Sign in' : 'New here? Create an account'; $('#lpass').autocomplete = signup ? 'new-password' : 'current-password'; $('#lerr').textContent = ''; };
$('#lform').onsubmit = async e => {
  e.preventDefault(); if (!auth) return; const b = $('#lgo'); b.disabled = true; $('#lerr').textContent = '';
  try { const em = $('#lemail').value.trim(), pw = $('#lpass').value; await (signup ? createUserWithEmailAndPassword(auth, em, pw) : signInWithEmailAndPassword(auth, em, pw)); }
  catch (err) { $('#lerr').textContent = errText(err?.code); }
  b.disabled = false;
};
$('#lforgot').onclick = async () => { const em = $('#lemail').value.trim(); if (!em) { $('#lerr').textContent = 'Type your email above first.'; return; } try { await sendPasswordResetEmail(auth, em); $('#lerr').textContent = 'Password reset link sent to ' + em + '.'; } catch (err) { $('#lerr').textContent = errText(err?.code); } };
$('#out').onclick = () => { if (auth) signOut(auth); };

function startData(uid) {
  unsub.forEach(f => f()); unsub = []; txns = []; rules = {}; imgCache.clear();
  bookRef = doc(fs, 'users', uid); col = collection(bookRef, 'txns'); rcol = collection(bookRef, 'receipts');
  st('Loading your records…'); const tm = setTimeout(() => st('Offline — showing what is saved on this device. Changes will sync when you are back online.'), 10000);
  unsub.push(onSnapshot(bookRef, s => { const d = (s.exists() && s.data()) || {}; rules = d.rules || {}; custom = { expense: d.cats?.expense || [], income: d.cats?.income || [] }; cards = Array.isArray(d.cards) ? d.cards.filter(c => c && c.id && c.name) : []; refreshCatFilter(); fillModes(); render(); }, () => {}));
  unsub.push(onSnapshot(col, { includeMetadataChanges: true }, s => {
    txns = s.docs.map(d => { const x = d.data(); return { id: d.id, type: x.type === 'income' || x.type === 'cardpay' ? x.type : 'expense', card: String(x.card || ''), amount: +x.amount || 0, date: /^\d{4}-\d\d-\d\d$/.test(x.date || '') ? x.date : todayS(), desc: String(x.desc || ''), cat: String(x.cat || 'Other'), mode: String(x.mode || 'UPI'), note: String(x.note || ''), rec: FM[x.rec] ? x.rec : '', receipt: x.receipt?.id ? { id: String(x.receipt.id), ct: String(x.receipt.ct || '') } : null, ts: +x.ts || 0 }; });
    if (!s.metadata.fromCache) { clearTimeout(tm); st(''); }
    render();
  }, () => { clearTimeout(tm); st('Could not load your records right now.'); }));
  render();
}

if (!configured) { show('login'); $('#lerr').textContent = 'App is not connected to Firebase yet (firebase-config.js).'; $('#lgo').disabled = true; }
else onAuthStateChanged(auth, u => {
  if (u) { show('app'); startData(u.uid); }
  else { unsub.forEach(f => f()); unsub = []; col = null; txns = []; show('login'); }
});

if (!NATIVE && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
