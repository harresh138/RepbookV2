import { builtInExercises, elapsedWorkout, equipment, remainingRest } from './model.js';

import { templates, tracking, muscles, setTypes } from './catalog.js';
import { displayWeight, localDate } from './model.js';

const paths = {
  bolt: '<path d="M14 2 3 14h8l-1 8 11-13h-8z" fill="currentColor"/>',
  chart: '<path d="M4 20v-6m7 6V4m7 16V9M2 20h20" stroke-width="2.3"/>',
  library: '<path d="M5 4h4v16H5zM10 4h4v16h-4zM16 5l3-1 3 15-3 1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 14h2m4 0h2"/>',
  star: '<path d="m12 3 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1Z"/>',
  link: '<path d="M9 15l6-6M10 6l2-2a5 5 0 0 1 7 7l-2 2M14 18l-2 2a5 5 0 0 1-7-7l2-2"/>',
  routines: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M8 11h8m-8 4h5"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V5m0 7h7m2-5v5l3 2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-.7 2.5-2.5.8-2.3-.6-1.5 2.6 1.8 1.9v2.6L2 15l1.5 2.6 2.4-.6 2.4 1 .7 2.5h3l.8-2.5 2.5-1 2.4.6 1.5-2.6-1.8-2.1v-2.6l1.8-1.9-1.5-2.6-2.4.6-2.5-.8L12 3Z" transform="translate(1 0)"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  weights: '<path d="M7 12h10M3 10v4m18-4v4M5 7h3v10H5zm11 0h3v10h-3z"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  pause: '<path d="M9 5H6v14h3zm9 0h-3v14h3z"/>',
  edit: '<path d="m4 20 4-.8L19 8l-3-3L5 16zM14 7l3 3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M9 4h6M6 7l1 13h10l1-13M10 10v6m4-6v6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  timer: '<circle cx="12" cy="14" r="7"/><path d="M10 3h4m-2 0v4m5 1 2-2m-7 5v4l2 1"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6m-3-3h6"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M5 16v4h14v-4"/>'
};

export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

export function button(action, label, symbol, style = 'secondary', attributes = '') {
  return `<button type="button" class="button ${style}" data-action="${action}" ${attributes}>${symbol ? icon(symbol) : ''}<span>${esc(label)}</span></button>`;
}

export function iconButton(action, label, symbol, attributes = '') {
  return `<button type="button" class="icon-button" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${attributes}>${icon(symbol)}</button>`;
}

const attr = (key, value) => `data-${key}="${esc(value)}"`;
const selected = (value, current) => value === current ? ' selected' : '';
const plural = (number, noun) => `${number} ${noun}${number === 1 ? '' : 's'}`;
const dateLabel = value => new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export function clockTime(milliseconds, round = Math.floor) {
  const seconds = round(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const padding = value => String(value).padStart(2, '0');
  return hours ? `${hours}:${padding(minutes)}:${padding(seconds % 60)}` : `${padding(minutes)}:${padding(seconds % 60)}`;
}

function resumeCard(active) {
  return active ? `<article class="resume-card">
    <span class="tile-icon">${icon('play')}</span>
    <div><p class="eyebrow">UNFINISHED WORKOUT</p><h2>${esc(active.name)}</h2></div>
    ${button('resume-session', 'Resume workout', 'arrow', 'primary')}
  </article>` : '';
}

export const choices = (values, current) => values.map(value =>
  `<option value="${esc(value)}"${selected(value, current)}>${esc(value)}</option>`).join('');
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function templateCards(items) {
  return items.map(([name, exercises], index) => `<button type="button" class="template-card theme-${index % 3}"
    data-action="template" data-id="${esc(name)}">
    <span class="gear gear-${index % 3}" aria-hidden="true"></span>
    <span class="template-copy"><strong>${esc(name)}</strong><small>${plural(exercises.length, 'exercise')}</small></span>
    <span class="round-arrow">${icon('arrow')}</span>
  </button>`).join('');
}

export function templateLibrary() {
  return `<div class="template-list">${templateCards(templates)}</div>`;
}

export function routinesView(log, week, folder) {
  const visible = log.routines.filter(routine => !folder || folder === routine.folder);
  const cards = visible.map((routine, index) => {
    const id = attr('id', routine.id);
    const names = routine.exercises.slice(0, 3).map(exercise => esc(exercise.name)).join(' · ');
    const more = routine.exercises.length > 3 ? ` · +${routine.exercises.length - 3} more` : '';
    const group = log.folders.find(item => item.id === routine.folder)?.name;
    const day = routine.day != null ? days[routine.day] : '';
    return `<article class="card routine-card theme-${index % 3}">
      <div class="routine-title"><span class="tile-icon small">${icon('weights')}</span>
        <div><h3>${esc(routine.name)}</h3><p>${[plural(routine.exercises.length, 'exercise'), group, day].filter(Boolean).map(esc).join(' · ')}</p></div>
      </div>
      ${routine.description ? `<p class="preserve">${esc(routine.description)}</p>` : ''}
      ${names ? `<p class="exercise-preview">${names}${more}</p>` : ''}
      <div class="routine-actions">
        ${button('start', 'Start workout', 'play', 'primary', id + (routine.exercises.length ? '' : ' disabled'))}
        <div class="row tight">
          ${iconButton('edit-routine', 'Edit ' + routine.name, 'edit', id)}
          ${iconButton('duplicate', 'Duplicate ' + routine.name, 'copy', id)}
          ${iconButton('delete-routine', 'Delete ' + routine.name, 'trash', id)}
        </div>
      </div>
    </article>`;
  }).join('');
  const scheduled = log.routines.filter(routine => routine.day === new Date().getDay());
  return `<section class="hero">
    <div class="hero-copy">
      <h1>Workout <em>hub</em></h1>
      <div class="hero-actions">
        ${log.active ? button('resume-session', 'Resume workout', 'play', 'primary') :
          button('empty-workout', 'Start empty workout', 'play', 'primary')}
        ${button('new-routine', 'New routine', 'plus')}
      </div>
    </div>
  </section>
  ${scheduled.length && !log.active ? `<div class="scheduled"><strong>Today</strong>
    ${scheduled.map(routine => button('start', routine.name, 'play', 'secondary', attr('id', routine.id) + (routine.exercises.length ? '' : ' disabled'))).join('')}</div>` : ''}
  <div class="dashboard home-grid">
    <div class="home-left">
      <section class="routine-list">
        <div class="section-heading"><h2>My routines</h2>
          <div class="row tight">
            ${log.folders.length ? `<select data-field="folder-filter" aria-label="Filter routines by folder">
              <option value="">All folders</option>${log.folders.map(item => `<option value="${esc(item.id)}"${selected(item.id, folder)}>${esc(item.name)}</option>`).join('')}</select>` : ''}
            ${button('folders', 'Folders', 'folder', 'quiet')}
          </div>
        </div>
        ${cards || `<div class="card empty-inline"><span>${folder ? 'This folder is empty.' : 'No saved routines yet.'}</span>
          ${button('new-routine', 'Create routine', 'plus', 'quiet')}</div>`}
      </section>
      <section class="templates">
        <div class="section-heading"><h2>Routine templates</h2>
          ${button('templates', 'See all', 'arrow', 'quiet')}</div>
        <div class="template-grid">${templateCards(templates.slice(0, 3))}</div>
      </section>
    </div>
    <aside class="dashboard-tools">${week}
      <a href="#library" class="card library-card">
        <span class="tile-icon">${icon('library')}</span>
        <div><h3>Exercise library</h3><p>${plural(builtInExercises.length + log.exercises.length, 'exercise')}</p></div>${icon('arrow')}
      </a>
    </aside>
  </div>`;
}

export function historyView(log, day, query) {
  const cards = [...log.history].filter(workout => (!day || day === localDate(workout.date)) &&
    [workout.name, ...workout.exercises.map(ex => ex.name)].some(name => name.toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => b.date - a.date).map(workout => {
    const id = attr('id', workout.id);
    const count = workout.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
    return `<article class="card history-card">
      <div><h3>${esc(workout.name)}</h3><p>${dateLabel(workout.date)} · ${clockTime(workout.duration)} · ${plural(count, 'completed set')}</p></div>
      <div class="row tight">${button('view-history', 'View workout', 'arrow', 'secondary', id)}
        ${iconButton('delete-history', 'Delete ' + workout.name, 'trash', id)}</div>
    </article>`;
  }).join('');
  return `<header class="page-heading"><h1>History</h1>
    <div class="row">${button('calendar', 'Calendar', 'calendar')}${button('log-past', 'Log past workout', 'plus', 'primary')}</div></header>
    <div class="row history-filter"><input type="search" data-field="history-search" value="${esc(query)}" placeholder="Search workouts or exercises" aria-label="Search workouts">
      ${day ? button('clear-day', day + ' ×', '', 'secondary') : ''}</div>
    ${resumeCard(log.active)}
    <section class="routine-list" aria-labelledby="history-heading">
      <div class="section-heading"><h2 id="history-heading">Saved workouts</h2><span>${plural(log.history.filter(item => !day || localDate(item.date) === day).length, 'workout')}</span></div>
      ${cards || `<div class="empty-state card"><span class="tile-icon large">${icon('history')}</span>
        <h3>${query || day ? 'No matches' : 'No saved workouts yet'}</h3><p>${query || day ? 'Try another search.' : 'Finished workouts will appear here.'}</p>
        <a href="#routines" class="button secondary">${icon('back')}Back to routines</a></div>`}
    </section>`;
}

function numberInput(label, field, value, max, attributes = '', step = '1') {
  return `<input type="number" inputmode="${step === '1' ? 'numeric' : 'decimal'}" min="0" max="${max}" step="${step}"
    aria-label="${esc(label)}" data-field="${field}" placeholder="–" value="${esc(value)}" ${attributes}>`;
}

function exerciseCard(exercise, index, length, active, log) {
  const ex = attr('exercise', exercise.id);
  const unit = log.settings.unit;
  const weighted = ['weighted', 'assisted', 'timed'].includes(exercise.type);
  const timed = ['timed', 'duration', 'distance'].includes(exercise.type);
  const distance = exercise.type === 'distance';
  const weightLabel = exercise.type === 'assisted' ? 'Assist (' + unit + ')' :
    exercise.equipment === 'Dumbbell' ? unit + ' per dumbbell' : 'Weight (' + unit + ')';
  const repsLabel = exercise.arms === 'single' ? 'Reps per arm' : 'Reps';
  const previous = [...log.history].sort((a,b) => b.date - a.date).flatMap(workout => workout.exercises)
    .find(source => source.sourceId === exercise.sourceId);
  const pin = log.pinned.find(item => item.id === exercise.sourceId)?.text;
  const rows = exercise.sets.map((set, setIndex) => {
    const setAttrs = ex + ' ' + attr('set', set.id);
    const label = `${exercise.name}, Set ${setIndex + 1}`;
    const completionLabel = `${set.completed ? 'Unmark' : 'Complete'} set ${setIndex + 1} for ${exercise.name}`;
    const prior = previous?.sets[setIndex];
    const timer = log.active?.stopwatch;
    const running = active && timer?.setId === set.id && timer.exerciseId === exercise.id;
    const past = prior ? [prior.weight == null ? '' : displayWeight(prior.weight, unit) + ' ' + unit,
      prior.reps == null ? '' : prior.reps + ' reps', prior.seconds == null ? '' : prior.seconds + ' s',
      prior.distance == null ? '' : prior.distance + ' m'].filter(Boolean).join(' × ') : '';
    return `<div class="set-row ${set.completed ? 'completed' : ''}">
      <button type="button" class="set-number" data-action="set-type" ${setAttrs} title="${setTypes[set.kind]} set" aria-label="${label}, ${setTypes[set.kind]} set">
        ${set.kind === 'normal' ? setIndex + 1 : setTypes[set.kind][0]}</button>
      ${weighted ? numberInput(label + ' ' + weightLabel, 'weight', displayWeight(set.weight, unit), 100000, setAttrs, 'any') : ''}
      ${distance ? numberInput(label + ' distance in metres', 'distance', set.distance, 100000, setAttrs, 'any') : ''}
      ${timed ? numberInput(label + ' seconds', 'seconds', set.seconds, 86400, setAttrs) :
        numberInput(label + ' ' + repsLabel, 'reps', set.reps, 10000, setAttrs)}
      ${active ? iconButton('complete-set', completionLabel, 'check',
        `${setAttrs} aria-pressed="${set.completed}" ${exercise.skipped && !set.completed ? 'disabled' : ''}`) :
        numberInput(label + ' rest override in seconds', 'set-rest', set.rest, 86400, setAttrs)}
      ${iconButton('remove-set', 'Remove set ' + (setIndex + 1) + ' from ' + exercise.name, 'close', setAttrs)}
      <div class="set-extra">
        ${past ? `<span>Last · ${esc(past)}</span>` : ''}
        ${!timed && log.settings.rpe ? `<label>RPE ${numberInput(label + ' RPE', 'rpe', set.rpe, 10, setAttrs, 'any')}</label>` : ''}
        ${!timed && !active ? `<label>Max reps ${numberInput(label + ' upper rep target', 'targetMax', set.targetMax, 10000, setAttrs)}</label>` : ''}
        ${active && !timed && set.targetMax != null ? `<span>Target ${set.reps ?? '–'}–${set.targetMax}</span>` : ''}
        ${active && timed ? button('stopwatch', running ? 'Stop' : 'Time set', 'timer', 'quiet', setAttrs) : ''}
        ${running ? '<strong data-clock="stopwatch"></strong>' : ''}
      </div>
    </div>`;
  }).join('');
  const controls = (active ? button('skip-exercise', exercise.skipped ? 'Unskip' : 'Skip', '', 'secondary', ex) : '') +
    iconButton('move-up', 'Move ' + exercise.name + ' up', 'up', ex + (index === 0 ? ' disabled' : '')) +
    iconButton('move-down', 'Move ' + exercise.name + ' down', 'down', ex + (index === length - 1 ? ' disabled' : ''));
  const config = `<div class="config-grid">
      <label>Tracking<select data-field="type" ${ex}>
        ${Object.entries(tracking).map(([value, label]) => `<option value="${value}"${selected(value, exercise.type)}>${label}</option>`).join('')}
      </select></label>
      ${timed ? '' : `<label>Arm mode<select data-field="arms" ${ex}>
        <option value="two"${selected('two', exercise.arms)}>Two-arm / other</option>
        <option value="single"${selected('single', exercise.arms)}>Single-arm</option>
      </select></label>`}
      <label>Rest (sec)${numberInput('Default rest in seconds for ' + exercise.name, 'default-rest', exercise.rest, 86400, ex)}</label>
    </div>`;
  return `<article class="card exercise-card ${active ? 'logging-card' : ''}">
    <div class="exercise-header">
      <div><h3>${esc(exercise.name)}</h3><p>${esc(exercise.equipment)} · ${esc(exercise.muscle)}${exercise.skipped ? ' · Skipped' : ''}${exercise.group ? ' · Superset ' + esc(exercise.group) : ''}</p></div>
      <div class="row tight">${controls}${iconButton('remove-exercise', 'Remove ' + exercise.name, 'trash', ex)}</div>
    </div>
    <div class="exercise-tools">
      ${button('exercise-details', 'Details', 'chart', 'quiet', attr('id', exercise.sourceId))}
      ${button('replace', 'Replace', 'copy', 'quiet', ex)}
      ${button('superset', 'Superset', 'link', 'quiet', ex)}
      ${weighted && exercise.type === 'weighted' ? button('warmup', 'Warm-up', 'bolt', 'quiet', ex) : ''}
      ${exercise.equipment === 'Barbell' ? button('plates', 'Plates', 'weights', 'quiet', ex) : ''}
    </div>
    ${pin ? `<p class="pin">${icon('star')}${esc(pin)}</p>` : ''}
    ${active ? '' : config}
    <div class="${weighted || distance ? 'weighted' : 'bodyweight'}">
      <div class="set-row set-labels"><span>Set</span>${weighted ? `<span>${weightLabel}</span>` : ''}${distance ? '<span>Metres</span>' : ''}
        <span>${timed ? 'Seconds' : repsLabel}</span><span>${active ? 'Done' : 'Rest (sec)'}</span><span></span></div>
      ${rows || '<p class="empty-sets">No sets yet.</p>'}
    </div>
    <div class="exercise-footer">
      ${button('add-set', 'Add set', 'plus', 'secondary', ex)}
      ${active ? button('set-rest', 'Set rest overrides', 'timer', 'quiet', ex + (exercise.sets.length ? '' : ' disabled')) : ''}
    </div>
    ${active ? config : ''}
    <label class="notes-label">Exercise notes <span>Optional</span>
      <textarea rows="2" maxlength="2000" data-field="notes" ${ex} placeholder="Add a note">${esc(exercise.notes)}</textarea>
    </label>
  </article>`;
}

export function editorView(routine, log) {
  return `<a class="back-link" href="#routines">${icon('back')}Routines</a>
    <header class="page-heading"><div><h1>Edit routine</h1><p>Changes are saved as you make them.</p></div>
      <a class="button primary" href="#routines">${icon('check')}Done</a></header>
    <div class="card form-card">
      <label>Routine name<input data-field="routine-name" maxlength="100" value="${esc(routine.name)}"></label>
      <div class="form-pair">
        <label>Folder<select data-field="routine-folder"><option value="">No folder</option>
          ${log.folders.map(item => `<option value="${esc(item.id)}"${selected(item.id, routine.folder)}>${esc(item.name)}</option>`).join('')}</select></label>
        <label>Day<select data-field="routine-day"><option value="">Any day</option>
          ${days.map((label, day) => `<option value="${day}"${selected(day, routine.day)}>${label}</option>`).join('')}</select></label>
      </div>
      <label>Description <span>Optional</span><textarea rows="2" maxlength="1000" data-field="description" placeholder="Add a description">${esc(routine.description)}</textarea></label>
    </div>
    <div class="section-heading editor-section"><h2>Exercises</h2>
      ${button('add-exercise', 'Add exercise', 'plus')}
    </div>
    <div class="exercise-list">${routine.exercises.map((exercise, index) => exerciseCard(exercise, index, routine.exercises.length, false, log)).join('') ||
      '<div class="card empty-inline">Add an exercise from the library to set up your routine.</div>'}</div>`;
}

export function workoutView(active, log) {
  const settings = log.settings;
  const count = active.exercises.reduce((total, exercise) => total + exercise.sets.filter(set => set.completed).length, 0);
  const paused = active.runningSince === null;
  return `<a class="back-link" href="#routines">${icon('back')}Routines</a>
    <header class="page-heading workout-heading"><div><h1>${esc(active.name)}</h1>
      <p><span class="workout-time" data-clock="elapsed">${clockTime(elapsedWorkout(active))}</span>
      · ${plural(count, 'completed set')}${paused ? ' · Paused' : ''}</p></div>
      <div class="row">${button('pause-workout', paused ? 'Resume' : 'Pause', paused ? 'play' : 'pause')}
      ${button('finish', 'Finish', 'check', 'primary')}</div></header>
    <details class="workout-info">
      <summary>Workout name &amp; notes</summary><div class="card form-card">
      <label>Workout name<input data-field="routine-name" maxlength="100" value="${esc(active.name)}"></label>
      <label>Workout notes<textarea rows="1" maxlength="2000" data-field="workout-notes" placeholder="Add a note">${esc(active.notes)}</textarea></label>
    </div></details>
    <div id="rest-panel" class="rest-panel" ${settings.timerEnabled ? '' : 'hidden'}>${restView(active)}</div>
    <div class="section-heading editor-section"><h2>Exercises</h2>
      ${button('add-exercise', 'Add exercise', 'plus')}
    </div>
    <div class="exercise-list">${active.exercises.map((exercise, index) => exerciseCard(exercise, index, active.exercises.length, true, log)).join('') ||
      '<div class="card empty-inline">Add an exercise to log more sets.</div>'}</div>
    <div class="workout-end">${button('discard', 'Discard workout', 'trash', 'danger')}</div>`;
}

export function restView(active, expired = false) {
  const rest = active.rest;
  const time = remainingRest(rest);
  const running = Boolean(rest && time > 0);
  const paused = running && rest.endsAt === null;
  return `<div class="rest-top">
    <span class="tile-icon small">${icon('timer')}</span>
    <div class="rest-title"><strong>${expired ? 'Rest complete' : 'Rest timer'}</strong>
      ${paused ? '<span>Paused</span>' : ''}</div>
    <strong class="rest-time" data-clock="rest">${clockTime(time, Math.ceil)}</strong>
    ${button('custom-rest', 'Custom', '', 'secondary')}
  </div>
  ${running ? `<div class="timer-controls">
    ${button('rest-minus', '−15 sec', '', 'quiet')}
    ${button('rest-plus', '+15 sec', '', 'quiet')}
    ${button('rest-pause', paused ? 'Resume rest' : 'Pause rest', '', 'quiet')}
    ${button('rest-skip', 'Skip', '', 'quiet')}
    ${button('rest-cancel', 'Cancel', '', 'quiet')}
  </div>` : ''}`;
}

export const equipmentOptions = current => equipment.map(gear => `<option${selected(gear, current)}>${esc(gear)}</option>`).join('');

export function libraryFilters(library) {
  return `<div class="library-filters">
    <label class="search-label">Search by name<span>${icon('search')}<input type="search" placeholder="Exercise name" data-field="search" value="${esc(library.query)}"></span></label>
    <label>Equipment<select data-field="equipment-filter"><option value="">All equipment</option>${equipmentOptions(library.gear)}</select></label>
    <label>Muscle<select data-field="muscle-filter"><option value="">All muscles</option>${choices(muscles, library.muscle)}</select></label>
  </div>`;
}

export function libraryResults(log, query, gear, adding, muscle) {
  const exercises = [...builtInExercises, ...log.exercises].filter(exercise =>
    (!muscle || exercise.muscle === muscle) && (!gear || exercise.equipment === gear) && exercise.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  ).sort((a, b) => {
    const term = query.trim().toLowerCase();
    const rank = item => item.name.toLowerCase() === term ? 0 : item.name.toLowerCase().startsWith(term) ? 1 : 2;
    return rank(a) - rank(b) || a.name.localeCompare(b.name);
  });
  return exercises.map(exercise => {
    const custom = log.exercises.includes(exercise);
    const id = attr('id', exercise.id);
    return `<article class="library-result">
      <div><strong>${esc(exercise.name)}</strong><span>${esc(exercise.equipment)} · ${esc(exercise.muscle ?? 'Other')}${custom ? ' · Custom' : ''}</span></div>
      <div class="row tight">
        ${iconButton('exercise-details', 'Details for ' + exercise.name, 'chart', id)}
        ${custom ? iconButton('edit-custom', 'Edit ' + exercise.name, 'edit', id) + iconButton('delete-custom', 'Delete ' + exercise.name, 'trash', id) : ''}
        ${adding ? iconButton('pick-exercise', 'Add ' + exercise.name, 'plus', id) : ''}
      </div>
    </article>`;
  }).join('') || '<p class="empty-inline">No matching exercises.</p>';
}

export function historyDetails(workout, unit) {
  const id = attr('id', workout.id);
  return `<p class="dialog-meta">${dateLabel(workout.date)} · ${clockTime(workout.duration)}</p>
    <p class="preserve">${esc(workout.notes)}</p>
    <div class="row">
      ${button('edit-history', 'Edit', 'edit', 'secondary', id)}
      ${button('repeat', 'Repeat', 'play', 'primary', id)}
      ${button('save-as-routine', 'Save routine', 'copy', 'secondary', id)}
      ${button('share-workout', 'Share', 'upload', 'secondary', id)}
    </div>
    <div class="history-details">${workout.exercises.map(exercise => {
      const countLabel = exercise.arms === 'single' ? 'reps per arm' : 'reps';
      const weightLabel = exercise.equipment === 'Dumbbell' ? unit + ' per dumbbell' : unit;
      const rows = exercise.sets.map(set => {
        const values = [set.weight == null ? '' : displayWeight(set.weight, unit) + ' ' + weightLabel,
          set.reps == null ? '' : set.reps + ' ' + countLabel, set.seconds == null ? '' : clockTime(set.seconds * 1000),
          set.distance == null ? '' : set.distance + ' m', set.rpe == null ? '' : 'RPE ' + set.rpe];
        return `<li><span>Set ${set.number} ${set.kind !== 'normal' ? setTypes[set.kind] : ''}</span>
          <span>${values.filter(Boolean).join(' · ') || 'Completed'}</span></li>`;
      }).join('');
      return `<section class="history-exercise"><h3>${esc(exercise.name)}</h3>
        ${exercise.notes ? `<p class="preserve">${esc(exercise.notes)}</p>` : ''}<ul>${rows}</ul>
      </section>`;
    }).join('') || '<p>No completed sets were recorded.</p>'}</div>`;
}
