// Kovium Wallet - clean version. All keys stay on this device.
// Crypto (ML-DSA-65 keys and transaction building/signing) runs in the
// WebAssembly core compiled from the node's own Rust code.
// Kovium is a transparent network: amounts and addresses are public.
import init, { wallet_info, build_send, build_settle } from './kovium_wasm.js';

const DEFAULT_NODE = 'https://167-104-171-197.sslip.io';
const LS = { node: 'kov_node', token: 'kov_token', vault: 'kov_vault', lang: 'kov_lang', hist: 'kov_hist_' };
const ATOMIC = 100000000n;
const FEE = 1000n; // minimum network fee (0.00001 KOV)
const PENDING_FEE = 10000n; // fee of a reversible (pending) transfer
const PENDING_MIN = 100000000n; // minimum reversible transfer: 1 KOV
const BLOCK_SECS = 30;
const ADDR_RE = /^kov1[0-9a-f]{74}$/;

const T = {
  en: {
    nodeTitle: 'Connect to a Kovium node', nodeText: 'Enter the address of the node this wallet should talk to.',
    nodeUrl: 'Node URL (https://...)', nodeToken: 'Access token', connect: 'Connect', connecting: 'Connecting...',
    welcome: 'Your Kovium wallet', welcomeText: 'Keys are created on this device. Nobody else ever sees them.',
    create: 'Create new wallet', import: 'Import with 24 words',
    pw: 'Password (min 8 characters)', pw2: 'Repeat password', pwShort: 'Password is too short', pwMismatch: 'Passwords do not match',
    recTitle: 'Your 24 recovery words', recWarn: 'Write these words on paper and keep them private. Anyone with them can take your coins. If you lose them, the coins are lost forever.',
    saved: 'I wrote the words down safely', cont: 'Continue', importTitle: 'Import wallet', importText: 'Type your 24 recovery words separated by spaces.',
    badWords: 'The words are not valid. Check spelling and order.', needSaved: 'Please confirm that you saved the words',
    unlock: 'Unlock', unlockTitle: 'Welcome back', wrongPw: 'Wrong password', balance: 'Total balance', pending: 'Pending', 
    send: 'Send', receive: 'Receive', history: 'History', noTx: 'No transactions yet', to: 'Recipient address', amount: 'Amount (KOV)',
    fee: 'Network fee', sendBtn: 'Send now', sending: 'Building and signing...', sentOk: 'Sent. It confirms in the next block.',
    copy: 'Copy', copied: 'Copied', settings: 'Settings', back: 'Back', cancel: 'Cancel', online: 'Connected', offline: 'Node not reachable',
    badAddr: 'This is not a valid kov1 address', badAmount: 'Enter a valid amount', noFunds: 'Not enough spendable balance (amount + fee)',
    recvText: 'Share this address to receive KOV.', showWords: 'Show recovery words', delWallet: 'Remove wallet from this device',
    delWarn: 'This deletes the wallet from this device. Without your 24 words the coins are lost. Continue?', save: 'Save',
    inLbl: 'Received', outLbl: 'Sent', block: 'Block', mined: 'Mining reward', refunded: 'Returned to you', autoBack: 'Returns to you automatically if it is not accepted.', showAll: 'Show all', showLess: 'Show less', limitErr: 'This recipient already has the maximum of 5 reversible transfers waiting (per 24 hours). Send a normal transfer, or try again later.', height: 'Height', lock: 'Lock',
    revLbl: 'Reversible transfer (receiver has 24 h to accept, otherwise it returns to you)', revMin: 'A reversible transfer must be at least 1 KOV',
    revRefuse: 'This address refuses reversible transfers', pendIn: 'Waiting for you to accept', pendOut: 'Sent by you, not accepted yet',
    accept: 'Accept all', reclaim: 'Take back', done: 'Submitted. It confirms in the next block.', hoursLeft: 'about {h} h left',
    addrAccept: 'Main address (accepts normal and reversible transfers)', addrDirect: 'Direct-only address (refuses reversible transfers; for exchanges and bots)',
    nothing: 'Nothing to do yet', refundIn: 'refund possible in', fixedSoon: 'locked shortly'
  },
  ar: {
    nodeTitle: 'الاتصال بنواة Kovium', nodeText: 'أدخل عنوان النواة التي ستتصل بها المحفظة.',
    nodeUrl: 'رابط النواة (https://...)', nodeToken: 'رمز الدخول', connect: 'اتصال', connecting: 'جارٍ الاتصال...',
    welcome: 'محفظتك في Kovium', welcomeText: 'المفاتيح تُنشأ على جهازك فقط ولا يراها أحد.',
    create: 'إنشاء محفظة جديدة', import: 'استيراد بـ 24 كلمة',
    pw: 'كلمة المرور (8 أحرف على الأقل)', pw2: 'أعد كلمة المرور', pwShort: 'كلمة المرور قصيرة', pwMismatch: 'كلمتا المرور غير متطابقتين',
    recTitle: 'كلمات الاسترجاع الـ 24', recWarn: 'اكتب هذه الكلمات على ورقة واحفظها سراً. من يملكها يستطيع أخذ عملاتك، وإن ضاعت ضاعت العملات للأبد.',
    saved: 'كتبت الكلمات وحفظتها في مكان آمن', cont: 'متابعة', importTitle: 'استيراد محفظة', importText: 'اكتب كلمات الاسترجاع الـ 24 تفصل بينها مسافات.',
    badWords: 'الكلمات غير صحيحة. راجع الإملاء والترتيب.', needSaved: 'أكّد أنك حفظت الكلمات',
    unlock: 'فتح', unlockTitle: 'أهلاً بعودتك', wrongPw: 'كلمة المرور خاطئة', balance: 'إجمالي الرصيد', pending: 'قيد التأكيد',
    send: 'إرسال', receive: 'استلام', history: 'السجل', noTx: 'لا توجد معاملات بعد', to: 'عنوان المستلم', amount: 'المبلغ (KOV)',
    fee: 'رسوم الشبكة', sendBtn: 'إرسال الآن', sending: 'جارٍ البناء والتوقيع...', sentOk: 'تم الإرسال، وسيتأكد في الكتلة القادمة.',
    copy: 'نسخ', copied: 'تم النسخ', settings: 'الإعدادات', back: 'رجوع', cancel: 'إلغاء', online: 'متصل', offline: 'النواة غير متاحة',
    badAddr: 'هذا ليس عنوان kov1 صحيحاً', badAmount: 'أدخل مبلغاً صحيحاً', noFunds: 'الرصيد القابل للإنفاق لا يكفي (المبلغ + الرسوم)',
    recvText: 'شارك هذا العنوان لاستلام KOV.', showWords: 'إظهار كلمات الاسترجاع', delWallet: 'حذف المحفظة من هذا الجهاز',
    delWarn: 'سيتم حذف المحفظة من هذا الجهاز. بدون كلماتك الـ 24 تضيع العملات. هل تتابع؟', save: 'حفظ',
    inLbl: 'استلام', outLbl: 'إرسال', block: 'الكتلة', mined: 'مكافأة تعدين', refunded: 'عادت إليك', autoBack: 'ترجع إليك تلقائياً إن لم تُقبل.', showAll: 'عرض الكل', showLess: 'عرض أقل', limitErr: 'هذا المستلم وصل للحد الأقصى: 5 تحويلات معلّقة كل 24 ساعة. أرسل تحويلاً عادياً أو حاول لاحقاً.', height: 'الارتفاع', lock: 'قفل',
    revLbl: 'تحويل قابل للاسترجاع (للمستلم 24 ساعة ليقبله، وإلا يعود إليك)', revMin: 'التحويل القابل للاسترجاع لا يقل عن 1 KOV',
    revRefuse: 'هذا العنوان يرفض التحويلات القابلة للاسترجاع', pendIn: 'بانتظار قبولك', pendOut: 'أرسلتها ولم تُقبل بعد',
    accept: 'قبول الكل', reclaim: 'استرجاع', done: 'تم الإرسال، وسيتأكد في الكتلة القادمة.', hoursLeft: 'متبقي نحو {h} ساعة',
    addrAccept: 'العنوان الرئيسي (يقبل التحويلات العادية والقابلة للاسترجاع)', addrDirect: 'عنوان مباشر فقط (يرفض القابلة للاسترجاع؛ للمنصات والبوتات)',
    nothing: 'لا شيء بعد', refundIn: 'الاسترجاع ممكن بعد', fixedSoon: 'سيُقفل قريباً'
  }
};
let lang = localStorage.getItem(LS.lang) || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en');
const t = (k) => T[lang][k] || k;

// ---------- small helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = new TextEncoder();
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16));
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let toastTimer;
function toast(msg) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3500);
}
function fmt(a) {
  const w = a / ATOMIC; let fr = (a % ATOMIC).toString().padStart(8, '0').replace(/0+$/, '');
  if (fr.length < 2) fr = (fr + '00').slice(0, 2);
  return w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + fr;
}
function parseKov(s) {
  s = String(s).trim().replace(',', '.');
  if (!/^\d+(\.\d{1,8})?$/.test(s)) return null;
  const [w, f = ''] = s.split('.');
  return BigInt(w) * ATOMIC + BigInt(f.padEnd(8, '0'));
}
const short = (a) => a.slice(0, 12) + '...' + a.slice(-8);

// ---------- BIP39 (24 words <-> 32-byte seed) ----------
let WORDS = [];
async function sha256(u8) { return new Uint8Array(await crypto.subtle.digest('SHA-256', u8)); }
async function entropyToWords(ent) {
  const h = await sha256(ent);
  let bits = ''; for (const b of ent) bits += b.toString(2).padStart(8, '0');
  bits += h[0].toString(2).padStart(8, '0');
  const out = []; for (let i = 0; i < 24; i++) out.push(WORDS[parseInt(bits.slice(i * 11, i * 11 + 11), 2)]);
  return out;
}
async function wordsToEntropy(words) {
  if (words.length !== 24) return null;
  let bits = '';
  for (const w of words) { const i = WORDS.indexOf(w); if (i < 0) return null; bits += i.toString(2).padStart(11, '0'); }
  const ent = Uint8Array.from(bits.slice(0, 256).match(/.{8}/g), (x) => parseInt(x, 2));
  const h = await sha256(ent);
  return bits.slice(256) === h[0].toString(2).padStart(8, '0') ? ent : null;
}

// ---------- password vault (PBKDF2 + AES-GCM) ----------
async function vaultKey(pw, salt) {
  const km = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealVault(seedHex, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await vaultKey(pw, salt), enc.encode(seedHex)));
  localStorage.setItem(LS.vault, JSON.stringify({ s: b64(salt), i: b64(iv), c: b64(ct) }));
}
async function openVault(pw) {
  const v = JSON.parse(localStorage.getItem(LS.vault));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(v.i) }, await vaultKey(pw, unb64(v.s)), unb64(v.c));
  return new TextDecoder().decode(pt);
}

// ---------- node RPC ----------
async function rpc(method, params = []) {
  const url = localStorage.getItem(LS.node) || DEFAULT_NODE, token = localStorage.getItem(LS.token) || '';
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: 'POST', signal: ctl.signal,
      headers: token ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } : { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    if (j.error) throw new Error(j.error.message || JSON.stringify(j.error));
    return j.result;
  } finally { clearTimeout(timer); }
}

// ---------- wallet state ----------
const S = { lc: [], seedHex: null, address: null, addressDirect: null, balance: 0n, pending: 0n, spendable: [], pendIn: [], pendOut: [], online: false, height: 0 };
const cache = new Map();
const histKey = () => LS.hist + S.address.slice(4, 20);
const getHist = () => { try { return JSON.parse(localStorage.getItem(histKey())) || []; } catch { return []; } };
const setHist = (h) => localStorage.setItem(histKey(), JSON.stringify(h.slice(-200)));
function addHist(e) { const h = getHist(); if (!h.some((x) => x.id === e.id)) { h.push(e); setHist(h); } }

function startWallet(seedHex) {
  const info = wallet_info(seedHex);
  if (info.startsWith('ERROR')) throw new Error(info);
  const j = JSON.parse(info); S.seedHex = seedHex; S.address = j.address; S.addressDirect = j.address_direct_only; cache.clear();
}

async function refresh() {
  try {
    const [r1, r2] = await Promise.all([rpc('getutxos', [S.address]), rpc('getutxos', [S.addressDirect])]);
    S.height = Math.max(r1.chain_height || 0, r2.chain_height || 0);
    const seen = new Set(); const all = [];
    for (const u of [...(r1.utxos || []), ...(r2.utxos || [])]) {
      const key = u.txid + ':' + u.vout + ':' + (u.role || 'owner');
      if (!seen.has(key)) { seen.add(key); all.push(u); }
    }
    const sentIds = new Set(getHist().filter((x) => x.dir === 'out').map((x) => x.txid));
    let bal = 0n, pend = 0n; const list = [], pin = [], pout = [];
    for (const u of all) {
      const amt = BigInt(u.amount_atomic);
      const item = { txid: u.txid, vout: u.vout, amount: u.amount_atomic.toString(), spendable: u.spendable === true, left: u.blocks_left_in_phase || 0, phase: u.pending_phase || '' };
      if (u.refund_address) {
        (u.role === 'refund' ? pout : pin).push(item);
        continue;
      }
      if (u.spent_in_mempool) { /* being spent right now: its change shows below as pending */ }
      else if (u.spendable !== false) { bal += amt; list.push(item); }
      else pend += amt; // young mined coins
      if (!sentIds.has(u.txid)) addHist({ id: u.txid + ':' + u.vout, dir: 'in', amt: item.amount, h: u.created_height, txid: u.txid, cb: u.is_coinbase === true, ts: Date.now() });
    }
    // Change coming back from our own sends (shown as pending until the block confirms).
    const seenTx = new Set(all.map((u) => u.txid));
    S.lc = S.lc.filter((c) => !seenTx.has(c.txid) && Date.now() - c.t < 15 * 60 * 1000);
    for (const c of S.lc) pend += BigInt(c.amt);
    S.balance = bal; S.pending = pend; S.spendable = list; S.pendIn = pin; S.pendOut = pout; S.online = true;
  } catch (e) { S.online = false; S.err = e.message; return; }
  try { await resolveSenders(); } catch { /* history labels are optional */ }
}

// Finds out who paid us, so the history shows the sender instead of a block number.
async function resolveSenders() {
  const h = getHist(); let changed = false, n = 0;
  for (const x of h) {
    if (x.dir !== 'in' || x.from || x.cb || x.rf || x.h == null || (x.tries || 0) >= 3) continue;
    if (n++ >= 6) break;
    const txid = x.txid || String(x.id).split(':')[0];
    try { const r = await rpc('gettxsender', [x.h, txid]); x.from = r.sender; changed = true; }
    catch (e) {
      x.tries = (x.tries || 0) + 1; changed = true;
      if (String(e.message).includes('not found in that block')) x.rf = true; // no sender: the network returned an expired transfer
    }
  }
  if (changed) setHist(h);
}

async function doSend(to, amtText, reversible) {
  const amt = parseKov(amtText);
  if (!amt || amt <= 0n) throw new Error(t('badAmount'));
  if (!ADDR_RE.test(to)) throw new Error(t('badAddr'));
  if (reversible) {
    if (amt < PENDING_MIN) throw new Error(t('revMin'));
    if (to.slice(4, 6) !== '00') throw new Error(t('revRefuse')); // flags byte 00 = accepts reversible
  }
  const fee = reversible ? PENDING_FEE : FEE;
  const need = amt + fee;
  const sorted = [...S.spendable].sort((a, b) => (BigInt(b.amount) > BigInt(a.amount) ? 1 : -1));
  const chosen = []; let tot = 0n;
  for (const u of sorted) { chosen.push(u); tot += BigInt(u.amount); if (tot >= need || chosen.length >= 32) break; }
  if (tot < need) throw new Error(t('noFunds'));
  await new Promise((r) => setTimeout(r, 30)); // let the UI paint before heavy work
  const out = build_send(S.seedHex, JSON.stringify(chosen), to, amt.toString(), reversible);
  if (out.startsWith('ERROR')) throw new Error(out.slice(7));
  const { txid, tx } = JSON.parse(out);
  try { await rpc('sendrawtransaction', [tx]); }
  catch (e) { if (/pending transfers in 24 hours/.test(e.message)) throw new Error(t('limitErr')); throw e; }
  addHist({ id: 'out:' + txid, dir: 'out', amt: amt.toString(), txid, to, ts: Date.now() });
  const change = tot - amt - fee;
  if (change > 0n) S.lc.push({ txid, amt: change.toString(), t: Date.now() });
  return txid;
}

// Accept pending transfers waiting for us (kind = 'in') or take back our own (kind = 'out').
async function doSettle(kind) {
  const items = (kind === 'in' ? S.pendIn : S.pendOut).filter((x) => x.spendable).slice(0, 32);
  if (!items.length) throw new Error(t('nothing'));
  await new Promise((r) => setTimeout(r, 30));
  const out = build_settle(S.seedHex, JSON.stringify(items));
  if (out.startsWith('ERROR')) throw new Error(out.slice(7));
  const { tx } = JSON.parse(out);
  await rpc('sendrawtransaction', [tx]);
}

// ---------- views ----------
let view = 'boot', poll = null;
const app = () => $('#app');
function shell(inner, opts = {}) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir; document.documentElement.lang = lang;
  app().innerHTML = `<div class="top"><div class="brand"><img src="logo.png" alt=""><span>Kovium</span></div>
    <div style="display:flex;gap:8px">${opts.lock ? `<button class="pill" id="b-lock">${t('lock')}</button>` : ''}<button class="pill" id="b-lang">${lang === 'ar' ? 'EN' : 'عربي'}</button></div></div>${inner}`;
  $('#b-lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem(LS.lang, lang); go(view); };
  if (opts.lock) $('#b-lock').onclick = () => { S.seedHex = null; clearInterval(poll); go('unlock'); };
}
function go(v, data) {
  view = v; clearInterval(poll);
  ({ setup: vSetup, welcome: vWelcome, create: vCreate, import: vImport, unlock: vUnlock, home: vHome, settings: vSettings })[v](data);
}

function vSetup() {
  shell(`<div class="card"><h2>${t('nodeTitle')}</h2><p>${t('nodeText')}</p>
    <input id="f-url" placeholder="${t('nodeUrl')}" value="${esc(localStorage.getItem(LS.node) || '')}" autocapitalize="off" autocomplete="off">
    <input id="f-tok" placeholder="${t('nodeToken')}" value="${esc(localStorage.getItem(LS.token) || '')}" autocapitalize="off" autocomplete="off">
    <button class="btn" id="b-go">${t('connect')}</button></div>`);
  $('#b-go').onclick = async () => {
    const url = $('#f-url').value.trim().replace(/\/+$/, ''), tok = $('#f-tok').value.trim();
    if (!/^https?:\/\//.test(url)) return toast(t('nodeUrl'));
    $('#b-go').textContent = t('connecting'); $('#b-go').disabled = true;
    localStorage.setItem(LS.node, url); localStorage.setItem(LS.token, tok);
    try { await rpc('getblockchaininfo'); go(S.seedHex ? 'home' : localStorage.getItem(LS.vault) ? 'unlock' : 'welcome'); }
    catch (e) { toast(t('offline') + ': ' + e.message); $('#b-go').textContent = t('connect'); $('#b-go').disabled = false; }
  };
}

function vWelcome() {
  shell(`<div class="card hero"><h2>${t('welcome')}</h2><p>${t('welcomeText')}</p></div>
    <button class="btn" id="b-new" style="margin-bottom:12px">${t('create')}</button>
    <button class="btn sec" id="b-imp">${t('import')}</button>
    <div style="text-align:center;margin-top:14px"><button class="link" id="b-node">${t('settings')}</button></div>`);
  $('#b-new').onclick = () => go('create'); $('#b-imp').onclick = () => go('import'); $('#b-node').onclick = () => go('setup');
}

async function vCreate(state) {
  if (!state) { const ent = crypto.getRandomValues(new Uint8Array(32)); state = { ent, words: await entropyToWords(ent) }; }
  shell(`<div class="card"><h2>${t('recTitle')}</h2><div class="warn">${t('recWarn')}</div>
    <div class="words">${state.words.map((w, i) => `<div><b>${i + 1}</b>${w}</div>`).join('')}</div>
    <label class="chk"><input type="checkbox" id="f-ok"><span>${t('saved')}</span></label>
    <input id="f-pw" type="password" placeholder="${t('pw')}" autocomplete="new-password">
    <input id="f-pw2" type="password" placeholder="${t('pw2')}" autocomplete="new-password">
    <button class="btn" id="b-go">${t('cont')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go('welcome');
  $('#b-go').onclick = async () => {
    const pw = $('#f-pw').value;
    if (!$('#f-ok').checked) return toast(t('needSaved'));
    if (pw.length < 8) return toast(t('pwShort'));
    if (pw !== $('#f-pw2').value) return toast(t('pwMismatch'));
    $('#b-go').disabled = true;
    const seedHex = hex(state.ent);
    await sealVault(seedHex, pw); startWallet(seedHex); go('home');
  };
}

function vImport() {
  shell(`<div class="card"><h2>${t('importTitle')}</h2><p>${t('importText')}</p>
    <textarea id="f-w" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>
    <input id="f-pw" type="password" placeholder="${t('pw')}" autocomplete="new-password">
    <input id="f-pw2" type="password" placeholder="${t('pw2')}" autocomplete="new-password">
    <button class="btn" id="b-go">${t('cont')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go('welcome');
  $('#b-go').onclick = async () => {
    const words = $('#f-w').value.toLowerCase().trim().split(/\s+/);
    const pw = $('#f-pw').value;
    const ent = await wordsToEntropy(words);
    if (!ent) return toast(t('badWords'));
    if (pw.length < 8) return toast(t('pwShort'));
    if (pw !== $('#f-pw2').value) return toast(t('pwMismatch'));
    $('#b-go').disabled = true;
    const seedHex = hex(ent);
    await sealVault(seedHex, pw); startWallet(seedHex); go('home');
  };
}

function vUnlock() {
  shell(`<div class="card"><h2>${t('unlockTitle')}</h2>
    <input id="f-pw" type="password" placeholder="${t('pw').split(' (')[0]}" autocomplete="current-password">
    <button class="btn" id="b-go">${t('unlock')}</button></div>
    <div style="text-align:center"><button class="link" id="b-node">${t('settings')}</button></div>`);
  $('#b-node').onclick = () => go('setup');
  const run = async () => {
    $('#b-go').disabled = true;
    try { startWallet(await openVault($('#f-pw').value)); go('home'); }
    catch { toast(t('wrongPw')); $('#b-go').disabled = false; }
  };
  $('#b-go').onclick = run; $('#f-pw').onkeydown = (e) => { if (e.key === 'Enter') run(); };
}

let histAll = false;
function histHTML() {
  const all = getHist().slice().reverse();
  if (!all.length) return `<div class="empty">${t('noTx')}</div>`;
  const h = histAll ? all : all.slice(0, 4);
  const who = (x) => x.dir === 'out' ? esc(short(x.to || '')) : (x.from ? esc(short(x.from)) : (x.cb ? t('mined') : (x.rf ? t('refunded') : '')));
  const rows = h.map((x) => `<div class="tx"><div><div>${x.dir === 'in' ? t('inLbl') : t('outLbl')}</div>
    <small>${who(x)}</small></div>
    <div class="a ${x.dir}">${x.dir === 'in' ? '+' : '-'}${fmt(BigInt(x.amt))} KOV</div></div>`).join('');
  const more = all.length > 4 ? `<button class="btn sec" id="h-more" style="width:100%;margin-top:12px">${histAll ? t('showLess') : t('showAll') + ' (' + all.length + ')'}</button>` : '';
  return rows + more;
}
function paintHome() {
  if (view !== 'home' || !$('#h-bal')) return;
  $('#h-bal').innerHTML = `${fmt(S.balance)}<small>KOV</small>`;
  $('#h-pend').textContent = S.pending > 0n ? `${t('pending')}: ${fmt(S.pending)} KOV` : '';
  $('#h-st').innerHTML = `<span class="dot ${S.online ? 'on' : ''}"></span>${S.online ? t('online') + ' · ' + t('height') + ' ' + S.height : t('offline')}`;
  $('#h-hist').innerHTML = histHTML();
  const moreBtn = $('#h-more'); if (moreBtn) moreBtn.onclick = () => { histAll = !histAll; paintHome(); };
  const sum = (l) => l.reduce((a, x) => a + BigInt(x.amount), 0n);
  const hrs = (l) => { const m = Math.min(...l.map((x) => x.left || 0)); return Math.max(1, Math.ceil((m * BLOCK_SECS) / 3600)); };
  const box = $('#h-pend-box'); let html = '';
  if (S.pendIn.length) {
    const ok = S.pendIn.some((x) => x.spendable);
    html += `<div class="card"><h2>${t('pendIn')}</h2><p>${fmt(sum(S.pendIn))} KOV${ok ? ' · ' + t('hoursLeft').replace('{h}', hrs(S.pendIn.filter((x) => x.spendable))) : ''}</p>${ok ? `<button class="btn" id="b-accept">${t('accept')}</button>` : ''}</div>`;
  }
  if (S.pendOut.length) {
    html += `<div class="card"><h2>${t('pendOut')}</h2><p>${fmt(sum(S.pendOut))} KOV</p><small>${t('autoBack')}</small></div>`;
  }
  if (box.dataset.h !== html) {
    box.dataset.h = html; box.innerHTML = html;
    const run = (kind, id) => { const b = $(id); if (!b) return; b.onclick = async () => { b.disabled = true; try { await doSettle(kind); toast(t('done')); await refresh(); paintHome(); } catch (e) { toast(e.message); b.disabled = false; } }; };
    run('in', '#b-accept');
  }
}
function vHome() {
  shell(`<div class="card hero"><div class="lbl">${t('balance')}</div><div class="bal" id="h-bal">0.00<small>KOV</small></div>
    <div class="sub" id="h-pend"></div><div class="sub" id="h-st"></div>
    <div class="addr"><span>${short(S.address)}</span><button class="pill" id="b-copy">${t('copy')}</button></div></div>
    <div id="h-pend-box"></div>
    <div class="row" style="margin-bottom:14px"><button class="big" id="b-send"><span>↗</span>${t('send')}</button><button class="big" id="b-recv"><span>↙</span>${t('receive')}</button></div>
    <div class="card"><h2>${t('history')}</h2><div id="h-hist"></div></div>
    <div style="text-align:center"><button class="link" id="b-set">${t('settings')}</button></div>`, { lock: true });
  $('#b-copy').onclick = () => copy(S.address);
  $('#b-send').onclick = sendSheet; $('#b-recv').onclick = recvSheet; $('#b-set').onclick = () => go('settings');
  paintHome();
  const tick = async () => { await refresh(); paintHome(); };
  tick(); poll = setInterval(tick, 6000);
}

function sheet(inner) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet">${inner}</div>`;
  m.onclick = (e) => { if (e.target === m) m.remove(); };
  document.body.appendChild(m); return m;
}
function recvSheet() {
  const m = sheet(`<h2>${t('receive')}</h2><p>${t('recvText')}</p>
    <p><b>${t('addrAccept')}</b></p>
    <div class="addr" style="word-break:break-all;font-size:12px"><span>${S.address}</span></div>
    <div style="height:12px"></div><button class="btn" id="m-copy">${t('copy')}</button>
    <div style="height:16px"></div><p><b>${t('addrDirect')}</b></p>
    <div class="addr" style="word-break:break-all;font-size:12px"><span>${S.addressDirect}</span></div>
    <div style="height:12px"></div><button class="btn sec" id="m-copy2">${t('copy')}</button>`);
  $('#m-copy', m).onclick = () => copy(S.address);
  $('#m-copy2', m).onclick = () => copy(S.addressDirect);
}
function sendSheet() {
  const m = sheet(`<h2>${t('send')}</h2>
    <input id="m-to" placeholder="${t('to')}" autocapitalize="off" autocomplete="off" spellcheck="false">
    <input id="m-amt" placeholder="${t('amount')}" inputmode="decimal" autocomplete="off">
    <label class="chk"><input type="checkbox" id="m-rev"><span>${t('revLbl')}</span></label>
    <p id="m-fee">${t('fee')}: ${fmt(FEE)} KOV</p>
    <div class="row"><button class="btn sec" id="m-x">${t('cancel')}</button><button class="btn" id="m-go">${t('sendBtn')}</button></div>`);
  $('#m-x', m).onclick = () => m.remove();
  $('#m-rev', m).onchange = (e) => { $('#m-fee', m).textContent = t('fee') + ': ' + fmt(e.target.checked ? PENDING_FEE : FEE) + ' KOV'; };
  $('#m-go', m).onclick = async () => {
    const btn = $('#m-go', m); btn.disabled = true; btn.textContent = t('sending');
    try { await doSend($('#m-to', m).value.trim(), $('#m-amt', m).value, $('#m-rev', m).checked); toast(t('sentOk')); m.remove(); await refresh(); paintHome(); }
    catch (e) { toast(e.message); btn.disabled = false; btn.textContent = t('sendBtn'); }
  };
}

function vSettings() {
  shell(`<div class="card"><h2>${t('nodeTitle')}</h2>
    <input id="f-url" value="${esc(localStorage.getItem(LS.node) || '')}" autocapitalize="off">
    <input id="f-tok" value="${esc(localStorage.getItem(LS.token) || '')}" autocapitalize="off">
    <button class="btn" id="b-save">${t('save')}</button></div>
    <div class="card"><button class="btn sec" id="b-words">${t('showWords')}</button></div>
    <div class="card"><button class="btn bad" id="b-del">${t('delWallet')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go('home');
  $('#b-save').onclick = () => { localStorage.setItem(LS.node, $('#f-url').value.trim().replace(/\/+$/, '')); localStorage.setItem(LS.token, $('#f-tok').value.trim()); toast('OK'); };
  $('#b-words').onclick = () => {
    const m = sheet(`<h2>${t('showWords')}</h2><input id="m-pw" type="password" placeholder="${t('pw').split(' (')[0]}"><div id="m-out"></div><button class="btn" id="m-go">${t('unlock')}</button>`);
    $('#m-go', m).onclick = async () => {
      try { const words = await entropyToWords(unhex(await openVault($('#m-pw', m).value)));
        $('#m-out', m).innerHTML = `<div class="warn">${t('recWarn')}</div><div class="words">${words.map((w, i) => `<div><b>${i + 1}</b>${w}</div>`).join('')}</div>`;
        $('#m-pw', m).remove(); $('#m-go', m).remove();
      } catch { toast(t('wrongPw')); }
    };
  };
  $('#b-del').onclick = () => {
    if (!confirm(t('delWarn'))) return;
    localStorage.removeItem(LS.vault); S.seedHex = null; go('welcome');
  };
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { toast(text); }
}

// ---------- boot ----------
async function boot() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.get('node')) { localStorage.setItem(LS.node, q.get('node').replace(/\/+$/, '')); if (q.get('token')) localStorage.setItem(LS.token, q.get('token')); history.replaceState(null, '', location.pathname); }
  app().innerHTML = '<div class="card"><p>...</p></div>';
  try {
    await init();
    WORDS = (await (await fetch('bip39-english.txt')).text()).split(/\s+/).filter(Boolean);
    if (WORDS.length !== 2048) throw new Error('wordlist');
  } catch (e) { app().innerHTML = `<div class="card"><h2>Error</h2><p>${esc(e.message || e)}</p></div>`; return; }
  if (!localStorage.getItem(LS.node)) localStorage.setItem(LS.node, DEFAULT_NODE);
  go(localStorage.getItem(LS.vault) ? 'unlock' : 'welcome');
}
if (!globalThis.__KOV_TEST) boot();
export { fmt, parseKov, entropyToWords, wordsToEntropy, sealVault, openVault };
export const _setWords = (w) => { WORDS = w; };
