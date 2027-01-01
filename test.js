// node test.js
const assert = require('assert'), L = require('./logic.js');
const h = { start: '2027-01-01', goals: [{ from: '2027-01-01', goal: 20, period: 'dia' }] };
assert.strictEqual(L.todayKey(new Date(2027, 0, 2, 1, 0)), '2027-01-01');
assert.strictEqual(L.todayKey(new Date(2027, 0, 2, 3, 0)), '2027-01-02');
assert.strictEqual(L.weekStart('2027-01-01'), '2026-12-28');
assert.strictEqual(L.goalFor(h, L.monthDays('2027-01-01'), '2027-01-14'), 280);
assert.strictEqual(L.goalFor({ ...h, start: '2027-01-10' }, L.monthDays('2027-01-01'), '2027-01-14'), 100);
const changed = { start: h.start, goals: [...h.goals, { from: '2027-01-08', goal: 30, period: 'dia' }] };
assert.strictEqual(L.goalFor(changed, L.monthDays('2027-01-01'), '2027-01-14'), 7 * 20 + 7 * 30);
const gym = { start: '2027-01-04', goals: [{ from: '2027-01-04', goal: 3, period: 'semana' }] };
assert.strictEqual(Math.round(L.goalFor(gym, L.weekDays('2027-01-04'), '2027-01-31')), 3);
console.log('ok');
