const $ = s => document.querySelector(s);
const STORE = 'habitos.v1';
const COLORS = ['azul', 'violeta', 'rojo', 'verde', 'ocre', 'rosa'];
const UNITS = { min: 'Tiempo', pag: 'Páginas', veces: 'Veces', rep: 'Repeticiones', si: 'Lo hice o no', ml: 'Líquido', otra: 'Otra unidad' };
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DOW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const PERIOD = { dia: 'por día', semana: 'por semana', mes: 'por mes' };
const POURS = [['Vaso', 200], ['Botella', 250], ['Botella', 500]];
const ICONS = {
  agua: '<path d="M12 3.500s6.500 7 6.500 11a6.500 6.500 0 0 1-13 0c0-4 6.500-11 6.500-11z"/>',
  leer: '<path d="M12 6.5C10 5 7 4.500 3.500 4.800v13.400c3.500-.300 6.500.200 8.500 1.800 2-1.600 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  piano: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><path d="M9.200 12.500v7M14.800 12.500v7M7.800 4.500v8h2.800v-8M13.400 4.500v8h2.800v-8"/>',
  gym: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  abd: '<circle cx="6.500" cy="7" r="2.200"/><path d="M8 11l4 6.500 4-6.500 4 6.500M3 20.500h18"/>',
  otro: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  today: '<path d="M5 7h1M5 12h1M5 17h1M10 7h9M10 12h9M10 17h9"/>', chart: '<path d="M5 19v-6M12 19V5M19 19v-9"/>',
  gear: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'
};
const icon = (n, s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ICONS.otro}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Agrega Agua una sola vez, también a quien ya tenía datos guardados.
function migrate(d) {
  if (d.waterAdded) return d;
  if (!d.habits.some(h => h.unit === 'ml')) {
    const t = todayKey();
    d.habits.push({ id: 'agua', name: 'Agua', unit: 'ml', color: 'azul', icon: 'agua', start: t, goals: [{ from: t, goal: 2000, period: 'dia' }] });
  }
  d.waterAdded = true;
  return d;
}
function seed() {
  const t = todayKey();
  const h = (id, name, unit, goal, period, color, ic) => ({ id, name, unit, color, icon: ic, start: t, goals: [{ from: t, goal, period }] });
  return { habits: [h('leer', 'Leer', 'pag', 20, 'dia', 'azul', 'leer'), h('piano', 'Piano', 'min', 30, 'dia', 'violeta', 'piano'),
    h('gym', 'Gimnasio', 'si', 3, 'semana', 'rojo', 'gym'), h('abd', 'Abdominales', 'rep', 50, 'dia', 'verde', 'abd')],
  logs: {}, timer: null, lastBackup: null, reminded: t };
}
let db, loadError = false;
try { db = migrate(JSON.parse(localStorage.getItem(STORE)) || seed()); } catch { db = migrate(seed()); loadError = true; }
function save() {
  if (loadError) return; // no pisar datos que no se pudieron leer
  try { localStorage.setItem(STORE, JSON.stringify(db)); } catch { toast('No se pudo guardar en el teléfono'); }
}

const ui = { view: 'hoy', id: null, mode: 'mes', anchor: null, sheet: null, form: null };
const habit = id => db.habits.find(h => h.id === id);
const active = () => db.habits.filter(h => !h.archived);
const logsOf = id => db.logs[id] || (db.logs[id] = {});
const plural = (u, n, h) => u === 'pag' ? (n === 1 ? 'página' : 'páginas') : u === 'rep' ? (n === 1 ? 'repetición' : 'repeticiones')
  : u === 'veces' ? (n === 1 ? 'vez' : 'veces') : u === 'si' ? (n === 1 ? 'día' : 'días') : u === 'otra' ? (h.label || 'unidades') : 'min';
const fmtNum = n => (Math.round(n * 10) / 10).toLocaleString('es-AR');
const liters = n => (n / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 });
function fmt(h, n) {
  if (h.unit === 'ml') return n < 1000 ? `${Math.round(n)} ml` : `${liters(n)} L`;
  if (h.unit === 'min') { const m = Math.round(n); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; }
  return `${fmtNum(n)} ${esc(plural(h.unit, n, h))}`;
}
const longDate = k => { const d = parse(k); return `${DOW[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
const cap = s => s[0].toUpperCase() + s.slice(1);

let toastTimer;
function toast(msg, undo) {
  clearTimeout(toastTimer);
  $('#toast').innerHTML = `<div><span>${esc(msg)}</span>${undo ? '<button>Deshacer</button>' : '<button aria-label="Cerrar">OK</button>'}</div>`;
  $('#toast button').onclick = () => { $('#toast').innerHTML = ''; if (undo) { undo(); save(); render(); } };
  toastTimer = setTimeout(() => ($('#toast').innerHTML = ''), 6000);
}
// Suma (o reemplaza) la cantidad de un día, con deshacer.
function record(h, day, amount, replace, msg) {
  const logs = logsOf(h.id), before = logs[day];
  const total = replace ? amount : (before || 0) + amount;
  if (total > 0) logs[day] = total; else delete logs[day];
  save();
  toast(total > 0 ? msg || `${h.name}: guardado` : `${h.name}: borrado`, () => { if (before) logsOf(h.id)[day] = before; else delete logsOf(h.id)[day]; });
}

function weekBars(h, today) {
  const g = goalOn(h, today), per = h.unit === 'si' ? 1 : Math.max(g.goal / (g.period === 'dia' ? 1 : g.period === 'semana' ? 7 : 30), 1e-9);
  return `<span class="week">${weekDays(today).map((k, i) => {
    const v = (db.logs[h.id] || {})[k] || 0;
    const height = v ? Math.max(5, Math.round(Math.min(v / per, 1.25) * 24)) : 0;
    return `<div class="${k === today ? 'now' : ''}"><i class="${v ? '' : 'z'}" ${v ? `style="height:${height}px"` : ''}></i>${'LMMJVSD'[i]}</div>`;
  }).join('')}</span>`;
}
// Fila de Agua: el vaso se llena hasta la meta y cada botón suma con un toque.
function waterRow(h, t) {
  const v = (db.logs[h.id] || {})[t] || 0, g = goalOn(h, t);
  const done = sumFor(db.logs[h.id] || {}, periodDays(g.period, t)), pct = Math.min(done / g.goal, 1);
  return `<div class="water" style="--c:var(--${h.color})"><div class="habit"><button class="info" data-a="detail" data-id="${h.id}"><span class="name">${icon(h.icon)}${esc(h.name)}</span>
    <span class="mut" style="display:block">${summary(h, t)}</span>${weekBars(h, t)}</button>
    <span class="glass" role="img" aria-label="${Math.round(pct * 100)}% de la meta"><i style="height:${pct * 100}%"></i><b>${Math.round(done / g.goal * 100)}%</b></span></div>
    <div class="pours">${POURS.map(([n, ml]) => `<button data-a="pour" data-id="${h.id}" data-v="${ml}" aria-label="Sumar ${n.toLowerCase()} de ${ml} ml"><b>+ ${n}</b><span>${ml} ml</span></button>`).join('')}</div></div>`;
}
function summary(h, today) {
  const g = goalOn(h, today), logs = db.logs[h.id] || {};
  const done = sumFor(logs, periodDays(g.period, today));
  const when = g.period === 'semana' ? ' esta semana' : g.period === 'mes' ? ' este mes' : '';
  if (h.unit === 'si' && g.period === 'dia') return logs[today] ? '<b>Hecho</b> hoy' : 'Todavía no';
  return `<b>${h.unit === 'min' || h.unit === 'ml' ? fmt(h, done) : fmtNum(done)}</b> de ${fmt(h, g.goal)}${when}`;
}

const views = {
  hoy() {
    const t = todayKey();
    const old = db.lastBackup || db.reminded;
    const remind = addDays(old, 30) <= t && addDays(db.reminded, 30) <= t;
    return `<div class="view"><div class="head"><div><div class="mut">${cap(longDate(t))}</div><h1>Hoy</h1></div><button class="txt" data-a="new">${icon('plus', 20)}Hábito</button></div>
    ${loadError ? '<div class="note"><span>No se pudieron leer los datos guardados. No se va a sobrescribir nada.</span></div>' : ''}
    ${remind ? `<div class="note"><span>Hace un mes que no guardás una copia.</span><button class="txt" data-a="settings">Guardar</button><button class="ib" data-a="dismiss" aria-label="Cerrar aviso">${icon('x', 18)}</button></div>` : ''}
    ${active().map(h => {
      if (h.unit === 'ml') return waterRow(h, t);
      const running = db.timer && db.timer.id === h.id;
      const done = h.unit === 'si' && (db.logs[h.id] || {})[t];
      const ic = h.unit === 'min' ? 'play' : done ? 'check' : 'plus';
      const label = h.unit === 'min' ? 'Cronómetro' : done ? 'Desmarcar hoy' : h.unit === 'si' ? 'Marcar hoy' : 'Cargar';
      return `<div class="habit" style="--c:var(--${h.color})"><button class="info" data-a="detail" data-id="${h.id}"><span class="name">${icon(h.icon)}${esc(h.name)}</span>
      <span class="mut" style="display:block">${running ? 'Cronómetro en marcha' : summary(h, t)}</span>${weekBars(h, t)}</button>
      <button class="act ${done ? 'hollow' : ''}" data-a="act" data-id="${h.id}" aria-label="${label}: ${esc(h.name)}">${icon(ic)}</button></div>`;
    }).join('') || '<p class="mut">No hay hábitos. Creá el primero con “+ Hábito”.</p>'}</div>${tabs()}`;
  },
  progreso() {
    const t = todayKey(), a = ui.anchor || t, week = ui.mode === 'semana';
    const days = week ? weekDays(a) : monthDays(a), d = parse(a);
    const title = week ? `${parse(days[0]).getDate()} ${MONTHS[parse(days[0]).getMonth()].slice(0, 3)} a ${parse(days[6]).getDate()} ${MONTHS[parse(days[6]).getMonth()].slice(0, 3)}` : `${cap(MONTHS[d.getMonth()])} ${d.getFullYear()}`;
    return `<div class="view"><div class="head"><h1>Progreso</h1><button class="ib" data-a="settings" aria-label="Ajustes">${icon('gear')}</button></div>
    <div class="seg">${['semana', 'mes'].map(m => `<button class="${ui.mode === m ? 'on' : ''}" data-a="mode" data-v="${m}">${cap(m)}</button>`).join('')}</div>
    ${navRow(title, days[days.length - 1] >= t)}
    ${active().map(h => {
      const logs = db.logs[h.id] || {}, goal = goalFor(h, days, t), total = sumFor(logs, days);
      const g = goalOn(h, t), per = h.unit === 'si' ? 1 : g.goal / (g.period === 'dia' ? 1 : g.period === 'semana' ? 7 : 30);
      const past = days[days.length - 1] < t;
      const shown = h.unit === 'min' || h.unit === 'ml' ? fmt(h, goal) : fmtNum(Math.round(goal));
      return `<button class="prog" style="--c:var(--${h.color})" data-a="detail" data-id="${h.id}"><span class="top">${esc(h.name)}<b>${fmt(h, total)}</b></span>
      <span class="mut" style="display:block;text-align:right">${!goal ? 'sin meta en este período' : Math.round(goal) < 1 ? 'la meta recién empieza' : `la meta ${past ? 'era' : 'a hoy es'} ${shown}`}</span>
      <span class="spark">${days.map(k => { const v = logs[k] || 0; return v ? `<i style="height:${Math.max(5, Math.round(Math.min(v / per, 1.5) * 26))}px"></i>` : '<i class="z"></i>'; }).join('')}</span></button>`;
    }).join('')}</div>${tabs()}`;
  },
  detalle() {
    const h = habit(ui.id), t = todayKey(), a = ui.anchor || t, days = monthDays(a), logs = db.logs[h.id] || {}, d = parse(a);
    const g = goalOn(h, t), total = sumFor(logs, days), n = days.filter(k => logs[k]).length;
    const blanks = (parse(days[0]).getDay() + 6) % 7;
    return `<div class="view full" style="--c:var(--${h.color})"><div class="bar"><button class="ib" data-a="home" aria-label="Volver">${icon('back')}</button><button class="txt" data-a="edit">Editar</button></div>
    <h1 class="name" style="font-size:30px">${icon(h.icon, 30)}${esc(h.name)}</h1><div class="mut">Meta: ${h.unit === 'si' && g.period === 'dia' ? 'todos los días' : `${fmt(h, g.goal)} ${PERIOD[g.period]}`}</div>
    <div class="stats"><div><b>${h.unit === 'min' || h.unit === 'ml' ? fmt(h, total) : fmtNum(total)}</b>${h.unit === 'min' || h.unit === 'ml' ? 'en' : `${esc(plural(h.unit, 2, h))} en`} ${MONTHS[d.getMonth()]}</div>
    ${h.unit === 'si' ? '' : `<div><b>${n}</b>días con actividad</div><div><b>${h.unit === 'min' || h.unit === 'ml' ? fmt(h, n ? total / n : 0) : fmtNum(n ? total / n : 0)}</b>por día activo</div>`}</div>
    ${navRow(`${cap(MONTHS[d.getMonth()])} ${d.getFullYear()}`, days[days.length - 1] >= t)}
    <div class="cal">${[...'LMMJVSD'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(blanks)}${days.map(k => {
      const v = logs[k] || 0, gk = goalOn(h, k), met = v && (h.unit === 'si' || gk.period !== 'dia' || v >= gk.goal);
      return `<button class="${met ? 'met' : v ? 'some' : k <= t ? 'none' : ''} ${k === t ? 'now' : ''}" ${k > t ? 'disabled' : ''} data-a="day" data-v="${k}" aria-label="${longDate(k)}${v ? `: ${fmt(h, v)}` : ''}">${parse(k).getDate()}${v ? `<b>${h.unit === 'si' ? '✓' : h.unit === 'ml' ? liters(v) : fmtNum(v)}</b>` : ''}</button>`;
    }).join('')}</div><p class="mut">Tocá un día para cargar o corregir.</p>
    <button class="big spacer" data-a="load">${h.unit === 'si' ? 'Marcar hoy' : 'Cargar'}</button></div>`;
  },
  timer() {
    const h = habit(db.timer.id), g = goalOn(h, todayKey()), r = 130, c = 2 * Math.PI * r;
    return `<div class="view full" style="--c:var(--${h.color})"><div class="bar"><button class="ib" data-a="home" aria-label="Volver a Hoy">${icon('back')}</button><button class="txt mut" data-a="discard">Descartar</button></div>
    <h1 class="name" style="justify-content:center">${icon(h.icon, 28)}${esc(h.name)}</h1>
    <div class="clock"><svg width="100%" height="100%" viewBox="0 0 290 290" aria-hidden="true"><circle cx="145" cy="145" r="${r}" fill="none" stroke="var(--line)" stroke-width="12"/><circle id="arc" cx="145" cy="145" r="${r}" fill="none" stroke="var(--c)" stroke-width="12" stroke-linecap="round" stroke-dasharray="0 ${c}" transform="rotate(-90 145 145)"/></svg>
    <div><b id="time">0:00</b><span class="mut">meta: ${fmt(h, g.goal)}${g.period === 'dia' ? '' : ` ${PERIOD[g.period]}`}</span></div></div>
    <p class="mut" style="text-align:center">Podés bloquear el teléfono o salir de la app. El tiempo sigue contando.</p>
    <div class="spacer" style="display:flex;flex-direction:column;gap:10px"><button class="big" data-a="stop">Terminar y guardar</button>
    <button class="big soft" data-a="pause">${db.timer.since ? 'Pausar' : 'Seguir'}</button><button class="link" data-a="manual">Cargar los minutos a mano</button></div></div>`;
  },
  form() {
    const f = ui.form;
    return `<div class="view full"><div class="head"><h1>${f.id ? 'Editar hábito' : 'Nuevo hábito'}</h1><button class="ib" data-a="cancel" aria-label="Cerrar">${icon('x')}</button></div>
    <label class="t" for="name">Nombre</label><input class="field" id="name" value="${esc(f.name)}" placeholder="Meditar" maxlength="40" autocomplete="off">
    <label class="t">¿Cómo lo medís?</label>${f.id ? `<div class="mut">${UNITS[f.unit]}. La unidad no se cambia, para no mezclar el historial.</div>` : `<div class="chips unit">${Object.entries(UNITS).map(([u, n]) => `<button class="${f.unit === u ? 'on' : ''}" data-a="unit" data-v="${u}">${n}</button>`).join('')}</div>`}
    ${f.unit === 'otra' ? `<label class="t" for="label">Nombre de la unidad</label><input class="field" id="label" value="${esc(f.label)}" placeholder="vasos" maxlength="20">` : ''}
    <label class="t" for="goal">Meta de referencia (${f.unit === 'min' ? 'minutos' : f.unit === 'si' ? 'días' : f.unit === 'ml' ? 'ml' : esc(plural(f.unit, 2, f))})</label>
    <div class="row" style="margin-bottom:12px"><button class="step" data-a="gstep" data-v="-1" aria-label="Bajar meta">${icon('minus')}</button><input class="amount" style="font-size:44px" id="goal" inputmode="numeric" value="${f.goal}"><button class="step" data-a="gstep" data-v="1" aria-label="Subir meta">${icon('plus')}</button></div>
    <div class="seg">${Object.entries(PERIOD).map(([p, n]) => `<button class="${f.period === p ? 'on' : ''}" data-a="period" data-v="${p}">${cap(n)}</button>`).join('')}</div>
    ${f.id ? '<div class="mut" style="margin-top:8px">Un cambio de meta rige desde hoy.</div>' : ''}
    <label class="t">Color</label><div class="swatches">${COLORS.map(c => `<button style="--c:var(--${c})" class="${f.color === c ? 'on' : ''}" data-a="color" data-v="${c}" aria-label="${c}"></button>`).join('')}</div>
    <div class="spacer" style="padding-top:24px"><button class="big dark" data-a="submit">${f.id ? 'Guardar cambios' : 'Crear hábito'}</button>
    ${f.id ? '<button class="link" style="width:100%;margin-top:8px" data-a="archive">Archivar hábito</button>' : ''}</div></div>`;
  },
  ajustes() {
    const gone = db.habits.filter(h => h.archived), list = active();
    return `<div class="view"><div class="bar"><button class="ib" data-a="progress" aria-label="Volver">${icon('back')}</button></div><h1>Ajustes</h1>
    <h2>Orden en Hoy</h2>${list.map((h, i) => `<div class="item"><span>${esc(h.name)}</span><button class="ib" data-a="move" data-id="${h.id}" data-v="-1" ${i ? '' : 'disabled'} aria-label="Subir ${esc(h.name)}">${icon('up')}</button><button class="ib" data-a="move" data-id="${h.id}" data-v="1" ${i < list.length - 1 ? '' : 'disabled'} aria-label="Bajar ${esc(h.name)}">${icon('down')}</button></div>`).join('')}
    ${gone.length ? `<h2>Archivados</h2>${gone.map(h => `<div class="item"><span>${esc(h.name)}</span><button class="txt" data-a="restore" data-id="${h.id}">Recuperar</button></div>`).join('')}` : ''}
    <h2>Respaldo</h2><p class="mut">Tus datos están solo en este teléfono. Guardá una copia cada tanto.</p>
    <button class="item" data-a="export"><span><b>Guardar una copia</b><span class="mut">${db.lastBackup ? `La última fue el ${longDate(db.lastBackup)}` : 'Todavía no guardaste ninguna'}</span></span>${icon('next', 20)}</button>
    <label class="item"><span><b>Recuperar una copia</b><span class="mut">Elegí un archivo que hayas guardado</span></span>${icon('next', 20)}<input type="file" id="import" accept=".json,application/json" hidden></label></div>${tabs()}`;
  }
};
const navRow = (title, atEnd) => `<div class="nav"><button class="ib" data-a="prev" aria-label="Anterior">${icon('back')}</button><span>${title}</span><button class="ib" data-a="next" aria-label="Siguiente" ${atEnd ? 'disabled' : ''}>${icon('next')}</button></div>`;
const tabs = () => `<nav class="tabs">${[['home', 'hoy', 'today', 'Hoy'], ['progress', 'progreso', 'chart', 'Progreso']].map(([a, v, i, n]) => `<button class="${ui.view === v ? 'on' : ''}" data-a="${a}">${icon(i)}${n}</button>`).join('')}</nav>`;

function openSheet(h, day, mode, preset) {
  const logged = (db.logs[h.id] || {})[day] || 0;
  const amount = preset ?? (mode === 'set' && logged ? logged : h.last || (h.unit === 'ml' ? 250 : Math.max(1, Math.round(goalOn(h, day).goal / (goalOn(h, day).period === 'dia' ? 2 : 3)))));
  $('#toast').innerHTML = '';
  ui.sheet = { id: h.id, day, mode: mode === 'set' && logged ? 'set' : 'add', amount };
  renderSheet();
}
function renderSheet() {
  const s = ui.sheet;
  if (!s) { $('#sheet').innerHTML = ''; return; }
  const h = habit(s.id), logged = (db.logs[h.id] || {})[s.day] || 0, t = todayKey();
  const chips = h.unit === 'min' ? [10, 20, 30, 45] : h.unit === 'rep' ? [10, 25, 50, 100] : h.unit === 'pag' ? [5, 10, 20, 30] : h.unit === 'ml' ? [200, 250, 500, 1000] : [1, 2, 3, 5];
  const q = h.unit === 'si' ? '¿Lo hiciste?' : h.unit === 'min' ? '¿Cuántos minutos?' : h.unit === 'ml' ? '¿Cuánto tomaste?' : h.id === 'leer' && h.unit === 'pag' ? '¿Cuánto leíste?' : '¿Cuánto hiciste?';
  $('#sheet').innerHTML = `<div class="veil" data-a="close"></div><section class="panel" role="dialog" aria-label="${esc(h.name)}" style="--c:var(--${h.color})">
  <div class="row"><b style="font-size:20px"><span style="color:var(--c)">${esc(h.name)}.</span> ${q}</b><button class="ib" data-a="close" aria-label="Cerrar">${icon('x')}</button></div>
  <div class="row"><label class="mut" for="day">${s.day === t ? 'Hoy' : cap(longDate(s.day))}</label><input type="date" id="day" value="${s.day}" max="${t}" aria-label="Día" style="border:0;background:var(--soft);border-radius:10px;height:44px;padding:0 10px"></div>
  ${h.unit === 'si' ? `<button class="big" data-a="yes">${logged ? 'Quitar la marca' : 'Sí, marcar'}</button>` : `
  <div class="row"><button class="step" data-a="astep" data-v="-1" aria-label="Restar">${icon('minus')}</button><input class="amount" id="amount" inputmode="numeric" value="${s.amount}" aria-label="Cantidad"><button class="step" data-a="astep" data-v="1" aria-label="Sumar">${icon('plus')}</button></div>
  <div class="mut" style="text-align:center;margin-top:-14px">${h.unit === 'min' ? 'minutos' : h.unit === 'ml' ? 'ml' : esc(plural(h.unit, s.amount, h))}</div>
  <div class="chips">${chips.map(c => `<button class="${c === s.amount ? 'on' : ''}" data-a="chip" data-v="${c}">${c}</button>`).join('')}</div>
  <div class="mut" id="preview">${preview(h, s, logged)}</div>
  ${s.mode === 'set' ? '<button class="link" data-a="erase">Borrar lo de este día</button>' : ''}
  <button class="big" data-a="savesheet">Guardar</button>`}</section>`;
}
const preview = (h, s, logged) => s.mode === 'set' ? `Reemplaza lo cargado ese día (${fmt(h, logged)})` : `Ese día vas a tener ${fmt(h, logged + s.amount)}`;

const elapsedMin = () => (db.timer.acc + (db.timer.since ? Date.now() - db.timer.since : 0)) / 60000;
function tick() {
  if (ui.view !== 'timer' || !db.timer) return;
  const m = elapsedMin(), sec = Math.floor(m * 60), h = habit(db.timer.id), c = 2 * Math.PI * 130;
  $('#time').textContent = `${sec >= 3600 ? `${Math.floor(sec / 3600)}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}` : Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  $('#arc').setAttribute('stroke-dasharray', `${Math.min(m / goalOn(h, todayKey()).goal, 1) * c} ${c}`);
}
setInterval(tick, 1000);

function render() {
  if (ui.view === 'timer' && !db.timer) ui.view = 'hoy';
  $('#app').innerHTML = views[ui.view]();
  renderSheet();
  tick();
}
function go(view, extra = {}) { Object.assign(ui, { view, sheet: null, anchor: null }, extra); render(); scrollTo(0, 0); }

function readForm() {
  if (ui.view !== 'form') return;
  const f = ui.form;
  f.name = $('#name').value; f.goal = $('#goal').value.replace(/\D/g, '');
  if ($('#label')) f.label = $('#label').value;
}
function moveAnchor(dir) {
  const a = ui.anchor || todayKey();
  if (ui.view === 'progreso' && ui.mode === 'semana') ui.anchor = addDays(a, 7 * dir);
  else { const d = parse(a); ui.anchor = key(new Date(d.getFullYear(), d.getMonth() + dir, 1, 12)); }
}
function startTimer(h) {
  if (db.timer && db.timer.id !== h.id) { toast(`Primero terminá el cronómetro de ${habit(db.timer.id).name}`); return go('timer'); }
  if (!db.timer) { db.timer = { id: h.id, since: Date.now(), acc: 0, day: todayKey() }; save(); }
  go('timer');
}
async function exportData() {
  const name = `habitos-${todayKey()}.json`, text = JSON.stringify({ ...db, lastBackup: todayKey() });
  const file = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  } catch { return; } // se canceló
  db.lastBackup = db.reminded = todayKey(); save(); render();
}
function valid(d) {
  const day = /^\d{4}-\d\d-\d\d$/;
  return d && Array.isArray(d.habits) && d.logs && typeof d.logs === 'object' && d.habits.every(h => /^[\w-]+$/.test(h.id) && typeof h.name === 'string' && UNITS[h.unit] && COLORS.includes(h.color)
    && day.test(h.start) && Array.isArray(h.goals) && h.goals.length && h.goals.every(g => day.test(g.from) && g.goal > 0 && PERIOD[g.period]))
    && Object.values(d.logs).every(l => Object.entries(l).every(([k, v]) => day.test(k) && typeof v === 'number'));
}
async function importData(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { data = null; }
  if (!valid(data)) return toast('Ese archivo no es una copia de Hábitos');
  const before = db, broken = loadError;
  db = { habits: data.habits, logs: data.logs, timer: null, lastBackup: data.lastBackup || null, reminded: todayKey() };
  db.waterAdded = data.waterAdded; migrate(db);
  loadError = false; save(); go('hoy');
  toast('Copia recuperada', () => { db = before; loadError = broken; });
}

const actions = {
  home: () => go('hoy'), progress: () => go('progreso'), settings: () => go('ajustes'),
  new: () => go('form', { form: { id: null, name: '', unit: 'min', label: '', goal: 10, period: 'dia', color: 'ocre' } }),
  edit: () => { const h = habit(ui.id), g = goalOn(h, todayKey()); go('form', { form: { id: h.id, name: h.name, unit: h.unit, label: h.label || '', goal: g.goal, period: g.period, color: h.color } }); },
  cancel: () => (ui.form.id ? go('detalle') : go('hoy')),
  detail: el => go('detalle', { id: el.dataset.id }),
  act: el => {
    const h = habit(el.dataset.id), t = todayKey();
    if (h.unit === 'min') return startTimer(h);
    if (h.unit !== 'si') return openSheet(h, t, 'add');
    record(h, t, logsOf(h.id)[t] ? 0 : 1, true); render();
  },
  pour: el => { const h = habit(el.dataset.id), ml = Number(el.dataset.v); record(h, todayKey(), ml, false, `${h.name}: +${ml} ml`); render(); },
  load: () => { const h = habit(ui.id); openSheet(h, todayKey(), 'add'); },
  day: el => openSheet(habit(ui.id), el.dataset.v, 'set'),
  dismiss: () => { db.reminded = todayKey(); save(); render(); },
  mode: el => { ui.mode = el.dataset.v; ui.anchor = null; render(); },
  prev: () => { moveAnchor(-1); render(); }, next: () => { moveAnchor(1); render(); },
  close: () => { ui.sheet = null; renderSheet(); },
  astep: el => { const step = habit(ui.sheet.id).unit === 'ml' ? 50 : 1; ui.sheet.amount = Math.max(step, ui.sheet.amount + step * Number(el.dataset.v)); renderSheet(); },
  chip: el => { ui.sheet.amount = Number(el.dataset.v); renderSheet(); },
  yes: () => { const s = ui.sheet, h = habit(s.id); record(h, s.day, logsOf(h.id)[s.day] ? 0 : 1, true); ui.sheet = null; render(); },
  erase: () => { const s = ui.sheet; record(habit(s.id), s.day, 0, true); ui.sheet = null; render(); },
  savesheet: () => {
    const s = ui.sheet, h = habit(s.id);
    if (!(s.amount > 0)) return toast('Poné una cantidad mayor a cero');
    if (s.mode === 'add') h.last = s.amount;
    record(h, s.day, s.amount, s.mode === 'set');
    if (s.timer) db.timer = null, save();
    ui.sheet = null;
    if (s.timer) go('hoy'); else render();
  },
  pause: () => { const t = db.timer; if (t.since) { t.acc += Date.now() - t.since; t.since = null; } else t.since = Date.now(); save(); render(); },
  discard: () => { const before = db.timer; db.timer = null; save(); go('hoy'); toast('Cronómetro descartado', () => { db.timer = before; }); },
  manual: () => { const h = habit(db.timer.id), day = db.timer.day; openSheet(h, day, 'add', Math.max(1, Math.round(elapsedMin()))); ui.sheet.timer = true; },
  stop: () => {
    const h = habit(db.timer.id), day = db.timer.day, m = Math.round(elapsedMin()), g = goalOn(h, day);
    // Si parece olvidado, preguntar antes de guardar.
    if (m > (g.period === 'dia' ? g.goal * 3 : Math.max(180, g.goal))) { openSheet(h, day, 'add', g.period === 'dia' ? g.goal : 30); ui.sheet.timer = true; toast(`El cronómetro marcó ${fmt(h, m)}. ¿Cuánto fue?`); return; }
    db.timer = null;
    if (m < 1) { save(); go('hoy'); return toast('Menos de un minuto, no se guardó'); }
    record(h, day, m); go('hoy');
  },
  unit: el => { readForm(); const f = ui.form; f.unit = el.dataset.v; f.goal = { min: 10, pag: 10, veces: 1, rep: 20, si: 3, ml: 2000, otra: 5 }[f.unit]; f.period = f.unit === 'si' ? 'semana' : 'dia'; render(); },
  period: el => { readForm(); ui.form.period = el.dataset.v; render(); },
  color: el => { readForm(); ui.form.color = el.dataset.v; render(); },
  gstep: el => { readForm(); const step = ui.form.unit === 'ml' ? 250 : 1; ui.form.goal = Math.max(step, Number(ui.form.goal || 0) + step * Number(el.dataset.v)); render(); },
  submit: () => {
    readForm();
    const f = ui.form, goal = Number(f.goal), name = f.name.trim(), t = todayKey();
    if (!name) return toast('Ponele un nombre');
    if (!(goal > 0)) return toast('La meta tiene que ser mayor a cero');
    if (f.unit === 'si' && goal > { dia: 1, semana: 7, mes: 31 }[f.period]) return toast('La meta no entra en ese período');
    const next = { from: t, goal, period: f.period };
    if (f.id) {
      const h = habit(f.id), cur = goalOn(h, t);
      Object.assign(h, { name, color: f.color, label: f.label.trim() });
      if (cur.goal !== goal || cur.period !== f.period) h.goals = [...h.goals.filter(g => g.from < t), next];
      save(); go('detalle');
    } else {
      db.habits.push({ id: `h${Date.now().toString(36)}`, name, unit: f.unit, label: f.label.trim(), color: f.color, icon: f.unit === 'ml' ? 'agua' : 'otro', start: t, goals: [next] });
      save(); go('hoy');
    }
  },
  archive: () => { const h = habit(ui.form.id); h.archived = true; if (db.timer && db.timer.id === h.id) db.timer = null; save(); go('hoy'); toast(`${h.name}: archivado`, () => { h.archived = false; }); },
  restore: el => { habit(el.dataset.id).archived = false; save(); render(); },
  move: el => {
    const list = active(), i = list.findIndex(h => h.id === el.dataset.id), other = list[i + Number(el.dataset.v)];
    const a = db.habits.indexOf(list[i]), b = db.habits.indexOf(other);
    [db.habits[a], db.habits[b]] = [db.habits[b], db.habits[a]]; save(); render();
  },
  export: exportData
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) actions[el.dataset.a](el);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'amount') return;
  const s = ui.sheet, h = habit(s.id);
  s.amount = Number(e.target.value.replace(/\D/g, ''));
  $('#preview').textContent = '';
  $('#preview').innerHTML = preview(h, s, (db.logs[h.id] || {})[s.day] || 0);
});
document.addEventListener('change', e => {
  if (e.target.id === 'import' && e.target.files[0]) importData(e.target.files[0]);
  if (e.target.id === 'day' && e.target.value && e.target.value <= todayKey()) {
    const s = ui.sheet;
    openSheet(habit(s.id), e.target.value, 'add', s.amount); ui.sheet.timer = s.timer;
  }
});
// Al volver a la app puede haber cambiado el día.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !ui.sheet && ui.view !== 'form') render(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
save();
if (db.timer) ui.view = 'timer';
render();
