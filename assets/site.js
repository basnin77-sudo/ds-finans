'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const header = byId('header');
  const menu = byId('menu');
  const paintHeader = () => header.classList.toggle('solid', window.scrollY > 24);
  paintHeader();
  addEventListener('scroll', paintHeader, { passive: true });

  function showMenu(isOpen) {
    header.classList.toggle('open', isOpen);
    menu.setAttribute('aria-expanded', String(isOpen));
    menu.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  }
  menu.addEventListener('click', () => {
    const opening = !header.classList.contains('open');
    showMenu(opening);
    if (opening) byId('nav').querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) showMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target)) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  matchMedia('(max-width: 1050px)').addEventListener('change', () => showMenu(false));

  const slides = [...document.querySelectorAll('.facades img')];
  const track = [...document.querySelectorAll('.track i')];
  const captions = ['Офисы и бизнес-центры', 'Торговые комплексы', 'Склады и базы'];
  let current = 0;
  function showSlide(direction) {
    current = (current + direction + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === current);
      track[i].classList.toggle('selected', i === current);
    });
    byId('caption').textContent = captions[current];
  }
  byId('prev').onclick = () => showSlide(-1);
  byId('next').onclick = () => showSlide(1);
  const scene = document.querySelector('.hero');
  let touch = null;
  scene.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !e.target.closest('a,button') ? e.touches[0] : null;
  }, {passive:true});
  scene.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > 2 * Math.abs(dy)) showSlide(dx < 0 ? 1 : -1);
    touch = null;
  }, {passive:true});

  const rubles = new Intl.NumberFormat('ru-RU', {minimumFractionDigits:0,maximumFractionDigits:2});
  const precise = new Intl.NumberFormat('ru-RU', {minimumFractionDigits:2,maximumFractionDigits:2});
  const formatMoney = v => (Number.isInteger(v) ? rubles : precise).format(v) + '\u00a0₽';
  const fields = [byId('rent'), byId('costs')];
  const kind = byId('kind');
  byId('example').addEventListener('click', () => {
    if (kind.value === 'complex') {kind.value = 'unit'; updateReport();}
    byId('example').hash = matchMedia('(max-width:820px)').matches ? '#report' : '#voznagr';
  });
  const notes = {
    unit: byId('kind-note').textContent,
    building: 'К 8–10 % от аренды добавляется техническая эксплуатация. Стоимость за м² зависит от кровли, инженерии, территории и состава работ. Её рассчитаем после осмотра.',
    complex: 'Для комплекса важно учесть количество арендаторов, график работы и состав персонала. Подготовим смету после осмотра и обсуждения задач.'
  };
  function parseAmount(field) {
    const raw = field.value.replace(/\s/g, '');
    const valid = /^\d{1,9}$/.test(raw);
    field.setAttribute('aria-invalid', String(!valid));
    return valid ? Number(raw) : NaN;
  }
  function updateReport() {
    const complex = kind.value === 'complex';
    const building = kind.value === 'building';
    byId('inputs').hidden = byId('paper').hidden = complex;
    byId('special').hidden = !complex;
    byId('kind-note').textContent = notes[kind.value];
    byId('exclusion').hidden = !building;
    byId('report-kind').textContent = kind.selectedOptions[0].textContent;
    if (complex) return;
    const [rent, costs] = fields.map(parseAmount);
    const valid = Number.isFinite(rent + costs);
    byId('hint').hidden = valid;
    byId('print').disabled = !valid;
    const percent = Number(document.querySelector('input[name="rate"]:checked').value);
    // Whole-ruble inputs, exact integer kopecks until display.
    const fee = rent * percent;
    const net = (rent - costs) * 100 - fee;
    byId('percent').textContent = percent + ' %';
    byId('received').textContent = Number.isFinite(rent) ? formatMoney(rent) : '—';
    byId('expenses').textContent = Number.isFinite(costs) ? formatMoney(costs) : '—';
    byId('fee').textContent = Number.isFinite(fee) ? formatMoney(fee / 100) : '—';
    byId('result-label').textContent = net < 0 ? 'Расходы сверх поступлений' :
       building ? 'Остаток до оплаты эксплуатации' : 'К перечислению собственнику';
    byId('remainder').textContent = valid ? formatMoney(Math.abs(net) / 100) : '—';
    byId('small-label').textContent = net < 0 ? 'Дефицит' : building ? 'До оплаты эксплуатации' : 'К перечислению';
    byId('small-result').textContent = byId('remainder').textContent;
  }
  fields.forEach(field => {
    field.addEventListener('focus', () => field.select());
    field.addEventListener('input', updateReport);
    field.addEventListener('blur', () => {
      const n = parseAmount(field);
      if (Number.isFinite(n)) field.value = rubles.format(n);
      updateReport();
    });
  });
  document.querySelectorAll('input[name=rate],#kind').forEach(el => el.addEventListener('change', updateReport));
  addEventListener('pageshow', updateReport);
  updateReport();
  byId('print').onclick = () => {
    document.body.classList.add('print-report');
    window.print();
  };
  addEventListener('afterprint', () => document.body.classList.remove('print-report'));

  // Only serve the counter on the production HTTPS site.
  const production = ['ds-finans.ru', 'www.ds-finans.ru'].includes(location.hostname) && location.protocol === 'https:';
  if (!production) return;
  const banner = byId('consent');
  const visits = byId('visits');
  const settings = byId('options');
  const key = 'dsf_consent';
  const revision = '2026-12-25';
  const readChoice = () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === 'no') return 'no';
      const saved = JSON.parse(raw);
      if (saved?.choice === 'no') return 'no';
      return saved?.choice === 'yes' && saved.revision === revision ? 'yes' : null;
    } catch { return null; }
  };
  let request = null;
  let active = false;
  function forgetVisit() {
    document.cookie = 'dsf_visit=; Path=/; Max-Age=0; Secure; SameSite=Lax';
  }
  async function enable() {
    if (active) return;
    active = true;
    const run = new AbortController();
    request = run;
    try {
      const r = await fetch('counter.php', { cache:'no-store', credentials:'same-origin', signal: run.signal });
      if (!r.ok) return;
      const stats = await r.json();
      if (run.signal.aborted || !active || stats.saved === false ||
          ![stats.total,stats.today].every(n => Number.isSafeInteger(n) && n >= 0) || stats.today > stats.total) return;
      visits.textContent = 'Посещений всего ' + rubles.format(stats.total) + ' · сегодня ' + rubles.format(stats.today);
      visits.hidden = false;
    } catch { /* No counters are shown if the visit could not be recorded. */ }
    finally {
      if (!active) forgetVisit();
      if (request === run) request = null;
    }
  }
  function showTerms(expanded) {
    byId('terms-consent').hidden = !expanded;
    byId('more').setAttribute('aria-expanded', String(expanded));
    byId('more').textContent = expanded ? 'Свернуть условия' : 'Условия согласия';
  }
  function applyChoice(answer) {
    const editing = banner.classList.contains('editing');
    banner.classList.remove('editing');
    showTerms(false);
    banner.hidden = answer !== null;
    if (editing) settings.focus({preventScroll:true});
    if (answer === 'yes') enable();
    else {
      active = false;
      request?.abort();
      visits.hidden = true;
      if (answer === 'no') forgetVisit();
    }
  }
  function choose(answer) {
    try {
      localStorage.setItem(key, JSON.stringify({choice:answer,revision,at:new Date().toISOString()}));
    } catch { /* Keep this decision in memory when browser storage is blocked. */ }
    applyChoice(answer);
  }
  function editChoice() {
    banner.classList.add('editing');
    banner.hidden = false;
    byId('decline').focus({preventScroll:true});
  }
  document.querySelector('.terms').before(banner);
  settings.hidden = false;
  settings.onclick = editChoice;
  byId('decline').onclick = () => choose('no');
  byId('accept').onclick = () => choose('yes');
  byId('more').onclick = () => showTerms(byId('terms-consent').hidden);
  addEventListener('storage', e => { if (!e.key || e.key === key) applyChoice(readChoice()); });
  addEventListener('pageshow', e => { if (e.persisted) applyChoice(readChoice()); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && banner.classList.contains('editing')) applyChoice(readChoice());
  });
  applyChoice(readChoice());
  if (location.hash === '#cookie-settings') {
    editChoice();
    history.replaceState(null, '', location.pathname + location.search);
  }
})();
