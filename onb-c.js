/* FIIILM — онбординг, вариант C «SETUP» (3.12, гипотеза).
   Один приветственный экран и мастер в 4 шага: название → роли → кандидаты → команда.
   В конце человек попадает в готовый каст, где уже есть роли, люди и, если пригласил, Team Picks.
   Быстрее всего до «ага»-момента, но это перекрывающие экраны — команда к ним относилась настороженно,
   поэтому на приветствии есть «I’LL EXPLORE MYSELF», а каждый шаг можно пропустить. */

(function () {
  if (!ONB.empty || ONB.variant !== 'c') return;

  const st = () => (S.state.onbC = S.state.onbC || {});
  const TAGS = ['DRAMA', 'ACTION', 'COMEDY', 'THRILLER', 'SERIES', 'AD'];
  const ROLES = ['MAIN MALE', 'MAIN FEMALE', 'SUPPORTING MALE', 'SUPPORTING FEMALE', 'DIRECTOR', 'DOP'];
  /* подсказки, пока в поиске пусто: популярные люди под тип роли */
  const SUGGEST = {
    female: ['zendaya', 'stone', 'hathaway', 'charlize'],
    male: ['damon', 'holland', 'pattinson', 'cillian'],
    DIRECTOR: ['nolan', 'tarantino', 'greta'],
    DOP: ['hoyte', 'linus'],
  };
  /* женская роль — актрисы, мужская — актёры, режиссёр и оператор — свои; персонаж без пола — все актёры */
  const suggestFor = role => SUGGEST[role] || (/FEMALE/.test(role) ? SUGGEST.female : /MALE/.test(role) ? SUGGEST.male : [...SUGGEST.female, ...SUGGEST.male]);
  const w = { step: 'welcome', name: '', tags: [], roles: ['MAIN MALE', 'MAIN FEMALE'], role: 'MAIN MALE', people: [], q: '', emails: [], access: 'edit' };
  const STEPS = ['name', 'roles', 'people', 'team'];

  const layer = document.createElement('div');
  layer.className = 'onb wiz';
  ONB.phone.appendChild(layer);

  const person = id => D.byId.person[id];
  const suggest = role => suggestFor(role).map(person).filter(Boolean);
  const picked = (pid) => w.people.find(x => x.pid === pid);

  function show() {
    layer.classList.add('is-open');
    const i = STEPS.indexOf(w.step);
    layer.innerHTML = w.step === 'welcome' ? welcomeHTML() : `<div class="onb__inner wiz__inner">
      <div class="wiz__top">
        <button class="wiz__back" data-wiz="back" aria-label="Back">${ic('arrow-left')}</button>
        <div class="wiz__progress">${STEPS.map((_, k) => `<i class="${k <= i ? 'is-on' : ''}"></i>`).join('')}</div>
        <button class="onb__skip" data-wiz="skip">SKIP</button>
      </div>
      <p class="wiz__step">STEP ${i + 1} OF ${STEPS.length}</p>
      ${BODY[w.step]()}
    </div>`;
    if (w.step === 'welcome') { ONB.fitArt(layer); ONB.playTeam(layer.querySelector('.art--team')); }
    const f = layer.querySelector('[data-focus]');
    if (f) f.focus();
  }

  function welcomeHTML() {
    return `<div class="onb__inner">
      <span></span>
      <div class="onb__art">${ONB.art.team}</div>
      <div class="onb__body">
        <h2 class="onb__title">Set up your first cast</h2>
        <p class="onb__text">Four quick steps: name, roles, candidates, team. Everything can be changed later.</p>
      </div>
      <div class="onb__foot">
        <button class="btn btn--primary onb__next" data-wiz="start">START</button>
        <button class="wiz__alt" data-wiz="explore">I’LL EXPLORE MYSELF</button>
      </div>
    </div>`;
  }

  const BODY = {
    name: () => `<h2 class="wiz__title">Name your cast</h2>
      <p class="wiz__text">Usually the film or project title.</p>
      <div class="role-new"><input class="role-new__input" data-wiz-in="name" data-focus value="${esc(w.name)}" placeholder="FILM OR PROJECT NAME" autocomplete="off"></div>
      <div class="sheet__sub">GENRE · OPTIONAL</div>
      <div class="wiz__chips">${TAGS.map(t => `<button class="wiz__chip${w.tags.includes(t) ? ' is-on' : ''}" data-wiz="tag" data-arg="${t}">${t}</button>`).join('')}</div>
      <div class="wiz__foot"><button class="btn btn--primary${w.name.trim() ? '' : ' btn--disabled'}" data-wiz="next">NEXT</button></div>`,

    roles: () => `<h2 class="wiz__title">Which roles are you casting?</h2>
      <p class="wiz__text">Candidates are grouped by role. Add characters too — like PENELOPE.</p>
      <div class="wiz__list">
        ${[...ROLES, ...w.roles.filter(r => !ROLES.includes(r))].map(r => `<button class="role-row role-row--radio${w.roles.includes(r) ? ' is-on' : ''}" data-wiz="role" data-arg="${esc(r)}">${pick(w.roles.includes(r))}<span class="px">${esc(r)}</span></button>`).join('')}
      </div>
      <div class="role-new"><input class="role-new__input" data-wiz-in="newrole" placeholder="NEW ROLE OR CHARACTER" autocomplete="off">
        <button class="btn btn--primary role-new__btn" data-wiz="addrole">ADD</button></div>
      <div class="wiz__foot"><button class="btn btn--primary${w.roles.length ? '' : ' btn--disabled'}" data-wiz="next">NEXT</button></div>`,

    people: () => `<h2 class="wiz__title">Add a few candidates</h2>
      <p class="wiz__text">Pick a role, then add people. You’ll rank them in the cast.</p>
      <div class="wiz__chips">${w.roles.map(r => `<button class="wiz__chip${w.role === r ? ' is-on' : ''}" data-wiz="tab" data-arg="${esc(r)}">${esc(r)} (${w.people.filter(x => x.role === r).length})</button>`).join('')}</div>
      <div class="role-new"><input class="role-new__input" data-wiz-in="q" data-focus value="${esc(w.q)}" placeholder="SEARCH BY NAME" autocomplete="off"></div>
      <div class="wiz__results">${resultsHTML()}</div>
      <div class="wiz__foot"><button class="btn btn--primary" data-wiz="next">${w.people.length ? `NEXT · ${w.people.length} ADDED` : 'SKIP FOR NOW'}</button></div>`,

    team: () => `<h2 class="wiz__title">Invite your team</h2>
      <p class="wiz__text">They rank too — Team Picks adds it up. VIEW opens without the app.</p>
      <div class="role-new"><input class="role-new__input" data-wiz-in="email" data-focus type="email" placeholder="EMAIL" autocomplete="off">
        <button class="btn btn--primary role-new__btn" data-wiz="addemail">ADD</button></div>
      ${w.emails.length ? `<div class="wiz__chips">${w.emails.map((e, k) => `<button class="wiz__chip is-on" data-wiz="dropemail" data-arg="${k}">${esc(e)} ×</button>`).join('')}</div>` : ''}
      <div class="wiz__list">
        ${[['edit', 'EDIT · RANK AND VOTE'], ['view', 'VIEW · ONLY LOOK']].map(([id, l]) => `<button class="role-row role-row--radio${w.access === id ? ' is-on' : ''}" data-wiz="access" data-arg="${id}">${pick(w.access === id)}<span class="px">${l}</span></button>`).join('')}
      </div>
      <div class="wiz__foot">
        <button class="btn btn--primary" data-wiz="finish">${w.emails.length ? 'INVITE AND CREATE CAST' : 'CREATE CAST'}</button>
      </div>`,
  };

  function resultsHTML() {
    const list = w.q.trim() ? D.searchPeople(w.q).slice(0, 6) : suggest(w.role);
    if (!list.length) return '<p class="wiz__text">Nobody found. Try another spelling.</p>';
    return `${w.q.trim() ? '' : '<div class="sheet__sub">POPULAR</div>'}${list.map(p => {
      const on = picked(p.id);
      return `<button class="wiz__person${on ? ' is-on' : ''}" data-wiz="person" data-arg="${p.id}">
        ${p.photo ? `<img src="assets/${p.photo}" alt="">` : '<span class="wiz__ph"></span>'}
        <span class="wiz__pbody"><b>${esc(p.name)}</b><i>${on ? `ON ${esc(on.role)}` : `[${p.dept}]`}</i></span>
        ${ic(on ? 'check-bracket' : 'plus-bracket')}
      </button>`;
    }).join('')}`;
  }

  function finish() {
    const f = S.createFolder(w.name.trim() || 'My first cast', w.tags);
    w.roles.filter(r => !S.isCrewRole(r)).forEach(r => S.addRole(f.id, r));
    w.people.forEach(x => S.addCandidate(f.id, x.pid, 'me', x.role));
    if (w.emails.length) S.invite(f.id, w.emails, w.access);
    st().done = true;
    S.persist();
    close();
    go(`f/${f.id}`);
    showToast(w.emails.length ? 'Cast created. Invites sent' : 'Cast created');
  }
  function close() { layer.classList.remove('is-open'); layer.innerHTML = ''; }

  layer.addEventListener('click', e => {
    const b = e.target.closest('[data-wiz]');
    if (!b) return;
    const a = b.dataset.arg, i = STEPS.indexOf(w.step);
    switch (b.dataset.wiz) {
      case 'start': w.step = 'name'; break;
      case 'explore': case 'skip': st().done = true; S.persist(); close(); render(); return;
      case 'back': w.step = i > 0 ? STEPS[i - 1] : 'welcome'; break;
      case 'next':
        if (b.classList.contains('btn--disabled')) return;
        w.step = STEPS[i + 1]; if (w.step === 'people') w.role = w.roles[0]; break;
      case 'tag': w.tags = w.tags.includes(a) ? w.tags.filter(t => t !== a) : [...w.tags, a]; break;
      case 'role':
        w.roles = w.roles.includes(a) ? w.roles.filter(r => r !== a) : [...w.roles, a];
        w.people = w.people.filter(x => w.roles.includes(x.role)); break;
      case 'addrole': {
        const v = layer.querySelector('[data-wiz-in="newrole"]').value.trim().toUpperCase();
        if (!v) { showToast('Enter a role', 'error'); return; }
        if (!w.roles.includes(v)) w.roles.push(v);
        break;
      }
      case 'tab': w.role = a; break;
      case 'person': {
        const on = picked(a);
        if (on && on.role === w.role) w.people = w.people.filter(x => x.pid !== a);
        else if (on) on.role = w.role;
        else w.people.push({ pid: a, role: w.role });
        break;
      }
      case 'addemail': {
        const inp = layer.querySelector('[data-wiz-in="email"]');
        const v = inp.value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { showToast(v ? `Not an email: ${v}` : 'Enter an email', 'error'); return; }
        if (!w.emails.includes(v)) w.emails.push(v);
        break;
      }
      case 'dropemail': w.emails.splice(+a, 1); break;
      case 'access': w.access = a; break;
      case 'finish': return finish();
    }
    show();
  });

  /* ввод: название и поиск обновляют только свою часть, чтобы поле не теряло фокус */
  layer.addEventListener('input', e => {
    const k = e.target.dataset.wizIn;
    if (k === 'name') {
      w.name = e.target.value;
      layer.querySelector('[data-wiz="next"]').classList.toggle('btn--disabled', !w.name.trim());
    }
    if (k === 'q') { w.q = e.target.value; layer.querySelector('.wiz__results').innerHTML = resultsHTML(); }
  });
  layer.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const k = e.target.dataset.wizIn;
    const btn = { name: 'next', newrole: 'addrole', email: 'addemail' }[k];
    if (btn) layer.querySelector(`[data-wiz="${btn}"]`)?.click();
  });

  if (!st().done) show();
})();
