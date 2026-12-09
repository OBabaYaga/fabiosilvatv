// ===================================================================
// FabioSilva_TV — script principal (navegação, verificação de idade,
// popup promocional, estado da stream, contadores)
// ===================================================================

const TWITCH_CHANNEL = 'fabiosilva_tv';
const STREAM_CHECK_INTERVAL = 60 * 1000;      // 60 s (a DecAPI bloqueia pedidos abusivos)
const FOLLOWER_CHECK_INTERVAL = 5 * 60 * 1000; // 5 min
const PROMO_DELAY = 1200;                      // popup pouco depois da verificação de idade
const RESPONSIBLE_GAMBLING_URL = 'https://www.jogoresponsavel.pt/';

// Popup atual: Coldbet — 100 free spins sem depósito (imagem do Fabio).
// Para trocar a promoção basta mudar estes valores; para desligar,
// põe PROMO_ATIVO = false.
const PROMO_ATIVO = false;
const PROMO = {
  link: 'https://coldb3.com/FABIOTV',
  imagem: 'assets/promo/coldbet-fs.jpg?v=1',
  alt: 'Coldbet: 100 free spins sem depósito no Le Fisherman, wager x20, código EUSOUAAGUA',
  codigo: 'EUSOUAAGUA',
};


// -------------------------------------------------------------------
// Verificação de idade
// -------------------------------------------------------------------
(function initAgeGate() {
  const ageGate = document.getElementById('ageGate');
  const ageConfirm = document.getElementById('ageConfirm');
  const ageDeny = document.getElementById('ageDeny');
  const STORAGE_KEY = 'obaba_age_verified';

  // Páginas sem verificação de idade (ex.: contacto) nunca bloqueiam o scroll
  if (!ageGate || !ageConfirm || !ageDeny) {
    document.body.style.overflow = '';
    schedulePromoPopup();
    return;
  }

  let verified = false;
  try { verified = localStorage.getItem(STORAGE_KEY) === 'true'; } catch (e) { /* storage indisponível */ }

  if (verified) {
    ageGate.classList.add('hidden');
    document.body.style.overflow = '';
    schedulePromoPopup();
    return;
  }

  document.body.style.overflow = 'hidden';
  ageConfirm.focus();

  // Mantém o foco dentro do modal (acessibilidade)
  ageGate.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = [ageConfirm, ageDeny];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  ageConfirm.addEventListener('click', () => {
    try { localStorage.setItem(STORAGE_KEY, 'true'); } catch (e) { /* ignora */ }
    ageGate.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => {
      ageGate.classList.add('hidden');
      document.body.style.overflow = '';
      schedulePromoPopup();
    }, 300);
  });

  ageDeny.addEventListener('click', () => {
    window.location.href = RESPONSIBLE_GAMBLING_URL;
  });
})();

// -------------------------------------------------------------------
// Popup promocional (uma vez por sessão, com atraso)
// -------------------------------------------------------------------
function criarPromoPopup() {
  if (!PROMO_ATIVO) return null;
  const el = document.createElement('div');
  el.className = 'promo-popup promo-img hidden';
  el.id = 'promoPopup';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', PROMO.alt);
  el.innerHTML =
    '<div class="promo-img-box">' +
      '<button class="promo-close" id="promoClose" type="button" aria-label="Fechar"><i class="fas fa-xmark" aria-hidden="true"></i></button>' +
      '<a class="promo-img-link" href="' + PROMO.link + '" target="_blank" rel="noopener noreferrer sponsored">' +
        '<img src="' + PROMO.imagem + '" alt="' + PROMO.alt + '" width="760" height="1013"></a>' +
      (PROMO.codigo ? '<button class="promo-copy" type="button"><i class="far fa-copy" aria-hidden="true"></i> Copiar código <b>' + PROMO.codigo + '</b></button>' : '') +
      '<p class="promo-fine">+18 · T&amp;C aplicáveis · Joga com responsabilidade</p>' +
    '</div>';
  document.body.appendChild(el);
  const copiar = el.querySelector('.promo-copy');
  if (copiar) copiar.addEventListener('click', () => {
    const feito = () => { copiar.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i> Código copiado!'; };
    try { navigator.clipboard.writeText(PROMO.codigo).then(feito, feito); } catch (e) { feito(); }
  });
  return el;
}

// -------------------------------------------------------------------
// Convite discreto para o grupo grátis de apostas no Telegram
// (canto do ecrã, não bloqueia a página; ✕ esconde por 3 dias,
// entrar no grupo esconde por 30 dias)
// -------------------------------------------------------------------
function agendarTelegram() {
  const TELEGRAM_ATIVO = true;
  const TELEGRAM_LINK = 'https://t.me/fstips_pt';
  const TELEGRAM_ATRASO = 7000;
  // páginas de jogo ficam sem convite, para não atrapalhar
  const TELEGRAM_SEM = /\/(arena|rally|bilhar|manager|blackjack|crash|dados|minas|plinko|roleta|slots|controlador|404)(\.html)?$/i;
  if (!TELEGRAM_ATIVO || TELEGRAM_SEM.test(location.pathname) || document.getElementById('tgConvite')) return;
  const CHAVE = 'fstv_tg_ate';
  try { if (Date.now() < Number(localStorage.getItem(CHAVE) || 0)) return; } catch (e) { /* ignora */ }
  const esconderPor = (dias) => { try { localStorage.setItem(CHAVE, String(Date.now() + dias * 864e5)); } catch (e) { /* ignora */ } };

  if (!document.getElementById('tgConviteCss')) {
    const st = document.createElement('style');
    st.id = 'tgConviteCss';
    st.textContent =
      '.tg-convite{position:fixed;right:92px;bottom:20px;z-index:1050;width:min(330px,calc(100vw - 110px));border-radius:16px;' +
      'background:rgba(14,22,44,.96);border:1px solid rgba(42,171,238,.45);color:#f5f7ff;' +
      'box-shadow:0 12px 34px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.2);font-family:var(--f-texto,system-ui,sans-serif);text-decoration:none;' +
      'transform:translateY(calc(100% + 30px));opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.2),opacity .3s}' +
      '.tg-convite.ver{transform:none;opacity:1}' +
      '.tg-link{display:flex;gap:.8rem;align-items:center;padding:.8rem 2.2rem .8rem .8rem;border-radius:16px;color:inherit;text-decoration:none}' +
      '.tg-convite .tg-ic{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:1.35rem;color:#fff;' +
      'background:linear-gradient(160deg,#37bbfe,#1e96d4);box-shadow:0 0 0 0 rgba(42,171,238,.55);animation:tgPulso 2.4s ease-out 1s 3}' +
      '@keyframes tgPulso{0%{box-shadow:0 0 0 0 rgba(42,171,238,.55)}100%{box-shadow:0 0 0 14px rgba(42,171,238,0)}}' +
      '.tg-convite .tg-txt{display:flex;flex-direction:column;gap:.15rem;min-width:0;line-height:1.25}' +
      '.tg-convite .tg-tit{font-family:var(--f-titulo,sans-serif);font-weight:700;font-size:1.08rem;letter-spacing:.01em}' +
      '.tg-convite .tg-sub{font-size:.78rem;color:#c9d2ea}' +
      '.tg-convite .tg-cta{margin-top:.35rem;align-self:flex-start;font-size:.78rem;font-weight:700;color:#fff;background:#2aabee;padding:.32rem .75rem;border-radius:999px}' +
      '.tg-link:hover .tg-cta,.tg-link:focus-visible .tg-cta{background:#47bdf7}' +
      '.tg-link:focus-visible{outline:2px solid #2aabee;outline-offset:2px}' +
      '.tg-fechar{position:absolute;top:6px;right:6px;width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:#8f9cbf;cursor:pointer;font-size:.9rem}' +
      '.tg-fechar:hover{color:#fff;background:rgba(255,255,255,.08)}' +
      '@media (max-width:600px){.tg-convite{right:auto;left:10px;bottom:12px;width:calc(100vw - 96px)}.tg-link{padding:.65rem 2rem .65rem .65rem;gap:.6rem}' +
      '.tg-convite .tg-ic{width:38px;height:38px;font-size:1.15rem}.tg-convite .tg-sub{font-size:.72rem}}' +
      '@media (prefers-reduced-motion:reduce){.tg-convite{transition:opacity .2s}.tg-convite .tg-ic{animation:none}}';
    document.head.appendChild(st);
  }

  setTimeout(() => {
    if (document.getElementById('tgConvite')) return;
    const caixa = document.createElement('div');
    caixa.id = 'tgConvite';
    caixa.className = 'tg-convite';
    caixa.setAttribute('role', 'complementary');
    caixa.setAttribute('aria-label', 'Grupo grátis de apostas no Telegram');
    caixa.innerHTML =
      '<a class="tg-link" href="' + TELEGRAM_LINK + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="tg-ic" aria-hidden="true"><i class="fab fa-telegram-plane"></i></span>' +
        '<span class="tg-txt"><span class="tg-tit">Apostas grátis no Telegram</span>' +
        '<span class="tg-sub">Entra no meu grupo e recebe as dicas do dia.</span>' +
        '<span class="tg-cta">Entrar no grupo</span></span>' +
      '</a>' +
      '<button class="tg-fechar" type="button" aria-label="Fechar"><i class="fas fa-xmark" aria-hidden="true"></i></button>';
    document.body.appendChild(caixa);
    const link = caixa.querySelector('.tg-link');
    const sair = () => { caixa.classList.remove('ver'); setTimeout(() => caixa.remove(), 450); };
    caixa.querySelector('.tg-fechar').addEventListener('click', () => { esconderPor(3); sair(); });
    link.addEventListener('click', () => { esconderPor(30); setTimeout(sair, 200); });
    requestAnimationFrame(() => requestAnimationFrame(() => caixa.classList.add('ver')));
  }, TELEGRAM_ATRASO);
}

function schedulePromoPopup() {
  agendarTelegram();
  const promoPopup = document.getElementById('promoPopup') || criarPromoPopup();
  if (!promoPopup) return;

  const SESSION_KEY = 'obaba_promo_shown';
  try { if (sessionStorage.getItem(SESSION_KEY) === 'true') return; } catch (e) { /* ignora */ }

  setTimeout(() => {
    try { sessionStorage.setItem(SESSION_KEY, 'true'); } catch (e) { /* ignora */ }
    promoPopup.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    const promoClose = document.getElementById('promoClose');
    if (promoClose) promoClose.focus();

    function closePromo() {
      promoPopup.classList.add('hidden');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') closePromo(); }

    if (promoClose) promoClose.addEventListener('click', closePromo);
    const promoLink = promoPopup.querySelector('.promo-img-link');
    if (promoLink) promoLink.addEventListener('click', () => setTimeout(closePromo, 100));
    // Só fecha no ✕, no Esc ou ao abrir o link (clicar fora já não fecha,
    // para não desaparecer com um clique acidental logo a seguir à idade).
    document.addEventListener('keydown', onKey);
  }, PROMO_DELAY);
}

// -------------------------------------------------------------------
// Layout: sidebar (mobile), chat da comunidade, pesquisa
// -------------------------------------------------------------------
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menuToggle');
const backdrop = document.getElementById('backdrop');
const chatPanel = document.getElementById('chat');
const chatToggle = document.getElementById('chatToggle');
const chatCollapse = document.getElementById('chatCollapse');
const app = document.getElementById('app');
const navLinks = document.querySelectorAll('.sidebar-link');

function closeOverlays() {
  if (sidebar) sidebar.classList.remove('open');
  if (chatPanel) chatPanel.classList.remove('open');
  if (backdrop) backdrop.classList.remove('show');
  if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
}

if (menuToggle && sidebar) {
  menuToggle.addEventListener('click', () => {
    const open = !sidebar.classList.contains('open');
    closeOverlays();
    if (open) { sidebar.classList.add('open'); backdrop.classList.add('show'); }
    menuToggle.setAttribute('aria-expanded', String(open));
  });
}

if (chatToggle && chatPanel) {
  chatToggle.addEventListener('click', () => {
    const open = !chatPanel.classList.contains('open');
    closeOverlays();
    if (open) { chatPanel.classList.add('open'); backdrop.classList.add('show'); }
  });
}

if (backdrop) backdrop.addEventListener('click', closeOverlays);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlays(); });
navLinks.forEach((l) => l.addEventListener('click', closeOverlays));

// Chat da Twitch: o "parent" tem de ser o domínio atual
const chatFrame = document.getElementById('chatFrame');
if (chatFrame) {
  const hosts = new Set(['fabiosilvatv.com', 'www.fabiosilvatv.com',
                         'obabayaga.com', 'www.obabayaga.com',
                         window.location.hostname]);
  const parents = [...hosts].filter(Boolean).map((h) => 'parent=' + encodeURIComponent(h)).join('&');
  chatFrame.src = `https://www.twitch.tv/embed/${chatFrame.dataset.channel}/chat?${parents}&darkpopout`;
}

// Recolher / expandir o painel do chat em desktop (lembra a escolha)
if (chatCollapse && app) {
  const KEY = 'obaba_chat_collapsed';
  const apply = (collapsed) => {
    app.classList.toggle('chat-collapsed', collapsed);
    chatCollapse.setAttribute('aria-label', collapsed ? 'Expandir chat' : 'Recolher chat');
    chatCollapse.querySelector('i').className = collapsed ? 'fas fa-chevron-left' : 'fas fa-chevron-right';
  };
  let collapsed = false;
  try { collapsed = localStorage.getItem(KEY) === '1'; } catch (e) { /* ignora */ }
  apply(collapsed);
  chatCollapse.addEventListener('click', () => {
    if (chatPanel.classList.contains('open')) { closeOverlays(); return; }
    collapsed = !app.classList.contains('chat-collapsed');
    apply(collapsed);
    try { localStorage.setItem(KEY, collapsed ? '1' : '0'); } catch (e) { /* ignora */ }
  });
}

// Scroll suave para âncoras da própria página
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// -------------------------------------------------------------------
// Ofertas: filtros, pesquisa e "mais info"
// -------------------------------------------------------------------
const offerCards = document.querySelectorAll('.offer-card');
const filterBtns = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('siteSearch');
const searchForm = document.querySelector('.search');
let activeFilter = 'all';
let query = '';

function applyOfferFilters() {
  let shown = 0;
  offerCards.forEach((card) => {
    const cats = card.dataset.cats || '';
    const hay = (card.dataset.name + ' ' + card.innerText).toLowerCase();
    const okFilter = activeFilter === 'all' || cats.split(' ').includes(activeFilter);
    const okQuery = !query || hay.includes(query);
    card.classList.toggle('is-hidden', !(okFilter && okQuery));
    if (okFilter && okQuery) shown++;
  });
  const empty = document.getElementById('noResults');
  if (empty) empty.hidden = shown > 0;
}

filterBtns.forEach((btn) => btn.addEventListener('click', () => {
  filterBtns.forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  activeFilter = btn.dataset.filter;
  applyOfferFilters();
}));

if (searchInput) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('q')) { query = params.get('q').toLowerCase(); searchInput.value = params.get('q'); }
  searchInput.addEventListener('input', () => { query = searchInput.value.trim().toLowerCase(); applyOfferFilters(); });
  if (searchForm && offerCards.length) searchForm.addEventListener('submit', (e) => e.preventDefault());
  if (query) applyOfferFilters();
}
// ?f=sports abre a lista já filtrada (ex.: link "Onde apostar" da Gestão de Banca)
(() => {
  const f = new URLSearchParams(window.location.search).get('f');
  const b = f && filterBtns && [...filterBtns].find((x) => x.dataset.filter === f);
  if (b) b.click();
})();

document.querySelectorAll('.more-btn').forEach((btn) => btn.addEventListener('click', () => {
  const card = btn.closest('.offer-card');
  const open = card.classList.toggle('open');
  btn.setAttribute('aria-expanded', String(open));
  if (btn.classList.contains('gm-more')) return;
  btn.innerHTML = open
    ? 'Menos info <i class="fas fa-chevron-up" aria-hidden="true"></i>'
    : 'Mais info <i class="fas fa-chevron-down" aria-hidden="true"></i>';
}));

// Abrir automaticamente o cartão referido na âncora (casinos.html#offer-x)
if (window.location.hash.startsWith('#offer-')) {
  const target = document.querySelector(window.location.hash);
  if (target) { target.classList.add('open'); setTimeout(() => target.scrollIntoView({ block: 'center' }), 100); }
}

// -------------------------------------------------------------------
// Horário das lives — EDITA AQUI (hora local de Portugal)
// -------------------------------------------------------------------
const SCHEDULE = [
  { day: 'Segunda', time: 'Folga', what: '' },
  { day: 'Terça', time: 'A partir das 21h30', what: '' },
  { day: 'Quarta', time: 'A partir das 21h30', what: '' },
  { day: 'Quinta', time: 'A partir das 21h30', what: '' },
  { day: 'Sexta', time: 'A partir das 22h00', what: '' },
  { day: 'Sábado', time: 'A partir das 22h00', what: '' },
  { day: 'Domingo', time: 'Folga', what: '' },
];

const scheduleGrid = document.getElementById('scheduleGrid');
if (scheduleGrid) {
  const todayIdx = (new Date().getDay() + 6) % 7; // 0 = segunda
  scheduleGrid.innerHTML = SCHEDULE.map((d, i) => {
    const off = /folga/i.test(d.time);
    const whatHtml = d.what ? `<span class="what">${d.what}</span>` : (off ? `<span class="what">Sem live</span>` : '');
    return `<div class="day-card${i === todayIdx ? ' today' : ''}${off ? ' off' : ''}">
      <span class="day">${d.day}${i === todayIdx ? ' · hoje' : ''}</span>
      <span class="time">${d.time.replace(/^A partir das\s+/i, '<small>a partir das</small>')}</span>
      ${whatHtml}
    </div>`;
  }).join('');
}

// Próxima live, no topo da página inicial ("Próxima live: terça às 21h30")
const proximaLive = document.getElementById('proximaLive');
if (proximaLive) {
  const agora = new Date();
  const hoje = (agora.getDay() + 6) % 7;
  const minAgora = agora.getHours() * 60 + agora.getMinutes();
  for (let k = 0; k < 7; k++) {
    const d = SCHEDULE[(hoje + k) % 7];
    const m = /(\d{1,2})h(\d{2})/.exec(d.time);
    if (!m) continue;
    const ini = Number(m[1]) * 60 + Number(m[2]);
    if (k === 0 && minAgora > ini + 240) continue; // a live de hoje já acabou
    const quando = k === 0 ? 'hoje' : k === 1 ? 'amanhã' : d.day.toLowerCase();
    proximaLive.textContent = `Próxima live ${quando} às ${m[1]}h${m[2]}`;
    break;
  }
}

// -------------------------------------------------------------------
// Animações de entrada
// -------------------------------------------------------------------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
        entry.target.style.opacity = '1';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  if (!document.documentElement.classList.contains('marca')) document.querySelectorAll('.stat-card, .offer-card').forEach((el) => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}

// -------------------------------------------------------------------
// Contadores (ticker)
// -------------------------------------------------------------------
function formatNumber(num) {
  // 1300 -> "1.300" (coerente com os valores escritos no HTML)
  return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function animateCounter(element, target, duration = 2000) {
  if (reduceMotion) { element.textContent = '+' + formatNumber(target); return; }
  const start = performance.now();
  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = '+' + formatNumber(target * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const statsSection = document.querySelector('.hero-ticker');
if (statsSection) {
  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.ticker-value[data-target]').forEach((stat) => {
        animateCounter(stat, parseInt(stat.getAttribute('data-target'), 10));
      });
      statsObserver.unobserve(entry.target);
    });
  }, { threshold: 0.5 });
  statsObserver.observe(statsSection);
}

// Followers em tempo real (DecAPI, sem chave)
function fetchFollowerCount() {
  const el = document.getElementById('followerCount');
  if (!el) return;
  fetch(`https://decapi.me/twitch/followcount/${TWITCH_CHANNEL}`)
    .then((r) => r.text())
    .then((text) => {
      const count = parseInt(text.trim(), 10);
      if (!isNaN(count)) animateCounter(el, count, 2000);
      else el.textContent = '+1.000';
    })
    .catch(() => { el.textContent = '+1.000'; });
}

// -------------------------------------------------------------------
// Estado da stream (só na página com player)
// -------------------------------------------------------------------
let currentStreamState = null;

function loadTwitchIframe() {
  const container = document.getElementById('twitch-embed-container');
  if (!container) return;
  const parents = ['fabiosilvatv.com', 'www.fabiosilvatv.com',
                   'obabayaga.com', 'www.obabayaga.com',
                   window.location.hostname, 'localhost'].filter(Boolean)
    .map((p) => 'parent=' + p).join('&');
  container.innerHTML = `
    <iframe
      src="https://player.twitch.tv/?channel=${TWITCH_CHANNEL}&${parents}&muted=true"
      title="Stream ao vivo do ${TWITCH_CHANNEL} na Twitch"
      height="100%"
      width="100%"
      allowfullscreen="true"
      allow="autoplay; fullscreen">
    </iframe>`;
}

function setLiveUI(isLive) {
  const offlineCard = document.getElementById('offlineCard');
  const liveBadge = document.getElementById('liveBadge');
  const liveText = document.getElementById('liveText');
  if (offlineCard) offlineCard.classList.toggle('visible', !isLive);
  if (liveBadge) liveBadge.classList.toggle('live-active', isLive);
  if (liveText) liveText.textContent = isLive ? 'Ao vivo agora' : 'Offline';
  const pill = document.getElementById('navLivePill');
  if (pill) pill.hidden = !isLive;
  const chatLive = document.getElementById('chatLive');
  if (chatLive) { chatLive.textContent = isLive ? '● LIVE' : '● OFFLINE'; chatLive.style.color = isLive ? '' : 'var(--muted)'; }
}

function checkTwitchStreamStatus() {
  fetch(`https://decapi.me/twitch/uptime/${TWITCH_CHANNEL}`)
    .then((r) => r.text())
    .then((status) => {
      const text = status.trim().toLowerCase();
      const isOffline = text === '' || text === '-1' || text.includes('offline') || text.includes('error');
      const newState = isOffline ? 'offline' : 'online';
      if (currentStreamState === newState) return;
      currentStreamState = newState;
      if (isOffline) {
        const container = document.getElementById('twitch-embed-container');
        if (container) container.innerHTML = '';
        setLiveUI(false);
      } else {
        if (document.getElementById('twitch-embed-container')) loadTwitchIframe();
        setLiveUI(true);
      }
    })
    .catch(() => {
      if (currentStreamState !== 'offline') { currentStreamState = 'offline'; setLiveUI(false); }
    });
}

// -------------------------------------------------------------------
// Arranque
// -------------------------------------------------------------------
function initializeApp() {
  // Ano do copyright
  document.querySelectorAll('#year').forEach((el) => { el.textContent = new Date().getFullYear(); });

  if (document.getElementById('followerCount')) {
    fetchFollowerCount();
    setInterval(fetchFollowerCount, FOLLOWER_CHECK_INTERVAL);
  }

  if (document.getElementById('twitch-embed-container') || document.getElementById('navLivePill')) {
    setLiveUI(false);
    checkTwitchStreamStatus();
    setInterval(checkTwitchStreamStatus, STREAM_CHECK_INTERVAL);
    // Volta a verificar quando o utilizador regressa ao separador
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkTwitchStreamStatus();
    });
  }

}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

// ===================================================================
// Estatísticas do site (sem cookies) — conta visitas e cliques nos
// links de parceria. Vê-se em Loja → Gestão → Estatísticas do site.
// Para não contar as tuas próprias visitas, liga a opção lá na página.
// ===================================================================
(function () {
  const STATS_API = (window.FSTV_API || 'https://fabiosilvatv-api.vercel.app') + '/api/stats';
  let naoContar = false;
  try { naoContar = localStorage.getItem('fstv_nao_contar') === '1'; } catch (e) {}
  if (naoContar || /^(localhost|127\.)/.test(location.hostname) || navigator.webdriver) return;

  function enviar(dados) {
    const corpo = JSON.stringify(dados);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(STATS_API, corpo)) return;
    } catch (e) {}
    try { fetch(STATS_API, { method: 'POST', body: corpo, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }

  // marca de cada link de parceria (pelo endereço do link)
  const PARCEIROS = [
    [/playslotpartners\.com|dbbet/i, 'dbbet'],
    [/coldb3\.com/i, 'coldbet'],
    [/captainspartners\.com|captainsbet/i, 'captainsbet'],
    [/pid=190723\b|22bit/i, '22bit'],
    [/pid=150609\b|betlabel/i, 'betlabel'],
    [/pid=198342\b|royalxo/i, 'royalxo'],
    [/pid=155521\b|safecasino/i, 'safecasino'],
    [/trinocasino|trino/i, 'trino'],
    [/spellwin/i, 'spell'],
  ];
  function marcaDe(href) {
    for (const [re, m] of PARCEIROS) if (re.test(href)) return m;
    return null;
  }
  function paginaAtual() {
    const p = location.pathname.toLowerCase();
    if (p === '/' || /\/index\.html$/.test(p)) return 'inicio';
    if (/\/casinos\.html$/.test(p)) return 'casinos';
    return 'outra';
  }

  // visita (n = quantas páginas já abriu nesta sessão; a origem só conta na 1.ª)
  let n = 1;
  try {
    n = (parseInt(sessionStorage.getItem('fstv_pags') || '0', 10) || 0) + 1;
    sessionStorage.setItem('fstv_pags', String(n));
  } catch (e) {}
  enviar({ t: 'v', p: location.pathname, n: n, r: n === 1 ? document.referrer : '' });

  // cliques nos links de parceria (rato, toque e botão do meio)
  function aoClicar(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.href || '';
    let marca = marcaDe(href);
    if (!marca) {
      if (!/\bsponsored\b/.test(a.rel || '')) return;
      marca = 'outro';
    }
    let sitio = 'outro';
    if (a.classList.contains('promo-img-link') || a.closest('.promo-popup')) sitio = 'popup';
    else if (a.classList.contains('tc-link')) sitio = 'termos';
    else if (a.closest('.offer-foot')) sitio = 'detalhes';
    else if (a.closest('.gm-actions') || a.classList.contains('gm-claim')) sitio = 'cartao';
    enviar({ t: 'c', m: marca, s: paginaAtual() + ':' + sitio, p: location.pathname });
  }
  document.addEventListener('click', aoClicar, true);
  document.addEventListener('auxclick', aoClicar, true);
})();

// -------------------------------------------------------------------
// Menu "Streamer" (Controlador / Estatísticas): só aparece para o Fábio.
// É só para esconder os links; os dados são protegidos pela API.
// -------------------------------------------------------------------
(function menuStreamer() {
  const ADMINS = ['fabiosilva_tv'];
  document.addEventListener('twitch:pronto', (e) => {
    const u = e.detail;
    const admin = !!(u && ADMINS.includes(String(u.login || '').toLowerCase()));
    document.querySelectorAll('.admin-so').forEach((el) => { el.hidden = !admin; });
    const gate = document.getElementById('adminGate');
    if (gate) gate.hidden = admin;
  });
})();
