// Kovium Wallet - clean version. All keys stay on this device.
// Crypto (ML-DSA-65 keys and transaction building/signing) runs in the
// WebAssembly core compiled from the node's own Rust code.
// Kovium is a transparent network: amounts and addresses are public.
import init, { wallet_info, build_send, build_settle } from './kovium_wasm.js';

const DEFAULT_NODE = 'https://167-104-171-197.sslip.io';
const LS = { node: 'kov_node', token: 'kov_token', vault: 'kov_vault', lang: 'kov_lang', hist: 'kov_hist_', fail: 'kov_fail' };
const ATOMIC = 100000000n;
const FEE = 1000n; // minimum network fee (0.00001 KOV)
const PENDING_FEE = 10000n; // fee of a reversible (pending) transfer
const PENDING_MIN = 100000000n; // minimum reversible transfer: 1 KOV
const BLOCK_SECS = 30;
const ADDR_RE = /^kov1[0-9a-f]{74}$/;

const T = {
  en: {
    "welcome": "Your Kovium wallet",
    "welcomeText": "Keys are created on this device. Nobody else ever sees them.",
    "create": "Create new wallet",
    "import": "Import with 24 words",
    "pw": "PIN (4 digits)",
    "pw2": "Repeat PIN",
    "pwShort": "PIN must be exactly 4 digits",
    "pwMismatch": "PINs do not match",
    "recTitle": "Your 24 recovery words",
    "recWarn": "Write these words on paper and keep them private. Anyone with them can take your coins. If you lose them, the coins are lost forever.",
    "saved": "I wrote the words down safely",
    "cont": "Continue",
    "importTitle": "Import wallet",
    "importText": "Type your 24 recovery words separated by spaces.",
    "badWords": "The words are not valid. Check spelling and order.",
    "needSaved": "Please confirm that you saved the words",
    "unlock": "Unlock",
    "unlockTitle": "Welcome back",
    "wrongPw": "Wrong PIN",
    "balance": "Total balance",
    "pending": "Pending",
    "send": "Send",
    "receive": "Receive",
    "history": "History",
    "noTx": "No transactions yet",
    "to": "Recipient address",
    "amount": "Amount (KOV)",
    "fee": "Network fee",
    "sendBtn": "Send now",
    "sending": "Building and signing...",
    "sentOk": "Sent. It confirms in the next block.",
    "copy": "Copy",
    "copied": "Copied",
    "settings": "Settings",
    "back": "Back",
    "cancel": "Cancel",
    "online": "Connected",
    "offline": "Node not reachable",
    "badAddr": "This is not a valid kov1 address",
    "badAmount": "Enter a valid amount",
    "noFunds": "Not enough spendable balance (amount + fee)",
    "recvText": "Share this address to receive KOV.",
    "showWords": "Show recovery words",
    "delWallet": "Remove wallet from this device",
    "delWarn": "This deletes the wallet from this device. Without your 24 words the coins are lost. Continue?",
    "inLbl": "Received",
    "outLbl": "Sent",
    "block": "Block",
    "mined": "Mining reward",
    "refunded": "Returned to you",
    "autoBack": "Returns to you automatically if it is not accepted.",
    "showAll": "Show all",
    "showLess": "Show less",
    "limitErr": "This recipient already has the maximum of 5 reversible transfers waiting (per 24 hours). Send a normal transfer, or try again later.",
    "height": "Height",
    "lock": "Lock",
    "revLbl": "Reversible transfer (receiver has 24 h to accept, otherwise it returns to you)",
    "revMin": "A reversible transfer must be at least 1 KOV",
    "revRefuse": "This address refuses reversible transfers",
    "pendIn": "Waiting for you to accept",
    "pendOut": "Sent by you, not accepted yet",
    "accept": "Accept all",
    "reclaim": "Take back",
    "done": "Submitted. It confirms in the next block.",
    "hoursLeft": "about {h} h left",
    "addrAccept": "Main address (accepts normal and reversible transfers)",
    "addrDirect": "Direct-only address (refuses reversible transfers; for exchanges and bots)",
    "nothing": "Nothing to do yet",
    "refundIn": "refund possible in",
    "fixedSoon": "locked shortly",
    "language": "Language",
    "tooMany": "Too many attempts. Try again in {s} seconds.",
    "langName": "English"
  },
  fr: {
    "welcome": "Votre portefeuille Kovium",
    "welcomeText": "Les clés sont créées sur cet appareil. Personne d’autre ne les voit jamais.",
    "create": "Créer un portefeuille",
    "import": "Importer avec 24 mots",
    "pw": "Code PIN (4 chiffres)",
    "pw2": "Répétez le PIN",
    "pwShort": "Le PIN doit comporter exactement 4 chiffres",
    "pwMismatch": "Les PIN ne correspondent pas",
    "recTitle": "Vos 24 mots de récupération",
    "recWarn": "Écrivez ces mots sur papier et gardez-les secrets. Quiconque les possède peut prendre vos pièces. Si vous les perdez, les pièces sont perdues pour toujours.",
    "saved": "J’ai noté les mots en lieu sûr",
    "cont": "Continuer",
    "importTitle": "Importer un portefeuille",
    "importText": "Saisissez vos 24 mots de récupération séparés par des espaces.",
    "badWords": "Les mots ne sont pas valides. Vérifiez l’orthographe et l’ordre.",
    "needSaved": "Confirmez que vous avez noté les mots",
    "unlock": "Déverrouiller",
    "unlockTitle": "Bon retour",
    "wrongPw": "PIN incorrect",
    "balance": "Solde total",
    "pending": "En attente",
    "send": "Envoyer",
    "receive": "Recevoir",
    "history": "Historique",
    "noTx": "Aucune transaction",
    "to": "Adresse du destinataire",
    "amount": "Montant (KOV)",
    "fee": "Frais de réseau",
    "sendBtn": "Envoyer maintenant",
    "sending": "Construction et signature…",
    "sentOk": "Envoyé. Confirmation au prochain bloc.",
    "copy": "Copier",
    "copied": "Copié",
    "settings": "Paramètres",
    "back": "Retour",
    "cancel": "Annuler",
    "online": "Connecté",
    "offline": "Nœud injoignable",
    "badAddr": "Ce n’est pas une adresse kov1 valide",
    "badAmount": "Saisissez un montant valide",
    "noFunds": "Solde disponible insuffisant (montant + frais)",
    "recvText": "Partagez cette adresse pour recevoir des KOV.",
    "showWords": "Afficher les mots de récupération",
    "delWallet": "Supprimer le portefeuille de cet appareil",
    "delWarn": "Cela supprime le portefeuille de cet appareil. Sans vos 24 mots, les pièces sont perdues. Continuer ?",
    "inLbl": "Reçu",
    "outLbl": "Envoyé",
    "block": "Bloc",
    "mined": "Récompense de minage",
    "refunded": "Retourné à vous",
    "autoBack": "Revient automatiquement à vous s’il n’est pas accepté.",
    "showAll": "Tout afficher",
    "showLess": "Afficher moins",
    "limitErr": "Ce destinataire a déjà 5 transferts réversibles en attente (par 24 h). Envoyez un transfert normal ou réessayez plus tard.",
    "height": "Hauteur",
    "lock": "Verrouiller",
    "revLbl": "Transfert réversible (le destinataire a 24 h pour l’accepter, sinon il vous revient)",
    "revMin": "Un transfert réversible doit être d’au moins 1 KOV",
    "revRefuse": "Cette adresse refuse les transferts réversibles",
    "pendIn": "En attente de votre acceptation",
    "pendOut": "Envoyé par vous, pas encore accepté",
    "accept": "Tout accepter",
    "reclaim": "Reprendre",
    "done": "Envoyé. Confirmation au prochain bloc.",
    "hoursLeft": "environ {h} h restantes",
    "addrAccept": "Adresse principale (accepte les transferts normaux et réversibles)",
    "addrDirect": "Adresse directe uniquement (refuse les transferts réversibles ; pour plateformes et bots)",
    "nothing": "Rien à faire pour l’instant",
    "refundIn": "remboursement possible dans",
    "fixedSoon": "verrouillé bientôt",
    "language": "Langue",
    "tooMany": "Trop de tentatives. Réessayez dans {s} secondes.",
    "langName": "Français"
  },
  pt: {
    "welcome": "Sua carteira Kovium",
    "welcomeText": "As chaves são criadas neste dispositivo. Ninguém mais as vê.",
    "create": "Criar carteira",
    "import": "Importar com 24 palavras",
    "pw": "PIN (4 dígitos)",
    "pw2": "Repita o PIN",
    "pwShort": "O PIN deve ter exatamente 4 dígitos",
    "pwMismatch": "Os PINs não coincidem",
    "recTitle": "Suas 24 palavras de recuperação",
    "recWarn": "Escreva estas palavras em papel e mantenha-as em segredo. Quem as tiver pode levar suas moedas. Se as perder, as moedas se perdem para sempre.",
    "saved": "Anotei as palavras em local seguro",
    "cont": "Continuar",
    "importTitle": "Importar carteira",
    "importText": "Digite suas 24 palavras de recuperação separadas por espaços.",
    "badWords": "As palavras não são válidas. Verifique a ortografia e a ordem.",
    "needSaved": "Confirme que guardou as palavras",
    "unlock": "Desbloquear",
    "unlockTitle": "Bem-vindo de volta",
    "wrongPw": "PIN incorreto",
    "balance": "Saldo total",
    "pending": "Pendente",
    "send": "Enviar",
    "receive": "Receber",
    "history": "Histórico",
    "noTx": "Nenhuma transação ainda",
    "to": "Endereço do destinatário",
    "amount": "Valor (KOV)",
    "fee": "Taxa da rede",
    "sendBtn": "Enviar agora",
    "sending": "Construindo e assinando…",
    "sentOk": "Enviado. Confirma no próximo bloco.",
    "copy": "Copiar",
    "copied": "Copiado",
    "settings": "Configurações",
    "back": "Voltar",
    "cancel": "Cancelar",
    "online": "Conectado",
    "offline": "Nó inacessível",
    "badAddr": "Este não é um endereço kov1 válido",
    "badAmount": "Digite um valor válido",
    "noFunds": "Saldo disponível insuficiente (valor + taxa)",
    "recvText": "Compartilhe este endereço para receber KOV.",
    "showWords": "Mostrar palavras de recuperação",
    "delWallet": "Remover carteira deste dispositivo",
    "delWarn": "Isto apaga a carteira deste dispositivo. Sem suas 24 palavras, as moedas se perdem. Continuar?",
    "inLbl": "Recebido",
    "outLbl": "Enviado",
    "block": "Bloco",
    "mined": "Recompensa de mineração",
    "refunded": "Devolvido a você",
    "autoBack": "Volta para você automaticamente se não for aceito.",
    "showAll": "Mostrar tudo",
    "showLess": "Mostrar menos",
    "limitErr": "Este destinatário já tem 5 transferências reversíveis pendentes (por 24 h). Envie uma transferência normal ou tente mais tarde.",
    "height": "Altura",
    "lock": "Bloquear",
    "revLbl": "Transferência reversível (o destinatário tem 24 h para aceitar, senão volta para você)",
    "revMin": "Uma transferência reversível deve ser de pelo menos 1 KOV",
    "revRefuse": "Este endereço recusa transferências reversíveis",
    "pendIn": "Aguardando sua aceitação",
    "pendOut": "Enviado por você, ainda não aceito",
    "accept": "Aceitar tudo",
    "reclaim": "Recuperar",
    "done": "Enviado. Confirma no próximo bloco.",
    "hoursLeft": "cerca de {h} h restantes",
    "addrAccept": "Endereço principal (aceita transferências normais e reversíveis)",
    "addrDirect": "Endereço somente direto (recusa reversíveis; para corretoras e bots)",
    "nothing": "Nada a fazer ainda",
    "refundIn": "reembolso possível em",
    "fixedSoon": "bloqueia em breve",
    "language": "Idioma",
    "tooMany": "Muitas tentativas. Tente novamente em {s} segundos.",
    "langName": "Português"
  },
  zh: {
    "welcome": "您的 Kovium 钱包",
    "welcomeText": "密钥在此设备上生成，其他人永远看不到。",
    "create": "创建新钱包",
    "import": "用 24 个单词导入",
    "pw": "PIN 码（4 位数字）",
    "pw2": "再次输入 PIN 码",
    "pwShort": "PIN 码必须是 4 位数字",
    "pwMismatch": "两次输入的 PIN 码不一致",
    "recTitle": "您的 24 个恢复单词",
    "recWarn": "请把这些单词抄在纸上并妥善保密。任何人拥有它们都可以拿走您的币。如果丢失，币将永久丢失。",
    "saved": "我已安全地抄写了这些单词",
    "cont": "继续",
    "importTitle": "导入钱包",
    "importText": "输入您的 24 个恢复单词，用空格分隔。",
    "badWords": "单词无效。请检查拼写和顺序。",
    "needSaved": "请确认您已保存这些单词",
    "unlock": "解锁",
    "unlockTitle": "欢迎回来",
    "wrongPw": "PIN 码错误",
    "balance": "总余额",
    "pending": "待确认",
    "send": "发送",
    "receive": "接收",
    "history": "历史记录",
    "noTx": "暂无交易",
    "to": "收款地址",
    "amount": "金额 (KOV)",
    "fee": "网络费用",
    "sendBtn": "立即发送",
    "sending": "正在构建并签名…",
    "sentOk": "已发送，将在下一个区块确认。",
    "copy": "复制",
    "copied": "已复制",
    "settings": "设置",
    "back": "返回",
    "cancel": "取消",
    "online": "已连接",
    "offline": "无法连接节点",
    "badAddr": "这不是有效的 kov1 地址",
    "badAmount": "请输入有效金额",
    "noFunds": "可用余额不足（金额 + 费用）",
    "recvText": "分享此地址以接收 KOV。",
    "showWords": "显示恢复单词",
    "delWallet": "从此设备移除钱包",
    "delWarn": "这将从此设备删除钱包。没有 24 个单词，币将丢失。是否继续？",
    "inLbl": "收到",
    "outLbl": "发出",
    "block": "区块",
    "mined": "挖矿奖励",
    "refunded": "已退回给您",
    "autoBack": "如果未被接受，将自动退回给您。",
    "showAll": "显示全部",
    "showLess": "收起",
    "limitErr": "该收款人已有 5 笔可撤销转账在等待（每 24 小时）。请发送普通转账，或稍后再试。",
    "height": "高度",
    "lock": "锁定",
    "revLbl": "可撤销转账（收款人有 24 小时接受，否则退回给您）",
    "revMin": "可撤销转账至少为 1 KOV",
    "revRefuse": "该地址拒绝可撤销转账",
    "pendIn": "等待您接受",
    "pendOut": "您已发出，尚未被接受",
    "accept": "全部接受",
    "reclaim": "取回",
    "done": "已提交，将在下一个区块确认。",
    "hoursLeft": "约剩 {h} 小时",
    "addrAccept": "主地址（接受普通和可撤销转账）",
    "addrDirect": "仅直接转账地址（拒绝可撤销转账；适用于交易所和机器人）",
    "nothing": "暂无可操作项",
    "refundIn": "可退款时间",
    "fixedSoon": "即将锁定",
    "language": "语言",
    "tooMany": "尝试次数过多，请在 {s} 秒后重试。",
    "langName": "中文"
  },
  de: {
    "welcome": "Ihre Kovium-Wallet",
    "welcomeText": "Die Schlüssel werden auf diesem Gerät erzeugt. Niemand sonst sieht sie je.",
    "create": "Neue Wallet erstellen",
    "import": "Mit 24 Wörtern importieren",
    "pw": "PIN (4 Ziffern)",
    "pw2": "PIN wiederholen",
    "pwShort": "Die PIN muss genau 4 Ziffern haben",
    "pwMismatch": "Die PINs stimmen nicht überein",
    "recTitle": "Ihre 24 Wiederherstellungswörter",
    "recWarn": "Schreiben Sie diese Wörter auf Papier und halten Sie sie geheim. Wer sie hat, kann Ihre Coins nehmen. Gehen sie verloren, sind die Coins für immer weg.",
    "saved": "Ich habe die Wörter sicher notiert",
    "cont": "Weiter",
    "importTitle": "Wallet importieren",
    "importText": "Geben Sie Ihre 24 Wiederherstellungswörter durch Leerzeichen getrennt ein.",
    "badWords": "Die Wörter sind ungültig. Prüfen Sie Schreibweise und Reihenfolge.",
    "needSaved": "Bitte bestätigen Sie, dass Sie die Wörter gesichert haben",
    "unlock": "Entsperren",
    "unlockTitle": "Willkommen zurück",
    "wrongPw": "Falsche PIN",
    "balance": "Gesamtguthaben",
    "pending": "Ausstehend",
    "send": "Senden",
    "receive": "Empfangen",
    "history": "Verlauf",
    "noTx": "Noch keine Transaktionen",
    "to": "Empfängeradresse",
    "amount": "Betrag (KOV)",
    "fee": "Netzwerkgebühr",
    "sendBtn": "Jetzt senden",
    "sending": "Wird erstellt und signiert…",
    "sentOk": "Gesendet. Bestätigung im nächsten Block.",
    "copy": "Kopieren",
    "copied": "Kopiert",
    "settings": "Einstellungen",
    "back": "Zurück",
    "cancel": "Abbrechen",
    "online": "Verbunden",
    "offline": "Knoten nicht erreichbar",
    "badAddr": "Das ist keine gültige kov1-Adresse",
    "badAmount": "Geben Sie einen gültigen Betrag ein",
    "noFunds": "Nicht genug verfügbares Guthaben (Betrag + Gebühr)",
    "recvText": "Teilen Sie diese Adresse, um KOV zu empfangen.",
    "showWords": "Wiederherstellungswörter anzeigen",
    "delWallet": "Wallet von diesem Gerät entfernen",
    "delWarn": "Dadurch wird die Wallet von diesem Gerät gelöscht. Ohne Ihre 24 Wörter sind die Coins verloren. Fortfahren?",
    "inLbl": "Empfangen",
    "outLbl": "Gesendet",
    "block": "Block",
    "mined": "Mining-Belohnung",
    "refunded": "An Sie zurückgegeben",
    "autoBack": "Kommt automatisch zu Ihnen zurück, wenn es nicht angenommen wird.",
    "showAll": "Alle anzeigen",
    "showLess": "Weniger anzeigen",
    "limitErr": "Dieser Empfänger hat bereits 5 umkehrbare Überweisungen ausstehend (pro 24 h). Senden Sie eine normale Überweisung oder versuchen Sie es später.",
    "height": "Höhe",
    "lock": "Sperren",
    "revLbl": "Umkehrbare Überweisung (der Empfänger hat 24 h zur Annahme, sonst geht sie an Sie zurück)",
    "revMin": "Eine umkehrbare Überweisung muss mindestens 1 KOV betragen",
    "revRefuse": "Diese Adresse lehnt umkehrbare Überweisungen ab",
    "pendIn": "Wartet auf Ihre Annahme",
    "pendOut": "Von Ihnen gesendet, noch nicht angenommen",
    "accept": "Alle annehmen",
    "reclaim": "Zurückholen",
    "done": "Übermittelt. Bestätigung im nächsten Block.",
    "hoursLeft": "noch etwa {h} h",
    "addrAccept": "Hauptadresse (akzeptiert normale und umkehrbare Überweisungen)",
    "addrDirect": "Nur-direkt-Adresse (lehnt umkehrbare ab; für Börsen und Bots)",
    "nothing": "Noch nichts zu tun",
    "refundIn": "Rückerstattung möglich in",
    "fixedSoon": "wird bald gesperrt",
    "language": "Sprache",
    "tooMany": "Zu viele Versuche. Versuchen Sie es in {s} Sekunden erneut.",
    "langName": "Deutsch"
  }
};
const LANGS = ['en', 'zh', 'fr', 'de', 'pt'];
const detectLang = () => { const l = (navigator.language || 'en').slice(0, 2).toLowerCase(); return LANGS.includes(l) ? l : 'en'; };
let lang = localStorage.getItem(LS.lang); if (!LANGS.includes(lang)) lang = detectLang();
const t = (k) => T[lang][k] || T.en[k] || k;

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
function langSelect(id) {
  return `<select class="pill" id="${id}" aria-label="${esc(t('language'))}">${LANGS.map((l) => `<option value="${l}"${l === lang ? ' selected' : ''}>${esc(T[l].langName)}</option>`).join('')}</select>`;
}
function setLang(l) { lang = l; localStorage.setItem(LS.lang, lang); go(view); }
function shell(inner, opts = {}) {
  document.documentElement.dir = 'ltr'; document.documentElement.lang = lang;
  app().innerHTML = `<div class="top"><div class="brand"><img src="logo.png" alt=""><span>Kovium</span><em>Wallet</em></div>
    <div style="display:flex;gap:8px">${opts.lock ? `<button class="pill" id="b-lock">${t('lock')}</button>` : langSelect('b-lang')}</div></div>${inner}`;
  if (!opts.lock) $('#b-lang').onchange = (e) => setLang(e.target.value);
  if (opts.lock) $('#b-lock').onclick = () => { S.seedHex = null; clearInterval(poll); go('unlock'); };
}
function go(v, data) {
  view = v; clearInterval(poll);
  ({ welcome: vWelcome, create: vCreate, import: vImport, unlock: vUnlock, home: vHome, settings: vSettings, history: vHistory })[v](data);
}

function vWelcome() {
  shell(`<div class="landing"><div class="land-hero"><img class="medal" src="logo.png" alt=""><div class="eyebrow">KOVIUM · KOV</div><h1>${t('welcome')}</h1><p>${t('welcomeText')}</p>
    <div class="cta"><button class="btn" id="b-new">${t('create')}</button><button class="btn sec" id="b-imp">${t('import')}</button></div>
    <div class="chips"><span>Open source</span><span>Self-custody</span><span>ML-DSA-65</span><span>No account</span></div></div></div>
`);
  $('#b-new').onclick = () => go('create'); $('#b-imp').onclick = () => go('import');
}

async function vCreate(state) {
  if (!state) { const ent = crypto.getRandomValues(new Uint8Array(32)); state = { ent, words: await entropyToWords(ent) }; }
  shell(`<div class="card"><h2>${t('recTitle')}</h2><div class="warn">${t('recWarn')}</div>
    <div class="words">${state.words.map((w, i) => `<div><b>${i + 1}</b>${w}</div>`).join('')}</div>
    <label class="chk"><input type="checkbox" id="f-ok"><span>${t('saved')}</span></label>
    <input id="f-pw" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="${t('pw')}" autocomplete="new-password">
    <input id="f-pw2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="${t('pw2')}" autocomplete="new-password">
    <button class="btn" id="b-go">${t('cont')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go('welcome');
  $('#b-go').onclick = async () => {
    const pw = $('#f-pw').value;
    if (!$('#f-ok').checked) return toast(t('needSaved'));
    if (!/^\d{4}$/.test(pw)) return toast(t('pwShort'));
    if (pw !== $('#f-pw2').value) return toast(t('pwMismatch'));
    $('#b-go').disabled = true;
    const seedHex = hex(state.ent);
    await sealVault(seedHex, pw); startWallet(seedHex); go('home');
  };
}

function vImport() {
  shell(`<div class="card"><h2>${t('importTitle')}</h2><p>${t('importText')}</p>
    <textarea id="f-w" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>
    <input id="f-pw" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="${t('pw')}" autocomplete="new-password">
    <input id="f-pw2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="${t('pw2')}" autocomplete="new-password">
    <button class="btn" id="b-go">${t('cont')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go('welcome');
  $('#b-go').onclick = async () => {
    const words = $('#f-w').value.toLowerCase().trim().split(/\s+/);
    const pw = $('#f-pw').value;
    const ent = await wordsToEntropy(words);
    if (!ent) return toast(t('badWords'));
    if (!/^\d{4}$/.test(pw)) return toast(t('pwShort'));
    if (pw !== $('#f-pw2').value) return toast(t('pwMismatch'));
    $('#b-go').disabled = true;
    const seedHex = hex(ent);
    await sealVault(seedHex, pw); startWallet(seedHex); go('home');
  };
}

function failState() { try { const f = JSON.parse(localStorage.getItem(LS.fail)); return { n: f.n || 0, until: f.until || 0 }; } catch { return { n: 0, until: 0 }; } }
function vUnlock() {
  shell(`<div class="card"><h2>${t('unlockTitle')}</h2>
    <input id="f-pw" type="password" inputmode="numeric" placeholder="${t('pw').split(' (')[0]}" autocomplete="current-password">
    <button class="btn" id="b-go">${t('unlock')}</button></div>
`);
  const run = async () => {
    const f = failState(), wait = Math.ceil((f.until - Date.now()) / 1000);
    if (wait > 0) return toast(t('tooMany').replace('{s}', wait));
    $('#b-go').disabled = true;
    try { startWallet(await openVault($('#f-pw').value)); localStorage.removeItem(LS.fail); go('home'); }
    catch { const n = f.n + 1; localStorage.setItem(LS.fail, JSON.stringify({ n, until: n >= 5 ? Date.now() + 30000 * Math.min(n - 4, 10) : 0 })); toast(t('wrongPw')); $('#b-go').disabled = false; }
  };
  $('#b-go').onclick = run; $('#f-pw').onkeydown = (e) => { if (e.key === 'Enter') run(); };
}

function histHTML(full) {
  const all = getHist().slice().reverse();
  if (!all.length) return `<div class="empty">${t('noTx')}</div>`;
  const h = full ? all : all.slice(0, 4);
  const who = (x) => x.dir === 'out' ? esc(short(x.to || '')) : (x.from ? esc(short(x.from)) : (x.cb ? t('mined') : (x.rf ? t('refunded') : '')));
  const rows = h.map((x) => `<div class="tx"><div><div>${x.dir === 'in' ? t('inLbl') : t('outLbl')}</div>
    <small>${who(x)}</small></div>
    <div class="a ${x.dir}">${x.dir === 'in' ? '+' : '-'}${fmt(BigInt(x.amt))} KOV</div></div>`).join('');
  const more = !full && all.length > 4 ? `<button class="btn sec" id="h-more" style="width:100%;margin-top:12px">${t('showAll') + ' (' + all.length + ')'}</button>` : '';
  return rows + more;
}
function vHistory() {
  shell(`<div class="card"><h2>${t('history')}</h2><div>${histHTML(true)}</div></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#b-back').onclick = () => go(S.seedHex ? 'home' : 'unlock');
}
function paintHome() {
  if (view !== 'home' || !$('#h-bal')) return;
  $('#h-bal').innerHTML = `${fmt(S.balance)}<small>KOV</small>`;
  $('#h-pend').textContent = S.pending > 0n ? `${t('pending')}: ${fmt(S.pending)} KOV` : '';
  $('#h-st').innerHTML = `<span class="dot ${S.online ? 'on' : ''}"></span>${S.online ? t('online') + ' · ' + t('height') + ' ' + S.height : t('offline')}`;
  $('#h-hist').innerHTML = histHTML();
  const moreBtn = $('#h-more'); if (moreBtn) moreBtn.onclick = () => go('history');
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
  shell(`<div class="home"><div class="col-main"><div class="card hero"><div class="lbl">${t('balance')}</div><div class="bal" id="h-bal">0.00<small>KOV</small></div>
    <div class="sub" id="h-pend"></div><div class="sub" id="h-st"></div>
    <div class="addr"><span>${short(S.address)}</span><button class="pill" id="b-copy">${t('copy')}</button></div></div>
    <div id="h-pend-box"></div>
    <div class="row actions"><button class="big" id="b-send"><span>↗</span>${t('send')}</button><button class="big" id="b-recv"><span>↙</span>${t('receive')}</button></div>
    </div>
    <div class="col-side"><div class="card"><h2>${t('history')}</h2><div id="h-hist"></div></div>
    <div style="text-align:center"><button class="link" id="b-set">${t('settings')}</button></div></div></div>`, { lock: true });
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
  shell(`<div class="card"><h2>${t('language')}</h2>${langSelect('s-lang')}</div>
    <div class="card"><button class="btn sec" id="b-words">${t('showWords')}</button></div>
    <div class="card"><button class="btn bad" id="b-del">${t('delWallet')}</button></div>
    <div style="text-align:center"><button class="link" id="b-back">${t('back')}</button></div>`);
  $('#s-lang').onchange = (e) => setLang(e.target.value);
  $('#b-back').onclick = () => go('home');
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
