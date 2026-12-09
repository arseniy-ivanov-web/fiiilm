/* FIIILM — онбординг, вариант B «CHECKLIST» (3.12, гипотеза).
   Ни слайдов, ни пузырей. Пустое приложение само объясняет, что делать:
   - в списке кастов — карточка GETTING STARTED: 4 шага, прогресс, у текущего шага кнопка;
   - в касте — короткая строка «GETTING STARTED 2/4 · Add candidates →»;
   - пустые экраны подписаны по делу (поиск, пустой каст).
   Шаги засчитываются по данным, а не по нажатиям: создал каст — первый шаг готов.
   Ближе всего к решению команды: без перекрывающих экранов, «подписи и сноски». */

(function () {
  if (!ONB.empty || ONB.variant !== 'b') return;

  const st = () => (S.state.onbB = S.state.onbB || {});
  const casts = () => S.state.folders;
  const main = () => casts().find(f => f.candidates.length) || casts()[0];
  let pending = null;   // действие после перехода на экран каста: открыть шаринг или карточку

  const STEPS = [
    { id: 'cast', title: 'Create a cast', hint: 'One cast per film or project.',
      done: () => casts().length > 0, cta: 'CREATE A CAST',
      go: () => ACTIONS.newFolder() },
    { id: 'people', title: 'Add candidates', hint: 'Search the TMDB base and put people on roles.',
      done: () => casts().some(f => f.candidates.length), cta: 'ADD CANDIDATES',
      go: () => go(`f/${main().id}/add`) },
    { id: 'rank', title: 'Rank and set a tier', hint: 'Drag ⠿ to order. Tap a card for tier T1–T3 and status.',
      done: () => casts().some(f => f.candidates.some(c => c.tier || c.status)), cta: 'SET A TIER',
      go: () => openOnCast(f => `status:${f.id}:${f.candidates[0].personId}`) },
    { id: 'team', title: 'Invite your team', hint: 'Their rankings add up in Team Picks.',
      done: () => casts().some(f => S.isShared(f)), cta: 'INVITE',
      go: () => openOnCast(f => `share:${f.id}`) },
  ];

  /* перейти в каст и открыть там окно (после перехода окна закрываются — поэтому открываем после отрисовки) */
  function openOnCast(arg) {
    const f = main();
    const h = `#f/${f.id}`;
    if (location.hash === h) ACTIONS.overlay(arg(f));
    else { pending = arg(f); go(`f/${f.id}`); }
  }

  const doneN = () => STEPS.filter(s => s.done()).length;
  const next = () => STEPS.find(s => !s.done());

  ACTIONS.gsGo = id => { const s = STEPS.find(s => s.id === id); if (s && !s.done()) s.go(); };
  ACTIONS.gsHide = () => { st().hidden = true; S.persist(); render(); };
  ACTIONS.gsDone = () => { st().done = true; S.persist(); render(); showToast('You’re all set. The rest is up to your team'); };

  function cardHTML() {
    const n = doneN(), nx = next();
    const all = !nx;
    return `<div class="gs">
      <div class="gs__head">
        <span class="gs__title">${all ? 'ALL SET' : 'GETTING STARTED'}</span>
        <span class="gs__count">${n} / ${STEPS.length}</span>
      </div>
      <div class="gs__bar"><i style="width:${n / STEPS.length * 100}%"></i></div>
      ${STEPS.map(s => {
        const ok = s.done(), cur = s === nx;
        return `<div class="gs__step${ok ? ' is-done' : ''}${cur ? ' is-next' : ''}">
          ${pick(ok)}
          <div class="gs__body">
            <div class="gs__label">${s.title}</div>
            ${cur ? `<p class="gs__hint">${s.hint}</p>
              <button class="btn btn--primary gs__cta" data-act="gsGo" data-arg="${s.id}">${s.cta}</button>` : ''}
          </div>
        </div>`;
      }).join('')}
      ${all ? `<button class="btn btn--primary gs__cta" data-act="gsDone">DONE</button>
               <p class="gs__hint">When the team starts voting you’ll get a notification.</p>`
            : `<button class="gs__hide" data-act="gsHide">HIDE</button>`}
    </div>`;
  }

  function stripHTML() {
    const nx = next();
    if (!nx) return '';
    return `<button class="gs-strip" data-act="gsGo" data-arg="${nx.id}">
      <span class="gs-strip__count">GETTING STARTED ${doneN()}/${STEPS.length}</span>
      <span class="gs-strip__next">${nx.title} →</span>
    </button>`;
  }

  /* после каждой отрисовки дорисовываем чек-лист и подписи пустых экранов */
  function paint() {
    const r = route();
    if (pending && r.name === 'f' && !r.b && !ui.overlay) { const a = pending; pending = null; setTimeout(() => ACTIONS.overlay(a), 0); }
    if (st().done || st().hidden) return paintHints(r);
    const list = $('#app .folders-scroll');
    if (r.name === 'folders' && list && !list.querySelector('.gs')) {
      list.classList.toggle('has-gs', true);
      list.insertAdjacentHTML('afterbegin', (casts().length ? '' : `<div class="gs-hello">
        <p class="gs-hello__title">Welcome to fiiilm</p>
        <p class="gs-hello__text">Cast with your team: collect candidates for every role, rank them and decide together.</p>
      </div>`) + cardHTML());
    }
    const cast = $('#app .scroll--cast');
    if (r.name === 'f' && !r.b && cast && !cast.querySelector('.gs-strip')) cast.insertAdjacentHTML('afterbegin', stripHTML());
    paintHints(r);
  }

  /* подписи пустых экранов: что здесь будет и с чего начать */
  function paintHints(r) {
    if (r.name === 'f' && r.b === 'add' && !(ui.q['f-add'] || '').trim()) {
      const nr = $('#app .no-results');
      if (nr && !nr.dataset.hint) {
        nr.dataset.hint = 1;
        nr.innerHTML = `Type a name above — popular people come first.<br>People you save while browsing show up here.`;
      }
    }
    if (r.name === 'f' && !r.b) {
      const note = $('#app .scroll--cast .empty-note .caption');
      if (note && !note.dataset.hint) {
        note.dataset.hint = 1;
        note.innerHTML = `No candidates yet. Tap + below to search the TMDB base.<br>Each person goes on a role — then drag to rank.`;
      }
    }
  }

  ONB.after(paint);
  render();
})();
