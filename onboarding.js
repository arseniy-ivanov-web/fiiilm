/* FIIILM — онбординг (29.11, гипотеза дизайнера, первая версия).
   Работает в режиме данных EMPTY. Переключатель FILLED / EMPTY — над телефоном в ?mockup и в профиле.

   1. Три слайда: поиск → каст → решаем командой. Сверху анимация, заголовок, подзаголовок.
   2. Подсказки по шагам прямо в интерфейсе: создать каст → добавить человека на роль →
      ранжировать → поделиться → Team Picks. Подсказка — пузырь у нужной кнопки, экран не
      перекрывает и ничего не блокирует (решение команды: без перекрывающих экранов, «подписи и сноски»).
   3. Пустое состояние Team Picks: пока приглашённые не голосовали — объясняем, что здесь будет.

   Файл подключается после ui.js и пользуется его общими функциями (render, ACTIONS, SCREENS…).
   Отдельным файлом — чтобы не мешать параллельной работе над ui.js. */

(function () {
  const EMPTY_MODE = S.MODE === 'empty';
  const phone = $('.phone');

  /* варианты онбординга (3.12): A — этот файл, B/C/D — onb-b.js, onb-c.js, onb-d.js.
     Выбранный вариант хранится в localStorage, переключение начинает пустой режим с нуля */
  const VARIANTS = [
    { id: 'a', name: 'SLIDES + TIPS' },
    { id: 'b', name: 'CHECKLIST' },
    { id: 'c', name: 'SETUP' },
    { id: 'd', name: 'SAMPLE CAST' },
  ];
  const VARIANT = (() => { try { const v = localStorage.getItem('fiiilm-onb'); return VARIANTS.some(x => x.id === v) ? v : 'a'; } catch (e) { return 'a'; } })();
  const setVariant = v => { try { localStorage.setItem('fiiilm-onb', v); } catch (e) {} S.setMode('empty', true); };
  /* общее для вариантов: какой включён, хуки после каждой отрисовки, картинки слайдов */
  const ONB = window.ONB = { variant: VARIANT, empty: EMPTY_MODE, phone, hooks: [], after(fn) { this.hooks.push(fn); }, art: {} };
  const runHooks = () => ONB.hooks.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

  /* замоканный онбординг (3.12): для каждого шага — свои данные, экран и открытое окно.
     cast — сколько людей в касте (нет поля — каста нет), q — запрос в поиске специалиста,
     overlay — какое окно открыть, ID в адресе и окне подменяется на id каста */
  const MOCK_LIST = [
    { id: 'slide-1', label: 'Slide 1 · Find anyone', slides: 0 },
    { id: 'slide-2', label: 'Slide 2 · Build a cast', slides: 1 },
    { id: 'slide-3', label: 'Slide 3 · Decide together', slides: 2 },
    { id: 'create', label: '1 · Create a cast', tour: 'create', hash: 'folders' },
    { id: 'name', label: '2 · Name it (sheet)', tour: 'name', hash: 'folders', overlay: 'folder-new' },
    { id: 'add', label: '3 · Add first candidate', tour: 'add', cast: 0, hash: 'f/ID' },
    { id: 'find', label: '4 · Search, empty', tour: 'find', cast: 0, hash: 'f/ID/add', q: '' },
    { id: 'find-typed', label: '4 · Search, typed “zen”', tour: 'find', cast: 0, hash: 'f/ID/add', q: 'zen' },
    { id: 'role', label: '5 · Pick a role (sheet)', tour: 'role', cast: 0, hash: 'f/ID/add', q: 'zen', overlay: 'addAs:ID:zendaya' },
    { id: 'more', label: '6 · Add one more', tour: 'more', cast: 1, hash: 'f/ID/add', q: '' },
    { id: 'back', label: '7 · Back to the cast', tour: 'back', cast: 2, hash: 'f/ID/add', q: 'emma' },
    { id: 'rank', label: '8 · Rank, tap a card', tour: 'rank', cast: 2, hash: 'f/ID' },
    { id: 'share', label: '9 · Share', tour: 'share', cast: 2, flags: { rank: true }, hash: 'f/ID' },
    { id: 'invite', label: '10 · Invite (sheet)', tour: 'invite', cast: 2, flags: { rank: true }, hash: 'f/ID', overlay: 'share:ID' },
    { id: 'team', label: '11 · Open Team Picks', tour: 'team', cast: 2, shared: true, flags: { rank: true }, hash: 'f/ID' },
    { id: 'votes', label: '12 · Team Picks', tour: 'votes', cast: 2, shared: true, flags: { rank: true }, hash: 'f/ID/team' },
    { id: 'done', label: 'Done · tour finished', done: true, cast: 2, shared: true, hash: 'f/ID/team' },
  ];
  /* не в пустом режиме или не вариант A — переключаемся и применяем шаг после перезагрузки */
  function jumpTo(id) {
    if (!EMPTY_MODE || VARIANT !== 'a') {
      try { localStorage.setItem('fiiilm-mock', id); localStorage.setItem('fiiilm-onb', 'a'); } catch (e) {}
      S.setMode('empty', true);
      return;
    }
    applyMock(id);
  }

  /* ============================ переключатель режима ============================ */

  /* над телефоном в ?mockup: DATA  FILLED | EMPTY  ↺ */
  if (document.documentElement.classList.contains('mockup')) {
    const bar = document.createElement('div');
    bar.className = 'proto-bar';
    bar.innerHTML = `<div class="proto-bar__row"><span class="proto-bar__label">DATA</span>
      <button data-proto="filled" class="${EMPTY_MODE ? '' : 'is-on'}">FILLED</button>
      <button data-proto="empty" class="${EMPTY_MODE ? 'is-on' : ''}">EMPTY</button>
      ${EMPTY_MODE ? '<button data-proto="restart" title="Start empty mode over">↺ RESTART</button>' : ''}</div>
      <div class="proto-bar__row"><span class="proto-bar__label">ONBOARDING</span>
      ${VARIANTS.map(v => `<button data-proto="onb-${v.id}" class="${EMPTY_MODE && v.id === VARIANT ? 'is-on' : ''}">${v.id.toUpperCase()} · ${v.name}</button>`).join('')}</div>`;
    /* третья строка: перейти к любому шагу варианта A — данные под шаг подставляются сами */
    bar.querySelector('.proto-bar__row').insertAdjacentHTML('beforeend', `<span class="proto-bar__gap"></span><span class="proto-bar__label proto-bar__label--inline">STEP</span>
      <select class="proto-bar__select" aria-label="Jump to onboarding step">
        <option value="">JUMP TO STEP…</option>
        <optgroup label="SLIDES">${MOCK_LIST.filter(m => m.slides !== undefined).map(m => `<option value="${m.id}">${m.label}</option>`).join('')}</optgroup>
        <optgroup label="TIPS">${MOCK_LIST.filter(m => m.slides === undefined).map(m => `<option value="${m.id}">${m.label}</option>`).join('')}</optgroup>
      </select>`);
    bar.querySelector('select').addEventListener('change', e => {
      const v = e.target.value;
      e.target.value = '';
      if (v) jumpTo(v);
    });
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-proto]');
      if (!b) return;
      const v = b.dataset.proto;
      if (v.startsWith('onb-')) setVariant(v.slice(4));
      else if (v === 'restart') S.setMode('empty', true);
      else if ((v === 'empty') !== EMPTY_MODE) S.setMode(v);
    });
  }

  /* в профиле: секция PROTOTYPE → DATA FILLED / EMPTY и, в пустом режиме, START OVER */
  const profile0 = SCREENS.profile;
  SCREENS.profile = function () {
    const rows = `<div class="sheet__sub" style="padding-top:4px">DATA</div>
      <button class="role-row role-row--radio${EMPTY_MODE ? '' : ' is-on'}" data-act="protoMode" data-arg="filled">${pick(!EMPTY_MODE)}<span class="px">FILLED</span></button>
      <button class="role-row role-row--radio${EMPTY_MODE ? ' is-on' : ''}" data-act="protoMode" data-arg="empty">${pick(EMPTY_MODE)}<span class="px">EMPTY · ONBOARDING</span></button>
      ${EMPTY_MODE ? `<button class="role-row role-row--plus" data-act="protoMode" data-arg="restart">${ic('plus-bracket')}<span class="px">START OVER</span></button>` : ''}
      <div class="sheet__sub">ONBOARDING</div>
      ${VARIANTS.map(v => `<button class="role-row role-row--radio${EMPTY_MODE && v.id === VARIANT ? ' is-on' : ''}" data-act="protoMode" data-arg="onb-${v.id}">${pick(EMPTY_MODE && v.id === VARIANT)}<span class="px">${v.id.toUpperCase()} · ${v.name}</span></button>`).join('')}`;
    return profile0().replace('<div class="sec-head">PROTOTYPE</div>', '<div class="sec-head">PROTOTYPE</div>' + rows);
  };
  ACTIONS.protoMode = a => {
    if (a.startsWith('onb-')) setVariant(a.slice(4));
    else if (a === 'restart') S.setMode('empty', true);
    else if ((a === 'empty') !== EMPTY_MODE) S.setMode(a);
  };

  /* ============================ Team Picks: ждём команду ============================ */

  /* Пока никто из приглашённых не ранжировал — карточка «ждём команду» над списком.
     Работает в обоих режимах: в демо-кастах голоса уже есть, поэтому там её не видно */
  const teamList0 = teamList;
  teamList = function (f) { return teamWaitHTML(f) + teamList0(f); };

  function teamWaitHTML(f) {
    const others = S.voters(f).filter(m => !m.me);
    const voted = others.filter(m => ((f.ranks || {})[m.id] || []).length);
    if (voted.length) return '';
    const names = others.map(m => m.name);
    const who = !names.length ? 'someone with EDIT access'
      : names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    /* без заголовка: текст и строка «INVITE MORE — аватарки приглашённых справа» */
    return `<div class="team-wait">
      <p class="team-wait__text">When ${esc(who)} ranks candidates, their votes show up here —
        avatars on cards and one shared order. Until then it follows your list.</p>
      <div class="team-wait__row">
        <button class="team-wait__btn" data-act="overlay" data-arg="share:${f.id}">${ic('plus-bracket')}<span class="px">INVITE MORE</span></button>
        <div class="team-wait__avas">${others.map(m => avatar(m, 'ava')).join('')}</div>
      </div>
    </div>`;
  }

  /* ============================ слайды ============================ */

  const P = id => `assets/${id}.jpg`;

  /* 1 — поиск: по очереди печатаются несколько запросов, под каждым — настоящая выдача поиска прототипа
     (только люди с фото, до трёх): актриса, режиссёр, съёмочная группа. Потом запрос стирается, и по кругу */
  const SEARCH_DEMO = ['zen', 'nol', 'tom', 'ma'];
  const artSearch = `<div class="art art--search">
    <div class="art-sf"><span class="art-sf__q">\u200b</span><span class="art-sf__caret"></span></div>
    <div class="art-rule"></div>
    <div class="art-results"></div>
  </div>`;
  const searchRows = q => D.searchPeople(q).filter(p => p.photo).slice(0, 3).map((p, i) =>
    `<div class="art-row" style="--d:${.05 + i * .12}s">
      <img src="assets/${p.photo}" alt=""><div class="art-row__body"><b>${esc(p.name)}</b><i>[${p.dept}]</i></div>
      <span class="art-row__plus">${ic('plus-bracket')}</span></div>`).join('');
  async function playSearch(art) {
    const qEl = art.querySelector('.art-sf__q'), res = art.querySelector('.art-results');
    /* пустое поле держит невидимый символ: иначе у пустой строки нет базовой линии,
       и курсор, выровненный по ней, прыгает, когда появляется первая буква */
    const type = t => { qEl.textContent = t || '\u200b'; };
    const alive = () => art.isConnected;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { qEl.textContent = SEARCH_DEMO[0]; res.innerHTML = searchRows(SEARCH_DEMO[0]); return; }
    await wait(500);   // печатать начинаем, когда слайд уже въехал — иначе курсор едет вместе со слайдом и кажется, что прыгает
    for (let k = 0; alive(); k = (k + 1) % SEARCH_DEMO.length) {
      const q = SEARCH_DEMO[k];
      for (let i = 1; i <= q.length && alive(); i++) { type(q.slice(0, i)); await wait(150); }
      res.innerHTML = searchRows(q);
      await wait(2300);
      res.classList.add('is-out'); await wait(220);
      res.innerHTML = ''; res.classList.remove('is-out');
      for (let i = q.length - 1; i >= 0 && alive(); i--) { type(q.slice(0, i)); await wait(70); }
      await wait(250);
    }
  }

  /* 2 — каст. Карточки как в касте: номер места и ручка ⠿ внутри карточки, тиров пока нет.
     Две фазы, обе пальцем за ручку: Зендаю тащат с #3 на #2 (Хэтэуэй сдвигается на #3),
     потом Хэтэуэй тащат обратно на #2 (Зендая уходит на #3). Номера меняются. И по кругу */
  const rcard = (id, name, status, i, from, to, mode) => `<div class="cand art-rk${mode ? ' art-rk--' + mode : ''}" style="--i:${i}">
    <div class="cand__rank">
      <span class="cand__pos">#${from === to ? from : `<span class="art-num art-num--loop"><i>${from}</i><i>${to}</i></span>`}</span>
      <span class="cand__drag">${ic('drag', 'ic ic--sm ic--muted')}${mode ? '<i class="art-touch"></i>' : ''}</span>
    </div>
    <img class="cand__photo" src="${P(id)}" alt="">
    <div class="cand__body"><div class="cand__name">${name}</div>
      <span class="cand__status${status ? ' is-' + status.toLowerCase() : ''}"><span>${status}</span></span></div>
    <div class="cand__actions"><span class="cand__note">${ic('comment', 'ic ic--note ic--muted')}</span></div>
  </div>`;
  const artRank = `<div class="art art--rank">
    <div class="scroll--cast art-cast">
      <div class="dept-row"><span class="dept-row__name">MAIN FEMALE</span></div>
      <div class="card-group">
        ${rcard('stone', 'EMMA STONE', 'AVAILABLE', 0, 1, 1)}
        ${rcard('hathaway', 'ANNE HATHAWAY', '', 1, 2, 3, 'down')}
        ${rcard('zendaya', 'ZENDAYA', 'PENDING', 2, 3, 2, 'up')}
      </div>
    </div>
  </div>`;

  /* 3 — команда. Вёрстка как в касте: заголовок TEAM PICKS, роль MAIN FEMALE, карточки .cand.
     Сначала ни у кого нет голосов: Stone #1, Hathaway #2, Zendaya #3. Дальше по шагам:
     1) Hathaway получает голос → поднимается на #1;
     2) Stone сразу два → поднимается выше, снова #1;
     3) Zendaya два → обгоняет Hathaway, встаёт #2;
     4) Zendaya ещё два, всего четыре → выходит на #1.
     Порядок двигает скрипт (playTeam), карточки едут CSS-переходом. Потом всё гаснет и по кругу */
  const tcard = (id, name, tier, i) => `<div class="cand cand--team art-tcard" data-id="${id}" style="--voters:0;transform:translateY(${i * 98}px)">
    <div class="cand__rank"><span class="cand__pos">#${i + 1}</span></div>
    <img class="cand__photo" src="${P(id)}" alt="">
    <div class="cand__body"><div class="cand__name">${name}</div>
      <span class="cand__status"><span class="tier">T${tier}</span><span></span></span></div>
    <div class="cand__actions"><span class="cand__note">${ic('comment', 'ic ic--note ic--muted')}</span></div>
    <span class="cand__voters"></span>
  </div>`;
  const artTeam = `<div class="art art--team">
    <div class="art-team-title">TEAM PICKS</div>
    <div class="scroll--cast art-cast">
      <div class="dept-row"><span class="dept-row__name">MAIN FEMALE</span></div>
      <div class="card-group">
        ${tcard('stone', 'EMMA STONE', 1, 0)}
        ${tcard('hathaway', 'ANNE HATHAWAY', 2, 1)}
        ${tcard('zendaya', 'ZENDAYA', 1, 2)}
      </div>
    </div>
  </div>`;
  /* голоса: у троих есть фото, остальные — кружки с буквой, как в касте */
  const voter = (v, k) => /^(me|alex|polina)$/.test(v)
    ? `<img class="ava art-vote" src="assets/u-${v}.jpg" alt="" style="--d:${k * .12}s">`
    : `<div class="ava art-vote" style="--d:${k * .12}s">${v}</div>`;
  const TEAM_STEPS = [
    { id: 'hathaway', add: ['me'],              order: ['hathaway', 'stone', 'zendaya'] },
    { id: 'stone',    add: ['alex', 'polina'],  order: ['stone', 'hathaway', 'zendaya'] },
    { id: 'zendaya',  add: ['polina', 'alex'],  order: ['stone', 'zendaya', 'hathaway'] },
    { id: 'zendaya',  add: ['me', 'E'],         order: ['zendaya', 'stone', 'hathaway'] },
  ];
  async function playTeam(art) {
    if (!art) return;
    const group = art.querySelector('.card-group');
    const card = id => group.querySelector(`[data-id="${id}"]`);
    const alive = () => art.isConnected;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const place = (order, rising) => order.forEach((id, i) => {
      const c = card(id);
      c.style.transform = `translateY(${i * 98}px)`;
      c.classList.toggle('is-rising', id === rising);
      setTimeout(() => { c.querySelector('.cand__pos').textContent = '#' + (i + 1); c.classList.remove('is-rising'); }, 600);
    });
    const vote = (id, who) => {
      const c = card(id), box = c.querySelector('.cand__voters');
      box.insertAdjacentHTML('beforeend', who.map(voter).join(''));
      c.style.setProperty('--voters', box.children.length);
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { TEAM_STEPS.forEach(s => vote(s.id, s.add)); place(TEAM_STEPS[TEAM_STEPS.length - 1].order); return; }
    while (alive()) {
      await wait(900);
      for (const st of TEAM_STEPS) {
        if (!alive()) return;
        vote(st.id, st.add);
        await wait(550);
        place(st.order, st.id);
        await wait(1500);
      }
      await wait(1800);
      /* сначала: голоса гаснут, порядок возвращается */
      group.classList.add('is-reset');
      await wait(300);
      group.querySelectorAll('.cand__voters').forEach(v => { v.innerHTML = ''; v.closest('.cand').style.setProperty('--voters', 0); });
      place(['stone', 'hathaway', 'zendaya']);
      await wait(650);
      group.classList.remove('is-reset');
    }
  }
  ONB.playTeam = playTeam;

  ONB.art = { search: artSearch, rank: artRank, team: artTeam };
  ONB.playSearch = playSearch;   // для проверки и для других вариантов
  /* анимация уменьшается, чтобы влезть в свой блок */
  ONB.fitArt = root => {
    const box = root.querySelector('.onb__art'), art = root.querySelector('.art');
    if (!box || !art) return;
    const k = Math.min(1, box.clientHeight / art.offsetHeight, box.clientWidth / art.offsetWidth);
    art.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : '';
  };

  const SLIDES = [
    { art: artSearch, title: 'Find anyone',
      text: 'Search actors and crew from the TMDB base — popular names come first. Save the interesting ones into collections.' },
    { art: artRank, title: 'Build a cast',
      text: 'A cast is your project. Add candidates to roles, rank them, mark tier T1–T3 and status.' },
    { art: artTeam, title: 'Decide together',
      text: 'Invite your team. Everyone ranks, Team Picks adds it up — and the strongest candidates rise to the top.' },
  ];

  let slide = 0;
  const layer = document.createElement('div');
  layer.id = 'onb';
  phone.appendChild(layer);

  function showSlides() {
    const s = SLIDES[slide];
    const last = slide === SLIDES.length - 1;
    layer.className = 'onb is-open';
    /* сверху: на первом слайде только SKIP справа, со второго — ещё BACK слева */
    layer.innerHTML = `<div class="onb__inner" data-dir="${layer.dataset.dir || ''}">
      <div class="onb__top">
        ${slide > 0 ? '<button class="onb__skip onb__back" data-onb="back">BACK</button>' : '<span></span>'}
        <button class="onb__skip" data-onb="skip">SKIP</button>
      </div>
      <div class="onb__art">${s.art}</div>
      <div class="onb__body">
        <h2 class="onb__title">${s.title}</h2>
        <p class="onb__text">${s.text}</p>
      </div>
      <div class="onb__foot">
        <div class="onb__dots">${SLIDES.map((_, i) => `<i class="${i === slide ? 'is-on' : ''}"></i>`).join('')}</div>
        <button class="btn btn--primary onb__next" data-onb="next">${last ? 'CREATE A CAST' : 'NEXT'}</button>
      </div>
    </div>`;
    /* на невысоких экранах анимация уменьшается, чтобы влезть в свой блок, а не наоборот */
    const box = layer.querySelector('.onb__art'), art = layer.querySelector('.art');
    const k = Math.min(1, box.clientHeight / art.offsetHeight, box.clientWidth / art.offsetWidth);
    art.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : '';
    if (art.classList.contains('art--search')) playSearch(art);
    if (art.classList.contains('art--team')) playTeam(art);
  }
  function go2(i) {
    if (i < 0 || i >= SLIDES.length) return;
    layer.dataset.dir = i > slide ? 'next' : 'prev';
    slide = i;
    showSlides();
  }
  function finishSlides() {
    layer.className = 'onb';
    layer.innerHTML = '';
    S.state.onboarding = 'tour';
    S.state.tour = STEPS[0].id;
    S.persist();
    if (location.hash && location.hash !== '#folders') go('folders'); else render();
  }
  layer.addEventListener('click', e => {
    const b = e.target.closest('[data-onb]');
    if (!b) return;
    if (b.dataset.onb === 'next') slide === SLIDES.length - 1 ? finishSlides() : go2(slide + 1);
    if (b.dataset.onb === 'skip') finishSlides();
    if (b.dataset.onb === 'back') go2(slide - 1);
  });
  /* свайп влево / вправо */
  let sx = null;
  layer.addEventListener('pointerdown', e => { sx = e.clientX; });
  layer.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 50) go2(slide + (dx < 0 ? 1 : -1));
  });
  document.addEventListener('keydown', e => {
    if (!layer.classList.contains('is-open')) return;
    if (e.key === 'ArrowRight') go2(slide + 1);
    if (e.key === 'ArrowLeft') go2(slide - 1);
  });

  /* ============================ подсказки по шагам ============================ */

  const cast = () => S.folder(S.state.tourCast) || S.state.folders[0];
  const ov = kind => ui.overlay && ui.overlayArg && ui.overlayArg[0] === kind;
  const onCast = () => { const r = route(), f = cast(); return f && r.name === 'f' && r.a === f.id; };
  const flags = () => (S.state.tourFlags = S.state.tourFlags || {});
  /* SKIP STEP пропускает только текущий шаг: запоминаем его, следующий показывается как обычно */
  const skipped = () => (S.state.tourSkip = S.state.tourSkip || {});

  /* when — когда показывать пузырь (на каком экране), done — когда шаг сделан.
     Шаги проходят сами по действиям человека; кнопка есть только у шагов «посмотри и иди дальше» */
  const STEPS = [
    { id: 'create', target: '[data-act="newFolder"]',
      text: 'Start with a cast — one per film or project.',
      when: () => route().name === 'folders' && !ui.overlay,
      done: () => S.state.folders.length > 0 || ov('folder-new') },
    { id: 'name', target: '#overlays .sheet', place: 'above', box: true,
      text: 'Name it after the film. Tags like DRAMA or AD are optional — they help you find it later.',
      when: () => ov('folder-new'),
      done: () => S.state.folders.length > 0 },
    { id: 'add', target: '#app .add-btn',
      text: 'The cast is empty. Add your first candidate.',
      when: () => onCast() && !route().b && !ui.overlay,
      done: () => route().b === 'add' || cast().candidates.length > 0 },
    /* пока поле пустое — подсказка у поля; когда набрали — у [+] первого найденного, чтобы не закрывать выдачу */
    { id: 'find',
      target: () => (ui.q['f-add'] || '').trim() ? '#app [data-arg^="addAs:"]' : '#app .sh--add .sf',
      text: () => (ui.q['f-add'] || '').trim() ? 'Tap [+] next to the person to add them to the cast.' : 'Search by name — try “Zendaya”.',
      when: () => onCast() && route().b === 'add' && !ui.overlay,
      done: () => ov('addAs') || cast().candidates.length > 0 },
    { id: 'role', target: '#overlays .sheet', place: 'above', box: true,
      text: 'Which role are they up for? Pick one, or tap NEW ROLE to name a character.',
      when: () => ov('addAs'),
      done: () => cast().candidates.length > 0 },
    /* после первого добавленного обязательно просим ещё одного — ранжировать одного не из кого.
       Пузырь внизу экрана, чтобы не закрывать поиск и выдачу */
    { id: 'more', target: '#app .sh--add .sf', place: 'bottom',
      text: () => (ui.q['f-add'] || '').trim() ? 'Added. Now add one more — clear the search and try “Emma”.' : 'Added. Now add one more — try “Emma”.',
      when: () => onCast() && route().b === 'add' && !ui.overlay,
      done: () => cast().candidates.length >= 2 },
    /* назад — пузырь справа от стрелки, в одну строку с ней: поиск под ним остаётся открытым */
    { id: 'back', target: '#app .pills .pill-btn', place: 'right',
      text: 'Two in. Go back to the cast.',
      when: () => onCast() && route().b === 'add' && !ui.overlay,
      done: () => onCast() && !route().b },
    /* пузырь — под последней карточкой, чтобы не закрывать вторую: ранжировать надо видя обе */
    { id: 'rank', target: '#app .cand', under: '#app .cand', next: 'NEXT',
      text: 'Drag ⠿ to rank — #1 is your top choice. Tap a card to set tier, status and role.',
      when: () => onCast() && !route().b && !ui.overlay,
      done: () => flags().rank || S.isShared(cast()) },
    { id: 'share', target: '#app .pills [data-arg^="share:"]',
      text: 'Casting is a team sport. Tap SHARE to bring in your team.',
      when: () => onCast() && !ui.overlay,
      done: () => ov('share') || S.isShared(cast()) },
    { id: 'invite', target: '#overlays .sheet', place: 'above', box: true,
      text: 'Type an email and tap SHARE. EDIT — they rank and vote. VIEW — they only look, no app needed.',
      when: () => ov('share'),
      done: () => S.isShared(cast()) },
    { id: 'team', target: '#app .tabs button:last-child',
      text: 'Now the cast has Team Picks. Open it.',
      when: () => onCast() && route().b !== 'team' && !ui.overlay,
      done: () => onCast() && route().b === 'team' },
    { id: 'votes', target: '#app .team-wait', next: 'FINISH',
      text: 'Everyone’s rankings add up here. You’ll get a notification when the team starts voting.',
      when: () => onCast() && route().b === 'team' && !ui.overlay,
      done: () => flags().votes },
  ];

  const bubble = document.createElement('div');
  bubble.className = 'coach';
  phone.appendChild(bubble);
  let lit = null;
  let shown = { id: null, t: 0 };   // какой шаг показан и когда — для задержки SKIP TOUR

  function hideCoach() {
    bubble.classList.remove('is-open');
    if (lit) lit.classList.remove('coach-target');
    lit = null;
  }

  function tourTick() {
    /* пока идёт обучение подсказками, нижнее меню спрятано: ведём по шагам, не отвлекаем вкладками */
    phone.classList.toggle('onb-tour', EMPTY_MODE && VARIANT === 'a' && S.state.onboarding === 'tour');
    if (!phone.classList.contains('onb-tour')) phone.classList.remove('onb-noshare');
    if (!EMPTY_MODE || VARIANT !== 'a') { hideCoach(); return; }
    if (S.state.onboarding === 'slides') { if (!layer.classList.contains('is-open')) showSlides(); hideCoach(); return; }
    if (S.state.onboarding !== 'tour') { hideCoach(); return; }
    let i = Math.max(0, STEPS.findIndex(s => s.id === S.state.tour));
    /* шаг «добавь ещё одного» появился позже: если человек уже на «назад», а в касте один — вернуть на него */
    if (S.state.tour === 'back' && cast() && cast().candidates.length < 2) i = STEPS.findIndex(s => s.id === 'more');
    /* шаг пройден, если сделан или пропущен. Шаги после создания каста без каста не проверяем — им не на что смотреть */
    const passed = k => skipped()[STEPS[k].id] || ((cast() || k < 2) && STEPS[k].done());
    while (i < STEPS.length && passed(i)) i++;
    if (i === 0 && !cast() && STEPS[0].done()) i = 1;
    if (i >= STEPS.length) return finishTour();
    /* в шапке каста «⋯» нет до конца обучения, SHARE — до шага «поделиться»: сначала каст наполняют */
    phone.classList.toggle('onb-noshare', i < STEPS.findIndex(s => s.id === 'share'));
    if (STEPS[i].id !== S.state.tour) {
      S.state.tour = STEPS[i].id;
      if (STEPS[i].id === 'add' && !S.state.tourCast) S.state.tourCast = S.state.folders[0].id;
      S.persist();
    }
    /* окно текущего шага закрыли (например, окно названия каста) — показываем ближайший
       предыдущий шаг, который виден на этом экране: подсказка снова укажет на «+» */
    if (!STEPS[i].when()) for (let j = i - 1; j >= 0; j--) if (!passed(j) && STEPS[j].when()) { i = j; break; }
    const st = STEPS[i];
    const val = v => typeof v === 'function' ? v() : v;
    const target = st.when() && $(val(st.target));
    if (!target) { hideCoach(); return; }
    /* окно ещё едет — не целимся в него на полпути, дождёмся конца анимации */
    const moving = target.closest('#overlays') && [...document.querySelectorAll('#overlays .sheet, #overlays .sheet-scroller')]
      .some(el => (el.getAnimations ? el.getAnimations() : []).some(a => a.playState === 'running'));
    if (moving && !st.box) { hideCoach(); return; }
    if (lit !== target) {
      if (lit) lit.classList.remove('coach-target');
      lit = target;
    }
    if (!st.box) target.classList.add('coach-target');
    /* SKIP TOUR появляется через 3 с после того, как показался шаг. Пузырь перерисовывается часто
       (прокрутка, данные), поэтому считаем от первого показа шага, а не от перерисовки */
    if (shown.id !== st.id) shown = { id: st.id, t: Date.now() };
    const skipIn = Math.max(0, 3000 - (Date.now() - shown.t));
    /* сверху одна строка: слева номер шага, справа SKIP TOUR; кнопка NEXT — под текстом, если нужна */
    bubble.innerHTML = `<div class="coach__head">
        <span class="coach__step">STEP ${i + 1} / ${STEPS.length}</span>
        <button class="coach__skip${skipIn ? '' : ' is-shown'}" data-coach="skip" style="animation-delay:${skipIn}ms">SKIP STEP</button>
      </div>
      <p class="coach__text">${esc(val(st.text))}</p>
      ${st.next ? `<div class="coach__row"><button class="coach__next" data-coach="next">${st.next}</button></div>` : ''}
      <i class="coach__arrow"></i>`;
    bubble.dataset.step = st.id;
    bubble.classList.add('is-open');
    place(st, target);
  }

  /* пузырь — под целью, если места хватает, иначе над ней; стрелка смотрит на цель */
  function place(st, target) {
    const pb = phone.getBoundingClientRect();
    /* under — пузырь встаёт под всеми такими элементами разом (например, под всеми карточками каста) */
    const all = st.under ? [...document.querySelectorAll(st.under)].map(el => el.getBoundingClientRect()) : [];
    /* окно снизу: где оно будет, когда доедет — по его высоте, а не по кадру анимации */
    const r = st.box && target.matches('.sheet')
      ? { top: pb.bottom - target.offsetHeight, bottom: pb.bottom, left: pb.left, width: pb.width }
      : all.length
        ? { top: all[0].top, bottom: Math.max(...all.map(x => x.bottom)), left: all[0].left, width: all[0].width }
        : target.getBoundingClientRect();
    bubble.classList.toggle('is-right', st.place === 'right');
    bubble.classList.toggle('is-free', st.place === 'bottom');
    /* справа от цели: пузырь в одну строку с ней, стрелка смотрит влево */
    if (st.place === 'right') {
      const left = r.right - pb.left + 12;
      bubble.style.left = left + 'px';
      bubble.style.width = (pb.width - left - 16) + 'px';
      bubble.style.top = (r.top - pb.top) + 'px';
      bubble.classList.remove('is-above');
      return;
    }
    const w = pb.width - 32;
    bubble.style.width = w + 'px';
    bubble.style.left = '16px';
    const h = bubble.offsetHeight;
    const below = r.bottom - pb.top + 12;
    /* внизу экрана, без стрелки: подсказка про экран целиком, ничего на нём не закрывает.
       Сюда же — если под всеми карточками места нет: лучше без стрелки, чем поверх карточки */
    if (st.place === 'bottom' || (st.under && below + h > pb.height - 24)) {
      bubble.classList.add('is-free');
      bubble.style.top = (pb.height - h - 48) + 'px';
      bubble.classList.remove('is-above');
      return;
    }
    const above = r.top - pb.top - 12 - h;
    const up = st.place === 'above' || below + h > pb.height - 24;
    bubble.style.top = Math.max(8, up ? above : below) + 'px';
    bubble.classList.toggle('is-above', up);
    const ax = Math.min(w - 20, Math.max(20, r.left + r.width / 2 - pb.left - 16));
    bubble.querySelector('.coach__arrow').style.left = (st.box ? w / 2 : ax) - 6 + 'px';
  }

  function finishTour() {
    S.state.onboarding = 'done';
    S.persist();
    hideCoach();
    showToast('You’re all set. The rest is up to your team');
  }

  bubble.addEventListener('click', e => {
    const b = e.target.closest('[data-coach]');
    if (!b) return;
    if (b.dataset.coach === 'skip') { skipped()[bubble.dataset.step] = true; S.persist(); tourTick(); return; }
    flags()[bubble.dataset.step] = true;
    S.persist();
    tourTick();
  });

  /* подсказка обновляется после каждой отрисовки экрана и окна, после изменения данных и при прокрутке */
  const render0 = render;
  render = function () { render0.apply(this, arguments); tourTick(); runHooks(); };
  /* окно выезжает 0.28 с — пузырь ставим, когда оно доехало, иначе он прицелится в окно на полпути */
  const renderOverlay0 = renderOverlay;
  let wait = 0, lastOv = null;
  renderOverlay = function () {
    renderOverlay0.apply(this, arguments);
    runHooks();
    const now = ui.overlay ? ui.overlayArg[0] : null;
    if (now !== lastOv) hideCoach();   // окно открылось, закрылось или сменилось — пузырь прячем до конца анимации
    lastOv = now;
    clearTimeout(wait);
    /* ставим пузырь, когда анимация окна закончилась (браузер может её замедлять), с запасным таймером */
    const anim = $('#overlays .overlay.is-enter .sheet, #overlays .overlay.is-swap .sheet, #overlays .overlay.is-enter .sheet-scroller, #overlays .overlay.is-swap .sheet-scroller');
    if (anim) anim.addEventListener('animationend', () => { clearTimeout(wait); tourTick(); }, { once: true });
    wait = setTimeout(tourTick, anim ? 900 : 330);
  };
  S.onChange(tourTick);
  S.onChange(runHooks);
  let raf = 0;
  document.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tourTick); }, true);
  window.addEventListener('resize', tourTick);

  /* экран уже отрисован ui.js до подключения этого файла — перерисовываем, чтобы появилась
     карточка ожидания команды в Team Picks, если страницу открыли сразу на этой вкладке */
  render();

  function applyMock(id) {
    const m = MOCK_LIST.find(x => x.id === id);
    if (!m) return;
    closeOverlay();
    S.reset();                                   // пустой режим с нуля
    const st = S.state;
    ui.q['f-add'] = m.q || '';
    ui.newName = ''; ui.newTags = [];
    shown = { id: null, t: 0 };
    if (m.slides !== undefined) {
      st.onboarding = 'slides';
      S.persist();
      slide = m.slides;
      layer.dataset.dir = '';
      if (location.hash && location.hash !== '#folders') go('folders');
      showSlides();
      hideCoach();
      return;
    }
    layer.className = 'onb';
    layer.innerHTML = '';
    st.onboarding = m.done ? 'done' : 'tour';
    st.tour = m.tour || 'create';
    st.tourFlags = Object.assign({}, m.flags);
    st.tourSkip = {};
    let f = null;
    if (m.cast !== undefined) {
      f = S.createFolder('Dune Part Three', ['DRAMA']);
      st.tourCast = f.id;
      if (m.cast >= 1) { S.addRole(f.id, 'MAIN FEMALE'); S.addCandidate(f.id, 'zendaya', 'me', 'MAIN FEMALE'); }
      if (m.cast >= 2) S.addCandidate(f.id, 'stone', 'me', 'MAIN FEMALE');
      if (m.shared) S.invite(f.id, ['alex@studio.test'], 'edit');
    }
    S.persist();
    const h = (m.hash || 'folders').replace('ID', f ? f.id : '');
    const open = () => {
      if (!m.overlay) return;
      if (m.overlay === 'folder-new') ACTIONS.newFolder();
      else ACTIONS.overlay(m.overlay.replace(/ID/g, f.id));
    };
    if (location.hash === '#' + h) { render(); open(); }
    else { go(h); setTimeout(open, 120); }
  }
  /* шаг, выбранный до перезагрузки (переключение режима или варианта) */
  try {
    const pend = localStorage.getItem('fiiilm-mock');
    if (pend && EMPTY_MODE && VARIANT === 'a') { localStorage.removeItem('fiiilm-mock'); setTimeout(() => applyMock(pend), 0); }
  } catch (e) {}
  /* варианты B/C/D подключаются следующими файлами и сами вызывают ONB.after(...) и первую отрисовку */
})();
