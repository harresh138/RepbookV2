import { builtInExercises, equipment, muscles, tracking, setTypes } from './catalog.js';
export { builtInExercises, equipment };

export const newId = () => crypto.randomUUID();
export const copy = data => JSON.parse(JSON.stringify(data));

export function emptyLog() {
  return {
    routines: [], exercises: [], history: [], folders: [], pinned: [], measurements: [], active: null,
    settings: { timerEnabled: true, sound: false, unit: 'kg', rpe: true, bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] }
  };
}

export function newSet() {
  return { id: newId(), reps: null, weight: null, rest: null, completed: false, kind: 'normal',
    rpe: null, seconds: null, distance: null, targetMax: null };
}

export function exerciseFromLibrary(exercise) {
  return {
    id: newId(), sourceId: exercise.id, name: exercise.name, equipment: exercise.equipment,
    type: exercise.type ?? (exercise.equipment === 'Bodyweight' ? 'bodyweight' : 'weighted'),
    muscle: exercise.muscle ?? 'Other', group: '',
    arms: 'two', rest: 0, notes: '', skipped: false, sets: [newSet()]
  };
}

export function elapsedWorkout(session, now = Date.now()) {
  return session.elapsed + (session.runningSince === null ? 0 : Math.max(0, now - session.runningSince));
}

export function remainingRest(rest, now = Date.now()) {
  return rest ? (rest.endsAt === null ? rest.remaining : Math.max(0, rest.endsAt - now)) : 0;
}

export function finishWorkout(session, now = Date.now()) {
  return {
    id: session.id,
    name: session.name,
    date: now,
    duration: elapsedWorkout(session, now), notes: session.notes ?? '', routineId: session.routineId,
    exercises: session.exercises.flatMap(exercise => {
      const sets = exercise.sets.flatMap((set, index) => set.completed ? [{
        number: index + 1,
        reps: ['weighted', 'assisted', 'bodyweight'].includes(exercise.type) ? set.reps : null,
        weight: ['weighted', 'assisted', 'timed'].includes(exercise.type) ? set.weight : null,
        kind: set.kind, rpe: ['weighted', 'assisted', 'bodyweight'].includes(exercise.type) ? set.rpe : null,
        seconds: ['duration', 'timed', 'distance'].includes(exercise.type) ? set.seconds : null,
        distance: exercise.type === 'distance' ? set.distance : null
      }] : []);
      return sets.length ? [{
        name: exercise.name, equipment: exercise.equipment, type: exercise.type,
        arms: exercise.arms, notes: exercise.notes, sets, sourceId: exercise.sourceId,
        muscle: exercise.muscle, group: exercise.group
      }] : [];
    })
  };
}

export const backupFormat = 'repbook2-backup';
export const backupVersion = 2;

export function fromHistory(workout) {
  return {
    id: newId(), name: workout.name, description: workout.notes ?? '',
    exercises: workout.exercises.map(exercise => ({
      ...exerciseFromLibrary({ ...exercise, id: exercise.sourceId }), notes: exercise.notes,
      arms: exercise.arms, group: exercise.group,
      sets: exercise.sets.map(set => ({ ...newSet(), ...set, completed: false }))
    }))
  };
}

export function displayWeight(kg, unit) {
  if (kg == null) return null;
  return unit === 'lb' ? Math.round(kg * 2.20462262 * 100) / 100 : Math.round(kg * 1000) / 1000;
}

export function localDate(time = Date.now()) {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

export function upgrade(data) {
  const defaults = emptyLog();
  const log = { ...defaults, ...data, settings: { ...defaults.settings, ...data.settings } };
  const library = [...builtInExercises, ...log.exercises];
  for (const item of [...log.routines, ...log.history, ...(log.active ? [log.active] : [])]) {
    for (const exercise of item.exercises) {
      const entry = library.find(e => e.id === exercise.sourceId) ?? library.find(e => e.name === exercise.name);
      exercise.sourceId ??= entry?.id ?? 'legacy-' + newId();
      exercise.muscle ??= entry?.muscle ?? 'Other';
      exercise.group ??= '';
      for (const set of exercise.sets) {
        set.kind ??= 'normal';
        set.rpe ??= null;
        set.seconds ??= null;
        set.distance ??= null;
      }
    }
  }
  return log;
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const string = (value, limit) => typeof value === 'string' && value.length <= limit;
const title = value => string(value, 100) && value.trim().length > 0;
const id = value => string(value, 150) && value.trim().length > 0;
const integer = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const date = value => integer(value, 8640000000000000);
const weight = value => Number.isFinite(value) && value >= 0 && value <= 100000;
const optional = (value, test) => value === null || test(value);
const boolean = value => typeof value === 'boolean';
const restSeconds = value => integer(value, 86400);
const reps = value => integer(value, 10000);
const unique = (list, key) => new Set(list.map(item => item[key])).size === list.length;
const collection = (value, test, key = 'id') => Array.isArray(value) && value.every(test) && unique(value, key);
const exerciseInfo = item => record(item) && title(item.name) && equipment.includes(item.equipment) &&
  (item.muscle === undefined || muscles.includes(item.muscle)) && (item.type === undefined || Object.hasOwn(tracking, item.type));
const configured = item => exerciseInfo(item) && Object.hasOwn(tracking, item.type) &&
  ['single', 'two'].includes(item.arms) && string(item.notes, 2000) && (item.group === undefined || string(item.group, 20));
const details = set => (set.kind === undefined || Object.hasOwn(setTypes, set.kind)) &&
  (set.rpe == null || (Number.isFinite(set.rpe) && set.rpe >= 1 && set.rpe <= 10)) &&
  (set.seconds == null || restSeconds(set.seconds)) && (set.distance == null || weight(set.distance)) &&
  (set.targetMax == null || reps(set.targetMax));
const validSet = set => record(set) && id(set.id) && optional(set.reps, reps) && optional(set.weight, weight) &&
  optional(set.rest, restSeconds) && boolean(set.completed) && details(set);
const validExercise = item => configured(item) && id(item.id) && id(item.sourceId) && restSeconds(item.rest) &&
  boolean(item.skipped) && collection(item.sets, validSet);
const validRoutine = item => record(item) && id(item.id) && title(item.name) && string(item.description, 1000) &&
  collection(item.exercises, validExercise) && (item.folder == null || item.folder === '' || id(item.folder)) &&
  (item.day == null || integer(item.day, 6));
const validRest = rest => record(rest) && optional(rest.endsAt, date) && integer(rest.remaining, 86400000) &&
  (rest.endsAt === null ? rest.remaining > 0 : rest.remaining === 0) &&
  optional(rest.exerciseId, id) && optional(rest.setId, id);
const validSession = item => record(item) && id(item.id) && id(item.routineId) && title(item.name) &&
  collection(item.exercises, validExercise) && integer(item.elapsed) && optional(item.runningSince, date) &&
  optional(item.rest, validRest) && (item.notes == null || string(item.notes, 2000)) && (item.stopwatch == null ||
    (record(item.stopwatch) && id(item.stopwatch.setId) && date(item.stopwatch.started) && integer(item.stopwatch.initial, 86400)));
const validHistorySet = set => record(set) && integer(set.number) && set.number > 0 &&
  optional(set.reps, reps) && optional(set.weight, weight) && details(set);
const validWorkout = item => record(item) && id(item.id) && title(item.name) && date(item.date) &&
  integer(item.duration) && (item.notes == null || string(item.notes, 2000)) &&
  Array.isArray(item.exercises) && item.exercises.every(exercise =>
    configured(exercise) && (exercise.sourceId == null || id(exercise.sourceId)) && collection(exercise.sets, validHistorySet, 'number'));

function validExtras(data) {
  const settings = data.settings;
  return collection(data.folders, folder => record(folder) && id(folder.id) && title(folder.name)) &&
    collection(data.pinned, note => record(note) && id(note.id) && string(note.text, 2000)) &&
    collection(data.measurements, item => record(item) && id(item.id) && date(item.date) &&
      title(item.name) && weight(item.value) && ['cm', 'kg', 'in', 'lb', '%'].includes(item.unit)) &&
    ['kg', 'lb'].includes(settings.unit) && boolean(settings.rpe) && weight(settings.bar) &&
    Array.isArray(settings.plates) && settings.plates.every(value => weight(value) && value > 0);
}

export function validateBackup(backup) {
  const old = backup?.format === 'repbook-backup' && backup.version === 1;
  if (!record(backup) || (!old && (backup.format !== backupFormat || backup.version !== backupVersion))) {
    throw new Error('Choose a JSON backup exported by Repbook or RepBook2.');
  }
  const data = backup.data;
  if (!record(data) || !collection(data.routines, validRoutine) ||
      !collection(data.exercises, exercise => exerciseInfo(exercise) && id(exercise.id)) ||
      data.exercises.some(exercise => builtInExercises.some(builtIn => builtIn.id === exercise.id)) ||
      !collection(data.history, validWorkout) || !optional(data.active, validSession) ||
      data.history.some(workout => workout.id === data.active?.id) ||
      !record(data.settings) || !boolean(data.settings.timerEnabled) || !boolean(data.settings.sound) ||
      (!old && !validExtras(data))) {
    throw new Error('The backup contains invalid workout data.');
  }
  return upgrade(old ? { routines: data.routines, exercises: data.exercises, active: data.active, history: data.history,
    settings: { timerEnabled: data.settings.timerEnabled, sound: data.settings.sound } } : data);
}
