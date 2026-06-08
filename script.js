/* ============================================================
   LUMI — script.js v2
   Tradutor inteligente com Groq, FAB de estilos, modo claro/escuro
   ============================================================ */

const PROXY_URL = 'https://zwryvvhkwundyrwpamdt.supabase.co/functions/v1/groq-proxy';

/* ── IDIOMAS ── */
const LANGUAGES = [
  { code:'pt',  name:'Português',   native:'Português',   flag:'🇧🇷' },
  { code:'en',  name:'Inglês',      native:'English',     flag:'🇺🇸' },
  { code:'es',  name:'Espanhol',    native:'Español',     flag:'🇪🇸' },
  { code:'fr',  name:'Francês',     native:'Français',    flag:'🇫🇷' },
  { code:'de',  name:'Alemão',      native:'Deutsch',     flag:'🇩🇪' },
  { code:'it',  name:'Italiano',    native:'Italiano',    flag:'🇮🇹' },
  { code:'ja',  name:'Japonês',     native:'日本語',       flag:'🇯🇵' },
  { code:'zh',  name:'Chinês',      native:'中文',         flag:'🇨🇳' },
  { code:'ko',  name:'Coreano',     native:'한국어',       flag:'🇰🇷' },
  { code:'ar',  name:'Árabe',       native:'العربية',     flag:'🇸🇦' },
  { code:'ru',  name:'Russo',       native:'Русский',     flag:'🇷🇺' },
  { code:'nl',  name:'Holandês',    native:'Nederlands',  flag:'🇳🇱' },
  { code:'pl',  name:'Polonês',     native:'Polski',      flag:'🇵🇱' },
  { code:'tr',  name:'Turco',       native:'Türkçe',      flag:'🇹🇷' },
  { code:'hi',  name:'Hindi',       native:'हिन्दी',      flag:'🇮🇳' },
  { code:'sv',  name:'Sueco',       native:'Svenska',     flag:'🇸🇪' },
  { code:'no',  name:'Norueguês',   native:'Norsk',       flag:'🇳🇴' },
  { code:'da',  name:'Dinamarquês', native:'Dansk',       flag:'🇩🇰' },
  { code:'he',  name:'Hebraico',    native:'עברית',       flag:'🇮🇱' },
  { code:'uk',  name:'Ucraniano',   native:'Українська',  flag:'🇺🇦' },
];

/* ── TONS ── */
const TONES = {
  natural:      { label:'🌿 Natural', prompt:'Traduza de forma completamente natural, como um falante nativo escreveria. Adapte expressões idiomáticas e culturais.' },
  informal:     { label:'😊 Informal', prompt:'Traduza de forma informal e descontraída, como numa conversa entre amigos.' },
  formal:       { label:'👔 Formal', prompt:'Traduza de forma formal e respeitosa, adequada para contextos profissionais ou acadêmicos.' },
  profissional: { label:'💼 Profissional', prompt:'Traduza com linguagem profissional precisa, adequada para e-mails, relatórios ou documentos corporativos.' },
  melhorar:     { label:'✨ Melhorar', prompt:'Traduza e ao mesmo tempo melhore o texto: corrija inconsistências, melhore a clareza e o estilo, mantendo o significado original.' },
};

/* ── Estado ── */
let langFrom    = LANGUAGES[0];
let langTo      = LANGUAGES[1];
let selectingFor = 'from';
let currentTone  = 'natural';
let history      = JSON.parse(localStorage.getItem('lumi_history') || '[]');
let fabOpen      = false;
let isDark       = localStorage.getItem('lumi_theme') !== 'light';

/* ── Utils ── */
const $ = id => document.getElementById(id);
function showToast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

/* ── SPLASH ── */
window.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  setTimeout(() => { $('app').style.display = 'flex'; }, 2200);
});

/* ── TEMA ── */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  $('theme-icon-dark').style.display  = isDark ? 'block' : 'none';
  $('theme-icon-light').style.display = isDark ? 'none'  : 'block';
}

$('theme-btn').addEventListener('click', () => {
  isDark = !isDark;
  localStorage.setItem('lumi_theme', isDark ? 'dark' : 'light');
  applyTheme();
});

/* ── LANG UI ── */
function updateLangUI() {
  $('lang-from-flag').textContent = langFrom.flag;
  $('lang-from-name').textContent = langFrom.name;
  $('lang-to-flag').textContent   = langTo.flag;
  $('lang-to-name').textContent   = langTo.name;
  $('output-lang-tag').textContent = langTo.code.toUpperCase();
}
updateLangUI();

$('swap-btn').addEventListener('click', () => {
  const out = $('output-text').textContent.trim();
  [langFrom, langTo] = [langTo, langFrom];
  updateLangUI();
  if (out) {
    $('input-text').value = out;
    updateCharCount();
    $('output-card').style.display = 'none';
    $('nuances-card').style.display = 'none';
  }
});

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
function closeLangModal() { $('lang-modal').style.display = 'none'; }
$('lang-modal-overlay').addEventListener('click', closeLangModal);
$('lang-search').addEventListener('input', function() { renderLangList(this.value.toLowerCase()); });

function renderLangList(filter) {
  const current = selectingFor === 'from' ? langFrom : langTo;
  const items = LANGUAGES.filter(l => !filter || l.name.toLowerCase().includes(filter) || l.native.toLowerCase().includes(filter));
  $('lang-list').innerHTML = items.map(l => `
    <div class="lang-item ${l.code === current.code ? 'active' : ''}" onclick="selectLang('${l.code}')">
      <span class="lang-item-flag">${l.flag}</span>
      <span class="lang-item-name">${l.name}</span>
      <span class="lang-item-native">${l.native}</span>
    </div>`).join('');
}

window.selectLang = function(code) {
  const lang = LANGUAGES.find(l => l.code === code); if (!lang) return;
  if (selectingFor === 'from') { if (lang.code === langTo.code) [langFrom, langTo] = [langTo, langFrom]; else langFrom = lang; }
  else { if (lang.code === langFrom.code) [langFrom, langTo] = [langTo, langFrom]; else langTo = lang; }
  updateLangUI(); closeLangModal();
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';
};

/* ── INPUT ── */
$('input-text').addEventListener('input', updateCharCount);
function updateCharCount() {
  const len = $('input-text').value.length;
  $('char-count').textContent = len >= 1000 ? (len/1000).toFixed(1)+'k' : len;
}

$('paste-btn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    $('input-text').value = text.slice(0, 30000); updateCharCount();
    showToast('Colado!');
  } catch { showToast('Permita acesso à área de transferência'); }
});

$('clear-btn').addEventListener('click', () => {
  $('input-text').value = ''; updateCharCount();
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';
});

/* ── FAB ── */
$('fab-btn').addEventListener('click', () => {
  fabOpen = !fabOpen;
  $('fab-menu').style.display = fabOpen ? 'block' : 'none';
  $('fab-btn').classList.toggle('active', fabOpen);
});

document.addEventListener('click', e => {
  if (fabOpen && !$('fab-wrap').contains(e.target)) {
    fabOpen = false;
    $('fab-menu').style.display = 'none';
    $('fab-btn').classList.remove('active');
  }
});

document.querySelectorAll('.fab-item').forEach(btn => {
  btn.addEventListener('click', () => {
    currentTone = btn.dataset.tone;
    document.querySelectorAll('.fab-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // Atualiza label do FAB
    const icons = { natural:'🌿', informal:'😊', formal:'👔', profissional:'💼', melhorar:'✨' };
    $('fab-label').textContent = icons[currentTone] || 'Aa';
    fabOpen = false;
    $('fab-menu').style.display = 'none';
    $('fab-btn').classList.remove('active');
    showToast('Estilo: ' + TONES[currentTone].label);
  });
});

/* ── TRADUÇÃO ── */
$('translate-btn').addEventListener('click', translate);
$('input-text').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) translate(); });

async function translate() {
  const text = $('input-text').value.trim();
  if (!text) { showToast('Digite algo para traduzir ✍️'); return; }

  $('translate-btn').disabled = true;
  $('translate-btn').querySelector('.translate-btn-text').style.display = 'none';
  $('translate-btn').querySelector('.translate-btn-loader').style.display = 'flex';
  $('output-card').style.display = 'none';
  $('nuances-card').style.display = 'none';

  try {
    const toneInstruction = TONES[currentTone]?.prompt || TONES.natural.prompt;
    const isLong = text.length > 500;

    const systemPrompt = `Você é Lumi, um tradutor de elite. ${toneInstruction}

Responda SOMENTE em JSON sem nenhum texto fora:
{
  "translation": "tradução completa aqui",
  "nuances": "1 frase curta e específica sobre nuance, escolha cultural ou de estilo feita"
}`;

    const userPrompt = `Traduza do ${langFrom.name} para o ${langTo.name}:\n\n${text}`;

    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system: systemPrompt, messages: [{ role:'user', content: userPrompt }], max_tokens: 4000 })
    });

    const data = await res.json();
    const raw = data.content?.[0]?.text || '';

    let parsed;
    try { parsed = JSON.parse(raw.replace(/```json|```/g,'').trim()); }
    catch { parsed = { translation: raw, nuances: '' }; }

    $('output-text').textContent = parsed.translation || '';
    $('output-lang-tag').textContent = langTo.code.toUpperCase();
    $('output-card').style.display = 'block';
    $('quality-badge').style.display = 'flex';
    $('quality-text').textContent = TONES[currentTone]?.label || 'Natural';

    if (parsed.nuances) {
      $('nuances-text').textContent = parsed.nuances;
      $('nuances-card').style.display = 'block';
    }

    saveHistory(text, parsed.translation || '', parsed.nuances || '');

  } catch(e) {
    showToast('Erro de conexão. Tente novamente.');
  } finally {
    $('translate-btn').disabled = false;
    $('translate-btn').querySelector('.translate-btn-text').style.display = '';
    $('translate-btn').querySelector('.translate-btn-loader').style.display = 'none';
  }
}

/* ── COPY / SPEAK ── */
$('copy-btn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('output-text').textContent);
    $('copy-btn').classList.add('success'); showToast('Copiado! ✓');
    setTimeout(() => $('copy-btn').classList.remove('success'), 2000);
  } catch { showToast('Não foi possível copiar'); }
});

function speak(text, lang) {
  if (!('speechSynthesis' in window)) { showToast('Dispositivo não suporta leitura em voz'); return; }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = lang; utt.rate = 0.9;
  window.speechSynthesis.speak(utt);
}
$('speak-input-btn').addEventListener('click', () => { const t = $('input-text').value.trim(); if(t) speak(t, langFrom.code); else showToast('Digite algo primeiro'); });
$('speak-output-btn').addEventListener('click', () => { const t = $('output-text').textContent.trim(); if(t) speak(t, langTo.code); });

/* ── HISTÓRICO ── */
function saveHistory(original, translated, nuances) {
  history.unshift({ from:langFrom.code, to:langTo.code, fromName:langFrom.name, toName:langTo.name, tone:currentTone, original:original.slice(0,300), translated:translated.slice(0,300), nuances, ts:Date.now() });
  history = history.slice(0, 100);
  localStorage.setItem('lumi_history', JSON.stringify(history));
}

$('history-btn').addEventListener('click', () => {
  renderHistory();
  $('history-page').style.display = 'flex';
});
$('history-back-btn').addEventListener('click', () => { $('history-page').style.display = 'none'; });

$('clear-history-btn').addEventListener('click', () => {
  if (confirm('Limpar todo o histórico?')) {
    history = []; localStorage.removeItem('lumi_history');
    renderHistory(); showToast('Histórico limpo');
  }
});

function escapeHtml(t) { return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function renderHistory() {
  const list = $('history-list');
  if (history.length === 0) { list.innerHTML = '<div class="history-empty">Nenhuma tradução ainda 🌿</div>'; return; }
  list.innerHTML = history.map((h, i) => `
    <div class="history-item">
      <div class="history-item-body" onclick="loadHistory(${i})">
        <div class="history-langs">${h.fromName} → ${h.toName} ${TONES[h.tone]?.label||''}</div>
        <div class="history-original">${escapeHtml(h.original)}</div>
        <div class="history-translated">${escapeHtml(h.translated)}</div>
      </div>
      <div class="history-item-footer">
        <button class="history-del-btn" onclick="deleteHistory(${i})">🗑 Excluir</button>
      </div>
    </div>`).join('');
}

window.loadHistory = function(i) {
  const h = history[i];
  langFrom = LANGUAGES.find(l => l.code === h.from) || langFrom;
  langTo   = LANGUAGES.find(l => l.code === h.to)   || langTo;
  currentTone = h.tone || 'natural';
  updateLangUI();
  $('input-text').value = h.original; updateCharCount();
  $('output-text').textContent = h.translated;
  $('output-lang-tag').textContent = h.to.toUpperCase();
  $('output-card').style.display = 'block';
  $('quality-badge').style.display = 'flex';
  $('quality-text').textContent = TONES[h.tone]?.label || 'Natural';
  if (h.nuances) { $('nuances-text').textContent = h.nuances; $('nuances-card').style.display = 'block'; }
  $('history-page').style.display = 'none';
};

window.deleteHistory = function(i) {
  history.splice(i, 1);
  localStorage.setItem('lumi_history', JSON.stringify(history));
  renderHistory();
  showToast('Tradução excluída');
};
