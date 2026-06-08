/* ============================================================
   LUMI — script.js
   Tradutor inteligente com Groq API via Supabase proxy
   ============================================================ */

/* ── CONFIGURE AQUI a URL do seu proxy Supabase ── */
const PROXY_URL = 'https://zwryvvhkwundyrwpamdt.supabase.co/functions/v1/groq-proxy';

/* ── IDIOMAS ── */
const LANGUAGES = [
  { code: 'pt',    name: 'Português',   native: 'Português',    flag: '🇧🇷' },
  { code: 'en',    name: 'Inglês',      native: 'English',      flag: '🇺🇸' },
  { code: 'es',    name: 'Espanhol',    native: 'Español',      flag: '🇪🇸' },
  { code: 'fr',    name: 'Francês',     native: 'Français',     flag: '🇫🇷' },
  { code: 'de',    name: 'Alemão',      native: 'Deutsch',      flag: '🇩🇪' },
  { code: 'it',    name: 'Italiano',    native: 'Italiano',     flag: '🇮🇹' },
  { code: 'ja',    name: 'Japonês',     native: '日本語',        flag: '🇯🇵' },
  { code: 'zh',    name: 'Chinês',      native: '中文',          flag: '🇨🇳' },
  { code: 'ko',    name: 'Coreano',     native: '한국어',        flag: '🇰🇷' },
  { code: 'ar',    name: 'Árabe',       native: 'العربية',      flag: '🇸🇦' },
  { code: 'ru',    name: 'Russo',       native: 'Русский',      flag: '🇷🇺' },
  { code: 'nl',    name: 'Holandês',    native: 'Nederlands',   flag: '🇳🇱' },
  { code: 'pl',    name: 'Polonês',     native: 'Polski',       flag: '🇵🇱' },
  { code: 'tr',    name: 'Turco',       native: 'Türkçe',       flag: '🇹🇷' },
  { code: 'hi',    name: 'Hindi',       native: 'हिन्दी',       flag: '🇮🇳' },
  { code: 'sv',    name: 'Sueco',       native: 'Svenska',      flag: '🇸🇪' },
  { code: 'no',    name: 'Norueguês',   native: 'Norsk',        flag: '🇳🇴' },
  { code: 'da',    name: 'Dinamarquês', native: 'Dansk',        flag: '🇩🇰' },
  { code: 'he',    name: 'Hebraico',    native: 'עברית',        flag: '🇮🇱' },
  { code: 'uk',    name: 'Ucraniano',   native: 'Українська',   flag: '🇺🇦' },
];

/* ── Estado ── */
let langFrom = LANGUAGES[0]; // Português
let langTo   = LANGUAGES[1]; // Inglês
let selectingFor = 'from';
let history  = JSON.parse(localStorage.getItem('lumi_history') || '[]');
let speaking = false;

/* ── Utils ── */
const $ = id => document.getElementById(id);

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

/* ── SPLASH ── */
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    $('app').style.display = 'flex';
  }, 2200);
});

/* ── LANGUAGE UI ── */
function updateLangUI() {
  $('lang-from-flag').textContent = langFrom.flag;
  $('lang-from-name').textContent = langFrom.name;
  $('lang-to-flag').textContent   = langTo.flag;
  $('lang-to-name').textContent   = langTo.name;

  const tag = $('output-lang-tag');
  tag.textContent = langTo.code.toUpperCase();
}
updateLangUI();

/* Swap */
$('swap-btn').addEventListener('click', () => {
  const outputText = $('output-text').textContent.trim();
  const inputText  = $('input-text').value.trim();

  $('swap-btn').classList.add('spinning');
  setTimeout(() => $('swap-btn').classList.remove('spinning'), 400);

  [langFrom, langTo] = [langTo, langFrom];
  updateLangUI();

  if (outputText) {
    $('input-text').value = outputText;
    updateCharCount();
    $('output-card').style.display = 'none';
    $('nuances-card').style.display = 'none';
  }
});

/* Open lang modal */
$('lang-from-btn').addEventListener('click', () => openLangModal('from'));
$('lang-to-btn').addEventListener('click',   () => openLangModal('to'));

function openLangModal(which) {
  selectingFor = which;
  $('lang-modal-title').textContent = which === 'from' ? 'Traduzir de' : 'Traduzir para';
  renderLangList('');
  $('lang-search').value = '';
  $('lang-modal').style.display = 'flex';
  setTimeout(() => $('lang-search').focus(), 300);
}

function closeLangModal() {
  $('lang-modal').style.display = 'none';
}

$('lang-modal-overlay').addEventListener('click', closeLangModal);

$('lang-search').addEventListener('input', function() {
  renderLangList(this.value.toLowerCase());
});

function renderLangList(filter) {
  const list = $('lang-list');
  const current = selectingFor === 'from' ? langFrom : langTo;
  const items = LANGUAGES.filter(l =>
    !filter ||
    l.name.toLowerCase().includes(filter) ||
    l.native.toLowerCase().includes(filter)
  );
  list.innerHTML = items.map(l => `
    <div class="lang-item ${l.code === current.code ? 'active' : ''}"
         onclick="selectLang('${l.code}')">
      <span class="lang-item-flag">${l.flag}</span>
      <span class="lang-item-name">${l.name}</span>
      <span class="lang-item-native">${l.native}</span>
    </div>`).join('');
}

window.selectLang = function(code) {
  const lang = LANGUAGES.find(l => l.code === code);
  if (!lang) return;

  if (selectingFor === 'from') {
    if (lang.code === langTo.code) [langFrom, langTo] = [langTo, langFrom];
    else langFrom = lang;
  } else {
    if (lang.code === langFrom.code) [langFrom, langTo] = [langTo, langFrom];
    else langTo = lang;
  }

  updateLangUI();
  closeLangModal();
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';
};

/* ── INPUT ── */
$('input-text').addEventListener('input', updateCharCount);

function updateCharCount() {
  const len = $('input-text').value.length;
  $('char-count').textContent = len >= 1000
    ? (len / 1000).toFixed(1) + 'k'
    : len;
}

$('paste-btn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    $('input-text').value = text.slice(0, 30000);
    updateCharCount();
    showToast('Texto colado!');
  } catch { showToast('Permita acesso à área de transferência'); }
});

$('clear-btn').addEventListener('click', () => {
  $('input-text').value = '';
  updateCharCount();
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';
});

/* ── TRADUÇÃO ── */
$('translate-btn').addEventListener('click', translate);

$('input-text').addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) translate();
});

async function translate() {
  const text = $('input-text').value.trim();
  if (!text) { showToast('Digite algo para traduzir ✍️'); return; }

  // Loading state
  $('translate-btn').disabled = true;
  $('translate-btn').querySelector('.translate-btn-text').style.display = 'none';
  $('translate-btn').querySelector('.translate-btn-loader').style.display = 'flex';
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';

  try {
    const fromName = langFrom.name;
    const toName   = langTo.name;

    // Detecta se o texto é longo (>500 chars) para ativar chunking
    const isLong = text.length > 500;

    const systemPrompt = `Você é Lumi, um tradutor de elite especializado em tradução precisa e natural.

Suas capacidades:
- Traduz com precisão preservando tom, estilo e registro do texto original
- Entende contexto, ironia, expressões idiomáticas e gírias
- Adapta nuances culturais de forma natural no idioma de destino
- Para textos longos, mantém coerência e consistência terminológica ao longo de todo o texto

Responda SEMPRE em JSON no seguinte formato, sem nenhum texto fora do JSON:
{
  "translation": "tradução completa aqui",
  "nuances": "em 1-2 frases curtas: algo interessante sobre nuances, contexto cultural ou escolhas de tradução. Seja específico e útil, não genérico."
}`;

    const userPrompt = isLong
      ? `Traduza do ${fromName} para o ${toName} o seguinte texto completo. Preserve a estrutura, formatação e estilo:\n\n${text}`
      : `Traduza do ${fromName} para o ${toName}:\n\n${text}`;

    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        max_tokens: 4000
      })
    });

    const data = await res.json();
    const raw = data.content?.[0]?.text || '';

    let parsed;
    try {
      const clean = raw.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      parsed = { translation: raw, nuances: '' };
    }

    const translation = parsed.translation || '';
    const nuances     = parsed.nuances || '';

    // Mostra resultado
    $('output-text').textContent = translation;
    $('output-lang-tag').textContent = langTo.code.toUpperCase();
    $('output-card').style.display = 'block';
    $('quality-badge').style.display = 'flex';
    $('quality-text').textContent = isLong ? 'Texto longo traduzido' : 'Tradução natural';

    if (nuances) {
      $('nuances-text').textContent = nuances;
      $('nuances-card').style.display = 'block';
    }

    // Salva no histórico
    saveHistory(text, translation, nuances);

  } catch(e) {
    showToast('Erro de conexão. Verifique sua internet.');
  } finally {
    $('translate-btn').disabled = false;
    $('translate-btn').querySelector('.translate-btn-text').style.display = '';
    $('translate-btn').querySelector('.translate-btn-loader').style.display = 'none';
  }
}

/* ── COPY ── */
$('copy-btn').addEventListener('click', async () => {
  const text = $('output-text').textContent;
  try {
    await navigator.clipboard.writeText(text);
    $('copy-btn').classList.add('success');
    showToast('Copiado! ✓');
    setTimeout(() => $('copy-btn').classList.remove('success'), 2000);
  } catch { showToast('Não foi possível copiar'); }
});

/* ── SPEAK ── */
function speak(text, lang) {
  if (!('speechSynthesis' in window)) { showToast('Seu dispositivo não suporta leitura em voz'); return; }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = lang;
  utt.rate = 0.9;
  window.speechSynthesis.speak(utt);
}

$('speak-input-btn').addEventListener('click', () => {
  const t = $('input-text').value.trim();
  if (t) speak(t, langFrom.code);
  else showToast('Digite algo primeiro');
});

$('speak-output-btn').addEventListener('click', () => {
  const t = $('output-text').textContent.trim();
  if (t) speak(t, langTo.code);
});

/* ── HISTÓRICO ── */
function saveHistory(original, translated, nuances) {
  history.unshift({
    from: langFrom.code,
    to:   langTo.code,
    fromName: langFrom.name,
    toName:   langTo.name,
    original:   original.slice(0, 200),
    translated: translated.slice(0, 200),
    nuances,
    ts: Date.now()
  });
  history = history.slice(0, 50);
  localStorage.setItem('lumi_history', JSON.stringify(history));
}

$('save-btn').addEventListener('click', () => {
  showToast('Salvo no histórico ✓');
});

$('history-btn').addEventListener('click', () => {
  renderHistory();
  $('history-modal').style.display = 'flex';
});

$('history-modal-overlay').addEventListener('click', () => {
  $('history-modal').style.display = 'none';
});

$('clear-history-btn').addEventListener('click', () => {
  if (confirm('Limpar todo o histórico?')) {
    history = [];
    localStorage.removeItem('lumi_history');
    renderHistory();
    showToast('Histórico limpo');
  }
});

function renderHistory() {
  const list = $('history-list');
  if (history.length === 0) {
    list.innerHTML = '<div class="history-empty">Nenhuma tradução ainda</div>';
    return;
  }
  list.innerHTML = history.map((h, i) => `
    <div class="history-item" onclick="loadHistory(${i})">
      <div class="history-langs">${h.fromName} → ${h.toName}</div>
      <div class="history-original">${escapeHtml(h.original)}</div>
      <div class="history-translated">${escapeHtml(h.translated)}</div>
    </div>`).join('');
}

window.loadHistory = function(i) {
  const h = history[i];
  langFrom = LANGUAGES.find(l => l.code === h.from) || langFrom;
  langTo   = LANGUAGES.find(l => l.code === h.to)   || langTo;
  updateLangUI();
  $('input-text').value = h.original;
  updateCharCount();
  $('output-text').textContent = h.translated;
  $('output-lang-tag').textContent = h.to.toUpperCase();
  $('output-card').style.display = 'block';
  $('quality-badge').style.display = 'flex';
  if (h.nuances) {
    $('nuances-text').textContent = h.nuances;
    $('nuances-card').style.display = 'block';
  }
  $('history-modal').style.display = 'none';
};

function escapeHtml(t) {
  return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
