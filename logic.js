// Fechas y cálculo de metas. Sin DOM, para poder probarlo aparte.
const CUTOFF_HOURS = 3; // lo cargado antes de las 3 cuenta para el día anterior
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const todayKey = (now = new Date()) => key(new Date(now.getTime() - CUTOFF_HOURS * 3600e3));
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const weekStart = k => addDays(k, -((parse(k).getDay() + 6) % 7));
const daysInMonth = k => { const d = parse(k); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
const monthDays = k => Array.from({ length: daysInMonth(k) }, (_, i) => `${k.slice(0, 7)}-${pad(i + 1)}`);
const weekDays = k => Array.from({ length: 7 }, (_, i) => addDays(weekStart(k), i));

// Meta vigente un día dado: los cambios no reescriben el pasado.
function goalOn(h, k) {
  let g = h.goals[0];
  for (const x of h.goals) if (x.from <= k) g = x;
  return g;
}
const dailyShare = (h, k) => { const g = goalOn(h, k); return g.goal / (g.period === 'dia' ? 1 : g.period === 'semana' ? 7 : daysInMonth(k)); };
// Meta acumulada de los días dados, contando solo desde que existe el hábito y hasta hoy.
const goalFor = (h, days, today) => days.reduce((s, k) => (k >= h.start && k <= today ? s + dailyShare(h, k) : s), 0);
const sumFor = (logs, days) => days.reduce((s, k) => s + (logs[k] || 0), 0);
const periodDays = (period, k) => (period === 'dia' ? [k] : period === 'semana' ? weekDays(k) : monthDays(k));

if (typeof module !== 'undefined') module.exports = { key, parse, todayKey, addDays, weekStart, daysInMonth, monthDays, weekDays, goalOn, goalFor, sumFor, periodDays };
