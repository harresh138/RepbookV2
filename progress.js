import { localDate, displayWeight } from './model.js';
import { esc, button, clockTime, icon } from './views.js';

function totals(history) {
  const exercises = history.flatMap(workout => workout.exercises);
  const sets = exercises.flatMap(exercise => exercise.sets);
  const volume = exercises.reduce((total, exercise) => total + exercise.sets.reduce((sum, set) =>
    sum + (exercise.type === 'weighted' ? (set.weight ?? 0) * (set.reps ?? 0) : 0), 0), 0);
  return {
    sessions: history.length, sets: sets.length, volume,
    duration: history.reduce((total, workout) => total + workout.duration, 0)
  };
}

const format = value => value.toLocaleString(undefined, { maximumFractionDigits: 1 });
const metric = (label, value) => `<div class="metric"><strong>${esc(value)}</strong><span>${label}</span></div>`;

export function weekCard(log) {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const workouts = log.history.filter(workout => workout.date >= monday.getTime() && workout.date <= Date.now());
  const week = totals(workouts);
  const bars = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const count = workouts.filter(workout => localDate(workout.date) === localDate(date.getTime())).length;
    return `<div class="day-bar" title="${localDate(date)} · ${count} workouts">
      <div class="bar-track"><span style="height:${Math.min(100, count * 33)}%"></span></div><b>${day}</b></div>`;
  }).join('');
  return `<section class="card week-card">
    <div class="section-heading"><h2>This week</h2><a href="#progress" aria-label="Open progress">${icon('arrow')}</a></div>
    <div class="week-stats">${metric('Workouts', week.sessions)}${metric('Sets', week.sets)}${metric('Minutes', Math.floor(week.duration / 60000))}</div>
    <div class="week-bars">${bars}</div>
  </section>`;
}

export function exerciseStats(history, exercise, unit) {
  const matches = [...history].sort((a, b) => b.date - a.date).flatMap(workout =>
    workout.exercises.filter(item => item.sourceId === exercise.id).map(item => ({ date: workout.date, ...item })));
  const sets = matches.flatMap(entry => entry.sets).filter(set => set.kind !== 'warmup');
  const weights = sets.filter(set => set.weight != null && exercise.type === 'weighted');
  const best = Math.max(0, ...weights.map(set => set.weight));
  const estimate = Math.max(0, ...weights.filter(set => set.reps > 0 && set.reps <= 10)
    .map(set => set.reps === 1 ? set.weight : set.weight * (1 + set.reps / 30)));
  const reps = Math.max(0, ...sets.map(set => set.reps ?? 0));
  const seconds = Math.max(0, ...sets.map(set => set.seconds ?? 0));
  const distance = Math.max(0, ...sets.map(set => set.distance ?? 0));
  const values = [metric('Sessions', matches.length), metric('Sets', sets.length)];
  if (reps) values.push(metric('Most reps', reps));
  if (seconds) values.push(metric('Longest time', clockTime(seconds * 1000)));
  if (distance) values.push(metric('Longest distance', distance + ' m'));
  if (best) values.push(metric('Heaviest', displayWeight(best, unit) + ' ' + unit));
  if (estimate) values.push(metric('Est. 1RM', format(displayWeight(estimate, unit)) + ' ' + unit));
  return `<div class="stat-grid">${values.join('')}</div>
    <h3>Previous workouts</h3>
    ${matches.map(entry => `<div class="stat-row"><b>${new Date(entry.date).toLocaleDateString()}</b>
       <span>${entry.sets.map(set => setLabel(set, unit)).join(' · ')}</span></div>`).join('') || '<p>No sets logged yet.</p>'}`;
}

export function setLabel(set, unit) {
  return [
    set.weight == null ? '' : displayWeight(set.weight, unit) + ' ' + unit,
    set.reps == null ? '' : set.reps + ' reps',
    set.seconds == null ? '' : clockTime(set.seconds * 1000),
    set.distance == null ? '' : set.distance + ' m',
    set.rpe == null ? '' : 'RPE ' + set.rpe
  ].filter(Boolean).join(' × ') || 'Completed';
}

export function progressView(log, range) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  if (range === 'year') start.setMonth(0);
  if (range === 'all') start.setTime(0);
  const history = log.history.filter(workout => workout.date >= start.getTime() && workout.date <= now.getTime());
  const total = totals(history);
  const muscles = new Map();
  const movements = new Map();
  for (const exercise of history.flatMap(workout => workout.exercises)) {
    const count = exercise.sets.filter(set => set.kind !== 'warmup').length;
    muscles.set(exercise.muscle, (muscles.get(exercise.muscle) ?? 0) + count);
    const entry = movements.get(exercise.sourceId) ?? { name: exercise.name, count: 0 };
    entry.count += count;
    movements.set(exercise.sourceId, entry);
  }
  const ordered = [...muscles].sort((a, b) => b[1] - a[1]);
  const max = ordered[0]?.[1] || 1;
  const unit = log.settings.unit;
  return `<header class="page-heading"><h1>Progress</h1>
    <select data-field="stats-range" aria-label="Report period">${[['month', 'This month'], ['year', 'This year'], ['all', 'All time']].map(([value, label]) =>
      `<option value="${value}" ${range === value ? 'selected' : ''}>${label}</option>`).join('')}</select></header>
    <div class="stat-grid summary">
      ${metric('Workouts', total.sessions)}${metric('Sets', total.sets)}
      ${metric('Duration', clockTime(total.duration))}${metric('Volume (' + unit + ')', format(displayWeight(total.volume, unit)))}
    </div>
    <div class="dashboard">
      <section class="card report"><h2>Sets by muscle</h2>
        ${ordered.map(([name, count]) => `<div class="stat-row"><b>${esc(name)}</b><div class="muscle-track"><span style="width:${count / max * 100}%"></span></div><strong>${count}</strong></div>`).join('') || '<p>Log a workout to see your muscle breakdown.</p>'}
      </section>
      ${weekCard(log)}
      <section class="card report"><h2>Exercise records</h2>
        ${[...movements].sort((a, b) => b[1].count - a[1].count).map(([id, entry]) =>
          button('exercise-details', entry.name + ' · ' + entry.count + ' sets', 'chart', 'quiet', `data-id="${esc(id)}"`)).join('') || '<p>Exercise records appear here after your first workout.</p>'}
      </section>
      <section class="card report"><h2>Measurements</h2>
        ${button('measure', 'Add measurement', 'plus')}
        ${[...log.measurements].sort((a,b) => b.date - a.date).map(item => `<div class="stat-row"><div><b>${esc(item.name)}</b><p>${localDate(item.date)}</p></div><strong>${item.value} ${item.unit}</strong>
          ${button('remove-measure', 'Delete', '', 'quiet', `data-id="${esc(item.id)}"`)}</div>`).join('')}
      </section>
    </div>`;
}

export function calendar(history, month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const dates = new Set(history.map(workout => localDate(workout.date)));
  const cells = Array.from({ length: days }, (_, index) => {
    const day = index + 1;
    const date = localDate(new Date(first.getFullYear(), first.getMonth(), day).getTime());
    return `<button type="button" class="${dates.has(date) ? 'has-workout' : ''}" data-action="pick-day" data-date="${date}" ${dates.has(date) ? '' : 'disabled'}>${day}</button>`;
  });
  return `<div class="section-heading">${button('prev-month', '‹', '', 'secondary')}
    <h3>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>${button('next-month', '›', '', 'secondary')}</div>
    <div class="calendar">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(day => `<b>${day}</b>`).join('')}
    ${'<span></span>'.repeat(offset)}${cells.join('')}</div>`;
}
