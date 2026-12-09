/* FIIILM — онбординг, вариант D «SAMPLE CAST» (3.12, гипотеза).
   Учим на примере, без обязательных шагов. В пустом приложении сразу лежит готовый каст-пример
   The Odyssey [SAMPLE]: роли, ранжированные кандидаты, тиры, статусы, комментарий и двое коллег,
   которые уже проголосовали — поэтому Team Picks живой.
   - в списке кастов — карточка «START WITH THE SAMPLE» с OPEN SAMPLE и START YOUR OWN;
   - внутри примера — сноски: синие квадратики 1–5 у ключевых мест и панель «HOW THIS CAST WORKS»
     с расшифровкой (это и есть «подписи и сноски» из решения команды).
   Пример можно менять и удалить, как обычный каст. */

(function () {
  if (!ONB.empty || ONB.variant !== 'd') return;

  const st = () => (S.state.onbD = S.state.onbD || {});
  const sample = () => S.folder(st().sample);
  const own = () => S.state.folders.some(f => !f.sample);

  /* ---------- каст-пример ---------- */
  function seedSample() {
    const f = S.createFolder('The Odyssey', ['SAMPLE']);
    f.sample = true;
    f.goal = 'CAST BEFORE SHOOTING STARTS IN MARCH';
    const roles = { 'MAIN MALE': ['damon', 'holland', 'pattinson'], 'MAIN FEMALE': ['stone', 'hathaway', 'zendaya'], DIRECTOR: ['nolan'], DOP: ['hoyte'] };
    Object.entries(roles).forEach(([r, ids]) => {
      if (!S.isCrewRole(r)) S.addRole(f.id, r);
      ids.forEach(id => S.addCandidate(f.id, id, 'me', r));
    });
    const [alex, polina] = S.invite(f.id, ['alex@fiiilm.app', 'polina@fiiilm.app'], 'edit');
    alex.photo = 'u-alex.jpg'; polina.photo = 'u-polina.jpg';
    /* коллеги ставят Зендаю первой — в Team Picks она поднимается над моим порядком */
    f.ranks[alex.id] = ['zendaya', 'damon', 'stone', 'holland', 'hathaway', 'pattinson', 'nolan', 'hoyte'];
    f.ranks[polina.id] = ['zendaya', 'holland', 'damon', 'stone', 'pattinson', 'hathaway', 'nolan', 'hoyte'];
    S.setTier(f.id, 'damon', 1, 'me'); S.setTier(f.id, 'zendaya', 1, alex.id); S.setTier(f.id, 'stone', 1, polina.id);
    S.setTier(f.id, 'holland', 2, 'me'); S.setTier(f.id, 'hathaway', 2, 'me');
    S.setStatus(f.id, 'damon', 'available', polina.id); S.setStatus(f.id, 'stone', 'thinking', 'me');
    S.setStatus(f.id, 'pattinson', 'unavailable', alex.id);
    S.setComment(f.id, 'zendaya', polina.id, 'Strong audition, free in March');
    S.setComment(f.id, 'damon', 'me', 'Waiting for the agent to reply');
    Object.assign(st(), { sample: f.id, notes: true });
    S.commit();
  }

  /* ---------- сноски ---------- */
  const NOTES = [
    { sel: '#app .scroll--cast .dept-row', title: 'ROLES', text: 'Candidates are grouped by role. Tap a role name to rename or delete it.' },
    { sel: '#app .scroll--cast .cand .cand__pos', title: 'RANK', text: 'Drag ⠿ to reorder. #1 is your top choice for the role.' },
    { sel: '#app .scroll--cast .cand .cand__status .tier', title: 'TIER & STATUS', text: 'T1 is the most wanted. Tap a card to change tier, status or role.' },
    { sel: '#app .tabs button:last-child', title: 'TEAM PICKS', text: 'Everyone’s rankings combined. Avatars on a card show who voted.' },
    { sel: '#app .pills [data-arg^="share:"]', title: 'SHARE', text: 'Invite your team. VIEW opens without the app.' },
  ];

  const marks = document.createElement('div');
  marks.className = 'fn-layer';
  const panel = document.createElement('div');
  panel.className = 'fn-panel';
  ONB.phone.append(marks, panel);
  let lit = -1;

  const onSample = () => { const r = route(), f = sample(); return f && r.name === 'f' && r.a === f.id && !r.b?.startsWith('add'); };

  function panelHTML() {
    const open = st().notes;
    return `<button class="fn-panel__head" data-fn-act="toggle">
        <span>HOW THIS CAST WORKS · SAMPLE</span><span class="fn-panel__chev${open ? ' is-open' : ''}"></span></button>
      ${open ? `<div class="fn-panel__list">${NOTES.map((n, i) => `<div class="fn-note${i === lit ? ' is-lit' : ''}" data-fn-act="lit" data-arg="${i}">
          <i class="fn">${i + 1}</i><div><b>${n.title}</b><p>${n.text}</p></div></div>`).join('')}</div>
        <div class="fn-panel__foot">
          <button class="btn btn--primary" data-fn-act="own">START YOUR OWN CAST</button>
        </div>` : ''}`;
  }

  function place() {
    if (!onSample() || ui.overlay) { marks.innerHTML = ''; panel.classList.remove('is-open'); return; }
    const pb = ONB.phone.getBoundingClientRect();
    /* раскрытая панель прижата к низу экрана (закрывает нижнее меню, сворачивается одним тапом),
       свёрнутая — полоска над нижним меню */
    const bar = $('#app .bottombar');
    panel.style.bottom = st().notes ? '0px' : (bar ? bar.offsetHeight : 0) + 'px';
    panel.classList.toggle('is-full', !!st().notes);
    if (!panel.classList.contains('is-open') || panel.dataset.v !== String(st().notes) + lit) {
      panel.innerHTML = panelHTML();
      panel.dataset.v = String(st().notes) + lit;
      panel.classList.add('is-open');
    }
    /* квадратики — у правого верхнего угла цели; если цель ушла под шапку или под панель — прячем */
    const top = ($('#app .pstick')?.getBoundingClientRect().bottom) || pb.top;
    const bottom = panel.getBoundingClientRect().top;
    marks.innerHTML = NOTES.map((n, i) => {
      const t = $(n.sel);
      if (!t) return '';
      const r = t.getBoundingClientRect();
      const inScroll = t.closest('.scroll');
      if (inScroll && (r.top < top || r.bottom > bottom)) return '';
      const x = Math.min(pb.width - 22, r.right - pb.left - 2), y = Math.max(0, r.top - pb.top - 8);
      return `<button class="fn fn--mark${i === lit ? ' is-lit' : ''}" style="left:${x}px;top:${y}px" data-fn-act="lit" data-arg="${i}">${i + 1}</button>`;
    }).join('');
  }

  function onClick(e) {
    const b = e.target.closest('[data-fn-act]');
    if (!b) return;
    const a = b.dataset.fnAct;
    if (a === 'toggle') st().notes = !st().notes;
    if (a === 'lit') { lit = +b.dataset.arg; st().notes = true; }
    if (a === 'own') { ACTIONS.newFolder(); return; }
    S.persist();
    place();
  }
  marks.addEventListener('click', onClick);
  panel.addEventListener('click', onClick);

  /* ---------- список кастов: карточка про пример ---------- */
  ACTIONS.sampleHide = () => { st().hidden = true; S.persist(); render(); };
  function paintList() {
    const list = $('#app .folders-scroll');
    if (route().name !== 'folders' || !list || list.querySelector('.sample-note') || !sample() || own() || st().hidden) return;
    list.insertAdjacentHTML('afterbegin', `<div class="sample-note">
      <p class="sample-note__title">START WITH THE SAMPLE</p>
      <p class="sample-note__text">The Odyssey is a sample cast: roles, ranked candidates, tiers and two teammates
        who already voted. Open it to see how fiiilm works — then start your own.</p>
      <div class="sample-note__row">
        <button class="btn btn--primary" data-act="go" data-arg="f/${sample().id}">OPEN SAMPLE</button>
        <button class="sample-note__alt" data-act="newFolder">START YOUR OWN</button>
      </div>
    </div>`);
  }

  ONB.after(() => { paintList(); place(); });
  let raf = 0;
  document.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); }, true);
  window.addEventListener('resize', place);

  if (!st().sample) seedSample();
  render();
})();
