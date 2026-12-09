/* FIIILM v2 — состояние приложения.
   Главное отличие от v1: папка стала проектом. Отдельного ростера нет,
   содержимое папки — это и есть личный рейтинг (my picks). Лайки стали
   сохранёнками: личный отложенный список, в нём и люди, и фильмы. */

/* режим данных прототипа (29.11): FILLED — демо-касты, EMPTY — пустое приложение с онбордингом.
   У каждого режима своё хранилище: переключение не трогает данные другого */
/* 3.12: режим виден и меняется в адресе — ?empty или ?filled (можно ?fill). Адрес главнее сохранённого,
   без него берём сохранённый и дописываем его в адрес, чтобы было видно, что править */
const MODE_RE = /^(empty|fill|filled)(=|$)/i;
const URL_MODE = (() => {
  const p = location.search.slice(1).split('&').find(x => MODE_RE.test(x));
  return p ? (/^empty/i.test(p) ? 'empty' : 'filled') : null;
})();
const MODE = (() => {
  try {
    if (URL_MODE) localStorage.setItem('fiiilm-mode', URL_MODE);
    return localStorage.getItem('fiiilm-mode') === 'empty' ? 'empty' : 'filled';
  } catch (e) { return URL_MODE || 'filled'; }
})();
const KEY = MODE === 'empty' ? 'fiiilm-empty-v1' : 'fiiilm-state-v8';
/* адрес с нужным режимом: остальные параметры (?mockup и т.п.) не трогаем */
const modeSearch = mode => '?' + [...location.search.slice(1).split('&').filter(x => x && !MODE_RE.test(x)), mode].join('&');
if (location.search !== modeSearch(MODE)) history.replaceState(null, '', location.pathname + modeSearch(MODE) + location.hash);

const ME = { id: 'me', name: 'ME', weight: 2, me: true, photo: 'u-me.jpg', access: 'owner' };

/* Доступ к проекту — как в шаринге Фигмы (гипотеза дизайнера, ноябрь 2026).
   edit — ранжирует, добавляет, меняет статусы и голосует; view — только смотрит,
   в общем рейтинге не участвует. По ссылке можно открыть только на просмотр. */
const ACCESS = [
  { id: 'edit', label: 'EDIT' },
  { id: 'view', label: 'VIEW' },
];

const EMPTY = {
  signedIn: false,
  user: { name: 'robotcigan', email: 'robotcigan@gmail.com' },
  folders: [],
  collections: [],      // подборки сохранёнок: {id, name, people[], movies[], createdAt}
  notes: {},
  seq: 0,
};

/* Группировка в касте — по ролям (вторая встреча). Режиссёры и операторы — в конце. */
const CREW_ROLES = ['DIRECTOR', 'DOP'];
const DEFAULT_ROLE = { DIRECTING: 'DIRECTOR', CAMERA: 'DOP' };

/* статусы кандидата: менять может любой участник, запоминаем кто и когда */
const STATUSES = [
  { id: 'available',   label: 'AVAILABLE' },
  { id: 'thinking',    label: 'PENDING' },   /* id прежний, чтобы не терять сохранённые статусы */
  { id: 'unavailable', label: 'UNAVAILABLE' },
];

let state = load();
migrateRoles();
demoTiers();
demoClosed();
demoEnglish();

/* Тексты в приложении — по-английски (29.11). Демо-комментарии и заметка раньше были на русском
   и уже лежат в сохранённом состоянии: один раз заменяем их на английские, остальное не трогаем */
function demoEnglish() {
  /* таблица внутри функции: её вызывают в начале модуля, до объявления констант ниже */
  const DEMO_EN = {
    "Ждём ответ агента": "Waiting for the agent to reply",
    "Если согласится — вопрос закрыт": "If he agrees, we're done",
    "Дорого, но тянет весь блок": "Expensive, but carries the whole block",
    "Сильная проба, занят до мая": "Strong audition, busy until May",
    "Не наш типаж": "Not our type",
    "Согласна на пробы в декабре": "Agreed to audition in December",
    "Звонить через агента, не напрямую": "Call through the agent, not directly",
    "Только через скринтест. Последние фильмы провалились, характер тяжёлый": "Screen test only. His last films flopped, and he is difficult",
    "Единственный, кто может сыграть Дона": "The only one who can play the Don",
    "Снял пробы у него дома — посмотрите плёнку": "Shot a test at his house — watch the footage",
    "Условия: сниженный гонорар и залог на случай срыва съёмок": "Terms: reduced fee and a bond in case he disrupts the shoot",
    "Надёжнее Брандо": "Safer than Brando",
    "Агент говорит — болен": "Agent says he is ill",
    "Мой вариант": "My pick",
    "Возьмём на Барзини": "Take him for Barzini",
    "Сам приходил ко мне, добивается роли": "Came to me himself, wants the part",
    "Слишком низкий. Нужна звезда": "Too short. We need a star",
    "Посмотрите его в «Панике в Нидл-парке»": "Watch him in \"The Panic in Needle Park\"",
    "Посмотрели. Берём, если Санни играет Каан. Он занят у MGM — договариваемся": "Watched it. We take him if Caan plays Sonny. Caan is tied up at MGM — negotiating",
    "Сколько ещё проб? Роли до сих пор не закрыты": "How many more tests? The roles still aren't cast",
    "Идеальный типаж, но английский слабый. Отказался учить акцент": "Perfect type, but weak English. Refused to work on the accent",
    "После «Истории любви» — главная звезда студии": "After \"Love Story\" — the studio's biggest star",
    "Отказался: считает, что играть должен итало-американец": "Turned it down: thinks an Italian-American should play it",
    "Отказался. Брандо уйдёт, если возьмём Рейнольдса": "Turned down. Brando walks if we cast Reynolds",
    "Очень хочет роль": "Really wants the part",
    "Пробовался на Майкла": "Auditioned for Michael",
    "Ростом ближе к Пачино, чем Каридди": "Closer to Pacino in height than Caridi",
    "Был утверждён на Санни, заменён на Каана": "Was approved for Sonny, replaced by Caan",
    "Хочу его с самого начала": "Wanted him from the start",
    "Нужна её эксцентричность": "We need her eccentricity",
    "Видел в офф-бродвейском спектакле": "Saw him in an off-Broadway play",
    "Моя сестра": "My sister",
    "Роль обещана ему до прихода Копполы": "The part was promised to him before Coppola came on",
    "Отказался: низкий гонорар и не хочет проблем с мафией": "Turned it down: low fee, and he wants no trouble with the mob",
    "Ушёл в «Банду, которая не умела стрелять»": "Left for \"The Gang That Couldn't Shoot Straight\"",
    "Первый выбор студии. Отказался": "The studio's first choice. Turned it down",
    "Предложил Питер Барт. Сначала отказался, потом согласился": "Peter Bart suggested him. Said no at first, then agreed",
  };
  if (state.demoEn) return;
  const tr = t => DEMO_EN[t] || t;
  state.folders.forEach(f => f.candidates.forEach(c => {
    Object.keys(c.comments || {}).forEach(k => { c.comments[k] = tr(c.comments[k]); });
  }));
  Object.values(state.notes || {}).forEach(list => (list || []).forEach(n => { n.text = tr(n.text); }));
  state.demoEn = true;
  save();
}

/* Демо-тиры для показа: один раз раскладываем по демо-кастам, не трогая остальное
   состояние (сброс демо-данных не нужен). «Крёстный отец» — по test-cast/godfather-1972.md,
   «Одиссея» — додумано. Часть кандидатов без тира — чтобы было видно пустое состояние. */
function demoTiers() {
  if (state.demoTiers) return;
  const T = {
    'The Godfather': {
      brando: [1, 'puzo'], borgnine: [2, 'evans'], olivier: [1, 'me'], bronson: [2, 'bluhdorn'],
      gcscott: [1, 'me'], conte: [3, 'me'], quinn: [2, 'me'], vallone: [3, 'me'], welles: [2, 'puzo'],
      pacino: [3, 'me'], delon: [1, 'evans'], oneal: [1, 'evans'], redford: [1, 'jaffe'], beatty: [1, 'jaffe'],
      nicholson: [2, 'evans'], reynolds: [2, 'evans'], hoffman: [1, 'evans'],
      caan: [3, 'evans'], caridi: [3, 'me'], deniro: [3, 'me'], duvall: [3, 'me'], keaton: [3, 'me'],
      cazale: [3, 'me'], shire: [3, 'me'], almartino: [3, 'ruddy'], damone: [2, 'ruddy'], jmartino: [3, 'me'],
    },
    'The Odyssey': {
      damon: [1, 'me'], holland: [1, 'alex'], zendaya: [1, 'polina'], stone: [1, 'polina'],
      charlize: [2, 'me'], pattinson: [1, 'alex'], cillian: [2, 'me'], hathaway: [2, 'alex'],
    },
  };
  state.folders.forEach(f => Object.entries(T[f.name] || {}).forEach(([id, [tier, by]]) => {
    const c = f.candidates.find(c => c.personId === id);
    if (c && c.tier === undefined) Object.assign(c, { tier, tierBy: by, tierAt: Date.now() - 86400e3 });
  }));
  state.demoTiers = true;
  save();
}

/* Демо закрытых ролей: один раз, без сброса данных. В «Крёстном отце» закрыты Вито (Брандо)
   и режиссёр (Коппола) — как и было в реальности; Майкл остаётся открытым, там идёт спор. */
function demoClosed() {
  if (state.demoClosed) return;
  const C = { 'The Godfather': { 'VITO CORLEONE': ['brando', 'ruddy'], 'DIRECTOR': ['coppola', 'evans'] } };
  state.folders.forEach(f => Object.entries(C[f.name] || {}).forEach(([role, [personId, by]]) => {
    const c = f.candidates.find(c => c.personId === personId);
    if (!c || c.role !== role) return;
    f.closedRoles = f.closedRoles || {};
    if (!f.closedRoles[role]) f.closedRoles[role] = { personId, by, at: Date.now() - 2 * 86400e3 };
  }));
  state.demoClosed = true;
  save();
}

/* Роли — свои у каждого каста (f.roles), новый каст начинается без ролей.
   Раньше список был общим на всё приложение, и новый каст получал роли
   прошлых проектов. Старые сохранения переводим: каждому касту — те роли,
   которые в нём реально используются, в прежнем порядке. */
function migrateRoles() {
  const legacy = state.roles || [];
  state.folders.forEach(f => {
    if (f.roles) return;
    const used = f.candidates.map(c => c.role).filter(r => r && !CREW_ROLES.includes(r));
    f.roles = [...new Set([...legacy.filter(r => used.includes(r)), ...used])];
  });
  delete state.roles;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(structuredClone(EMPTY), JSON.parse(raw));
  } catch (e) {}
  return structuredClone(EMPTY);
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

const listeners = [];
function onChange(fn) { listeners.push(fn); }
function commit() { save(); listeners.forEach(fn => fn()); }

function uid(p) { return p + '-' + (++state.seq); }

/* ---------- папки-проекты ---------- */

function createFolder(name, tags) {
  const f = {
    id: uid('f'),
    name: name.trim(),
    tags: tags.slice(),
    createdAt: Date.now(),
    members: [structuredClone(ME)],
    candidates: [],            // {personId, role, status, statusBy, statusAt, comments, parked, addedBy}
    ranks: { me: [] },         // memberId -> порядок personId
    goal: '',
    closed: false,
    link: 'none',              // доступ по ссылке: none | view
    roles: [],                 // роли каста по порядку групп; новый каст — пустой
    closedRoles: {},           // роль -> {personId, by, at}: актёр согласился, роль закрыта руками
  };
  state.folders.unshift(f);
  commit();
  return f;
}

function folder(id) { return state.folders.find(f => f.id === id); }

function updateFolder(id, patch) { Object.assign(folder(id), patch); commit(); }

function deleteFolder(id) {
  state.folders = state.folders.filter(f => f.id !== id);
  commit();
}

/* папка считается общей, когда в ней есть кто-то кроме меня */
function isShared(f) { return f.members.length > 1; }

/* голосуют владелец и редакторы; зрители в рейтинг не входят */
function voters(f) { return f.members.filter(m => (m.access || 'edit') !== 'view'); }

function invite(folderId, emails, access) {
  const f = folder(folderId);
  const added = [];
  emails.forEach(email => {
    const e = email.trim().toLowerCase();
    if (!e || f.members.some(m => m.email === e)) return;
    const m = { id: uid('u'), name: e.split('@')[0].toUpperCase(), email: e, weight: 1, access, invited: true };
    f.members.push(m);
    f.ranks[m.id] = [];
    added.push(m);
  });
  commit();
  return added;
}

function setAccess(folderId, memberId, access) {
  const m = folder(folderId).members.find(m => m.id === memberId);
  if (m && !m.me) m.access = access;
  commit();
}

function removeMember(folderId, memberId) {
  const f = folder(folderId);
  f.members = f.members.filter(m => m.id !== memberId || m.me);
  delete f.ranks[memberId];
  commit();
}

function setLink(folderId, link) { folder(folderId).link = link; commit(); }

function addCandidate(folderId, personId, byId = 'me', role) {
  const f = folder(folderId);
  if (f.candidates.some(c => c.personId === personId)) return false;
  const person = FIIILM_DATA.byId.person[personId];
  f.candidates.push({
    personId, role: role !== undefined ? role : (DEFAULT_ROLE[person.dept] || ''), status: '', statusBy: '', statusAt: 0,
    comments: {}, parked: false, addedBy: byId,
  });
  f.members.forEach(m => {
    f.ranks[m.id] = f.ranks[m.id] || [];
    if (m.id === byId) f.ranks[m.id].push(personId);
  });
  commit();
  return true;
}

function removeCandidate(folderId, personId) {
  const f = folder(folderId);
  f.candidates = f.candidates.filter(c => c.personId !== personId);
  Object.keys(f.ranks).forEach(k => (f.ranks[k] = f.ranks[k].filter(id => id !== personId)));
  commit();
}

/* комментарий пишет каждый участник свой — в team picks видны все */
function setComment(folderId, personId, memberId, text) {
  const c = folder(folderId).candidates.find(c => c.personId === personId);
  if (!c) return;
  c.comments = c.comments || {};
  if (text) c.comments[memberId] = text; else delete c.comments[memberId];
  commit();
}

function commentsOf(c) {
  return Object.entries(c.comments || {}).map(([id, text]) => ({ id, text }));
}

function setCandidate(folderId, personId, patch) {
  const c = folder(folderId).candidates.find(c => c.personId === personId);
  if (c) Object.assign(c, patch);
  commit();
}

function hasCandidate(folderId, personId) {
  return folder(folderId).candidates.some(c => c.personId === personId);
}

/* мой порядок: список кандидатов в порядке ranks.me, остальные в конец */
function myPicks(f) {
  const order = f.ranks.me || [];
  const seen = new Set(order);
  return [...order.map(id => f.candidates.find(c => c.personId === id)).filter(Boolean),
          ...f.candidates.filter(c => !seen.has(c.personId))];
}

/* порядок после жеста перетаскивания: DOM уже перестроен,
   поэтому сохраняем тихо, без перерисовки — иначе анимация сорвётся.
   В DOM есть не все: скрытые фильтром и отложенные остаются на своих местах,
   а видимые занимают освободившиеся места в новом порядке. */
function setMyPicks(folderId, entries) {
  const f = folder(folderId);
  const old = myPicks(f).map(c => c.personId);
  const shown = new Set(entries.map(e => e.personId));
  const next = entries.map(e => e.personId);
  f.ranks.me = old.map(id => (shown.has(id) ? next.shift() : id));
  entries.forEach(e => setCandidate0(f, e.personId, { role: e.role }));
  save();
}

function setCandidate0(f, personId, patch) {
  const c = f.candidates.find(c => c.personId === personId);
  if (c) Object.assign(c, patch);
}

/* тир 1/2/3 — руками, у каждого каста свой (третья встреча). Один на кандидата,
   общий для всех участников, как статус: видно, кто и когда поставил. '' — не поставлен */
function setTier(folderId, personId, tier, byId = 'me') {
  setCandidate0(folder(folderId), personId, { tier, tierBy: byId, tierAt: Date.now() });
  commit();
}

function setStatus(folderId, personId, status, byId = 'me') {
  setCandidate0(folder(folderId), personId, { status, statusBy: byId, statusAt: Date.now() });
  commit();
}

/* Закрытие роли (третья встреча): актёр согласился — роль закрывают руками, кнопкой.
   Приложение само не закрывает: предложения отправляют не через него, а статус и тир
   не означают согласия. Остальные кандидаты роли не удаляются, а сворачиваются.
   Если утверждённого убрали из каста или перевели в другую роль — роль снова открыта. */
function roleClosure(f, role) {
  const cl = role && (f.closedRoles || {})[role];
  if (!cl) return null;
  const c = f.candidates.find(c => c.personId === cl.personId);
  if (c && (c.role || '') === role) return cl;
  delete f.closedRoles[role];   // устаревшая запись: сохранится при следующем изменении
  return null;
}

function closeRole(folderId, role, personId, byId = 'me') {
  if (!role) return;
  const f = folder(folderId);
  f.closedRoles = f.closedRoles || {};
  f.closedRoles[role] = { personId, by: byId, at: Date.now() };
  commit();
}

function reopenRole(folderId, role) {
  const f = folder(folderId);
  if (f.closedRoles) delete f.closedRoles[role];
  commit();
}

/* порядок групп: роли каста по списку ролей, потом «без роли», потом съёмочная группа */
function roleOrder(role, f) {
  const crew = CREW_ROLES.indexOf(role);
  if (crew !== -1) return 2000 + crew;
  if (!role) return 1000;
  const i = ((f && f.roles) || []).indexOf(role);
  return i === -1 ? 999 : i;
}

function isCrewRole(role) { return CREW_ROLES.includes(role); }

/* ---------- общий рейтинг ----------
   Формула из спеки: score = avg + (1 − coverage) × 1000.
   Позиции считаются внутри роли, начиная с первой. */

function positionsOf(f, memberId) {
  const order = f.ranks[memberId] || [];
  const perDept = {};
  const out = {};
  order.forEach(id => {
    const c = f.candidates.find(c => c.personId === id);
    if (!c || c.parked) return;
    perDept[c.role] = (perDept[c.role] || 0) + 1;
    out[id] = perDept[c.role];
  });
  return out;
}

function teamScore(f, personId) {
  const totalW = voters(f).reduce((s, m) => s + m.weight, 0);
  let wsum = 0, wpos = 0;
  const votes = [];
  voters(f).forEach(m => {
    const pos = positionsOf(f, m.id)[personId];
    if (!pos) return;
    wsum += m.weight;
    wpos += m.weight * pos;
    votes.push({ member: m, pos });
  });
  if (!wsum) return { score: Infinity, votes, coverage: 0 };
  const avg = wpos / wsum;
  const coverage = wsum / totalW;
  return { score: avg + (1 - coverage) * 1000, votes, coverage, avg };
}

function teamPicks(f) {
  return f.candidates
    .filter(c => !c.parked)
    .map(c => ({ ...c, ...teamScore(f, c.personId) }))
    .sort((a, b) => a.score - b.score);
}

/* ---------- сохранёнки: личные подборки ----------
   Подборка — это не проект: в ней нет участников, рейтинга и голосов,
   только то, что ты отложил на потом. Люди и фильмы лежат вместе. */

function collection(id) { return state.collections.find(c => c.id === id); }

function createCollection(name) {
  const c = { id: uid('c'), name: name.trim(), people: [], movies: [], createdAt: Date.now() };
  state.collections.unshift(c);
  commit();
  return c;
}

function deleteCollection(id) {
  state.collections = state.collections.filter(c => c.id !== id);
  commit();
}

/* в каких подборках лежит элемент */
function collectionsOf(kind, id) {
  return state.collections.filter(c => c[kind].includes(id)).map(c => c.id);
}

function isSaved(kind, id) { return collectionsOf(kind, id).length > 0; }

/* выставляет членство целиком: элемент лежит ровно в выбранных подборках */
function setCollections(kind, id, ids) {
  state.collections.forEach(c => {
    const has = c[kind].includes(id);
    const want = ids.includes(c.id);
    if (want && !has) c[kind].unshift(id);
    if (!want && has) c[kind] = c[kind].filter(x => x !== id);
  });
  commit();
}

function removeFromCollection(colId, kind, id) {
  const c = collection(colId);
  c[kind] = c[kind].filter(x => x !== id);
  commit();
}

/* все сохранённые люди без дублей — из них предлагаем добавлять в проект */
function savedPeople() {
  const seen = new Set();
  state.collections.forEach(c => c.people.forEach(id => seen.add(id)));
  return [...seen];
}

/* ---------- заметки и роли ---------- */

function notesOf(personId) { return state.notes[personId] || []; }

function saveNote(personId, noteId, text) {
  const list = state.notes[personId] = state.notes[personId] || [];
  const time = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  const found = list.find(n => n.id === noteId);
  if (found) { found.text = text; found.time = time; }
  else list.unshift({ id: uid('n'), text, time });
  commit();
}

function deleteNote(personId, noteId) {
  state.notes[personId] = notesOf(personId).filter(n => n.id !== noteId);
  commit();
}

/* типовые роли из второй встречи — подсказка в пустом касте, а не наследство */
const STANDARD_ROLES = ['MAIN MALE', 'MAIN FEMALE'];

function addRole(folderId, role) {
  const f = folder(folderId);
  f.roles = f.roles || [];
  const r = role.trim().toUpperCase();
  if (r && !f.roles.includes(r) && !CREW_ROLES.includes(r)) f.roles.push(r);
  commit();
  return r;
}

/* переименовать роль каста: все её кандидаты переезжают, место в порядке сохраняется */
function renameRole(folderId, from, to) {
  const r = to.trim().toUpperCase();
  if (!r || r === from) return from;
  const f = folder(folderId);
  f.candidates.forEach(c => { if (c.role === from) c.role = r; });
  /* закрытие переезжает вместе с ролью; при слиянии с уже закрытой ролью остаётся её закрытие */
  if (f.closedRoles && f.closedRoles[from]) {
    if (!f.closedRoles[r]) f.closedRoles[r] = f.closedRoles[from];
    delete f.closedRoles[from];
  }
  f.roles = f.roles || [];
  const i = f.roles.indexOf(from);
  if (CREW_ROLES.includes(r) || f.roles.includes(r)) { if (i !== -1) f.roles.splice(i, 1); }
  else if (i !== -1) f.roles[i] = r;
  else f.roles.push(r);
  commit();
  return r;
}

/* удалить роль из каста — вместе со всеми, кто в ней */
function deleteRole(folderId, role) {
  const f = folder(folderId);
  const gone = f.candidates.filter(c => c.role === role).map(c => c.personId);
  f.candidates = f.candidates.filter(c => c.role !== role);
  f.roles = (f.roles || []).filter(r => r !== role);
  if (f.closedRoles) delete f.closedRoles[role];
  Object.keys(f.ranks).forEach(k => (f.ranks[k] = f.ranks[k].filter(id => !gone.includes(id))));
  commit();
  return gone.length;
}

/* ---------- демо-состояние ----------
   Приложение открывается залогиненным, с двумя папками и сохранёнками.
   Участники и их голоса выдуманы: приглашений в прототипе нет. */

function seed() {
  state = structuredClone(EMPTY);
  state.signedIn = true;

  const roles = (fid, map) => Object.entries(map).forEach(([role, ids]) => {
    addRole(fid, role);
    ids.forEach(id => setCandidate0(folder(fid), id, { role }));
  });
  const statuses = (fid, map) => Object.entries(map).forEach(([id, [status, by]]) =>
    setCandidate0(folder(fid), id, { status, statusBy: by, statusAt: Date.now() - 3600e3 }));

  // Проект только со мной
  const solo = createFolder('Test', ['ACTION']);
  ['holland', 'pattinson', 'stone', 'hathaway', 'nolan', 'tarantino', 'linus', 'skip']
    .forEach(id => addCandidate(solo.id, id));
  roles(solo.id, { 'MAIN MALE': ['holland', 'pattinson'], 'MAIN FEMALE': ['stone', 'hathaway'] });
  statuses(solo.id, { holland: ['available', 'me'], stone: ['thinking', 'me'], nolan: ['unavailable', 'me'] });
  setComment(solo.id, 'stone', 'me', "Waiting for the agent to reply");
  solo.goal = '';

  // Проект с командой — как на макете folders-list
  const team = createFolder('The Odyssey', ['ACTION']);
  team.members = [
    structuredClone(ME),
    { id: 'alex', name: 'ALEX', email: 'alex@fiiilm.app', weight: 2, photo: 'u-alex.jpg', access: 'edit' },
    { id: 'polina', name: 'POLINA', email: 'polina@fiiilm.app', weight: 1, photo: 'u-polina.jpg', access: 'edit' },
    { id: 'egor', name: 'EGOR', email: 'egor@fiiilm.app', weight: 1, access: 'view' },
  ];
  team.link = 'view';
  team.goal = 'SET UP YOUR PLAN';

  const picks = {
    me:     ['holland', 'damon', 'stone', 'zendaya', 'charlize', 'pattinson', 'cillian', 'hathaway', 'nolan', 'tarantino', 'hoyte', 'linus'],
    alex:   ['damon', 'holland', 'zendaya', 'stone', 'cillian', 'pattinson', 'hathaway', 'nolan', 'tarantino', 'linus'],
    polina: ['holland', 'zendaya', 'stone', 'charlize', 'pattinson', 'nolan', 'hoyte'],
  };
  const owners = {
    holland: 'alex', damon: 'me', stone: 'polina', zendaya: 'me', charlize: 'me', hathaway: 'alex',
    nolan: 'me', tarantino: 'me', hoyte: 'polina', linus: 'alex', pattinson: 'alex', cillian: 'me',
  };
  [...new Set(Object.values(picks).flat())].forEach(id => addCandidate(team.id, id, owners[id] || 'me'));
  team.ranks = structuredClone(picks);
  roles(team.id, {
    'MAIN MALE': ['holland', 'damon'],
    'MAIN FEMALE': ['stone', 'zendaya', 'charlize'],
    'TELEMACHUS': ['pattinson', 'cillian'],
    'PENELOPE': ['hathaway'],
  });
  statuses(team.id, {
    holland: ['available', 'alex'], damon: ['thinking', 'me'], stone: ['unavailable', 'polina'],
    zendaya: ['available', 'polina'], charlize: ['thinking', 'me'], hathaway: ['thinking', 'alex'],
    pattinson: ['available', 'alex'], cillian: ['thinking', 'polina'],
    nolan: ['available', 'me'], tarantino: ['unavailable', 'alex'], hoyte: ['available', 'polina'],
  });
  setComment(team.id, 'nolan', 'me', "If he agrees, we're done");
  setComment(team.id, 'nolan', 'alex', "Expensive, but carries the whole block");
  setComment(team.id, 'holland', 'polina', "Strong audition, busy until May");
  setComment(team.id, 'stone', 'alex', "Not our type");
  setComment(team.id, 'zendaya', 'polina', "Agreed to audition in December");

  godfather(roles, statuses);
  state.demoTiers = false;
  demoTiers();
  state.demoClosed = false;
  demoClosed();

  // личные подборки — без участников и рейтинга
  const refs = createCollection('References');
  refs.movies = ['odyssey', 'sinners', 'oppenheimer', 'dune2', 'madmax'];
  refs.people = ['nolan', 'denis'];
  const ops = createCollection('Cinematographers');
  ops.people = ['hoyte', 'linus', 'rodrigo', 'darius'];
  const cast = createCollection('Casting ideas');
  cast.people = ['damon', 'cillian', 'florence', 'travis', 'charlize'];
  cast.movies = ['challengers'];
  state.notes.nolan = [{ id: uid('n'), text: "Call through the agent, not directly", time: '10:43' }];

  commit();
}

/* Тестовый каст на реальном фильме: «Крёстный отец» (1972), см. ../test-cast/godfather-1972.md.
   Кандидаты, кто кого продвигал и чем кончилось — по Википедии. Ранги, веса и
   формулировки комментариев восстановлены по этим фактам, это не цитаты.
   Ты — Коппола: твой my picks — его выбор. Создаётся последним, поэтому стоит первым. */
function godfather(roles, statuses) {
  const f = createFolder('The Godfather', ['DRAMA', 'CRIME']);
  f.members = [
    { ...structuredClone(ME), name: 'COPPOLA', photo: '' },
    { id: 'evans',    name: 'EVANS',    email: 'evans@paramount.test',    weight: 2, access: 'edit' },
    { id: 'jaffe',    name: 'JAFFE',    email: 'jaffe@paramount.test',    weight: 1, access: 'edit' },
    { id: 'bluhdorn', name: 'BLUHDORN', email: 'bluhdorn@gulfwestern.test', weight: 1, access: 'edit' },
    { id: 'ruddy',    name: 'RUDDY',    email: 'ruddy@paramount.test',    weight: 1, access: 'edit' },
    { id: 'puzo',     name: 'PUZO',     email: 'puzo@paramount.test',     weight: 1, access: 'edit' },
  ];
  f.link = 'view';
  f.goal = 'CAST BEFORE SHOOTING STARTS ON MARCH 29, 1971';

  const R = {
    'VITO CORLEONE':    ['brando', 'borgnine', 'olivier', 'bronson', 'gcscott', 'conte', 'quinn', 'vallone', 'welles'],
    'MICHAEL CORLEONE': ['pacino', 'delon', 'oneal', 'redford', 'beatty', 'nicholson', 'reynolds', 'hoffman', 'sheen', 'stockwell'],
    'SONNY CORLEONE':   ['caan', 'caridi'],
    'TOM HAGEN':        ['duvall'],
    'KAY ADAMS':        ['keaton'],
    'FREDO':            ['cazale'],
    'CONNIE':           ['shire'],
    'JOHNNY FONTANE':   ['almartino', 'damone'],
    'PAULIE GATTO':     ['jmartino', 'deniro'],
    'DIRECTOR':         ['coppola', 'leone', 'bogdanovich', 'yates', 'rbrooks', 'penn', 'schaffner', 'costagavras', 'preminger'],
  };

  /* кто добавил: тот, кто продвигал кандидата */
  const by = {
    brando: 'puzo', borgnine: 'evans', bronson: 'bluhdorn', welles: 'puzo',
    delon: 'evans', oneal: 'evans', redford: 'jaffe', beatty: 'jaffe', hoffman: 'evans', nicholson: 'evans',
    caan: 'evans', almartino: 'ruddy', leone: 'evans', bogdanovich: 'evans', yates: 'evans', rbrooks: 'evans',
    penn: 'evans', schaffner: 'evans', costagavras: 'evans', preminger: 'evans', coppola: 'evans',
  };
  Object.values(R).flat().forEach(id => addCandidate(f.id, id, by[id] || 'me'));
  roles(f.id, R);

  /* порядок каждого участника; позиции считаются внутри роли */
  f.ranks = {
    me:       ['brando', 'olivier', 'pacino', 'sheen', 'caan', 'caridi', 'duvall', 'keaton', 'cazale', 'shire',
               'damone', 'almartino', 'jmartino', 'deniro'],
    evans:    ['borgnine', 'brando', 'delon', 'oneal', 'beatty', 'caan', 'caridi', 'leone', 'coppola'],
    jaffe:    ['borgnine', 'gcscott', 'redford', 'beatty', 'oneal'],
    bluhdorn: ['bronson', 'borgnine', 'redford', 'beatty', 'delon'],
    ruddy:    ['brando', 'borgnine', 'pacino', 'oneal', 'hoffman', 'caan', 'almartino', 'coppola'],
    puzo:     ['brando', 'welles'],
  };

  /* статусы: в прототипе их три. «Утверждён» → AVAILABLE, пробы → PENDING,
     отказался / недоступен → UNAVAILABLE. «Заменён» выразить нечем — только комментарием */
  statuses(f.id, {
    brando: ['available', 'jaffe'], olivier: ['unavailable', 'me'], welles: ['available', 'puzo'],
    pacino: ['available', 'ruddy'], delon: ['unavailable', 'evans'], nicholson: ['unavailable', 'evans'],
    reynolds: ['unavailable', 'me'], hoffman: ['available', 'evans'], sheen: ['thinking', 'me'], stockwell: ['thinking', 'me'],
    caan: ['available', 'evans'],
    duvall: ['available', 'me'], keaton: ['available', 'me'], cazale: ['available', 'me'], shire: ['available', 'me'],
    almartino: ['available', 'ruddy'], damone: ['unavailable', 'me'],
    jmartino: ['available', 'me'], deniro: ['unavailable', 'ruddy'],
    coppola: ['available', 'evans'], leone: ['unavailable', 'evans'], bogdanovich: ['unavailable', 'evans'],
    yates: ['unavailable', 'evans'], rbrooks: ['unavailable', 'evans'], penn: ['unavailable', 'evans'],
    schaffner: ['unavailable', 'evans'], costagavras: ['unavailable', 'evans'], preminger: ['unavailable', 'evans'],
  });

  const say = (id, who, text) => setComment(f.id, id, who, text);
  say('brando', 'jaffe', "Screen test only. His last films flopped, and he is difficult");
  say('brando', 'puzo', "The only one who can play the Don");
  say('brando', 'me', "Shot a test at his house — watch the footage");
  say('brando', 'ruddy', "Terms: reduced fee and a bond in case he disrupts the shoot");
  say('borgnine', 'evans', "Safer than Brando");
  say('olivier', 'me', "Agent says he is ill");
  say('bronson', 'bluhdorn', "My pick");
  say('conte', 'me', "Take him for Barzini");
  say('welles', 'puzo', "Came to me himself, wants the part");
  say('pacino', 'jaffe', "Too short. We need a star");
  say('pacino', 'me', "Watch him in \"The Panic in Needle Park\"");
  say('pacino', 'ruddy', "Watched it. We take him if Caan plays Sonny. Caan is tied up at MGM — negotiating");
  say('pacino', 'bluhdorn', "How many more tests? The roles still aren't cast");
  say('delon', 'evans', "Perfect type, but weak English. Refused to work on the accent");
  say('oneal', 'evans', "After \"Love Story\" — the studio's biggest star");
  say('nicholson', 'evans', "Turned it down: thinks an Italian-American should play it");
  say('reynolds', 'me', "Turned down. Brando walks if we cast Reynolds");
  say('hoffman', 'evans', "Really wants the part");
  say('caan', 'me', "Auditioned for Michael");
  say('caan', 'evans', "Closer to Pacino in height than Caridi");
  say('caridi', 'me', "Was approved for Sonny, replaced by Caan");
  say('duvall', 'me', "Wanted him from the start");
  say('keaton', 'me', "We need her eccentricity");
  say('cazale', 'me', "Saw him in an off-Broadway play");
  say('shire', 'me', "My sister");
  say('almartino', 'ruddy', "The part was promised to him before Coppola came on");
  say('damone', 'me', "Turned it down: low fee, and he wants no trouble with the mob");
  say('deniro', 'ruddy', "Left for \"The Gang That Couldn't Shoot Straight\"");
  say('leone', 'evans', "The studio's first choice. Turned it down");
  say('coppola', 'evans', "Peter Bart suggested him. Said no at first, then agreed");
}

/* в пустом режиме «сброс» — начать с нуля: пусто и снова онбординг */
function startEmpty() {
  state = structuredClone(EMPTY);
  state.signedIn = true;
  state.onboarding = 'slides';
  save();
}
function reset() { if (MODE === 'empty') startEmpty(); else seed(); }

/* переключатель FILLED / EMPTY: запоминаем режим, меняем его в адресе и перезагружаем страницу.
   fresh — пустой режим с нуля (снова онбординг) */
function setMode(mode, fresh) {
  try {
    localStorage.setItem('fiiilm-mode', mode);
    if (fresh) localStorage.removeItem('fiiilm-empty-v1');
  } catch (e) {}
  const s = modeSearch(mode);
  if (s !== location.search) { location.href = location.pathname + s; return; }
  location.hash = '';
  location.reload();
}

if (MODE === 'empty') { if (!state.signedIn) startEmpty(); }
else if (!state.signedIn && !state.folders.length) seed();

window.FIIILM_STORE = {
  get state() { return state; },
  onChange, commit, reset, MODE, setMode, persist: save,
  createFolder, folder, updateFolder, deleteFolder, isShared,
  voters, invite, setAccess, removeMember, setLink, ACCESS,
  addCandidate, removeCandidate, setCandidate, hasCandidate, setComment, commentsOf,
  myPicks, setMyPicks, teamPicks, teamScore, positionsOf,
  collection, createCollection, deleteCollection, collectionsOf, isSaved,
  setCollections, removeFromCollection, savedPeople,
  notesOf, saveNote, deleteNote, addRole, renameRole, deleteRole,
  setStatus, setTier, roleClosure, closeRole, reopenRole, roleOrder, isCrewRole, CREW_ROLES, STANDARD_ROLES, STATUSES,
};
