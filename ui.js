/* FIIILM v2 — экраны и переходы.
   Собрано по макетам из ../screens/screens-v2.
   Экраны — функции от FIIILM_STORE.state, действия помечены data-act. */

const D = window.FIIILM_DATA;
const S = window.FIIILM_STORE;

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* иконки в скобках ([ + ], [ ■ ], [ ]) — шире обычных: 32×24 */
const ic = (n, cls = 'ic') => `<svg class="${cls}${/bracket$/.test(n) ? ' ic--wide' : ''}"><use href="#i-${n}"/></svg>`;

const ui = { q: {}, filter: {}, inviteAccess: 'edit', inviteDraft: '', shareOpen: false, overlay: null, overlayArg: null, sheetPicked: [], sheetCols: [], pendingSave: null, expanded: {} };
/* клик, прилетевший сразу после перетаскивания, карточку открывать не должен */
let suppressClick = false;

function route() {
  const p = (location.hash.slice(1) || '').split('/').filter(Boolean);
  return { name: p[0] || 'folders', a: p[1], b: p[2] };
}
function go(h) { location.hash = h; }

/* ---------- общие куски ---------- */

/* превью 2×2: сначала то, у чего есть картинка, остальное — серая заглушка */
function tiles(srcs) {
  const sorted = [...srcs.filter(Boolean), ...srcs.filter(s => !s)].slice(0, 4);
  while (sorted.length < 4) sorted.push('');
  return sorted.map(s => s ? `<img class="prj__tile" src="${s}" alt="">` : '<div class="prj__tile"></div>').join('');
}

function photo(person, cls) {
  return person.photo ? `<img class="${cls}" src="assets/${person.photo}" alt="">`
                      : `<div class="${cls}"></div>`;
}

function avatar(member, cls = 'ava') {
  return member.photo ? `<img class="${cls}" src="assets/${member.photo}" alt="">`
                      : `<div class="${cls}">${member.name[0]}</div>`;
}

/* плавающие кнопки-пилюли поверх шапки */
function pills(back, right = '') {
  return `<div class="pills">
    ${back ? `<button class="pill-btn" data-act="go" data-arg="${back}">${ic('arrow-left')}</button>` : '<span></span>'}
    ${right ? `<div class="pills__right">${right}</div>` : ''}
  </div>`;
}

function pillBtn(icon, act, arg) {
  return `<button class="pill-btn" data-act="${act}" data-arg="${arg}">${ic(icon)}</button>`;
}

const TABS = [
  /* каст первым, поиск вторым — как в макете (bottom bar 88:4110) */
  { key: 'folders', hash: 'folders', icon: 'cast' },
  { key: 'search',  hash: 'search',  icon: 'search' },
  { key: 'saved',   hash: 'saved',   icon: 'saves' },
  { key: 'profile', hash: 'profile', icon: '' },
];

/* Нижняя панель целиком — один компонент, как в Figma (1024:3244):
   градиент в канвас, ряд с кнопкой, чёрная капсула, место под home indicator. */
function bottomBar(active, button) {
  const nav = `<nav class="tabbar">${TABS.map(t => {
    const on = t.key === active;
    const inner = t.key === 'profile'
      ? `<img class="tabbar__me${on ? ' is-active' : ''}" src="assets/u-me.jpg" alt="">`
      : ic(t.icon, 'tabbar__ic' + (on ? ' is-active' : ''));
    return `<button data-act="go" data-arg="${t.hash}">${inner}</button>`;
  }).join('')}</nav>`;
  return `<div class="bottombar${button ? '' : ' bottombar--bare'}">
    ${button || ''}
    <div class="bottombar__nav">${nav}</div>
  </div>`;
}

/* кнопка над навигацией: с подписью (56) либо только «+» (80×40) */
function addBtn(label, act, arg, iconOnly) {
  return `<div class="bottombar__btn"><button class="add-btn${iconOnly ? ' add-btn--icon' : ''}"
    aria-label="${label}" data-act="${act}"${arg ? ` data-arg="${arg}"` : ''}>
    ${ic('plus', 'add-btn__plus')}${iconOnly ? '' : `<span>${label}</span>`}</button></div>`;
}

function searchField(scope, placeholder) {
  const v = ui.q[scope] || '';
  return `<div class="search-field">
    <input class="search-field__input" type="text" data-q="${scope}" value="${esc(v)}" placeholder="${placeholder}">
    ${v ? `<button class="search-field__clear" data-act="clearQ" data-arg="${scope}">${ic('close')}</button>` : ''}
  </div>`;
}

/* ============================ ЭКРАНЫ ============================ */

const SCREENS = {

  /* ---------- список проектов ---------- */
  folders() {
    const list = S.state.folders;
    /* список кастов — корневая вкладка: назад некуда, а у «⋯» не было меню (profile-menu не существует) — обе кнопки убраны */
    return `
      <div class="scroll pad folders-scroll">
        ${list.length ? list.map(f => {
          const preview = S.myPicks(f).map(c => D.byId.person[c.personId]);
          return `<div class="prj" data-act="go" data-arg="f/${f.id}">
            <div class="prj__grid">${tiles(preview.map(p => p.photo ? `assets/${p.photo}` : ''))}</div>
            <div class="prj__body">
              <div class="prj__name">${esc(f.name)}</div>
              <div class="prj__meta">
                ${f.tags.map(t => `[${esc(t)}]`).join(' ')}
              </div>
              <div class="prj__members">
                ${f.members.map(m => avatar(m, 'ava ava--sm')).join('')}
              </div>
            </div>
            <button class="prj__more" data-act="overlay" data-arg="folder-menu:${f.id}" data-stop="1">${ic('more')}</button>
          </div>`;
        }).join('') : `<div class="empty-hero">
            <div class="empty-hero__icon">${ic('cast')}</div>
            <p class="empty-hero__title">NO CASTS YET</p>
            <p class="empty-hero__text">Create a cast and gather your team in it.</p>
          </div>`}
      </div>
      ${bottomBar('folders', addBtn('ADD FOLDER', 'newFolder', '', true))}`;
  },

  /* ---------- создание проекта ---------- */
  /* новая папка теперь окно снизу (29.11). Старый адрес #folder-new открывает список кастов и это окно */
  'folder-new'() {
    setTimeout(() => ACTIONS.newFolder(), 0);
    return SCREENS.folders();
  },

  /* ---------- проект ---------- */
  f(id, tab) {
    const f = S.folder(id);
    if (!f) return SCREENS.folders();
    if (tab === 'add') return folderAdd(f);
    const shared = S.isShared(f);
    const team = tab === 'team' && shared;

    return pills('folders',
        `<button class="pill-btn" data-act="overlay" data-arg="share:${f.id}">${ic('send')}<span class="pill-btn__label">SHARE</span></button>`
        + pillBtn('more', 'overlay', `folder-menu:${f.id}`)) + `
      <div class="pstick">
        <div class="phead">
          <button class="phead__goal" data-act="overlay" data-arg="goal:${f.id}">
            GOAL: ${esc(f.goal || 'SET UP YOUR PLAN')}</button>
          <h2 class="phead__title">${esc(f.name)}</h2>
          <div class="phead__pad"></div>
        </div>
        ${shared ? `<div class="tabs">
          <button class="${team ? '' : 'is-active'}" data-act="go" data-arg="f/${f.id}">MY PICKS</button>
          <button class="${team ? 'is-active' : ''}" data-act="go" data-arg="f/${f.id}/team">TEAM PICKS</button>
        </div>` : ''}
      </div>
      <div class="scroll scroll--cards scroll--cast${f.closed ? ' is-closed' : ''}">
        ${team ? teamList(f) : myList(f)}
      </div>
      ${bottomBar('folders', f.closed ? '' : addBtn('ADD SPECIALIST', 'go', `f/${f.id}/add`, true))}`;
  },

  /* ---------- поиск: макеты 1028:5022 (пустой) и 1028:4775 (с запросом) ---------- */
  search() {
    const q = ui.q.search || '';
    const has = !!q.trim();
    const ppl = D.searchPeople(q);
    const mov = D.searchMovies(q);
    const LIMIT = 6;
    const shown = ui.searchAll ? ppl : ppl.slice(0, LIMIT);
    const movShown = ui.searchAll ? mov : mov.slice(0, LIMIT);

    return `
      <div class="sh">
        <div class="sh__icon">${ic('search')}</div>
        <label class="sf${q ? '' : ' is-empty'}">
          <input class="sf__input" type="text" data-q="search" value="${esc(q)}"
                 placeholder="Search" autocomplete="off" spellcheck="false">
          <span class="sf__caret"></span>
          ${q ? `<button class="sf__clear" data-act="clearQ" data-arg="search" aria-label="Clear">${ic('clear')}</button>` : ''}
        </label>
        <div class="sh__rule"></div>
        ${has ? `<div class="sh__filter"><button class="filter-chip" data-act="toast"
          data-arg="Filters are not in the mockup yet">filter</button></div>` : ''}
      </div>
      <div class="scroll scroll--cards scroll--cast">
        ${has ? `
          <div class="shead">
            <span class="shead__title">Specialists (${ppl.length})</span>
            ${ppl.length > LIMIT ? `<button class="shead__more" data-act="searchAll">${ui.searchAll ? 'show less' : 'show all'}</button>` : ''}
          </div>
          ${ppl.length ? `<div class="card-group">${shown.map(searchRow).join('')}</div>`
            : '<div class="no-results">No specialists found</div>'}
          <div class="shead" style="margin-top:6px"><span class="shead__title">Movies (${mov.length})</span></div>
          ${mov.length ? `<div class="card-group">${movShown.map(searchMovieRow).join('')}</div>`
            : '<div class="no-results">No movies found</div>'}` : ''}
      </div>
      ${bottomBar('search')}`;
  },

  /* ---------- сохранёнки: список подборок ---------- */
  saved() {
    const list = S.state.collections;
    /* корневая вкладка — назад некуда, кнопки нет (как в списке кастов) */
    return `
      <div class="scroll pad folders-scroll">
        ${list.length ? list.map(c => {
          const srcs = [
            ...c.people.map(id => D.byId.person[id]).filter(Boolean).map(p => p.photo ? `assets/${p.photo}` : ''),
            ...c.movies.map(id => D.byId.movie[id]).filter(Boolean).map(m => m.poster ? `assets/${m.poster}` : ''),
          ];
          const meta = [c.people.length && `${c.people.length} ${c.people.length === 1 ? 'PERSON' : 'PEOPLE'}`, c.movies.length && `${c.movies.length} ${c.movies.length === 1 ? 'MOVIE' : 'MOVIES'}`]
            .filter(Boolean).join(' · ') || 'EMPTY';
          return `<div class="prj" data-act="go" data-arg="col/${c.id}">
            <div class="prj__grid">${tiles(srcs)}</div>
            <div class="prj__body">
              <div class="prj__name">${esc(c.name)}</div>
              <div class="prj__meta">${meta}</div>
            </div>
            <button class="prj__more" data-act="overlay" data-arg="collection-menu:${c.id}" data-stop="1">${ic('more')}</button>
          </div>`;
        }).join('') : `<div class="empty-hero">
            <div class="empty-hero__icon">${ic('saves')}</div>
            <p class="empty-hero__title">NO COLLECTIONS YET</p>
            <p class="empty-hero__text">Save people and movies — they go into a collection.</p>
          </div>`}
      </div>
      ${bottomBar('saved', addBtn('ADD COLLECTION', 'go', 'collection-new', true))}`;
  },

  /* ---------- новая подборка ---------- */
  'collection-new'() {
    const pending = ui.pendingSave;
    return pills('back') + `
      <div class="scroll pad" style="padding-top:60px">
        <p class="label">NAME YOUR COLLECTION</p>
        <div class="search-field" style="margin-top:14px">
          <input class="search-field__input search-field__input--sm" type="text"
                 id="col-name" value="${esc(ui.newColName || '')}" placeholder="COLLECTION NAME">
        </div>
        ${pending ? `<p class="caption" style="margin-top:14px">
          Once created, it will include ${pending.kind === 'people'
            ? esc(D.byId.person[pending.id].name) : esc(D.byId.movie[pending.id].title.toUpperCase())}.</p>` : ''}
      </div>
      ${bottomBar('saved', addBtn('CREATE COLLECTION', 'createCollection'))}`;
  },

  /* ---------- подборка: люди и фильмы ---------- */
  col(id, tab) {
    const c = S.collection(id);
    if (!c) return SCREENS.saved();
    const isMovies = tab === 'movies';
    const ppl = c.people.map(x => D.byId.person[x]).filter(Boolean);
    const mov = c.movies.map(x => D.byId.movie[x]).filter(Boolean);
    /* «⋯» у строки: в меню — добавить в каст (только люди) и убрать из подборки */
    const unsave = (kind, x) => `<button class="row__more" data-act="rowMenu" data-arg="${c.id}:${kind}:${x}" data-stop="1" aria-label="More">${ic('more')}</button>`;
    return pills('saved', pillBtn('more', 'overlay', `collection-menu:${c.id}`)) + `
      <div class="pstick">
        <div class="phead">
          <div class="phead__goal">COLLECTION</div>
          <h2 class="phead__title">${esc(c.name)}</h2>
          <div class="phead__pad"></div>
        </div>
        <div class="tabs">
          <button class="${isMovies ? '' : 'is-active'}" data-act="go" data-arg="col/${c.id}">PEOPLE (${ppl.length})</button>
          <button class="${isMovies ? 'is-active' : ''}" data-act="go" data-arg="col/${c.id}/movies">MOVIES (${mov.length})</button>
        </div>
      </div>
      <div class="scroll scroll--cards scroll--cast">
        ${(isMovies ? mov : ppl).length
          ? `<div class="card-group">${isMovies
              ? mov.map(m => movieRow(m, unsave('movies', m.id))).join('')
              : ppl.map(p => personRow(p, false, unsave('people', p.id))).join('')}</div>`
          : `<div class="empty-note"><p class="caption">No ${isMovies ? 'movies' : 'people'} in this collection yet.</p></div>`}
      </div>
      ${bottomBar('saved')}`;
  },

  /* ---------- профиль ---------- */
  profile() {
    /* корневая вкладка — назад некуда, кнопки нет */
    return `
      <div class="scroll" style="padding-top:16px">
        <div class="prof">
          <img class="prof__ava" src="assets/u-me.jpg" alt="">
          <h2 class="title">${esc(S.state.user.name)}</h2>
          <p class="prof__mail">${esc(S.state.user.email)}</p>
          <button class="btn btn--sf prof__edit" data-act="toast" data-arg="Profile editing is not in the mockup yet">Edit Profile</button>
        </div>
        <div class="pad">
          <div class="sec-head">PROTOTYPE</div>
          <button class="link-row" data-act="resetDemo">${ic('import')}RESET DEMO DATA</button>
          <p class="caption" style="margin-top:10px">
            Restores the demo casts and saved items to their original state.</p>
        </div>
      </div>
      ${bottomBar('profile')}`;
  },

  /* ---------- карточка человека ---------- */
  person(id) {
    const p = D.byId.person[id];
    if (!p) return SCREENS.folders();
    const credits = D.creditsOf(id);
    return pills('back',
        `<button class="pill-btn" data-act="toggleSaved" data-arg="people:${id}">${ic('save')}</button>`
        + pillBtn('more', 'overlay', `person-menu:${id}`)) + `
      <div class="scroll person-scroll">
        <div class="person-top">${photo(p, 'person-hero')}<div class="person-scrim"></div></div>
        <div class="pad">
        <h2 class="title" style="margin-top:14px">${esc(p.name)}</h2>
        <p class="caption" style="margin-top:6px">[${p.dept}]</p>
        ${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}
        <div class="sec-head" style="margin-top:18px">DISCOGRAPHY (${credits.length})</div>
        <div class="disco">
          ${credits.map(c => `<figure data-act="go" data-arg="movie/${c.movie.id}">
            ${c.movie.poster ? `<img src="assets/${c.movie.poster}" alt="">` : '<div class="ph"></div>'}
            <figcaption>${esc(c.movie.title.toUpperCase())}</figcaption>
            <div class="year">${c.movie.year}</div>
          </figure>`).join('')}
        </div>
        </div>
      </div>
      ${bottomBar(null, addBtn('ADD TO FOLDER', 'pick', id))}`;
  },

  /* ---------- карточка фильма ---------- */
  movie(id, tab) {
    const m = D.byId.movie[id];
    if (!m) return SCREENS.folders();
    const isCast = tab === 'cast';
    const list = isCast ? m.cast : m.crew;
    const grouped = {};
    list.forEach(([pid, role]) => {
      const d = D.byId.person[pid].dept;
      (grouped[d] = grouped[d] || []).push([pid, role]);
    });
    return pills('back',
        `<button class="pill-btn" data-act="toggleSaved" data-arg="movies:${id}">${ic('save')}</button>`) + `
      <div class="mhead mhead--top">
        <h2 class="mhead__title">${esc(m.title)}</h2>
        <p class="mhead__sub">${m.year} &middot; ${m.genres.join(' &middot; ')}</p>
      </div>
      <div class="seg seg--inline">
        <button class="${isCast ? '' : 'is-active'}" data-act="go" data-arg="movie/${id}/crew">CREW</button>
        <button class="${isCast ? 'is-active' : ''}" data-act="go" data-arg="movie/${id}/cast">CAST</button>
      </div>
      <div class="scroll pad">
        ${Object.entries(grouped).map(([dept, items]) => `
          <div class="dept-row"><span class="dept-row__hash">#</span>${dept}</div>
          <div class="card-group">${items.map(([pid, role]) => personRow(D.byId.person[pid], role)).join('')}</div>`).join('')}
      </div>`;
  },

  /* ---------- заметки ---------- */
  notes(pid) {
    const p = D.byId.person[pid];
    const list = S.notesOf(pid);
    return pills(`person/${pid}`) + `
      <div class="scroll" style="padding-top:54px">
        <div class="mhead"><h2 class="mhead__title">${esc(titleCase(p.name))}</h2>
          <p class="mhead__sub">NOTES</p></div>
        ${list.length ? `<div class="card-group" style="margin:0 var(--gutter)">` + list.map(n => `
          <div class="note-item" data-act="go" data-arg="note/${pid}/${n.id}">
            <div class="bar"></div>
            <div class="body"><div class="text">${esc(n.text)}</div><div class="time">${n.time}</div></div>
            <button data-act="deleteNote" data-arg="${pid}:${n.id}" data-stop="1">${ic('trash', 'ic ic--sm ic--muted')}</button>
          </div>`).join('') + '</div>'
        : '<p class="caption" style="padding:20px var(--gutter)">No notes yet.</p>'}
      </div>
      ${bottomBar(null, addBtn('ADD NOTE', 'go', `note/${pid}/new`))}`;
  },

  note(pid, nid) {
    const p = D.byId.person[pid];
    const ex = nid !== 'new' ? S.notesOf(pid).find(n => n.id === nid) : null;
    return `<div class="topbar topbar--edit">
        <button class="px nav-act" data-act="go" data-arg="notes/${pid}">CANCEL</button>
        <span class="topbar__title topbar__title--sm">${esc(titleCase(p.name))}</span>
        <button class="px nav-act" data-act="saveNote" data-arg="${pid}:${nid}">SAVE</button>
      </div>
      <div class="note-editor">
        <div class="bar"></div>
        <textarea id="note-text" placeholder="Write your note...">${esc(ex ? ex.text : '')}</textarea>
      </div>`;
  },
};

/* ---------- списки внутри проекта ---------- */

/* номер позиции барабаном: колонка на каждую цифру, лента 0–9 внутри */
const DIGITS = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span>'
             + '<span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>';

function rollHTML(n) {
  return `<span class="roll" data-value="${n}">${String(n).split('').map(d =>
    `<span class="roll__col"><span class="roll__track" style="transform:translateY(${-d * 10}%)">${DIGITS}</span></span>`
  ).join('')}</span>`;
}

/* меняем только трансформацию — цифра докручивается, а не перерисовывается */
function setRoll(box, n) {
  if (!box || box.dataset.value === String(n)) return;
  const digits = String(n).split('');
  const cols = [...box.querySelectorAll('.roll__col')];
  if (cols.length !== digits.length) {
    box.outerHTML = rollHTML(n);
    return;
  }
  digits.forEach((d, i) => {
    cols[i].firstElementChild.style.transform = `translateY(${-d * 10}%)`;
  });
  box.dataset.value = n;
}

/* группы по ролям: каст по порядку ролей, «без роли», в конце режиссёры и операторы */
function roleGroups(items, f) {
  const map = new Map();
  items.forEach(c => {
    const r = c.role || '';
    if (!map.has(r)) map.set(r, []);
    map.get(r).push(c);
  });
  return [...map.entries()].sort((a, b) => S.roleOrder(a[0], f) - S.roleOrder(b[0], f));
}

const STATUS_LABEL = Object.fromEntries(S.STATUSES.map(s => [s.id, s.label]));
const filterKey = (f, role) => f.id + '|' + role;

/* заголовок роли: слева название, справа фильтр по статусу */
function roleHead(f, role, items) {
  const on = ui.filter[filterKey(f, role)] || '';
  return `<div class="dept-row${S.isCrewRole(role) ? ' dept-row--crew' : ''}" data-group="${esc(role)}">
    ${role ? `<button class="dept-row__name" data-act="overlay" data-arg="roleMenu:${f.id}:${encodeURIComponent(role)}">${esc(role)}</button>`
           : '<span class="dept-row__name">NO ROLE</span>'}
    <button class="role-filter${on ? ' is-on' : ''}" data-act="overlay"
            data-arg="statusFilter:${f.id}:${encodeURIComponent(role)}">
      ${on ? STATUS_LABEL[on] : 'ALL'} (${on ? items.filter(c => c.status === on).length + '/' : ''}${items.length})
    </button>
  </div>`;
}

/* позиция — настоящее место в роли, даже когда часть строк скрыта фильтром */
function groupHTML(f, role, items, team) {
  const cl = S.roleClosure(f, role);
  if (cl && items.some(c => c.personId === cl.personId)) return closedGroupHTML(f, role, items, team, cl);
  const on = ui.filter[filterKey(f, role)] || '';
  const rows = items.map((c, i) => [c, i + 1]).filter(([c]) => !on || c.status === on);
  return roleHead(f, role, items) + (rows.length
    ? `<div class="card-group${on ? ' is-filtered' : ''}">${rows.map(([c, pos]) => candRow(f, c, pos, team, !!on)).join('')}</div>`
    : `<div class="group-empty caption">No candidates with status ${STATUS_LABEL[on]}</div>`);
}

/* закрытая роль: сверху утверждённый с галочкой, остальные свёрнуты в строку «ещё N».
   Их можно раскрыть, но перетаскивать нельзя — порядок в закрытой роли уже не важен */
function closedGroupHTML(f, role, items, team, cl) {
  const roleEnc = encodeURIComponent(role);
  const open = !!ui.expanded[filterKey(f, role)];
  const cast = items.find(c => c.personId === cl.personId);
  const rest = items.map((c, i) => [c, i + 1]).filter(([c]) => c !== cast);
  const head = `<div class="dept-row is-closed${S.isCrewRole(role) ? ' dept-row--crew' : ''}" data-group="${esc(role)}">
    <button class="dept-row__name" data-act="overlay" data-arg="roleMenu:${f.id}:${roleEnc}">${esc(role)}</button>
    ${rest.length ? `<button class="role-filter role-more${open ? ' is-open' : ''}" data-act="toggleClosed" data-arg="${f.id}:${roleEnc}">${rest.length} MORE</button>` : ''}
  </div>`;
  const rows = [candRow(f, cast, 0, team, true, true),
    ...(open ? rest.map(([c, pos]) => candRow(f, c, pos, team, true, false, true)) : [])].join('');
  return head + `<div class="card-group is-closed">${rows}</div>`;
}

function myList(f) {
  const groups = roleGroups(S.myPicks(f).filter(c => !c.parked), f);
  if (!groups.length) return '<div class="empty-note"><p class="caption">Nobody yet. Add a specialist.</p></div>';
  return groups.map(([role, items]) => groupHTML(f, role, items, false)).join('');
}

function teamList(f) {
  const groups = roleGroups(S.teamPicks(f), f);
  if (!groups.length) return '<div class="empty-note"><p class="caption">The team has not added anyone yet.</p></div>';
  return groups.map(([role, items]) => groupHTML(f, role, items, true)).join('');
}

/* статус без цвета: «доступен» — норма, его не подписываем, тап по пустому месту
   всё равно открывает шит; подписаны только отклонения */
/* тир в строке: по умолчанию текстом T1/T2/T3 (как говорит команда: «T1 + T2»),
   с ?tier=bars — шкалой из трёх палочек для сравнения. Не поставлен — ничего */
const TIER_BARS = /[?&]tier=bars\b/.test(location.search);
function tierMark(t) {
  if (!t) return '';
  if (!TIER_BARS) return `<span class="tier">T${t}</span>`;
  /* T1 — лучший, поэтому у него все три палочки */
  return `<span class="tier tier--bars" aria-label="Tier ${t}">${[1, 2, 3].map(i =>
    `<i class="${i <= 4 - t ? 'is-on' : ''}"></i>`).join('')}</span>`;
}

/* нижняя строка карточки: тир и статус вместе, тап открывает шит кандидата */
function statusChip(f, c, isCast) {
  if (isCast) return `<button class="cand__status is-cast" data-act="overlay"
      data-arg="status:${f.id}:${c.personId}" data-stop="1">${tierMark(c.tier)}<span>CAST</span></button>`;
  const st = c.status || '';
  /* AVAILABLE не пишем (решение без «светофора»), поэтому без тира строка была бы пустой
     и нажать было бы не на что — тогда подсказываем, что можно поставить */
  let label = st === 'available' ? '' : st ? STATUS_LABEL[st] : '';
  let hint = false;
  if (!c.tier && !label) { label = st ? 'SET TIER' : 'SET TIER & STATUS'; hint = true; }
  return `<button class="cand__status${st && !hint ? ' is-' + st : ''}${hint ? ' is-hint' : ''}" data-act="overlay"
      data-arg="status:${f.id}:${c.personId}" data-stop="1">
      ${tierMark(c.tier)}<span>${label}</span></button>`;
}

function candRow(f, c, pos, team, filtered, isCast = false, isOut = false) {
  const p = D.byId.person[c.personId];
  const votes = team ? S.teamScore(f, c.personId).votes : [];
  const comments = S.commentsOf(c);
  const mine = (c.comments || {}).me || '';
  /* в team picks порядок считает формула — руками его не переставить,
     поэтому ручки перетаскивания там нет; в отфильтрованной роли — тоже,
     иначе непонятно, между кем встаёт строка */
  const canDrag = !team && !f.closed && !filtered;
  return `<div class="cand${team ? ' cand--team' : ''}${c.parked ? ' is-parked' : ''}${isCast ? ' is-cast' : ''}${isOut ? ' is-out' : ''}"${team ? ` style="--voters:${votes.length}"` : ''}
               data-cand="${c.personId}" data-act="overlay" data-arg="status:${f.id}:${c.personId}">
    <div class="cand__rank">
      ${isCast ? `<span class="cand__pos cand__pos--cast" aria-label="Cast">${ic('check-box')}</span>`
               : `<span class="cand__pos">#${rollHTML(pos)}</span>`}
      ${canDrag ? `<button class="cand__drag" data-act="noop" data-stop="1" aria-label="Reorder">${ic('drag', 'ic ic--sm ic--muted')}</button>` : ''}
    </div>
    ${photo(p, 'cand__photo')}
    <div class="cand__body">
      <div class="cand__name">${esc(p.name)}</div>
      ${!team && mine ? `<p class="cand__comment">${esc(mine)}</p>` : ''}
      ${statusChip(f, c, isCast)}
    </div>
    <div class="cand__actions">
      <button class="cand__note" data-stop="1"
              data-act="overlay" data-arg="${team ? 'comments' : 'reason'}:${f.id}:${c.personId}">
        ${ic('comment', (team ? comments.length : mine) ? 'ic ic--note is-on' : 'ic ic--note ic--muted')}
        ${team && comments.length > 1 ? `<span class="cand__notecount">${comments.length}</span>` : ''}
      </button>
    </div>
    ${votes.length ? `<span class="cand__voters" data-act="overlay" data-arg="votes:${f.id}:${c.personId}" data-stop="1">
      ${votes.map(v => avatar(v.member, 'ava')).join('')}</span>` : ''}
  </div>`;
}

/* ---------- добавление специалиста ---------- */

function folderAdd(f) {
  const q = ui.q['f-add'] || '';
  const found = D.searchPeople(q);
  /* сохранёнки разбиты по коллекциям: сверху переключатель ALL / конкретный список */
  const cols = S.state.collections.filter(c => c.people.length);
  const col = cols.find(c => c.id === ui.addCol);
  const ids = col ? col.people : S.savedPeople();
  const savedPeople = ids.map(id => D.byId.person[id]).filter(Boolean);
  const list = q.trim() ? found : savedPeople;
  const chip = (id, label, n) => `<button class="col-chip${(ui.addCol || '') === id ? ' is-on' : ''}"
      data-act="setAddCol" data-arg="${id}">${esc(label)} (${n})</button>`;
  /* поле как в обычном поиске: крупный пиксельный шрифт, блочный курсор, синяя линия.
     Кнопка назад стоит там, где в поиске бинокль */
  return pills(`f/${f.id}`) + `
    <div class="sh sh--add">
      <label class="sf${q ? '' : ' is-empty'}">
        <input class="sf__input" type="text" data-q="f-add" value="${esc(q)}"
               placeholder="Find specialist" autocomplete="off" spellcheck="false">
        <span class="sf__caret"></span>
        ${q ? `<button class="sf__clear" data-act="clearQ" data-arg="f-add" aria-label="Clear">${ic('clear')}</button>` : ''}
      </label>
      <div class="sh__rule"></div>
    </div>
    ${!q.trim() ? `<div class="col-chips">
        ${chip('', 'ALL SAVED', S.savedPeople().length)}
        ${cols.map(c => chip(c.id, c.name.toUpperCase(), c.people.length)).join('')}
      </div>` : ''}
    <div class="scroll scroll--cards scroll--cast">
      ${list.length ? `<div class="card-group">${list.map(p => {
        const added = S.hasCandidate(f.id, p.id);
        return personRow(p, false, added
          ? '<span class="added">ADDED</span>'
          : `<button data-act="overlay" data-arg="addAs:${f.id}:${p.id}" data-stop="1">${ic('plus-bracket')}</button>`);
      }).join('')}</div>` : `<div class="no-results">${q.trim() ? 'No specialists found' : 'No saved people yet'}</div>`}
    </div>
    ${bottomBar(null)}`;
}

/* ---------- строки ---------- */

/* строка результата поиска: без номера, фото 72×80, справа пилюля «+» */
function searchRow(p) {
  return `<div class="srow" data-act="go" data-arg="person/${p.id}">
    ${photo(p, 'srow__photo')}
    <div class="srow__body">
      <div class="srow__name">${esc(p.name)}</div>
      <div class="srow__tag">[${p.dept}]</div>
    </div>
    <button class="add-bracket" data-act="pick" data-arg="${p.id}" data-stop="1" aria-label="Add to folder">${ic('plus-bracket')}</button>
  </div>`;
}

/* фильм в поиске: «+» кладёт его в подборку, в проекты фильмы не добавляются */
function searchMovieRow(m) {
  return `<div class="srow" data-act="go" data-arg="movie/${m.id}">
    ${m.poster ? `<img class="srow__photo" src="assets/${m.poster}" alt="">` : '<div class="srow__photo"></div>'}
    <div class="srow__body">
      <div class="srow__name">${esc(m.title.toUpperCase())}</div>
      <div class="srow__tag">[${m.genres[0]}] · ${m.year}</div>
    </div>
    <button class="add-bracket" data-act="toggleSaved"
            data-arg="movies:${m.id}" data-stop="1" aria-label="Save">${ic('plus-bracket')}</button>
  </div>`;
}

/* sub: подпись под именем; по умолчанию — самый известный фильм и год, false — без подписи */
function personRow(p, sub, actions) {
  const saved = S.isSaved('people', p.id);
  return `<div class="row" data-act="go" data-arg="person/${p.id}">
    ${photo(p, 'row__photo')}
    <div class="row__body">
      <div class="row__name">${esc(p.name)}</div>
      ${sub === false ? '' : `<div class="row__sub">${esc(sub || `${p.known.toUpperCase()}, ${p.year}`)}</div>`}
      <div class="row__tag">[${p.dept}]</div>
    </div>
    <div class="row__actions">${actions !== undefined ? actions
      : `<button data-act="toggleSaved" data-arg="people:${p.id}" data-stop="1">${ic('save', saved ? 'ic' : 'ic ic--muted')}</button>`}</div>
  </div>`;
}

function movieRow(m, actions) {
  const saved = S.isSaved('movies', m.id);
  return `<div class="row" data-act="go" data-arg="movie/${m.id}">
    ${m.poster ? `<img class="row__photo" src="assets/${m.poster}" alt="">` : '<div class="row__photo"></div>'}
    <div class="row__body">
      <div class="row__name">${esc(m.title.toUpperCase())}</div>
      <div class="row__sub">${m.year}</div>
      <div class="row__tag">[${m.genres[0]}]</div>
    </div>
    <div class="row__actions">${actions !== undefined ? actions
      : `<button data-act="toggleSaved" data-arg="movies:${m.id}" data-stop="1">${ic('save', saved ? 'ic' : 'ic ic--muted')}</button>`}</div>
  </div>`;
}

/* ============================ ОВЕРЛЕИ ============================ */

/* картинки грузятся с той же меткой, что скрипты и стили: заменил фото — браузер возьмёт новое */
function bust(html) {
  const v = window.FRESH || 1;
  return html.replace(/(src="assets\/[^"?]+)"/g, `$1?v=${v}"`);
}

/* «SET BY ALEX · 28 Nov, 19:02» — кто и когда поменял тир или статус */
function byLineHTML(f, id, at, what) {
  const m = f.members.find(m => m.id === id);
  const when = at ? new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return m ? `<div class="status-by">${avatar(m, 'ava')}<span>${what} BY ${esc(m.name)}${when ? ' · ' + when : ''}</span></div>` : '';
}

/* под тирами: кто поставил тир или кто его снял. Снятие тоже видно команде */
function tierByLine(f, c) {
  if (c.tier) return byLineHTML(f, c.tierBy, c.tierAt, 'SET');
  return c.tierBy ? byLineHTML(f, c.tierBy, c.tierAt, 'REMOVED') : '';
}

const closeBtn = () => `<button class="sheet__close" data-act="closeOverlay" aria-label="Close">${ic('close')}</button>`;

let overlayLeave;
function renderOverlay() {
  const box = $('#overlays');
  if (!ui.overlay) {
    /* закрытие: окно уезжает вниз, затемнение гаснет, меню исчезает (is-leave),
       и только потом окно убирается из DOM. Пока уезжает — нажатия проходят сквозь него */
    delete box.dataset.open;
    const ov = box.querySelector('.overlay');
    if (!ov) return;
    if (ov.classList.contains('is-leave')) return;          // уже закрывается
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { box.innerHTML = ''; return; }
    ov.classList.remove('is-enter', 'is-swap');
    ov.classList.add('is-leave');
    overlayLeave = setTimeout(() => { if (!ui.overlay) box.innerHTML = ''; }, 220);
    return;
  }
  clearTimeout(overlayLeave);
  const [kind, ...args] = ui.overlayArg;
  /* анимация только при открытии: is-enter — ничего не было открыто (затемнение проявляется,
     шит выезжает снизу, меню выпадает), is-swap — одно окно сменило другое (затемнение уже есть,
     выезжает только новый шит). Перерисовка того же окна (выбор пункта) не анимируется.
     Если окно открыли, пока прошлое ещё уезжало, — это тоже смена: затемнение не мигает */
  const key = ui.overlayArg.join(':');
  const leaving = box.querySelector('.overlay.is-leave');
  /* перерисовка того же высокого окна не должна сбрасывать его прокрутку */
  const keepScroll = !leaving && box.dataset.open === key ? box.querySelector('.sheet-scroller')?.scrollTop : null;
  const anim = leaving ? ' is-swap' : !box.dataset.open ? ' is-enter' : box.dataset.open !== key ? ' is-swap' : '';
  box.dataset.open = key;
  /* у каждого шита справа сверху — крестик в прямоугольнике, как кнопки шапки каста */
  const html = (OVERLAYS[kind] ? OVERLAYS[kind](...args) : '')
    .replace('<div class="sheet__grabber"></div>', '<div class="sheet__grabber"></div>' + closeBtn());
  box.innerHTML = bust(`<div class="overlay is-open${anim}">
    <div class="overlay__scrim" data-act="closeOverlay"></div>
    ${html}
  </div>`);
  fitTallSheet(box, keepScroll);
  box.querySelectorAll('.sheet-text').forEach(growText);
  /* меню «⋯», открытое из строки списка (каст, подборка, человек в подборке), выпадает под своей кнопкой;
     если внизу не хватает места — над ней. Меню из шапки экрана остаются на своём месте */
  const menu = box.querySelector('.menu');
  if (menu && ui.menuAt) {
    menu.style.top = ui.menuAt.top + 'px';
    menu.style.right = ui.menuAt.right + 'px';
    const hb = box.querySelector('.overlay').getBoundingClientRect();
    if (menu.getBoundingClientRect().bottom > hb.bottom - 100) menu.style.top = (ui.menuAt.above - menu.offsetHeight) + 'px';
  }
}

/* где кнопка «⋯» строки: меню встаёт под ней, правым краем по её правому краю.
   Для кнопок шапки (.pills) и кнопок внутри окон — null, у тех меню на своём месте */
function menuAnchor(el) {
  if (!el || !el.isConnected || el.closest('.pills') || el.closest('#overlays')) return null;
  const host = $('#overlays').offsetParent || document.body;
  const hb = host.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { top: Math.round(r.bottom - hb.top + 4), right: Math.round(hb.right - r.right), above: Math.round(r.top - hb.top - 4) };
}

/* высокое окно: сколько его видно сразу. Видна верхняя часть до списка ролей и начало списка —
   чтобы было понятно, что дальше есть ещё. Остальное — потянуть вверх */
function fitTallSheet(box, keepScroll) {
  const sc = box.querySelector('.sheet-scroller');
  if (!sc) return;
  const sheet = sc.querySelector('.sheet');
  const list = sheet.querySelector('.role-list');
  /* закреплённая внизу кнопка перекрывает низ окна — видимую часть увеличиваем на её высоту */
  const bar = sheet.querySelector('.cast-bar');
  const want = list ? list.offsetTop + 130 + (bar ? bar.offsetHeight : 0) : sheet.offsetHeight;
  const peek = Math.min(want, sc.clientHeight);
  sc.querySelector('.sheet-spacer').style.height = (sc.clientHeight - peek) + 'px';
  sc.style.setProperty('--peek', peek + 'px');
  sc.scrollTop = keepScroll != null ? keepScroll : 0;
  /* прокрутка колесом или пальцем остановилась между начальным положением и раскрытым —
     окно доезжает до ближайшего, как шторка в iOS. Дальше раскрытого прокручивается свободно */
  let t;
  sc.addEventListener('scroll', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (sheetDrag) return;
      const full = sc.querySelector('.sheet-spacer').offsetHeight;
      const at = sc.scrollTop;
      if (at > 1 && at < full - 1) sc.scrollTo({ top: at > full / 2 ? full : 0, behavior: 'smooth' });
    }, 140);
  }, { passive: true });
}

/* шапку высокого окна можно тянуть мышью или пальцем: вверх — окно раскрывается до верха,
   вниз из начального положения — окно уезжает и закрывается (если протянуть больше 90px).
   Отпустили между положениями — окно доезжает до ближайшего */
let sheetDrag = null;
document.addEventListener('pointerdown', e => {
  const top = e.target.closest('.sheet-top');
  if (!top || e.target.closest('.sheet__close')) return;
  const sc = top.closest('.sheet-scroller');
  sheetDrag = { y: e.clientY, st: sc.scrollTop, sc, sheet: top.closest('.sheet'), moved: false, pull: 0 };
});
document.addEventListener('pointermove', e => {
  const d = sheetDrag;
  if (!d) return;
  const dy = e.clientY - d.y;
  if (!d.moved && Math.abs(dy) < 5) return;
  if (!d.moved) { d.moved = true; d.sheet.style.transition = 'none'; }
  /* за шапку окно тянется только до раскрытого положения — прокрутка списка дальше идёт пальцем по списку */
  const full = Math.max(d.sc.querySelector('.sheet-spacer').offsetHeight, d.st);
  const to = Math.min(full, d.st - dy);
  d.sc.scrollTop = Math.max(0, to);
  d.pull = Math.max(0, -to);
  d.sheet.style.transform = d.pull ? `translateY(${d.pull}px)` : '';
});
function endSheetDrag() {
  const d = sheetDrag;
  sheetDrag = null;
  if (!d || !d.moved) return;
  suppressClick = true;
  setTimeout(() => (suppressClick = false), 60);
  if (d.pull > 90) { closeOverlay(); return; }
  d.sheet.style.transition = 'transform .2s ease-out';
  d.sheet.style.transform = '';
  const full = d.sc.querySelector('.sheet-spacer').offsetHeight;
  const at = d.sc.scrollTop;
  if (at > 0 && at < full) d.sc.scrollTo({ top: at > full / 2 ? full : 0, behavior: 'smooth' });
}
document.addEventListener('pointerup', endSheetDrag);
document.addEventListener('pointercancel', endSheetDrag);

/* выбор одного из списка: [■] — выбрано, [ ] — нет; скобки видны всегда */
const pick = on => ic(on ? 'check-bracket' : 'bracket');

/* шит выбора роли: поле новой роли сверху, роли этого каста (с числом людей),
   остальные — типовые и съёмочная группа, внизу NO ROLE. Роли других проектов не подтягиваем */
function rolePicker(f, personId, o) {
  return `<div class="sheet" style="padding-bottom:20px">
    <div class="sheet__grabber"></div>
    <div class="sheet__label">${o.label}</div>
    <div class="sheet__sub">${esc(o.sub)}</div>
    <div style="max-height:360px;overflow:auto">${roleListHTML(f, personId, o)}</div>
  </div>`;
}

/* поле новой роли, роли этого каста (с числом людей), остальные роли и NO ROLE.
   Используется в отдельном шите выбора роли и внутри окна тира и статуса */
function roleListHTML(f, personId, o) {
  const here = [...new Set(f.candidates.map(c => c.role).filter(Boolean))]
    .sort((a, b) => S.roleOrder(a, f) - S.roleOrder(b, f));
  const other = [...(f.roles || []), ...S.STANDARD_ROLES, ...S.CREW_ROLES]
    .filter((r, i, a) => !here.includes(r) && a.indexOf(r) === i);
  const count = r => f.candidates.filter(c => c.role === r).length;
  const on = r => o.current !== undefined && o.current === r;
  /* все роли — выбор из списка: [■] у текущей, [ ] у остальных. Плюс только у NEW ROLE */
  const row = r => `<button class="role-row role-row--pick role-row--radio${on(r) ? ' is-on' : ''}"
      data-act="${o.act}" data-arg="${f.id}:${personId}:${encodeURIComponent(r)}">
      ${pick(on(r))}<span class="px">${esc(r || 'NO ROLE')}${here.includes(r) ? ` (${count(r)})` : ''}</span></button>`;
  /* роли этого каста первыми без подписи, потом OTHER ROLES и NO ROLE, последней — [+] NEW ROLE.
     Поле новой роли появляется по нажатию на NEW ROLE; если у каста ролей ещё нет — открыто сразу */
  return `${here.map(row).join('')}
    ${other.length ? `<div class="sheet__sub">${here.length ? 'OTHER ROLES' : 'ROLES'}</div>${other.map(row).join('')}` : ''}
    ${row('')}
    <button class="role-row role-row--plus role-row--new" data-act="toggleNewRole">${ic('plus-bracket')}<span class="px">NEW ROLE</span></button>
    <div class="role-new"${here.length ? ' hidden' : ''}>
      <input id="role-new" type="text" class="role-new__input" placeholder="NEW ROLE OR CHARACTER" autocomplete="off">
      <button class="btn btn--primary role-new__btn" data-act="${o.newAct}" data-arg="${f.id}:${personId}">ADD</button>
    </div>`;
}

/* шит кандидата → CASTING: закрыть роль на нём или, если уже закрыта на нём, открыть снова.
   Только кнопкой: согласие актёра приложение не видит, поэтому его отмечает человек */
function castingBlock(f, c) {
  const role = c.role || '';
  if (!role) return '';
  const cl = S.roleClosure(f, role);
  if (!cl || cl.personId !== c.personId) return '';
  /* 3.12: роль закрыта на нём — сразу под шапкой (роль — под именем): кто и когда закрыл,
     затем REOPEN <РОЛЬ>; ниже, за линией, REMOVE FROM CAST */
  return `<div class="cast-closed">${byLineHTML(f, cl.by, cl.at, 'CLOSED')}${reopenBtn(f, role)}</div>`;
}
/* [ > ] REOPEN <РОЛЬ> — с названием роли, в окне утверждённого и в меню роли */
const reopenBtn = (f, role) => `<button class="role-row role-row--plus cast-reopen" data-act="reopenRole" data-arg="${f.id}:${encodeURIComponent(role)}">
      ${ic('chevron-bracket')}<span class="px">REOPEN ${esc(role)}</span></button>`;

/* CLOSE <РОЛЬ> — закреплена внизу окна (29.11): видна при любой прокрутке, без галочки и без подписи CASTING */
function castBar(f, c) {
  const role = c.role || '';
  if (!role) return '';
  const cl = S.roleClosure(f, role);
  if (cl && cl.personId === c.personId) return '';
  const holder = cl && D.byId.person[cl.personId];
  return `<div class="cast-bar">
    <button class="btn btn--primary cast-btn" data-act="closeRole" data-arg="${f.id}:${c.personId}">CLOSE ${esc(role)}</button>
    <p class="caption cast-hint">${holder
      ? `Closed on ${esc(titleCase(holder.name))} now — this replaces them`
      : 'Actor said yes — other candidates collapse'}</p>
  </div>`;
}

/* «CAST: BRANDO · CLOSED BY RUDDY · 26 Nov» и REOPEN ROLE — в шите кандидата и в меню роли */
function closedLine(f, role) {
  const cl = S.roleClosure(f, role);
  if (!cl) return '';
  const p = D.byId.person[cl.personId];
  /* 3.12: кто утверждён — фото и имя, как в шапке окна кандидата, вместо строки «✓ CAST: …» */
  return `<div class="cast-who">${p ? photo(p, 'cand-sheet__photo') : ''}<span class="cand-sheet__name">${esc(p ? p.name : cl.personId)}</span></div>
    ${byLineHTML(f, cl.by, cl.at, 'CLOSED')}
    ${reopenBtn(f, role)}`;
}

/* новая папка (29.11): поля как у новой роли — серый фон, моно 16, чёрный текст, кнопка справа в одну линию */
function folderNewHTML() {
  const tags = ui.newTags || (ui.newTags = []);
  return `<div class="sheet" style="padding-bottom:20px">
    <div class="sheet__grabber"></div>
    <div class="sheet__label">NEW FOLDER</div>
    <div class="sheet__sub">NAME</div>
    <div class="role-new">
      <input id="folder-name" type="text" class="role-new__input" value="${esc(ui.newName || '')}" placeholder="FOLDER NAME" autocomplete="off">
    </div>
    <div class="sheet__sub">TAGS</div>
    <div class="role-new">
      <input id="folder-tag" type="text" class="role-new__input" placeholder="ADD TAG" autocomplete="off">
      <button class="btn btn--primary role-new__btn" data-act="addTag">ADD</button>
    </div>
    ${tags.length ? `<div class="chips chips--wrap folder-tags">
      ${tags.map((t, i) => `<span class="chip chip--outline" data-act="dropTag" data-arg="${i}">${esc(t)} &times;</span>`).join('')}
    </div>` : ''}
    <div class="sheet__footer sheet__footer--bare">
      <button class="btn btn--primary" data-act="createFolder">CREATE FOLDER</button>
    </div>
  </div>`;
}

/* варианты уведомлений по касту */
const NOTIFY = [
  { id: 'all',      label: 'ALL ACTIVITY',        toast: 'Notifications: all activity' },
  { id: 'comments', label: 'COMMENTS & MENTIONS', toast: 'Notifications: comments & mentions' },
  { id: 'off',      label: 'OFF',                 toast: 'Notifications off' },
];

const OVERLAYS = {
  'folder-new'() { return folderNewHTML(); },

  'folder-menu'(id) {
    const shared = S.isShared(S.folder(id));
    return `<div class="menu" style="right:14px;top:calc(var(--statusbar-h) + 56px)">
      <button data-act="overlay" data-arg="share:${id}">${ic('send', 'ic ic--sm')}SHARE</button>
      <button data-act="emailCast" data-arg="${id}">${ic('mail', 'ic ic--sm')}SEND BY EMAIL</button>
      <button data-act="pdfCast" data-arg="${id}">${ic('download', 'ic ic--sm')}DOWNLOAD PDF</button>
      <button data-act="overlay" data-arg="notify:${id}">${ic('bell', 'ic ic--sm')}NOTIFICATIONS</button>
      <button class="is-danger" data-act="deleteFolder" data-arg="${id}">${ic('trash', 'ic ic--sm ic--danger')}DELETE</button>
    </div>`;
  },

  'person-menu'(id) {
    return `<div class="menu" style="right:14px;top:calc(var(--statusbar-h) + 56px)">
      <button data-act="pick" data-arg="${id}">${ic('plus-bracket', 'ic ic--sm')}ADD TO FOLDER</button>
      <button data-act="go" data-arg="notes/${id}">${ic('note', 'ic ic--sm')}NOTES</button>
    </div>`;
  },

  /* выбор каста: для одного человека или для всех людей подборки (personId = 'col', второй аргумент — подборка) */
  'select-folder'(personId, colId) {
    const col = personId === 'col' ? S.collection(colId) : null;
    return `<div class="sheet">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">${col ? 'ADD ALL TO CAST' : 'SELECT FOLDER'}</div>
      ${col ? `<div class="sheet__sub">${esc(col.name.toUpperCase())} · ${col.people.length} ${col.people.length === 1 ? 'PERSON' : 'PEOPLE'}</div>` : ''}
      ${S.state.folders.map(f => `
        <button class="role-row role-row--radio${ui.sheetPicked.includes(f.id) ? ' is-on' : ''}" data-act="pickFolder" data-arg="${f.id}">
          ${pick(ui.sheetPicked.includes(f.id))}<span class="px">${esc(f.name.toUpperCase())}</span>
        </button>`).join('')}
      <button class="role-row role-row--plus" data-act="newFolder">
        ${ic('plus-bracket')}<span class="px">NEW FOLDER</span>
      </button>
      <div class="sheet__footer">
        <button class="btn btn--primary${ui.sheetPicked.length ? '' : ' btn--disabled'}"
                data-act="confirmPick" data-arg="${col ? 'col:' + col.id : personId}">ADD</button>
      </div>
    </div>`;
  },

  /* «+» при добавлении в каст: сразу выбираем, на какую роль */
  addAs(folderId, personId) {
    const f = S.folder(folderId);
    const p = D.byId.person[personId];
    return rolePicker(f, personId, {
      label: 'ADD AS', sub: `${p.name} → ${f.name.toUpperCase()}`,
      act: 'addAs', newAct: 'addAsNew',
    });
  },

  /* смена роли — тот же шит, что и при добавлении; текущая роль отмечена галочкой */
  role(folderId, personId) {
    const f = S.folder(folderId);
    const c = c0(f, personId);
    const p = D.byId.person[personId];
    return rolePicker(f, personId, {
      label: 'CHANGE ROLE', sub: `${p.name} · ${c.role || 'NO ROLE'}`,
      act: 'setRole', newAct: 'addRole', current: c.role || '',
    });
  },

  /* тап по названию роли: переименовать или удалить вместе со всеми */
  roleMenu(folderId, roleEnc) {
    const role = decodeURIComponent(roleEnc);
    const n = S.folder(folderId).candidates.filter(c => c.role === role).length;
    const sure = ui.confirmDelRole === folderId + '|' + role;
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">ROLE</div>
      <div class="role-new">
        <input id="role-rename" type="text" class="role-new__input" value="${esc(role)}" autocomplete="off">
        <button class="btn btn--primary role-new__btn" data-act="renameRole" data-arg="${folderId}:${roleEnc}">SAVE</button>
      </div>
      ${closedLine(S.folder(folderId), role)}
      <button class="role-row is-danger role-row--remove" data-act="deleteRole" data-arg="${folderId}:${roleEnc}">
        ${ic('x-bracket')}<span class="px">${sure
          ? `TAP AGAIN TO DELETE ${n} ${n === 1 ? 'PERSON' : 'PEOPLE'}`
          : `DELETE ROLE AND ${n} ${n === 1 ? 'PERSON' : 'PEOPLE'}`}</span></button>
    </div>`;
  },

  /* шит кандидата: тир и статус в одном месте, у каждого — кто и когда поменял */
  status(folderId, personId) {
    const f = S.folder(folderId);
    const c = c0(f, personId);
    const p = D.byId.person[personId];
    const byLine = (id, at, what) => byLineHTML(f, id, at, what);
    /* 3.12: роль закрыта на нём — тир, статус и выбор роли не нужны: решение принято.
       Роль — подписью под именем; поменять что-то можно, только открыв роль снова (REOPEN <РОЛЬ>) */
    const cl = S.roleClosure(f, c.role || '');
    const locked = !!cl && cl.personId === personId;
    return `<div class="sheet-scroller">
      <div class="sheet-spacer" data-act="closeOverlay"></div>
      <div class="sheet sheet--tall cand-sheet${locked ? ' sheet--fit' : ''}">
      <div class="sheet-top">
        <div class="sheet__grabber"></div>
        <div class="cand-sheet__head" data-act="go" data-arg="person/${personId}">
          ${photo(p, 'cand-sheet__photo')}
          <div class="cand-sheet__who">
            <span class="cand-sheet__name">${esc(p.name)}</span>
            ${locked ? `<span class="cand-sheet__role">${esc(c.role)}</span>` : ''}
          </div>
        </div>
      </div>
      ${locked ? '' : `
      <div class="sheet__sub">TIER</div>
      <div class="tier-seg">
        ${[1, 2, 3].map(t => `<button class="tier-seg__btn tier-seg__btn--${t}${c.tier === t ? ' is-on' : ''}"
            data-act="setTier" data-arg="${folderId}:${personId}:${t}" aria-label="Tier ${t}">
            <span class="tier-seg__top"></span>
            <span class="tier-seg__body"><span class="tier-seg__num">T${t}</span></span></button>`).join('')}
      </div>
      <div class="tier-by">${tierByLine(f, c)}</div>
      <div class="sheet__sub">STATUS</div>
      ${S.STATUSES.map(st => `
        <button class="role-row role-row--radio${c.status === st.id ? ' is-on' : ''}"
                data-act="setStatus" data-arg="${folderId}:${personId}:${st.id}">
          ${pick(c.status === st.id)}<span class="px">${st.label}</span></button>`).join('')}
      ${c.status ? byLine(c.statusBy, c.statusAt, 'CHANGED') : c.statusBy ? byLine(c.statusBy, c.statusAt, 'REMOVED') : ''}
      <div class="sheet__sub">ROLE</div>
      <div class="role-list">${roleListHTML(f, personId, {
        act: 'setRole', newAct: 'addRole', current: c.role || '',
      })}</div>`}
      ${castingBlock(f, c)}
      <button class="role-row is-danger role-row--remove cand-remove" data-act="removeCand" data-arg="${folderId}:${personId}">
        ${ic('x-bracket')}<span class="px">REMOVE FROM CAST</span></button>
      ${castBar(f, c)}
      </div>
    </div>`;
  },

  /* уведомления по касту: что присылать мне. В прототипе хранится у каста, в продукте — своя у каждого участника */
  notify(folderId) {
    const f = S.folder(folderId);
    const cur = f.notify || 'all';
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">NOTIFICATIONS</div>
      <div class="sheet__sub">${esc(f.name.toUpperCase())} · WHAT TO SEND YOU</div>
      ${NOTIFY.map(o => `<button class="role-row role-row--radio${cur === o.id ? ' is-on' : ''}"
          data-act="setNotify" data-arg="${folderId}:${o.id}">${pick(cur === o.id)}<span class="px">${o.label}</span></button>`).join('')}
    </div>`;
  },

  statusFilter(folderId, roleEnc) {
    const f = S.folder(folderId);
    const role = decodeURIComponent(roleEnc);
    const items = f.candidates.filter(c => (c.role || '') === role && !c.parked);
    const on = ui.filter[filterKey(f, role)] || '';
    const opt = (id, label, n) => `
      <button class="role-row role-row--radio${on === id ? ' is-on' : ''}"
              data-act="setFilter" data-arg="${folderId}:${roleEnc}:${id}">
        ${pick(on === id)}<span class="px">${label} (${n})</span></button>`;
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">${esc(role || 'NO ROLE')} · STATUS</div>
      ${opt('', 'ALL', items.length)}
      ${S.STATUSES.map(st => opt(st.id, st.label, items.filter(c => c.status === st.id).length)).join('')}
    </div>`;
  },

  reason(folderId, personId) {
    const c = c0(S.folder(folderId), personId);
    const p = D.byId.person[personId];
    /* общий нижний шит: подпись, подзаголовок, поле, SAVE; отмена — крестиком */
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">COMMENT</div>
      <div class="sheet__sub">${esc(p.name)} · WHY THIS RANK · VISIBLE TO ALL PARTICIPANTS</div>
      <div class="role-new role-new--text">
        <textarea id="reason-text" class="role-new__input sheet-text" rows="1" placeholder="ADD COMMENT">${esc((c.comments || {}).me || '')}</textarea>
        <button class="btn btn--primary role-new__btn" data-act="saveReason" data-arg="${folderId}:${personId}">SAVE</button>
      </div>
    </div>`;
  },

  goal(folderId) {
    const f = S.folder(folderId);
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">GOAL</div>
      <div class="sheet__sub">${esc(f.name.toUpperCase())} · WHAT WE ARE LOOKING FOR · VISIBLE TO ALL PARTICIPANTS</div>
      <div class="role-new role-new--text">
        <textarea id="goal-text" class="role-new__input sheet-text" rows="1" maxlength="1000" placeholder="SET UP YOUR PLAN">${esc(f.goal)}</textarea>
        <button class="btn btn--primary role-new__btn" data-act="saveGoal" data-arg="${folderId}">SAVE</button>
      </div>
    </div>`;
  },

  members(folderId) {
    const f = S.folder(folderId);
    return `<div class="sheet">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">PARTICIPANTS (${f.members.length})</div>
      ${f.members.map(m => `<div class="sheet-row">
        <span style="display:flex;align-items:center;gap:12px">
          ${avatar(m, 'ava ava--sm')}<span class="px">${esc(m.name)}</span>
          ${m.me ? '<span class="caption">you</span>' : ''}
        </span>
        <span class="caption">weight ${m.weight}</span>
      </div>`).join('')}
      <div class="sheet__footer">
        <button class="btn btn--primary btn--disabled" data-act="toast"
                data-arg="Invites are not in the prototype">INVITE</button>
      </div>
    </div>`;
  },

  'collections-pick'(kind, id) {
    const saved = S.isSaved(kind, id);
    const any = ui.sheetCols.length > 0;
    const title = kind === 'people' ? D.byId.person[id].name : D.byId.movie[id].title.toUpperCase();
    return `<div class="sheet">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">SAVE TO COLLECTION</div>
      <div class="sheet__sub">${esc(title)}</div>
      ${S.state.collections.map(c => `
        <button class="role-row role-row--radio${ui.sheetCols.includes(c.id) ? ' is-on' : ''}" data-act="pickCol" data-arg="${c.id}">
          ${pick(ui.sheetCols.includes(c.id))}<span class="px">${esc(c.name.toUpperCase())} (${c.people.length + c.movies.length})</span>
        </button>`).join('')}
      <button class="role-row role-row--plus" data-act="newColFromSheet" data-arg="${kind}:${id}">
        ${ic('plus-bracket')}<span class="px">NEW COLLECTION</span>
      </button>
      <div class="sheet__footer">
        <button class="btn btn--primary${any || saved ? '' : ' btn--disabled'}"
                data-act="confirmCols" data-arg="${kind}:${id}">${any || !saved ? 'SAVE' : 'REMOVE FROM SAVED'}</button>
      </div>
    </div>`;
  },

  /* меню строки подборки: выпадает под «⋯» этой строки (или над ней, если внизу экрана нет места) */
  'col-item-menu'(cid, kind, id) {
    const at = ui.menuAt || { top: 120, right: 14 };
    return `<div class="menu menu--anchored" style="right:${at.right}px;top:${at.top}px">
      ${kind === 'people' ? `<button data-act="pick" data-arg="${id}">${ic('plus-bracket', 'ic ic--sm')}ADD TO CAST</button>` : ''}
      <button class="is-danger" data-act="uncollect" data-arg="${cid}:${kind}:${id}">${ic('trash', 'ic ic--sm ic--danger')}REMOVE</button>
    </div>`;
  },

  'collection-menu'(id) {
    const n = S.collection(id).people.length;
    return `<div class="menu" style="right:14px;top:calc(var(--statusbar-h) + 56px)">
      ${n ? `<button data-act="addAllToCast" data-arg="${id}">${ic('plus-bracket', 'ic ic--sm')}ADD ALL TO CAST</button>` : ''}
      <button class="is-danger" data-act="deleteCollection" data-arg="${id}">${ic('trash', 'ic ic--sm ic--danger')}DELETE</button>
    </div>`;
  },

  comments(folderId, personId) {
    const f = S.folder(folderId);
    const p = D.byId.person[personId];
    const list = S.commentsOf(c0(f, personId));
    const byId = Object.fromEntries(f.members.map(m => [m.id, m]));
    return `<div class="sheet">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">${esc(p.name)} · COMMENTS</div>
      ${list.length ? list.map(({ id, text }) => `<div class="cmt">
        <div class="cmt__who">${avatar(byId[id] || { name: '?' }, 'ava')}
          <span class="px">${esc((byId[id] || {}).name || id)}</span></div>
        <p class="cmt__text">${esc(text)}</p>
      </div>`).join('') : '<p class="caption" style="padding:16px 0">No comments yet.</p>'}
      <div class="sheet__footer">
        <button class="btn btn--primary" data-act="overlay" data-arg="reason:${folderId}:${personId}">
          ${(c0(f, personId).comments || {}).me ? 'EDIT MINE' : 'ADD MINE'}</button>
      </div>
    </div>`;
  },

  votes(folderId, personId) {
    const f = S.folder(folderId);
    const p = D.byId.person[personId];
    const { votes } = S.teamScore(f, personId);
    const missing = S.voters(f).filter(m => !votes.some(v => v.member.id === m.id));
    return `<div class="sheet">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">${esc(p.name)}</div>
      ${votes.sort((a, b) => a.pos - b.pos).map(v => `<div class="sheet-row">
        <span style="display:flex;align-items:center;gap:12px">
          ${avatar(v.member, 'ava ava--sm')}<span class="px">${esc(v.member.name)}</span></span>
        <span class="px">#${v.pos}</span>
      </div>`).join('')}
      ${missing.map(m => `<div class="sheet-row" style="opacity:.5">
        <span style="display:flex;align-items:center;gap:12px">
          ${avatar(m, 'ava ava--sm')}<span class="px">${esc(m.name)}</span></span>
        <span class="caption">not voted</span>
      </div>`).join('')}
    </div>`;
  },

  /* шаринг: почта + права, ниже свёрнутый список тех, у кого есть доступ.
     Доступа «по ссылке для всех» нет — права выдаются каждому при приглашении. */
  share(folderId) {
    const f = S.folder(folderId);
    const label = id => (S.ACCESS.find(a => a.id === id) || {}).label || '';
    const n = f.members.length;
    const member = m => `<div class="share__row">
        ${avatar(m, 'ava ava--md')}
        <div class="share__who">
          <span class="share__name">${esc(m.name)}${m.me ? ' <span class="share__you">(YOU)</span>' : ''}</span>
          ${m.invited ? '<span class="share__meta">INVITED</span>' : ''}
        </div>
        ${m.access === 'owner'
          ? '<span class="share__role share__role--fixed">OWNER</span>'
          : `<button class="share__role" data-act="overlay" data-arg="access:${f.id}:${m.id}">${label(m.access || 'edit')}</button>`}
      </div>`;
    const empty = !ui.inviteDraft.trim();
    return `<div class="sheet share">
      <div class="share__head">
        <span class="share__title">SHARE</span>
        ${closeBtn()}
      </div>
      <div class="share__line">
        <div class="share__invite">
          <input id="invite-emails" class="share__input" type="text" inputmode="email" autocomplete="off"
                 placeholder="EMAIL" value="${esc(ui.inviteDraft)}">
          <button class="share__access" data-act="toggleInviteAccess">CAN ${label(ui.inviteAccess)}</button>
        </div>
        <button class="btn btn--primary share__send${empty ? ' btn--disabled' : ''}" data-act="invite" data-arg="${f.id}"${empty ? ' disabled' : ''}>INVITE</button>
      </div>
      <button class="share__people${ui.shareOpen ? ' is-open' : ''}" data-act="toggleSharePeople" aria-expanded="${ui.shareOpen}">
        <span class="share__avas">${f.members.slice(0, 4).map(m => avatar(m, 'ava ava--sm')).join('')}</span>
        <span class="share__count">${n} ${n === 1 ? 'PERSON HAS' : 'PEOPLE HAVE'} ACCESS</span>
        ${ic('chevron-left', 'ic ic--sm share__chev')}
      </button>
      ${ui.shareOpen ? `<div class="share__list">${f.members.map(member).join('')}</div>` : ''}
      <button class="btn btn--primary share__link" data-act="copyLink" data-arg="${f.id}">${ic('copy', 'ic ic--sm')}COPY LINK</button>
    </div>`;
  },

  /* выбор роли для участника или для ссылки */
  access(folderId, who) {
    const f = S.folder(folderId);
    const isLink = who === 'link';
    const m = isLink ? null : f.members.find(m => m.id === who);
    const cur = isLink ? f.link : (m.access || 'edit');
    const opts = isLink ? [{ id: 'view', label: 'VIEW' }, { id: 'none', label: 'NO ACCESS' }] : S.ACCESS;
    return `<div class="sheet" style="padding-bottom:20px">
      <div class="sheet__grabber"></div>
      <div class="sheet__label">${isLink ? 'ANYONE WITH LINK' : esc(m.name)}</div>
      ${opts.map(o => `<button class="role-row role-row--radio${cur === o.id ? ' is-on' : ''}"
          data-act="setAccess" data-arg="${folderId}:${who}:${o.id}">${pick(cur === o.id)}<span class="px">${o.label}</span></button>`).join('')}
      ${isLink ? '' : `<button class="role-row is-danger role-row--remove" data-act="setAccess" data-arg="${folderId}:${who}:remove">
          ${ic('x-bracket')}<span class="px">REMOVE FROM PROJECT</span></button>`}
    </div>`;
  },
};

/* ============================ ДЕЙСТВИЯ ============================ */

const ACTIONS = {
  noop: () => {},   // ручка перетаскивания: по тапу не должна открывать карточку
  go: a => { closeOverlay(); a === 'back' ? history.back() : go(a); },
  toast: a => showToast(a),
  closeOverlay,
  overlay: a => { ui.menuAt = menuAnchor(ui.actEl); ui.overlayArg = a.split(':'); ui.overlay = true; renderOverlay(); },
  clearQ: a => { ui.q[a] = ''; ui.searchAll = false; render(); $(`[data-q="${a}"]`)?.focus(); },
  searchAll: () => { ui.searchAll = !ui.searchAll; render(); },

  newFolder: () => {
    ui.overlayArg = ['folder-new']; ui.overlay = true; renderOverlay();
    $('#folder-name')?.focus();
  },
  addTag: () => {
    ui.newName = $('#folder-name').value;
    const v = $('#folder-tag').value.trim().toUpperCase();
    if (v && !ui.newTags.includes(v)) ui.newTags.push(v);
    renderOverlay();
    $('#folder-tag')?.focus();
  },
  dropTag: a => { ui.newName = $('#folder-name').value; ui.newTags.splice(+a, 1); renderOverlay(); },
  createFolder: () => {
    const name = $('#folder-name').value.trim();
    if (!name) { showToast('Enter a cast name', 'error'); return; }
    const f = S.createFolder(name, ui.newTags);
    ui.newName = ''; ui.newTags = [];
    closeOverlay();
    go('f/' + f.id);
  },
  /* письмо открывается в почтовом приложении телефона: тема — название каста, в теле — роли и кандидаты */
  emailCast: a => {
    const f = S.folder(a); closeOverlay();
    const lines = castLines(f);
    const link = document.createElement('a');
    link.href = `mailto:?subject=${encodeURIComponent(f.name + ' — cast')}&body=${encodeURIComponent(lines.join('\n'))}`;
    link.click();
  },
  pdfCast: a => {
    const f = S.folder(a); closeOverlay();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(castPdf(castLines(f)));
    link.download = f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-cast.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showToast('PDF downloaded');
  },
  deleteFolder: a => { closeOverlay(); S.deleteFolder(a); showToast('Cast deleted'); go('folders'); },

  setAddCol: a => { ui.addCol = a; render(); },
  addAs: a => {
    const [fid, pid, roleEnc] = a.split(':');
    const role = decodeURIComponent(roleEnc);
    if (role && !S.isCrewRole(role)) S.addRole(fid, role);   /* типовая роль становится ролью каста */
    S.addCandidate(fid, pid, 'me', role);
    closeOverlay(); render();
    showToast(`${D.byId.person[pid].name} → ${role || 'NO ROLE'}`);
  },
  addAsNew: a => {
    const v = $('#role-new').value;
    if (!v.trim()) { showToast('Enter a role', 'error'); return; }
    const fid = a.split(':')[0];
    const r = S.isCrewRole(v.trim().toUpperCase()) ? v.trim().toUpperCase() : S.addRole(fid, v);
    ACTIONS.addAs(a + ':' + encodeURIComponent(r));
  },
  renameRole: a => {
    const [fid, roleEnc] = a.split(':');
    const from = decodeURIComponent(roleEnc);
    const to = S.renameRole(fid, from, $('#role-rename').value);
    const k = fid + '|' + from;
    if (ui.filter[k] !== undefined) { ui.filter[fid + '|' + to] = ui.filter[k]; delete ui.filter[k]; }
    closeOverlay(); render();
  },
  deleteRole: a => {
    const [fid, roleEnc] = a.split(':');
    const role = decodeURIComponent(roleEnc);
    const key = fid + '|' + role;
    if (ui.confirmDelRole !== key) { ui.confirmDelRole = key; renderOverlay(); return; }
    ui.confirmDelRole = '';
    const n = S.deleteRole(fid, role);
    closeOverlay(); render();
    showToast(`Role ${role} deleted, removed: ${n}`);
  },
  addToFolder: a => {
    const [fid, pid] = a.split(':');
    S.addCandidate(fid, pid);
    showToast(`${D.byId.person[pid].name} → ${S.folder(fid).name}`);
  },
  pick: a => {
    if (!S.state.folders.length) { showToast('Create a cast first', 'error'); ACTIONS.newFolder(); return; }
    ui.sheetPicked = [];
    ui.overlayArg = ['select-folder', a]; ui.overlay = true; renderOverlay();
  },
  pickFolder: a => {
    const i = ui.sheetPicked.indexOf(a);
    if (i === -1) ui.sheetPicked.push(a); else ui.sheetPicked.splice(i, 1);
    renderOverlay();
  },
  confirmPick: a => {
    if (!ui.sheetPicked.length) return;
    const names = ui.sheetPicked.map(fid => S.folder(fid).name).join(', ');
    /* все люди подборки: кто уже в касте — пропускаем, роль ставится по отделу, как при обычном добавлении */
    if (a.startsWith('col:')) {
      const people = S.collection(a.slice(4)).people;
      let added = 0;
      ui.sheetPicked.forEach(fid => people.forEach(pid => { if (S.addCandidate(fid, pid) !== false) added++; }));
      const skipped = people.length * ui.sheetPicked.length - added;
      closeOverlay();
      showToast(`Added to ${names}: ${added}${skipped ? `, already there: ${skipped}` : ''}`);
      return;
    }
    ui.sheetPicked.forEach(fid => S.addCandidate(fid, a));
    closeOverlay();
    showToast(`Added to ${names}`);
  },
  /* «⋯» подборки → ADD ALL TO CAST: тот же выбор каста, что для одного человека */
  addAllToCast: a => {
    if (!S.state.folders.length) { closeOverlay(); showToast('Create a cast first', 'error'); ACTIONS.newFolder(); return; }
    ui.sheetPicked = [];
    ui.overlayArg = ['select-folder', 'col', a]; ui.overlay = true; renderOverlay();
  },

  setRole: a => {
    const [fid, pid, role] = a.split(':');
    const r = decodeURIComponent(role);
    if (r && !S.isCrewRole(r)) S.addRole(fid, r);
    S.setCandidate(fid, pid, { role: r });
    closeOverlay();
  },
  /* тир: повторный тап снимает; шит не закрываем — следом обычно ставят статус */
  setTier: a => {
    const [fid, pid, t] = a.split(':');
    const c = c0(S.folder(fid), pid);
    const next = c.tier === +t ? '' : +t;
    S.setTier(fid, pid, next);
    const fresh = c0(S.folder(fid), pid);
    /* шит не перерисовываем: меняем только классы ступенек и строку «SET BY».
       Тогда заливка идёт CSS-переходом — и у новой ступеньки, и у той, что гаснет,
       а окно не прыгает по высоте и фото не мигает */
    document.querySelectorAll('.tier-seg__btn').forEach((b, i) => b.classList.toggle('is-on', next === i + 1));
    const by = document.querySelector('.tier-by');
    if (by) by.innerHTML = tierByLine(S.folder(fid), fresh);
  },
  /* [+] NEW ROLE: показать или спрятать поле новой роли. Окно не перерисовываем — прокрутка остаётся на месте */
  toggleNewRole: () => {
    const box = document.querySelector('#overlays .role-new');
    if (!box) return;
    box.hidden = !box.hidden;
    if (!box.hidden) box.querySelector('input').focus();
  },
  /* убрать из каста: тир, статус, роль и комментарии пропадут, поэтому — со второго нажатия.
     Первое нажатие меняет подпись прямо в окне, окно не перерисовывается */
  removeCand: a => {
    const btn = document.querySelector('#overlays .cand-remove');
    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.querySelector('.px').textContent = 'TAP AGAIN TO REMOVE';
      return;
    }
    const [fid, pid] = a.split(':');
    const name = D.byId.person[pid].name;
    S.removeCandidate(fid, pid);
    closeOverlay();
    render();
    showToast(`${titleCase(name)} removed from cast`);
  },
  setNotify: a => {
    const [fid, id] = a.split(':');
    S.updateFolder(fid, { notify: id });
    closeOverlay();
    showToast(NOTIFY.find(o => o.id === id).toast);
  },
  setStatus: a => {
    const [fid, pid, st] = a.split(':');
    const c = c0(S.folder(fid), pid);
    S.setStatus(fid, pid, c.status === st ? '' : st);
    closeOverlay();
  },
  closeRole: a => {
    const [fid, pid] = a.split(':');
    const c = c0(S.folder(fid), pid);
    S.closeRole(fid, c.role, pid);
    delete ui.expanded[fid + '|' + c.role];
    closeOverlay();
    render();
    showToast(`${c.role} closed: ${titleCase(D.byId.person[pid].name)}`);
  },
  reopenRole: a => {
    const [fid, roleEnc] = a.split(':');
    const role = decodeURIComponent(roleEnc);
    S.reopenRole(fid, role);
    delete ui.expanded[fid + '|' + role];
    closeOverlay();
    render();
    showToast(`${role} reopened`);
  },
  toggleClosed: a => {
    const [fid, roleEnc] = a.split(':');
    const k = fid + '|' + decodeURIComponent(roleEnc);
    ui.expanded[k] = !ui.expanded[k];
    render();
  },
  setFilter: a => {
    const [fid, roleEnc, st] = a.split(':');
    ui.filter[fid + '|' + decodeURIComponent(roleEnc)] = st;
    closeOverlay();
    render();
  },
  addRole: a => {
    const v = $('#role-new').value;
    if (!v.trim()) return;
    ACTIONS.setRole(a + ':' + encodeURIComponent(S.addRole(a.split(':')[0], v)));
  },
  saveReason: a => {
    const [fid, pid] = a.split(':');
    S.setComment(fid, pid, 'me', $('#reason-text').value.trim());
    closeOverlay();
  },
  saveGoal: a => { S.updateFolder(a, { goal: $('#goal-text').value.trim() }); closeOverlay(); },

  togglePicking: a => {
    const f = S.folder(a);
    S.updateFolder(a, { closed: !f.closed });
    showToast(f.closed ? 'Reopened' : 'Closed — read only');
  },

  /* шеринга по-настоящему нет: добавляем участников с голосами,
     чтобы можно было посмотреть, как появляется Team picks */
  toggleSharePeople: () => {
    ui.inviteDraft = $('#invite-emails').value;
    ui.shareOpen = !ui.shareOpen;
    renderOverlay();
  },
  toggleInviteAccess: () => {
    ui.inviteDraft = $('#invite-emails').value;
    ui.inviteAccess = ui.inviteAccess === 'edit' ? 'view' : 'edit';
    renderOverlay();
  },
  invite: a => {
    const emails = $('#invite-emails').value.split(/[,\s;]+/).filter(Boolean);
    const bad = emails.filter(e => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    if (!emails.length) { showToast('Enter an email', 'error'); return; }
    if (bad.length) { ui.inviteDraft = $('#invite-emails').value; showToast(`Not an email: ${bad[0]}`, 'error'); return; }
    const added = S.invite(a, emails, ui.inviteAccess);
    ui.inviteDraft = '';
    renderOverlay();
    showToast(added.length ? `Invited: ${added.length}` : 'They are already in the cast');
  },
  setAccess: a => {
    const [fid, who, v] = a.split(':');
    if (who === 'link') S.setLink(fid, v);
    else if (v === 'remove') S.removeMember(fid, who);
    else S.setAccess(fid, who, v);
    ACTIONS.overlay('share:' + fid);
  },
  copyLink: a => {
    const url = location.origin + location.pathname + '#f/' + a;
    try { navigator.clipboard.writeText(url); } catch (e) { /* нет доступа к буферу */ }
    showToast('Link copied — people with access can open it');
  },

  /* закладка не сохраняет сразу, а спрашивает, в какую подборку */
  toggleSaved: a => {
    const [kind, id] = a.split(':');
    if (!S.state.collections.length) {
      ui.pendingSave = { kind, id };
      showToast('Create a collection first', 'error');
      go('collection-new');
      return;
    }
    ui.sheetCols = S.collectionsOf(kind, id);
    ui.overlayArg = ['collections-pick', kind, id]; ui.overlay = true; renderOverlay();
  },
  pickCol: a => {
    const i = ui.sheetCols.indexOf(a);
    if (i === -1) ui.sheetCols.push(a); else ui.sheetCols.splice(i, 1);
    renderOverlay();
  },
  confirmCols: a => {
    const [kind, id] = a.split(':');
    const was = S.isSaved(kind, id);
    if (!ui.sheetCols.length && !was) { showToast('Choose a collection', 'error'); return; }
    S.setCollections(kind, id, ui.sheetCols);
    closeOverlay();
    showToast(ui.sheetCols.length ? 'Saved' : 'Removed from saved');
  },
  newColFromSheet: a => {
    const [kind, id] = a.split(':');
    ui.pendingSave = { kind, id };
    closeOverlay();
    go('collection-new');
  },
  createCollection: () => {
    const name = $('#col-name').value.trim();
    if (!name) { showToast('Enter a collection name', 'error'); return; }
    const c = S.createCollection(name);
    ui.newColName = '';
    if (ui.pendingSave) {
      const { kind, id } = ui.pendingSave;
      ui.pendingSave = null;
      S.setCollections(kind, id, [...S.collectionsOf(kind, id), c.id]);
      showToast(`Saved to ${c.name}`);
      history.back();
      return;
    }
    go('col/' + c.id);
  },
  /* «⋯» у строки: запоминаем, где кнопка, чтобы меню выпало прямо под ней */
  rowMenu: a => {
    ui.menuAt = menuAnchor(ui.actEl);
    ui.overlayArg = ['col-item-menu', ...a.split(':')]; ui.overlay = true; renderOverlay();
  },
  uncollect: a => {
    closeOverlay();
    const [cid, kind, id] = a.split(':');
    S.removeFromCollection(cid, kind, id);
    showToast('Removed from collection');
  },
  deleteCollection: a => { closeOverlay(); S.deleteCollection(a); showToast('Collection deleted'); go('saved'); },

  saveNote: a => {
    const [pid, nid] = a.split(':');
    const text = $('#note-text').value.trim();
    if (!text) { showToast('Note is empty', 'error'); return; }
    S.saveNote(pid, nid, text);
    go('notes/' + pid);
  },
  deleteNote: a => { const [pid, nid] = a.split(':'); S.deleteNote(pid, nid); },

  resetDemo: () => { S.reset(); go('folders'); showToast('Demo data restored'); },
};

/* ============================ СЛУЖЕБНОЕ ============================ */

function c0(f, personId) { return f.candidates.find(c => c.personId === personId); }

/* каст текстом: для письма и PDF. Роли в том же порядке, что на экране, внутри — по рангу */
function castLines(f) {
  const st = id => (S.STATUSES.find(x => x.id === id) || {}).label || '';
  const lines = [f.name.toUpperCase()];
  if (f.goal) lines.push('GOAL: ' + f.goal);
  roleGroups(f.candidates.filter(c => !c.parked), f).forEach(([role, items]) => {
    const cl = S.roleClosure(f, role);
    const cast = cl && D.byId.person[cl.personId];
    lines.push('', `${role || 'NO ROLE'} (${items.length})${cast ? ' — CLOSED: ' + cast.name : ''}`);
    items.forEach((c, i) => {
      const p = D.byId.person[c.personId];
      const meta = [c.tier ? 'T' + c.tier : '', st(c.status)].filter(Boolean).join(' · ');
      lines.push(`#${i + 1} ${p ? p.name : c.personId}${meta ? ' — ' + meta : ''}`);
    });
  });
  return lines;
}

/* минимальный PDF без библиотек: A4, моноширинный Courier (стандартный шрифт PDF, встраивать не нужно).
   Только латиница — всё остальное заменяется на «?» */
function castPdf(lines) {
  const safe = t => t.replace(/—/g, '-').replace(/·/g, '|').replace(/[^\x20-\x7E]/g, '?').replace(/[\\()]/g, '\\$&');
  const perPage = 52, pages = [];
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
  const kids = [];
  pages.forEach((pl, pi) => {
    const body = pl.map((l, i) => `${i === 0 && pi === 0 ? '/F1 16 Tf ' : i === 1 && pi === 0 ? '/F1 10 Tf ' : ''}(${safe(l)}) Tj T*`).join('\n');
    const stream = `BT /F1 10 Tf 14 TL 50 792 Td\n${body}\nET`;
    objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${objs.length} 0 R >>`);
    kids.push(`${objs.length} 0 R`);
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n';
  const offs = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
}

function titleCase(s) { return s.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase()); }

let toastTimer;
/* kind 'error' — красный тост: что-то не ввели или так нельзя (29.11). Остальные — зелёные */
function showToast(text, kind) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('toast--error', kind === 'error');
  t.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-open'), 2200);
}

/* список доступа в шите шаринга при каждом новом открытии свёрнут */
function closeOverlay() { ui.menuAt = null; ui.overlay = null; ui.shareOpen = false; ui.confirmDelRole = ''; renderOverlay(); }

/* ============================ РЕНДЕР ============================ */

function render() {
  const r = route();
  let html;
  if (r.name === 'f') html = SCREENS.f(r.a, r.b);
  else if (r.name === 'person') html = SCREENS.person(r.a);
  else if (r.name === 'movie') html = SCREENS.movie(r.a, r.b);
  else if (r.name === 'col') html = SCREENS.col(r.a, r.b);
  else if (r.name === 'notes') html = SCREENS.notes(r.a);
  else if (r.name === 'note') html = SCREENS.note(r.a, r.b);
  else if (SCREENS[r.name]) html = SCREENS[r.name]();
  else html = SCREENS.folders();

  const sticky = html.includes('class="pstick"');
  $('#app').innerHTML = bust(`<section class="screen is-active${sticky ? ' screen--sticky' : ''}">${html}</section>`);
  setupSticky();
  // на синей шапке статус-бар светлый
  const onBlue = !!$('#app .phead');
  $('.phone').classList.toggle('on-accent', !!$('#app .phead, #app .person-hero'));
  const tc = $('meta[name="theme-color"]');
  if (tc) tc.content = onBlue ? '#073DF5' : $('#app .person-hero') ? '#1C1C1E' : '#F4F5F7';
  fitInputs();
  armHandles();
  if (r.name === 'search' && ui.lastRoute !== location.hash && !matchMedia('(pointer: coarse)').matches) $('.sf__input')?.focus();
  ui.lastRoute = location.hash;
  $('#clock').textContent = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
}

/* ---------- поле поиска ----------
   Блочный курсор из макета — отдельный элемент, а настоящий скрыт. Чтобы он
   стоял вплотную к тексту, ширину поля подгоняем под набранное. */
function fitInput(input) {
  const sf = input.closest('.sf');
  if (!sf) return;
  if (!input.value) { input.style.width = ''; sf.classList.add('is-empty'); return; }
  sf.classList.remove('is-empty');
  const m = document.createElement('span');
  m.className = 'sf__measure';
  m.textContent = input.value;
  sf.append(m);
  input.style.width = Math.ceil(m.getBoundingClientRect().width) + 2 + 'px';
  m.remove();
}
function fitInputs() { $$('.sf__input').forEach(fitInput); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitInputs);

/* ---------- события ---------- */

document.addEventListener('click', e => {
  if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const stop = e.target.closest('[data-stop]');
  const target = stop && btn.contains(stop) && stop !== btn ? stop.closest('[data-act]') : btn;
  const fn = ACTIONS[target.dataset.act];
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  ui.actEl = target;
  fn(target.dataset.arg);
});

/* поле комментария и цели растёт по тексту: начинается в одну строку, как поле роли */
function growText(t) { t.style.height = 'auto'; t.style.height = Math.max(48, t.scrollHeight) + 'px'; }
document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('sheet-text')) growText(e.target); });

document.addEventListener('input', e => {
  /* шаринг: INVITE активна, только когда введена почта */
  if (e.target.id === 'invite-emails') {
    ui.inviteDraft = e.target.value;
    const send = $('.share__send');
    const empty = !e.target.value.trim();
    send.disabled = empty;
    send.classList.toggle('btn--disabled', empty);
    return;
  }
  const q = e.target.dataset.q;
  if (q === undefined) return;
  ui.q[q] = e.target.value;
  if (q === 'search') ui.searchAll = false;
  const pos = e.target.selectionStart;
  render();
  const again = $(`[data-q="${q}"]`);
  if (again) { again.focus(); again.setSelectionRange(pos, pos); }
});

/* ---------- перетаскивание в my picks ----------
   Не HTML5 drag-and-drop: он даёт рывки и системный «призрак».
   Здесь жест на pointer events, строка поднимается и едет за пальцем,
   соседи расступаются FLIP-анимацией. */

const LIFT = 'cubic-bezier(.2, 0, 0, 1)';
let drag = null;

/* строки живут в карточках по департаментам, поэтому собираем их по всему полотну */
/* Перестановка карточки. Обычный insertBefore для DOM — это «удалить и вставить заново»,
   а касание пальцем привязано к исходному элементу. moveBefore (Chrome 133+) переносит узел,
   не отрывая его от жеста; в остальных браузерах — запасной insertBefore. */
function moveNode(parent, node, ref) {
  if (typeof parent.moveBefore === 'function') {
    try { parent.moveBefore(node, ref); return; } catch (e) { /* другой корень или иное ограничение */ }
  }
  parent.insertBefore(node, ref);
}

function rowsOf(list) { return [...list.querySelectorAll('.cand')]; }

/* снимаем положения всех строк до перестановки */
function snapshot(rows) {
  const m = new Map();
  rows.forEach(r => m.set(r, r.getBoundingClientRect().top));
  return m;
}

/* после перестановки сдвигаем строки обратно и отпускаем — они доезжают сами */
function flip(rows, before, skip) {
  rows.forEach(r => {
    if (r === skip) return;
    const was = before.get(r);
    if (was === undefined) return;
    const now = r.getBoundingClientRect().top;
    const dy = was - now;
    if (!dy) return;
    r.style.transition = 'none';
    r.style.transform = `translateY(${dy}px)`;
    requestAnimationFrame(() => {
      r.style.transition = `transform .24s ${LIFT}`;
      r.style.transform = '';
    });
  });
}

/* номера #1, #2 внутри департамента — пересчитываем на месте,
   чтобы они менялись сразу, пока строка едет, и не ждать отпускания */
function renumber(list) {
  const seen = {};
  rowsOf(list).forEach(r => {
    if (r.closest('.is-filtered, .is-closed')) return;   // в отфильтрованной роли позиции не трогаем
    const d = deptAbove(r);
    seen[d] = (seen[d] || 0) + 1;
    setRoll(r.querySelector('.roll'), seen[d]);
  });
}

function deptAbove(el) {
  const card = el.closest('.card-group') || el;
  for (let n = card.previousElementSibling; n; n = n.previousElementSibling) {
    if (n.classList.contains('dept-row')) return n.dataset.group;
  }
  return null;
}

document.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.cand__drag');
  if (!handle || e.button) return;
  const el = handle.closest('.cand');
  const list = el.closest('.scroll');
  e.preventDefault();
  handle.setPointerCapture(e.pointerId);
  /* пока тянем карточку, список не должен прокручиваться — иначе браузер заберёт жест
     себе и пришлёт pointercancel; это не зависит от touch-action */
  list.style.overflowY = 'hidden';

  drag = { el, list, handle, startY: e.clientY, dy: 0, moved: false, pointerId: e.pointerId };
  el.classList.add('is-lifting');
  el.style.transition = `transform .18s ${LIFT}`;
  el.style.transform = 'scale(.96)';
});

document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  drag.dy = e.clientY - drag.startY;
  if (!drag.moved && Math.abs(drag.dy) < 3) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.el.style.transition = 'none';
  }
  drag.el.style.transform = `translateY(${drag.dy}px) scale(.96)`;

  /* ищем соседа, через середину которого мы перешли */
  const rect = drag.el.getBoundingClientRect();
  const mid = rect.top + rect.height / 2;
  const others = rowsOf(drag.list).filter(r => r !== drag.el && !r.closest('.is-filtered, .is-closed'));
  const target = others.find(r => {
    const b = r.getBoundingClientRect();
    const c = b.top + b.height / 2;
    const after = r.compareDocumentPosition(drag.el) & Node.DOCUMENT_POSITION_PRECEDING;
    return after ? mid > c : mid < c;
  });
  if (!target) return;

  const rows = rowsOf(drag.list);
  const before = snapshot(rows);
  const movingDown = target.compareDocumentPosition(drag.el) & Node.DOCUMENT_POSITION_PRECEDING;
  const topWas = drag.el.getBoundingClientRect().top;
  // вставляем внутрь карточки цели — так строка меняет департамент
  moveNode(target.parentElement, drag.el, movingDown ? target.nextElementSibling : target);
  try { drag.handle.setPointerCapture(drag.pointerId); } catch (err) { /* жест уже закончился */ }
  /* строка переехала в DOM — компенсируем, чтобы она не прыгнула из-под курсора */
  drag.el.style.transition = 'none';
  drag.el.style.transform = `translateY(${drag.dy}px) scale(.96)`;
  const topNow = drag.el.getBoundingClientRect().top;
  drag.startY += topNow - topWas;
  drag.dy = e.clientY - drag.startY;
  drag.el.style.transform = `translateY(${drag.dy}px) scale(.96)`;
  flip(rows, before, drag.el);
  renumber(drag.list);
});

function finishDrag(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const { el, list, moved } = drag;
  drag = null;
  list.style.overflowY = '';

  el.style.transition = `transform .22s ${LIFT}`;
  el.style.transform = '';
  el.classList.remove('is-lifting');

  if (!moved) return;
  suppressClick = true;
  setTimeout(() => (suppressClick = false), 60);

  // опустевшая карточка и её заголовок уходят
  $$('.card-group', list).forEach(card => {
    if (!card.querySelector('.cand')) {
      const head = card.previousElementSibling;
      if (head && head.classList.contains('dept-row')) head.remove();
      card.remove();
    }
  });

  const fid = route().a;
  S.setMyPicks(fid, rowsOf(list).filter(r => !r.closest('.is-filtered, .is-closed'))
    .map(r => ({ personId: r.dataset.cand, role: deptAbove(r) })));
  renumber(list);
}
document.addEventListener('pointerup', finishDrag);
document.addEventListener('pointercancel', finishDrag);

/* Блокирующие touch-слушатели ставим только на сами ручки: так браузер не ждёт ответа
   страницы при обычной прокрутке, а жест с ручки гарантированно не превращается в скролл. */
function armHandles() {
  $$('#app .cand__drag').forEach(h => {
    h.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    h.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  });
}

/* долгое нажатие на ручку на Android открывает контекстное меню и рвёт жест */
document.addEventListener('contextmenu', e => {
  if (e.target.closest('.cand__drag')) e.preventDefault();
});

/* ---------- сжатие шапки при прокрутке ----------
   Шапка с табами (.pstick) лежит поверх списка и размера списка не меняет.
   Список получает верхний отступ на её полную высоту, а --p считается напрямую
   из scrollTop: пока прокручено меньше D (на столько сжимается шапка),
   нижний край шапки идёт ровно вровень с верхом содержимого. */
const clamp01 = x => Math.min(1, Math.max(0, x));

function setupSticky() {
  const stick = $('#app .pstick');
  if (!stick) return;
  const head = $('.phead', stick);
  const sc = $('#app .scroll');
  head.style.setProperty('--p', 0);
  const h0 = stick.offsetHeight;
  head.style.setProperty('--p', 1);
  const D = Math.max(1, h0 - stick.offsetHeight);
  stick.dataset.d = D;
  /* заголовок роли прилипает ровно под сжатой шапкой (29.11). Липкий отступ браузер считает
     от верха содержимого — то есть после верхнего отступа списка (h0), поэтому он отрицательный */
  const line = Math.round(stick.getBoundingClientRect().bottom - sc.getBoundingClientRect().top);
  sc.style.setProperty('--stick-top', (line - h0) + 'px');
  sc.dataset.stickLine = line;
  sc.style.paddingTop = h0 + 'px';
  head.style.setProperty('--p', clamp01(sc.scrollTop / D).toFixed(3));
  pushHeads(sc);
}
window.addEventListener('resize', setupSticky);

/* следующий заголовок роли выталкивает прилипший вверх, а не накрывает его (29.11).
   Низ прилипшего не опускается ниже верха следующего: сдвигаем прилипший вверх на величину нахлёста.
   Совсем вытолкнутый уходит под шапку каста */
function pushHeads(sc) {
  if (!sc.dataset.stickLine) return;
  const heads = [...sc.children].filter(n => n.classList.contains('dept-row'));
  const line = sc.getBoundingClientRect().top + +sc.dataset.stickLine;
  heads.forEach((h, i) => {
    const next = heads[i + 1];
    const prev = next && next.previousElementSibling;
    if (!next || !prev) { h.style.transform = ''; return; }
    const nextTop = prev.getBoundingClientRect().bottom + parseFloat(getComputedStyle(next).marginTop || 0);
    const over = Math.min(h.offsetHeight, Math.max(0, line + h.offsetHeight - nextTop));
    h.style.transform = over ? `translateY(${-over}px)` : '';
  });
}

/* scroll не всплывает, поэтому слушаем на фазе перехвата */
document.addEventListener('scroll', e => {
  const sc = e.target;
  if (!sc.classList || !sc.classList.contains('scroll')) return;
  const stick = sc.parentElement.querySelector('.pstick');
  if (!stick) return;
  const D = +stick.dataset.d || 100;
  stick.querySelector('.phead').style.setProperty('--p', clamp01(sc.scrollTop / D).toFixed(3));
  pushHeads(sc);
}, true);

document.addEventListener('click', e => {
  const sf = e.target.closest('.sf');
  if (sf && !e.target.closest('.sf__clear')) sf.querySelector('input')?.focus();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeOverlay();
  /* Enter в поле новой роли — то же, что ADD */
  if (e.key === 'Enter' && e.target.id === 'role-new') e.target.nextElementSibling?.click();
  if (e.key === 'Enter' && e.target.id === 'folder-tag') ACTIONS.addTag();
  if (e.key === 'Enter' && e.target.id === 'folder-name') ACTIONS.createFolder();
});

S.onChange(render);
window.addEventListener('hashchange', () => { closeOverlay(); render(); });
render();
