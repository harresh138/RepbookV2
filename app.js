import {
  backupFormat, backupVersion, builtInExercises, copy, elapsedWorkout, emptyLog, equipment,
  exerciseFromLibrary, finishWorkout, newId, newSet, remainingRest, validateBackup
} from './model.js';
import { openStorage, readStorage, writeStorage } from './storage.js';
import {
  button, clockTime, editorView, equipmentOptions, esc, historyDetails, historyView, icon,
  iconButton, libraryResults, restView, routinesView, workoutView
} from './views.js';

import { templates, tracking, muscles, setTypes } from './catalog.js';
import { displayWeight, localDate, fromHistory, upgrade } from './model.js';
import { choices, libraryFilters, templateLibrary } from './views.js';
import { calendar, exerciseStats, progressView, weekCard, setLabel } from './progress.js';

const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const errorBox = document.querySelector('#error');
const toast = document.querySelector('#toast');
const connection = document.querySelector('#connection');
let log;
let db;
let revision = 0;
let dirty = false;
let saving = null;
let conflict = false;
let toastTimeout;
let library = { adding: false, query: '', gear: '', muscle: '' };
let folder = '';
let range = 'month';
let historyQuery = '';
let historyDay = '';
let calendarMonth = new Date();
let replacing = null;
let backToLibrary = false;
let detailId = null;
let confirmAction;
let beepContext;
let restExpired = false;
let offlineReady = false;
let offlineFailed = false;
let dialogReturn;

for (const target of document.querySelectorAll('[data-icon]')) target.innerHTML = icon(target.dataset.icon);

function updateConnection() {
  connection.textContent = offlineReady ? (navigator.onLine ? 'Offline ready' : 'Offline mode') :
    offlineFailed ? 'Offline setup unavailable' : 'Preparing offline access';
  connection.parentElement.classList.toggle('ready', offlineReady);
}

function notify(message) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 2600);
}

function storageError(error, opening = false) {
  conflict = error.name === 'RevisionConflict';
  const message = conflict ? error.message : error.name === 'QuotaExceededError'
    ? 'Device storage is full. Export a backup and free up space before retrying.'
    : opening ? 'RepBook2 could not open device storage. Allow website storage in your browser and reload.'
    : 'Your latest changes could not be saved. Keep this page open and retry or export a backup.';
  errorBox.innerHTML = `<span>${esc(message)}</span>${opening || conflict
    ? button('reload', 'Reload', '', 'secondary')
    : button('retry-save', 'Retry save', '', 'secondary')}`;
  errorBox.hidden = false;
}

function flush() {
  if (saving) return saving;
  if (conflict || !dirty) return Promise.resolve(!conflict);
  saving = (async () => {
    try {
      while (dirty) {
        dirty = false;
        revision = await writeStorage(db, copy(log), revision);
      }
      errorBox.hidden = true;
      return true;
    } catch (error) {
      dirty = true;
      storageError(error);
      return false;
    } finally {
      saving = null;
    }
  })();
  return saving;
}

function save() {
  dirty = true;
  return flush();
}

function route() {
  const hash = location.hash.slice(1);
  if (hash === 'progress' || hash === 'library') return { name: hash };
  if (hash === 'history') return { name: 'history' };
  if (hash === 'workout' && log.active) return { name: 'workout', item: log.active };
  if (hash.startsWith('routine/')) {
    const item = log.routines.find(routine => encodeURIComponent(routine.id) === hash.slice(8));
    if (item) return { name: 'editor', item };
  }
  return { name: 'routines' };
}

function openRoute(hash) {
  if (location.hash === '#' + hash) render();
  else location.hash = hash;
}

function render() {
  const { name, item } = route();
  document.querySelector('#shell').classList.toggle('workout-shell', name === 'workout');
  for (const link of document.querySelectorAll('[data-nav]')) {
    const current = link.dataset.nav === name || (name === 'editor' && link.dataset.nav === 'routines');
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (name === 'workout') main.innerHTML = workoutView(item, log);
  else if (name === 'editor') main.innerHTML = editorView(item, log);
  else if (name === 'history') main.innerHTML = historyView(log, historyDay, historyQuery);
  else if (name === 'progress') main.innerHTML = progressView(log, range);
  else if (name === 'library') {
    main.innerHTML = `<header class="page-heading"><h1>Exercises</h1>
      ${button('new-custom', 'Create custom exercise', 'plus', 'primary')}</header>
      <div class="card library-page">${libraryFilters(library)}<div class="library-results" id="library-results"></div></div>`;
    updateLibraryResults();
  } else main.innerHTML = routinesView(log, weekCard(log), folder);
  if (name === 'workout' && restExpired && !item.rest) updateRestPanel();
}

function updateRestPanel() {
  const panel = document.querySelector('#rest-panel');
  if (!panel || !log.active) return;
  const focusAction = panel.contains(document.activeElement) ? document.activeElement.dataset.action : null;
  panel.hidden = !log.settings.timerEnabled;
  panel.innerHTML = restView(log.active, restExpired);
  if (focusAction) {
    const buttons = Array.from(panel.querySelectorAll('[data-action]'));
    (buttons.find(control => control.dataset.action === focusAction) ?? buttons[0])?.focus({ preventScroll: true });
  }
}

function mutation(repaint = true) {
  save();
  if (!repaint) return;
  const focused = main.contains(document.activeElement) ? document.activeElement : null;
  const action = focused?.dataset.action;
  render();
  if (action) {
    const replacement = Array.from(main.querySelectorAll('button[data-action]')).find(control =>
      !control.disabled && control.dataset.action === action && control.dataset.id === focused.dataset.id &&
      control.dataset.exercise === focused.dataset.exercise && control.dataset.set === focused.dataset.set);
    replacement?.focus({ preventScroll: true });
  }
}

function showDialog(heading, body, { busy = false } = {}) {
  if (!dialog.open) dialogReturn = document.activeElement;
  dialog.innerHTML = `<div class="dialog-header"><h2 id="dialog-title">${esc(heading)}</h2>
    ${busy ? '' : iconButton('close-dialog', 'Close dialog', 'close')}</div><div class="dialog-body">${body}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  // Keep the keyboard closed until the user chooses a field on mobile.
  dialog.querySelector('#dialog-title').setAttribute('tabindex', '-1');
  dialog.querySelector('#dialog-title').focus({ preventScroll: true });
}

function closeDialog() {
  confirmAction = null;
  if (dialog.open) dialog.close();
}

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  confirmAction = null;
  if (dialogReturn?.isConnected) dialogReturn.focus({ preventScroll: true });
  dialogReturn = null;
});
dialog.addEventListener('cancel', event => {
  if (dialog.dataset.busy) event.preventDefault();
});

function confirmDialog(title, message, label, action, style = 'danger', cancelAction = 'close-dialog') {
  confirmAction = action;
  showDialog(title, `<p>${esc(message)}</p><div class="dialog-actions">
    ${button(cancelAction, 'Cancel', '', 'secondary')}${button('confirm', label, '', style)}</div>`);
}

function templateRoutine(name) {
  const template = templates.find(item => item[0] === name);
  return { id: newId(), name, folder, description: '',
    exercises: template[1].map(name => exerciseFromLibrary(builtInExercises.find(entry => entry.name === name))) };
}

function showTemplate(name) {
  const routine = templateRoutine(name);
  const attrs = `data-id="${esc(name)}"`;
  showDialog(name, `<p>Use this exercise list as a starting point. Choose your own set details.</p>
    <ol class="template-preview">${routine.exercises.map(item => `<li>${esc(item.name)}</li>`).join('')}</ol>
    <div class="dialog-actions">
      ${button('save-template', 'Save routine', 'plus', 'secondary', attrs)}
      ${button('start-template', 'Start workout', 'play', 'primary', attrs)}
    </div>`);
}

function showFolders(id) {
  const editing = log.folders.find(item => item.id === id);
  showDialog('Routine folders', `<form data-form="folder" data-id="${esc(id)}">
    <label>Folder name<input name="name" maxlength="100" required value="${esc(editing?.name)}"></label>
    <p class="form-error" hidden></p><button class="button primary">${editing ? 'Save folder' : 'Create folder'}</button></form>
    ${log.folders.map(item => `<div class="stat-row"><b>${esc(item.name)}</b><div class="row tight">
      ${iconButton('rename-folder', 'Rename ' + item.name, 'edit', `data-id="${esc(item.id)}"`)}
      ${iconButton('delete-folder', 'Delete ' + item.name, 'trash', `data-id="${esc(item.id)}"`)}
    </div></div>`).join('')}`);
}

function deleteFolder(id) {
  confirmDialog('Delete folder?', 'Routines in this folder will move to the main list.', 'Delete folder', () => {
    log.folders = log.folders.filter(item => item.id !== id);
    for (const item of log.routines) if (item.folder === id) item.folder = '';
    if (folder === id) folder = '';
    mutation();
    showFolders();
  });
}

function exerciseDetails(id) {
  const exercise = [...builtInExercises, ...log.exercises].find(item => item.id === id) ??
    [...log.routines, ...log.history, ...(log.active ? [log.active] : [])].flatMap(item => item.exercises).find(item => item.sourceId === id);
  if (!exercise) return;
  backToLibrary = dialog.open && Boolean(dialog.querySelector('#library-results'));
  detailId = id;
  const pin = log.pinned.find(item => item.id === id);
  showDialog(exercise.name, `<p>${esc(exercise.equipment)} · ${esc(exercise.muscle ?? 'Other')} · ${esc(tracking[exercise.type])}</p>
    <form data-form="pin">
      <label>Pinned notes<textarea name="notes" maxlength="2000" placeholder="Remember a setup or technique cue">${esc(pin?.text)}</textarea></label>
      <button class="button secondary">Save note</button>
    </form>
    ${exerciseStats(log.history, { ...exercise, id }, log.settings.unit)}
    ${backToLibrary ? button('return-library', 'Back to library', 'back') : ''}`);
}

function showSetTypes(exercise, set) {
  const attrs = `data-exercise="${esc(exercise.id)}" data-set="${esc(set.id)}"`;
  showDialog('Set type', `<div class="form-card">${Object.entries(setTypes).map(([kind, label]) =>
    button('choose-type', label, kind === set.kind ? 'check' : '', kind === set.kind ? 'primary' : 'secondary',
      attrs + ` data-kind="${kind}"`)).join('')}</div>`);
}

function showSuperset(exercise, item) {
  const others = item.exercises.filter(entry => entry !== exercise);
  showDialog('Superset', `<form data-form="superset" data-exercise="${esc(exercise.id)}">
    <p>Choose another exercise to link with ${esc(exercise.name)}. Linked exercises share a letter.</p>
    <label>Pair with<select name="partner">
      <option value="">Remove from superset</option>
      ${others.map(entry => `<option value="${esc(entry.id)}">${esc(entry.name)}${entry.group ? ' · ' + esc(entry.group) : ''}</option>`).join('')}
    </select></label>
    <p class="form-error" hidden></p><button class="button primary">Save link</button></form>`);
}

function showWarmup(exercise) {
  const unit = log.settings.unit;
  const weight = displayWeight(exercise.sets.find(set => set.weight != null)?.weight, unit);
  showDialog('Warm-up calculator', `<form data-form="warmup" data-exercise="${esc(exercise.id)}">
    <label>Reference weight (${unit})<input type="number" min="0" max="100000" step="any" name="weight" required value="${esc(weight)}"></label>
    <label>Percentages, separated by commas<input name="percent" placeholder="e.g. 30, 50" required></label>
    <label>Reps per warm-up set<input name="reps" type="number" min="1" max="10000" required></label>
    <p class="form-error" hidden></p><button class="button primary">Add warm-up sets</button></form>`);
}

function showPlates(exercise) {
  const unit = log.settings.unit;
  const target = displayWeight(exercise?.sets.find(set => set.weight != null)?.weight, unit);
  showDialog('Plate calculator', `<form data-form="plates">
    <div class="form-pair"><label>Target (${unit})<input name="weight" type="number" min="0" max="100000" step="any" value="${esc(target)}" required></label>
    <label>Bar (${unit})<input name="bar" type="number" min="0" max="100000" step="any" value="${displayWeight(log.settings.bar, unit)}" required></label></div>
    <label>Available plate sizes (${unit})<input name="plates" required value="${log.settings.plates.map(value => displayWeight(value, unit)).join(', ')}"></label>
    <p class="form-error" hidden></p><button class="button primary">Calculate</button><div class="plate-result" role="status"></div>
  </form>`);
}

function stopStopwatch() {
  const timer = log.active.stopwatch;
  if (!timer) return;
  const exercise = log.active.exercises.find(item => item.id === timer.exerciseId);
  const set = exercise?.sets.find(item => item.id === timer.setId);
  if (set) set.seconds = Math.min(86400, timer.initial + Math.max(0, Math.floor((Date.now() - timer.started) / 1000)));
  log.active.stopwatch = null;
}

function toggleStopwatch(exercise, set) {
  const wasRunning = log.active.stopwatch?.setId === set.id;
  stopStopwatch();
  if (!wasRunning) log.active.stopwatch = { exerciseId: exercise.id, setId: set.id, started: Date.now(), initial: set.seconds ?? 0 };
  mutation();
  tick();
}

function showCalendar() {
  showDialog('Workout calendar', calendar(log.history, calendarMonth));
}

function showMeasurement() {
  showDialog('Add measurement', `<form data-form="measurement">
    <label>Measurement name<input name="name" maxlength="100" required placeholder="Name"></label>
    <div class="form-pair"><label>Value<input name="value" type="number" step="any" min="0" max="100000" required></label>
      <label>Unit<select name="unit">${choices(['cm', 'in', 'kg', 'lb', '%'], 'cm')}</select></label></div>
    <label>Date<input type="date" name="date" required value="${localDate()}"></label>
    <p class="form-error" hidden></p><button class="button primary">Save entry</button></form>`);
}

function showHistoryEditor(workout) {
  const unit = log.settings.unit;
  const fields = (set, index, exercise) => {
    const number = (key, label, value, max, step = '1') => `<label>${label}<input type="number" name="${key}-${index}"
      min="0" max="${max}" step="${step}" value="${esc(value)}"></label>`;
    return `<div class="form-pair">
      ${['weighted', 'timed', 'assisted'].includes(exercise.type) ? number('weight', unit, displayWeight(set.weight, unit), 100000, 'any') : ''}
      ${['duration', 'distance', 'timed'].includes(exercise.type) ? number('seconds', 'Seconds', set.seconds, 86400) : number('reps', 'Reps', set.reps, 10000)}
      ${exercise.type === 'distance' ? number('distance', 'Metres', set.distance, 100000, 'any') : ''}
      ${set.rpe != null ? number('rpe', 'RPE', set.rpe, 10, 'any') : ''}
    </div>`;
  };
  let index = 0;
  showDialog(workout ? 'Edit workout' : 'Log past workout', `<form data-form="history" data-id="${esc(workout?.id)}">
    <label>Name<input required name="name" maxlength="100" value="${esc(workout?.name)}"></label>
    <div class="form-pair"><label>Date<input type="date" required name="date" value="${localDate(workout?.date)}" max="${localDate()}"></label>
      <label>Duration (min)<input name="duration" type="number" min="0" max="100000" step="any" required value="${workout ? workout.duration / 60000 : 0}"></label></div>
    <label>Workout notes<textarea name="notes" maxlength="2000">${esc(workout?.notes)}</textarea></label>
    ${workout ? workout.exercises.map(exercise => `<h3>${esc(exercise.name)}</h3>${exercise.sets.map(set => fields(set, index++, exercise)).join('')}`).join('') :
      `<label>Exercise<select name="exercise"><option value="">No exercise</option>
        ${[...builtInExercises, ...log.exercises].map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label>
        <div class="form-pair"><label>Weight (${unit})<input name="weight-0" type="number" min="0" max="100000" step="any"></label>
          <label>Reps<input name="reps-0" type="number" min="0" max="10000"></label></div>
        <div class="form-pair"><label>Seconds<input name="seconds-0" type="number" min="0" max="86400"></label>
          <label>Metres<input name="distance-0" type="number" min="0" max="100000" step="any"></label></div>`}
    <p class="form-error" hidden></p><button class="button primary">Save workout</button></form>`);
}

function shareWorkout(workout) {
  const message = [workout.name, localDate(workout.date), clockTime(workout.duration),
    ...workout.exercises.map(item => item.name + ' · ' + item.sets.map(set => setLabel(set, log.settings.unit)).join(', '))].join('\n');
  if (navigator.share) {
    navigator.share({ text: message }).catch(error => { if (error.name !== 'AbortError') notify('Sharing unavailable'); });
  } else showDialog('Share workout', `<label>Copy workout summary<textarea readonly rows="8">${esc(message)}</textarea></label>`);
}

function exportCSV(measurements) {
  const header = measurements ? ['Date', 'Name', 'Value', 'Unit'] :
    ['Date', 'Workout', 'Duration (s)', 'Exercise', 'Set', 'Type', 'Weight (kg)', 'Reps', 'RPE', 'Time (s)', 'Distance (m)', 'Notes'];
  const rows = measurements ? log.measurements.map(item => [localDate(item.date), item.name, item.value, item.unit]) :
    log.history.flatMap(workout => workout.exercises.flatMap(item => item.sets.map(set =>
      [localDate(workout.date), workout.name, workout.duration / 1000, item.name, set.number, set.kind,
        set.weight, set.reps, set.rpe, set.seconds, set.distance, item.notes])));
  const quote = value => {
    const string = String(value ?? '');
    return '"' + (/^[\s]*[=+@-]/.test(string) ? "'" : '') + string.replaceAll('"', '""') + '"';
  };
  const csv = [header, ...rows].map(row => row.map(quote).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = measurements ? 'repbook2-measurements.csv' : 'repbook2-workouts.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function handleForm(form, data, fail) {
  const id = form.dataset.id;
  const exercise = targetExercise(form.dataset);
  const name = data.get('name')?.trim();
  const asNumber = key => data.get(key) ? Number(data.get(key)) : null;
  const toKg = amount => amount == null || log.settings.unit === 'kg' ? amount : amount / 2.20462262;
  const date = new Date(data.get('date') + 'T12:00:00').getTime();
  const list = key => data.get(key).split(',').map(value => Number(value.trim()));
  switch (form.dataset.form) {
    case 'folder': {
      if (!name) return fail('Enter a folder name.');
      const existing = log.folders.find(entry => entry.id === id);
      if (existing) existing.name = name;
      else log.folders.push({ id: newId(), name });
      mutation();
      showFolders();
      return;
    }
    case 'pin': {
      const note = data.get('notes').trim();
      log.pinned = log.pinned.filter(entry => entry.id !== detailId);
      if (note) log.pinned.push({ id: detailId, text: note });
      mutation();
      if (backToLibrary) showLibrary(library.adding, false);
      else closeDialog();
      return;
    }
    case 'superset': {
      const entries = route().item.exercises;
      const partner = entries.find(entry => entry.id === data.get('partner'));
      const old = exercise.group;
      if (partner) {
        if (!partner.group) {
          let number = 1;
          while (entries.some(entry => entry.group === 'S' + number)) number++;
          partner.group = 'S' + number;
        }
        exercise.group = partner.group;
      } else exercise.group = '';
      const remaining = entries.filter(entry => entry.group === old);
      if (old && remaining.length === 1) remaining[0].group = '';
      break;
    }
    case 'warmup': {
      const percentages = list('percent');
      if (percentages.length > 20 || percentages.some(value => !(value > 0 && value <= 100))) {
        return fail('Use up to 20 percentages from 1 to 100, separated by commas.');
      }
      exercise.sets.unshift(...percentages.map(value => ({ ...newSet(), kind: 'warmup',
        weight: toKg(Math.round(asNumber('weight') * value) / 100), reps: asNumber('reps') })));
      break;
    }
    case 'plates': {
      const plates = [...new Set(list('plates'))].sort((a,b) => b - a);
      const bar = asNumber('bar');
      const target = asNumber('weight');
      if (plates.some(value => !(value >= 0.01 && value <= 100000))) return fail('Enter plate sizes of at least 0.01.');
      if (target < bar) return fail('The target is below the bar weight.');
      let remaining = (target - bar) / 2;
      const load = [];
      for (const size of plates) {
        const count = Math.floor((remaining + 1e-8) / size);
        if (count > 0) load.push(count + ' × ' + size);
        remaining -= count * size;
      }
      log.settings.bar = toKg(bar);
      log.settings.plates = plates.map(toKg);
      save();
      form.querySelector('.form-error').hidden = true;
      form.querySelector('.plate-result').textContent = 'Per side · ' + (load.join(', ') || 'No plates') +
        (remaining > 0.00001 ? ' · ' + (remaining * 2).toFixed(2) + ' ' + log.settings.unit + ' short of target' : '');
      return;
    }
    case 'measurement':
      if (!name || !Number.isFinite(date)) return fail('Enter a name and a valid date.');
      log.measurements.push({ id: newId(), name, value: asNumber('value'), unit: data.get('unit'), date });
      break;
    case 'history': {
      if (!name || !Number.isFinite(date)) return fail('Enter a name and a valid date.');
      const existing = log.history.find(item => item.id === id);
      const entry = existing ? copy(existing) : { id: newId(), exercises: [] };
      const source = [...builtInExercises, ...log.exercises].find(item => item.id === data.get('exercise'));
      if (source) {
        const item = exerciseFromLibrary(source);
        item.sets = [{ ...newSet(), number: 1 }];
        entry.exercises.push(item);
      }
      entry.name = name;
      entry.notes = data.get('notes');
      if (!existing || localDate(existing.date) !== data.get('date')) entry.date = Math.min(Date.now(), date);
      entry.duration = Math.round(asNumber('duration') * 60000);
      let index = 0;
      for (const exercise of entry.exercises) {
        for (const set of exercise.sets) {
          for (const key of ['reps', 'seconds', 'distance', 'rpe', 'weight']) {
            if (!data.has(key + '-' + index)) continue;
            const value = asNumber(key + '-' + index);
            if (key === 'rpe' && value != null && value < 1) return fail('RPE must be between 1 and 10.');
            set[key] = key === 'weight' ? toKg(value) : value;
          }
          if (exercise.type === 'bodyweight') set.weight = null;
          if (['distance','duration','timed'].includes(exercise.type)) set.reps = null;
          if (!['distance','duration','timed'].includes(exercise.type)) set.seconds = null;
          if (exercise.type !== 'distance') set.distance = null;
          index++;
        }
      }
      if (existing) log.history[log.history.indexOf(existing)] = entry;
      else log.history.push(entry);
      historyDay = '';
      historyQuery = '';
      break;
    }
    default: return;
  }
  closeDialog();
  mutation();
}

function startRoutine(routine, empty = false) {
  if (!empty && !routine?.exercises.length) return;
  closeDialog();
  if (log.active) {
    showDialog('Workout already in progress', `<p>Finish or discard ${esc(log.active.name)} before starting another workout.</p>
      <div class="dialog-actions">${button('resume-session', 'Open workout', 'arrow', 'primary')}</div>`);
    return;
  }
  log.active = {
    id: newId(), routineId: routine.id, name: routine.name, exercises: copy(routine.exercises),
    elapsed: 0, runningSince: Date.now(), rest: null, notes: '', stopwatch: null
  };
  restExpired = false;
  save();
  openRoute('workout');
}

function showLibrary(adding = false, reset = true) {
  if (reset) library = { adding, query: '', gear: '', muscle: '' };
  showDialog(replacing ? 'Replace exercise' : library.adding ? 'Add exercise' : 'Exercise library',
    `${libraryFilters(library)}
    ${button('new-custom', 'Create custom exercise', 'plus', 'secondary')}
    <div class="library-results" id="library-results"></div>`);
  updateLibraryResults();
}

function updateLibraryResults() {
  const target = document.querySelector('#library-results');
  if (target) target.innerHTML = libraryResults(log, library.query, library.gear, dialog.open && library.adding, library.muscle);
}

function addExercise(exercise) {
  const { name, item } = route();
  if (!item || !['editor', 'workout'].includes(name)) return;
  const created = exerciseFromLibrary(exercise);
  const index = item.exercises.indexOf(replacing);
  if (index >= 0) {
    created.group = replacing.group;
    if (name === 'workout' && item.stopwatch?.exerciseId === replacing.id) item.stopwatch = null;
    if (name === 'workout' && item.rest?.exerciseId === replacing.id) stopRest(false, false);
    item.exercises[index] = created;
  } else item.exercises.push(created);
  replacing = null;
  closeDialog();
  mutation();
}

function customForm(exercise) {
  showDialog(exercise ? 'Edit custom exercise' : 'Create custom exercise', `<form data-form="custom" data-id="${esc(exercise?.id)}">
    <label>Exercise name<input name="name" maxlength="100" required value="${esc(exercise?.name)}"></label>
    <label>Equipment<select name="equipment">${equipmentOptions(exercise?.equipment)}</select></label>
    <label>Primary muscle<select name="muscle">${choices(muscles, exercise?.muscle ?? 'Other')}</select></label>
    <label>Tracking<select name="tracking">${Object.entries(tracking).map(([value, label]) =>
      `<option value="${value}" ${value === exercise?.type ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions">
    ${button(dialogReturn?.closest('main') && route().name === 'library' ? 'close-dialog' : 'return-library', 'Back', '', 'secondary')}
    <button type="submit" class="button primary">${library.adding && !exercise ? 'Create and add' : 'Save exercise'}</button></div>
    </form>`);
}

function showSettings() {
  showDialog('Settings', `<div class="settings-group"><h3>Workout preferences</h3>
    <label>Weight unit<select data-field="unit">${choices(['kg', 'lb'], log.settings.unit)}</select></label>
    <label class="toggle-label"><span>Show RPE (effort rating)</span><input type="checkbox" data-field="rpe-toggle" ${log.settings.rpe ? 'checked' : ''}></label>
    <div class="row">${button('plates', 'Plate calculator', 'weights')}</div>
    </div><div class="settings-group"><h3>Rest timer</h3>
    <label class="toggle-label"><span>Enable rest timers</span><input type="checkbox" role="switch" data-field="timer-enabled" ${log.settings.timerEnabled ? 'checked' : ''}></label>
    <label class="toggle-label"><span>Completion sound while app is open</span><input type="checkbox" role="switch" data-field="sound" ${log.settings.sound ? 'checked' : ''}></label>
    </div>
    <div class="settings-group"><h3>Data backup</h3>
      <p>Export routines, custom exercises, workout history, and any active workout to a JSON file.</p>
      <div class="row">${button('export', 'Export backup', 'download', 'secondary')}
        ${button('import', 'Import backup', 'upload', 'secondary')}
        ${button('csv', 'Export workout CSV', 'download')}
        ${button('measure-csv', 'Export measurements', 'download')}
        <input type="file" accept=".json,application/json" id="backup-file" hidden></div>
    </div>`);
}

function exportBackup() {
  const data = { format: backupFormat, version: backupVersion, exportedAt: new Date().toISOString(), data: log };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `repbook2-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  notify('Backup exported');
}

async function importFile(file) {
  if (!file) return;
  let imported;
  try {
    imported = validateBackup(JSON.parse(await file.text()));
  } catch (error) {
    showDialog('Could not import backup', `<p>${esc(error instanceof SyntaxError ? 'The file is not valid JSON.' : error.message)}</p>
      <div class="dialog-actions">${button('settings', 'Back to settings', '', 'secondary')}</div>`);
    return;
  }
  confirmDialog('Replace workout data?',
    `This backup has ${imported.routines.length} routines, ${imported.exercises.length} custom exercises, and ${imported.history.length} saved workouts. Importing replaces the current log, including any unfinished workout.`,
    'Replace data', async () => {
      dialog.dataset.busy = 'true';
      showDialog('Importing backup', '<p>Saving workout data to this device…</p>', { busy: true });
      try {
        while (saving) await saving;
        revision = await writeStorage(db, imported, revision);
        log = imported;
        dirty = false;
        conflict = false;
        restExpired = false;
        errorBox.hidden = true;
        closeDialog();
        openRoute(log.active ? 'workout' : 'routines');
        notify('Backup restored');
      } catch (error) {
        storageError(error);
        showDialog('Could not restore backup', '<p>Your existing workout data is still available.</p>');
      } finally {
        delete dialog.dataset.busy;
      }
    });
}

function unlockSound() {
  if (!log.settings.sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    beepContext ??= new Audio();
    if (beepContext.state === 'suspended') beepContext.resume().catch(() => {});
  } catch {
    // The visual timer is available even if audio is blocked.
  }
}

function completionSound() {
  if (!log.settings.sound || document.hidden || beepContext?.state !== 'running') return;
  const tone = beepContext.createOscillator();
  const volume = beepContext.createGain();
  const start = beepContext.currentTime;
  tone.frequency.value = 660;
  volume.gain.setValueAtTime(0.12, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
  tone.connect(volume).connect(beepContext.destination);
  tone.start(start);
  tone.stop(start + 0.28);
  tone.onended = () => { tone.disconnect(); volume.disconnect(); };
}

function setRest(seconds, exerciseId = null, setId = null) {
  if (!log.active || !log.settings.timerEnabled || seconds <= 0) return;
  unlockSound();
  restExpired = false;
  log.active.rest = { endsAt: Date.now() + seconds * 1000, remaining: 0, exerciseId, setId };
  save();
  updateRestPanel();
}

function stopRest(expired = false, paint = true) {
  if (!log.active) return;
  log.active.rest = null;
  restExpired = expired;
  save();
  if (paint) updateRestPanel();
}

function adjustRest(seconds) {
  const rest = log.active?.rest;
  const remaining = remainingRest(rest);
  if (!rest || !remaining) return;
  const newTime = Math.min(86400000, remaining + seconds * 1000);
  if (newTime <= 0) {
    stopRest(true);
    completionSound();
    notify('Rest complete');
    return;
  }
  if (rest.endsAt === null) rest.remaining = newTime;
  else rest.endsAt = Date.now() + newTime;
  save();
  tick();
}

function pauseRest() {
  const rest = log.active?.rest;
  if (!rest) return;
  const remaining = remainingRest(rest);
  if (!remaining) { tick(); return; }
  if (rest.endsAt === null) {
    unlockSound();
    rest.endsAt = Date.now() + remaining;
    rest.remaining = 0;
  } else {
    rest.endsAt = null;
    rest.remaining = remaining;
  }
  save();
  updateRestPanel();
}

function tick() {
  const active = log?.active;
  if (!active) return;
  const now = Date.now();
  const elapsed = document.querySelector('[data-clock="elapsed"]');
  const rest = document.querySelector('[data-clock="rest"]');
  const stopwatch = document.querySelector('[data-clock="stopwatch"]');
  if (stopwatch && active.stopwatch) stopwatch.textContent = clockTime(active.stopwatch.initial * 1000 + now - active.stopwatch.started);
  if (elapsed) elapsed.textContent = clockTime(elapsedWorkout(active, now));
  if (active.rest && remainingRest(active.rest, now) === 0) {
    const justEnded = active.rest.endsAt !== null && now - active.rest.endsAt <= 1500;
    stopRest(true);
    if (justEnded) completionSound();
    if (!document.hidden) notify('Rest complete');
  } else if (rest) {
    rest.textContent = clockTime(remainingRest(active.rest, now), Math.ceil);
  }
}

function showRestOverrides(exercise) {
  showDialog('Set rest overrides', `<p>Enter seconds for each set. Leave a field blank to use the exercise default (${exercise.rest} sec). Enter 0 to skip rest for that set.</p>
    <div class="form-card overrides">${exercise.sets.map((set, index) => `<label>Set ${index + 1}<input type="number" inputmode="numeric" min="0" max="86400"
    data-field="set-rest" data-exercise="${esc(exercise.id)}" data-set="${esc(set.id)}" placeholder="${exercise.rest}" value="${esc(set.rest)}"></label>`).join('')}</div>
    <div class="dialog-actions">${button('close-dialog', 'Done', 'check', 'primary')}</div>`);
}

function customRestForm() {
  const seconds = Math.ceil(remainingRest(log.active?.rest) / 1000);
  showDialog('Custom rest', `<form data-form="rest"><div class="form-pair">
    <label>Minutes<input name="minutes" type="number" min="0" max="1440" inputmode="numeric" value="${Math.floor(seconds / 60)}"></label>
    <label>Seconds<input name="seconds" type="number" min="0" max="59" inputmode="numeric" value="${seconds % 60}"></label></div>
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions">${button('close-dialog', 'Cancel', '', 'secondary')}
    <button type="submit" class="button primary">Start timer</button></div></form>`);
}

function targetExercise(dataset) {
  return route().item?.exercises.find(exercise => exercise.id === dataset.exercise);
}

function isActiveExercise(exercise) {
  return log.active?.exercises.includes(exercise);
}

function toggleSet(exercise, set) {
  if (!exercise || !set || (exercise.skipped && !set.completed)) return;
  if (!set.completed && log.active.stopwatch?.setId === set.id) stopStopwatch();
  set.completed = !set.completed;
  if (set.completed) {
    const duration = set.rest ?? exercise.rest;
    if (duration > 0) setRest(duration, exercise.id, set.id);
  } else if (log.active.rest?.setId === set.id && log.active.rest?.exerciseId === exercise.id) {
    stopRest(false, false);
  }
  mutation();
}

function removeSet(exercise, set) {
  const remove = () => {
    if (isActiveExercise(exercise) && log.active.rest?.setId === set.id && log.active.rest?.exerciseId === exercise.id) {
      stopRest(false, false);
    }
    if (isActiveExercise(exercise) && log.active.stopwatch?.setId === set.id) log.active.stopwatch = null;
    exercise.sets = exercise.sets.filter(item => item !== set);
    closeDialog();
    mutation();
  };
  if (set.completed) confirmDialog('Remove completed set?', 'This set will be removed from the current workout.', 'Remove set', remove);
  else remove();
}

function removeExercise(exercise, item) {
  const remove = () => {
    if (isActiveExercise(exercise) && log.active.rest?.exerciseId === exercise.id) stopRest(false, false);
    if (isActiveExercise(exercise) && log.active.stopwatch?.exerciseId === exercise.id) log.active.stopwatch = null;
    item.exercises = item.exercises.filter(entry => entry !== exercise);
    closeDialog();
    mutation();
  };
  if (exercise.sets.some(set => set.completed)) {
    confirmDialog('Remove exercise?', 'Its completed sets will be removed from this workout.', 'Remove exercise', remove);
  } else remove();
}

function reorderExercise(exercises, exercise, delta) {
  const from = exercises.indexOf(exercise);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= exercises.length) return;
  [exercises[from], exercises[to]] = [exercises[to], exercises[from]];
  mutation();
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || !log || dialog.dataset.busy) return;
  const { action, id } = control.dataset;
  const routine = log.routines.find(item => item.id === id);
  const custom = log.exercises.find(item => item.id === id);
  const workout = log.history.find(item => item.id === id);
  const exercise = targetExercise(control.dataset);
  const set = exercise?.sets.find(item => item.id === control.dataset.set);
  const current = route().item;
  const active = log.active;

  switch (action) {
    case 'empty-workout': startRoutine({ id: newId(), name: 'Empty workout', exercises: [] }, true); break;
    case 'templates': showDialog('Routine templates', templateLibrary()); break;
    case 'template': showTemplate(id); break;
    case 'save-template': {
      const item = templateRoutine(id);
      log.routines.push(item);
      closeDialog();
      save();
      openRoute('routine/' + item.id);
      break;
    }
    case 'start-template': startRoutine(templateRoutine(id)); break;
    case 'folders': showFolders(); break;
    case 'rename-folder': showFolders(id); break;
    case 'delete-folder': deleteFolder(id); break;
    case 'exercise-details': exerciseDetails(id); break;
    case 'replace':
      if (exercise.sets.some(set => set.completed)) {
        confirmDialog('Replace exercise?', 'This will remove the sets logged for this exercise.', 'Replace', () => {
          replacing = exercise;
          showLibrary(true);
        });
      } else {
        replacing = exercise;
        showLibrary(true);
      }
      break;
    case 'set-type': showSetTypes(exercise, set); break;
    case 'choose-type': set.kind = control.dataset.kind; closeDialog(); mutation(); break;
    case 'superset': showSuperset(exercise, current); break;
    case 'warmup': showWarmup(exercise); break;
    case 'plates': showPlates(exercise); break;
    case 'stopwatch': toggleStopwatch(exercise, set); break;
    case 'calendar': showCalendar(); break;
    case 'prev-month': case 'next-month':
      calendarMonth.setMonth(calendarMonth.getMonth() + (action === 'prev-month' ? -1 : 1), 1);
      showCalendar();
      break;
    case 'pick-day': historyDay = control.dataset.date; historyQuery = ''; closeDialog(); render(); break;
    case 'clear-day': historyDay = ''; render(); break;
    case 'log-past': case 'edit-history': showHistoryEditor(workout); break;
    case 'save-as-routine': log.routines.push(fromHistory(workout)); closeDialog(); mutation(); openRoute('routines'); break;
    case 'repeat': startRoutine(fromHistory(workout), true); break;
    case 'share-workout': shareWorkout(workout); break;
    case 'measure': showMeasurement(); break;
    case 'remove-measure':
      confirmDialog('Delete measurement?', 'Remove this entry from your log?', 'Delete', () => {
        log.measurements = log.measurements.filter(item => item.id !== id);
        closeDialog();
        mutation();
      });
      break;
    case 'csv': exportCSV(false); break;
    case 'measure-csv': exportCSV(true); break;
    case 'new-routine': {
      const item = { id: newId(), name: 'Untitled routine', description: '', exercises: [], folder };
      log.routines.push(item);
      save();
      openRoute('routine/' + item.id);
      break;
    }
    case 'edit-routine': openRoute('routine/' + encodeURIComponent(id)); break;
    case 'duplicate': {
      const duplicate = copy(routine);
      duplicate.id = newId();
      duplicate.name = routine.name.slice(0, 93) + ' (copy)';
      log.routines.push(duplicate);
      mutation();
      notify('Routine duplicated');
      break;
    }
    case 'delete-routine':
      confirmDialog('Delete routine?', `“${routine.name}” will be deleted. Saved workouts will remain in History.`, 'Delete routine', () => {
        log.routines = log.routines.filter(item => item !== routine);
        closeDialog();
        mutation();
      });
      break;
    case 'start': startRoutine(routine); break;
    case 'resume-session': closeDialog(); openRoute('workout'); unlockSound(); break;
    case 'library': showLibrary(); break;
    case 'add-exercise': replacing = null; showLibrary(true); break;
    case 'return-library': showLibrary(library.adding, false); break;
    case 'pick-exercise': {
      const picked = custom ?? builtInExercises.find(item => item.id === id);
      if (picked) addExercise(picked);
      break;
    }
    case 'new-custom': if (!dialog.open) library.adding = false; customForm(); break;
    case 'edit-custom': customForm(custom); break;
    case 'delete-custom':
      confirmDialog('Delete custom exercise?', `“${custom.name}” will be removed from the library. Copies already added to routines or workouts will remain.`, 'Delete exercise', () => {
        log.exercises = log.exercises.filter(item => item !== custom);
        mutation();
        if (route().name === 'library') closeDialog();
        else showLibrary(library.adding, false);
      }, 'danger', route().name === 'library' ? 'close-dialog' : 'return-library');
      break;
    case 'move-up': reorderExercise(current.exercises, exercise, -1); break;
    case 'move-down': reorderExercise(current.exercises, exercise, 1); break;
    case 'remove-exercise': removeExercise(exercise, current); break;
    case 'add-set': exercise.sets.push(newSet()); mutation(); break;
    case 'remove-set': removeSet(exercise, set); break;
    case 'complete-set': toggleSet(exercise, set); break;
    case 'skip-exercise':
      exercise.skipped = !exercise.skipped;
      mutation();
      break;
    case 'pause-workout': {
      if (active.stopwatch) stopStopwatch();
      const now = Date.now();
      if (active.runningSince === null) {
        active.runningSince = now;
        unlockSound();
      } else {
        active.elapsed = elapsedWorkout(active, now);
        active.runningSince = null;
      }
      mutation();
      break;
    }
    case 'finish': {
      if (!active) break;
      if (active.stopwatch) stopStopwatch();
      log.history.push(finishWorkout(active));
      historyDay = '';
      historyQuery = '';
      log.active = null;
      restExpired = false;
      void save().then(saved => { if (saved) notify('Workout saved to history'); });
      openRoute('history');
      break;
    }
    case 'discard':
      confirmDialog('Discard workout?', 'The current session and its logged sets will be deleted.', 'Discard workout', () => {
        log.active = null;
        restExpired = false;
        closeDialog();
        save();
        openRoute('routines');
      });
      break;
    case 'custom-rest': customRestForm(); break;
    case 'set-rest': showRestOverrides(exercise); break;
    case 'rest-minus': adjustRest(-15); break;
    case 'rest-plus': adjustRest(15); break;
    case 'rest-pause': pauseRest(); break;
    case 'rest-skip': stopRest(); notify('Rest skipped'); break;
    case 'rest-cancel': stopRest(); notify('Rest cancelled'); break;
    case 'view-history': showDialog(workout.name, historyDetails(workout, log.settings.unit)); break;
    case 'delete-history':
      confirmDialog('Delete saved workout?', `“${workout.name}” will be removed from History.`, 'Delete workout', () => {
        log.history = log.history.filter(item => item !== workout);
        closeDialog();
        mutation();
      });
      break;
    case 'settings': showSettings(); break;
    case 'export': exportBackup(); break;
    case 'import': document.querySelector('#backup-file').click(); break;
    case 'confirm': {
      const actionToRun = confirmAction;
      confirmAction = null;
      actionToRun?.();
      break;
    }
    case 'close-dialog': closeDialog(); break;
    case 'retry-save': save(); break;
    case 'reload': location.reload(); break;
    default: break;
  }
});

function updateField(event) {
  const input = event.target;
  const { field } = input.dataset ?? {};
  if (!log || !field) return;
  if (input.type === 'number' && (!input.validity.valid || (field === 'rpe' && input.value !== '' && input.valueAsNumber < 1))) {
    input.setAttribute('aria-invalid', 'true');
    return;
  }
  input.removeAttribute('aria-invalid');
  const exercise = targetExercise(input.dataset);
  const set = exercise?.sets.find(item => item.id === input.dataset.set);
  const item = route().item;
  const number = input.value === '' ? null : input.valueAsNumber;
  let repaint = false;
  switch (field) {
    case 'routine-name': item.name = input.value.trim() || 'Untitled routine'; break;
    case 'description': item.description = input.value; break;
    case 'notes': exercise.notes = input.value; break;
    case 'type': exercise.type = input.value; repaint = true; break;
    case 'arms': exercise.arms = input.value; repaint = true; break;
    case 'default-rest': exercise.rest = number ?? 0; break;
    case 'set-rest': set.rest = number; break;
    case 'reps': set.reps = number; break;
    case 'weight':
      set.weight = number === null || log.settings.unit === 'kg' ? number : number / 2.20462262;
      break;
    case 'distance': case 'seconds': case 'targetMax': case 'rpe': set[field] = number; break;
    case 'workout-notes': item.notes = input.value; break;
    case 'routine-folder': item.folder = input.value; break;
    case 'routine-day': item.day = input.value === '' ? null : Number(input.value); break;
    case 'folder-filter': folder = input.value; render(); return;
    case 'stats-range': range = input.value; render(); return;
    case 'muscle-filter': library.muscle = input.value; updateLibraryResults(); return;
    case 'history-search':
      historyQuery = input.value;
      main.querySelector('.routine-list').outerHTML = new DOMParser().parseFromString(
        historyView(log, historyDay, historyQuery), 'text/html').querySelector('.routine-list').outerHTML;
      return;
    case 'unit': log.settings.unit = input.value; repaint = true; break;
    case 'rpe-toggle': log.settings.rpe = input.checked; repaint = true; break;
    case 'search': library.query = input.value; updateLibraryResults(); return;
    case 'equipment-filter': library.gear = input.value; updateLibraryResults(); return;
    case 'timer-enabled':
      log.settings.timerEnabled = input.checked;
      if (!input.checked) stopRest();
      updateRestPanel();
      break;
    case 'sound': log.settings.sound = input.checked; unlockSound(); break;
    default: return;
  }
  mutation(repaint);
  if (repaint && exercise) main.querySelector(`[data-field="${field}"][data-exercise="${CSS.escape(exercise.id)}"]`)?.focus({ preventScroll: true });
}

document.addEventListener('input', event => {
  if (event.target.matches('input:not([type="checkbox"]):not([type="file"]), textarea')) updateField(event);
});
document.addEventListener('change', event => {
  if (event.target.matches('select, input[type="checkbox"]')) updateField(event);
  if (event.target.id === 'backup-file') void importFile(event.target.files[0]);
});
document.addEventListener('focusout', event => {
  const input = event.target;
  if (!log || !input.dataset?.field || !input.isConnected) return;
  const field = input.dataset.field;
  if (field === 'routine-name' && route().name === 'editor') input.value = route().item.name;
  if (input.type !== 'number' || !input.hasAttribute('aria-invalid')) return;
  const exercise = targetExercise(input.dataset);
  if (!exercise) return;
  const set = exercise.sets.find(item => item.id === input.dataset.set);
  const last = field === 'default-rest' ? exercise.rest : set?.[field === 'set-rest' ? 'rest' : field];
  input.value = (field === 'weight' ? displayWeight(last, log.settings.unit) : last) ?? '';
  input.removeAttribute('aria-invalid');
  notify('Invalid value. The last saved value was restored.');
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const fail = message => {
    const error = form.querySelector('.form-error');
    error.textContent = message;
    error.hidden = false;
  };
  if (form.dataset.form !== 'rest' && form.dataset.form !== 'custom') {
    handleForm(form, data, fail);
    return;
  }
  if (form.dataset.form === 'rest') {
    const duration = Number(data.get('minutes')) * 60 + Number(data.get('seconds'));
    if (!(duration > 0 && duration <= 86400)) return fail('Enter a duration between 1 second and 24 hours.');
    setRest(duration);
    closeDialog();
    return;
  }
  const name = data.get('name').trim();
  const gear = data.get('equipment');
  const existing = log.exercises.find(exercise => exercise.id === form.dataset.id);
  if (!name || !equipment.includes(gear)) return fail('Enter an exercise name and choose equipment.');
  if (existing) {
    existing.name = name;
    existing.equipment = gear;
    existing.muscle = data.get('muscle');
    existing.type = data.get('tracking');
    for (const routine of log.routines) {
      for (const exercise of routine.exercises) {
        if (exercise.sourceId === existing.id) {
          exercise.name = name;
          exercise.equipment = gear;
          exercise.muscle = existing.muscle;
        }
      }
    }
  } else {
    const created = { id: newId(), name, equipment: gear, muscle: data.get('muscle'), type: data.get('tracking') };
    log.exercises.push(created);
    if (library.adding) { addExercise(created); return; }
  }
  library.query = name;
  library.gear = '';
  library.muscle = '';
  mutation();
  if (route().name === 'library') closeDialog();
  else showLibrary(library.adding, false);
});

async function initialize() {
  try {
    db = await openStorage();
    const stored = await readStorage(db);
    revision = stored?.revision ?? 0;
    log = stored?.data ? upgrade(stored.data) : emptyLog();
  } catch (error) {
    console.error('Unable to load the workout database.', error);
    storageError(error, true);
    errorBox.querySelector('button').addEventListener('click', () => location.reload());
    main.innerHTML = '<h1>Workout log unavailable</h1>';
    return;
  }
  if (!location.hash) history.replaceState(null, '', log.active ? '#workout' : '#routines');
  render();
  tick();
  window.addEventListener('hashchange', () => {
    if (route().name === 'library') library = { adding: false, query: '', gear: '', muscle: '' };
    closeDialog();
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 250);
}

window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    offlineReady = true;
    updateConnection();
  }).catch(error => {
    console.error('Unable to prepare offline access.', error);
    offlineFailed = true;
    updateConnection();
  });
} else {
  offlineFailed = true;
  updateConnection();
}

void initialize();
