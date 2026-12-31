// Each entry is [equipment, movement, primary muscle, optional tracking mode].
export const muscles = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Core', 'Glutes', 'Quads', 'Hamstrings', 'Calves', 'Full body', 'Cardio', 'Other'];
export const tracking = {
  weighted: 'Weight + reps', bodyweight: 'Reps only', assisted: 'Assisted reps',
  duration: 'Time', distance: 'Distance + time', timed: 'Weight + time'
};
export const setTypes = { normal: 'Normal', warmup: 'Warm-up', drop: 'Drop', failure: 'Failure' };
export const equipment = ['Bodyweight', 'Dumbbell', 'Cable', 'Barbell', 'Machine', 'Kettlebell', 'Band', 'Other', 'Plate', 'Suspension', 'Cardio'];

const groups = [
  ['Bodyweight', 'Chest', 'Push-ups|Incline push-ups|Decline push-ups|Wide push-ups|Diamond push-ups|Chest dips'],
  ['Bodyweight', 'Back', 'Pull-up|Chin-up|Inverted row|Wide-grip pull-up|Neutral-grip pull-up|Scapular pull-up'],
  ['Bodyweight', 'Shoulders', 'Pike push-up|Wall handstand push-up'],
  ['Bodyweight', 'Triceps', 'Bench dip|Triceps dip'],
  ['Bodyweight', 'Quads', 'Bodyweight squat|Walking lunge|Reverse lunge|Forward lunge|Side lunge|Step-up|Split squat|Pistol squat|Jump squat'],
  ['Bodyweight', 'Glutes', 'Glute bridge|Single-leg glute bridge|Donkey kick|Fire hydrant|Hip thrust|Clamshell'],
  ['Bodyweight', 'Hamstrings', 'Nordic curl|Sliding leg curl'],
  ['Bodyweight', 'Calves', 'Standing calf raise|Single-leg calf raise'],
  ['Bodyweight', 'Core', 'Crunch|Reverse crunch|Bicycle crunch|Hanging knee raise|Leg raise|Russian twist|Sit-up|Dead bug|Bird dog|Heel touch|V-up|Mountain climber|Flutter kicks|Ab wheel rollout'],
  ['Bodyweight', 'Core', 'Plank|Side plank|Hollow hold|L-sit|Superman hold', 'duration'],
  ['Bodyweight', 'Quads', 'Wall sit', 'duration'],
  ['Bodyweight', 'Full body', 'Burpee|Jumping jack|Box jump|Bear crawl'],
  ['Dumbbell', 'Chest', 'Dumbbell bench press|Incline dumbbell press|Decline dumbbell press|Dumbbell fly|Incline dumbbell fly|Dumbbell pullover|Dumbbell floor press|Dumbbell squeeze press'],
  ['Dumbbell', 'Back', 'Dumbbell row|One-arm dumbbell row|Chest-supported dumbbell row|Renegade row|Dumbbell shrug'],
  ['Dumbbell', 'Shoulders', 'Lateral raise|Front raise|Dumbbell shoulder press|Arnold press|Reverse fly|Seated lateral raise|Dumbbell upright row'],
  ['Dumbbell', 'Biceps', 'Hammer curl|Bicep curl|Incline dumbbell curl|Concentration curl|Preacher curl|Zottman curl|Cross-body hammer curl|Alternating dumbbell curl'],
  ['Dumbbell', 'Triceps', 'Dumbbell kickback|Overhead triceps extension|Dumbbell skull crusher|Single-arm triceps extension'],
  ['Dumbbell', 'Forearms', 'Wrist curl|Reverse wrist curl'],
  ['Dumbbell', 'Quads', 'Goblet squat|Bulgarian split squat|Dumbbell lunge|Dumbbell step-up|Dumbbell front squat|Dumbbell reverse lunge|Dumbbell split squat'],
  ['Dumbbell', 'Glutes', 'Dumbbell hip thrust|Dumbbell glute bridge|Dumbbell sumo squat'],
  ['Dumbbell', 'Hamstrings', 'Dumbbell Romanian deadlift|Single-leg dumbbell deadlift|Dumbbell deadlift'],
  ['Dumbbell', 'Calves', 'Dumbbell calf raise|Seated dumbbell calf raise'],
  ['Dumbbell', 'Core', 'Dumbbell side bend|Weighted Russian twist'],
  ['Dumbbell', 'Full body', 'Farmer carry|Suitcase carry', 'timed'],
  ['Barbell', 'Chest', 'Bench press|Incline bench press|Decline bench press|Close-grip bench press|Barbell floor press|Paused bench press'],
  ['Barbell', 'Back', 'Deadlift|Sumo deadlift|Bent-over row|Pendlay row|Barbell shrug|Rack pull|T-bar row|Landmine row|Reverse-grip row'],
  ['Barbell', 'Shoulders', 'Overhead press|Push press|Seated barbell press|Barbell upright row|Landmine press'],
  ['Barbell', 'Biceps', 'Barbell curl|EZ-bar curl|Reverse barbell curl|EZ-bar preacher curl'],
  ['Barbell', 'Triceps', 'Skull crusher|Close-grip floor press|JM press'],
  ['Barbell', 'Quads', 'Back squat|Front squat|Box squat|Zercher squat|Barbell split squat|Barbell lunge|Pause squat|Overhead squat'],
  ['Barbell', 'Glutes', 'Barbell hip thrust|Barbell glute bridge'],
  ['Barbell', 'Hamstrings', 'Romanian deadlift|Stiff-leg deadlift|Good morning'],
  ['Barbell', 'Calves', 'Barbell calf raise'],
  ['Barbell', 'Full body', 'Power clean|Hang clean|Clean and jerk|Snatch|Thruster'],
  ['Cable', 'Back', 'Lat pulldown|Seated cable row|Single-arm cable row|Wide-grip pulldown|Close-grip pulldown|Straight-arm pulldown|Kneeling pulldown|Cable pullover|High row'],
  ['Cable', 'Chest', 'Cable crossover|Cable chest press|Low-to-high cable fly|High-to-low cable fly|Cable fly'],
  ['Cable', 'Shoulders', 'Face pull|Cable lateral raise|Cable front raise|Reverse cable fly|Cable upright row|Cable external rotation'],
  ['Cable', 'Biceps', 'Cable curl|Rope hammer curl|Single-arm cable curl|Bayesian curl|Cable preacher curl'],
  ['Cable', 'Triceps', 'Triceps pushdown|Rope pushdown|Overhead cable extension|Single-arm pushdown|Cable kickback'],
  ['Cable', 'Glutes', 'Cable pull-through|Glute kickback|Cable hip abduction'],
  ['Cable', 'Core', 'Cable crunch|Cable woodchop|Pallof press|Cable side bend'],
  ['Machine', 'Chest', 'Chest press|Pec deck|Incline machine press|Smith bench press'],
  ['Machine', 'Back', 'Machine row|Machine pullover|Chest-supported row|Back extension|Reverse hyperextension'],
  ['Machine', 'Back', 'Assisted pull-up|Assisted chin-up', 'assisted'],
  ['Machine', 'Triceps', 'Assisted dip', 'assisted'],
  ['Machine', 'Triceps', 'Triceps extension machine|Seated dip machine'],
  ['Machine', 'Biceps', 'Biceps curl machine|Machine preacher curl'],
  ['Machine', 'Shoulders', 'Machine shoulder press|Machine lateral raise|Reverse pec deck|Smith overhead press'],
  ['Machine', 'Quads', 'Leg press|Leg extension|Hack squat|Smith squat|Single-leg press|Pendulum squat|Belt squat|Horizontal leg press'],
  ['Machine', 'Hamstrings', 'Lying leg curl|Seated leg curl|Standing leg curl'],
  ['Machine', 'Glutes', 'Hip abduction|Hip adduction|Glute drive|Smith hip thrust|Glute kickback machine'],
  ['Machine', 'Calves', 'Seated calf raise|Calf press|Donkey calf raise|Machine standing calf raise'],
  ['Machine', 'Core', 'Abdominal crunch machine|Rotary torso'],
  ['Kettlebell', 'Full body', 'Kettlebell swing|Kettlebell clean|Kettlebell snatch|Turkish get-up|Kettlebell clean and press'],
  ['Kettlebell', 'Quads', 'Kettlebell goblet squat|Kettlebell lunge'],
  ['Kettlebell', 'Hamstrings', 'Kettlebell deadlift|Kettlebell Romanian deadlift'],
  ['Kettlebell', 'Shoulders', 'Kettlebell press|Kettlebell halo'],
  ['Kettlebell', 'Back', 'Kettlebell row'],
  ['Band', 'Back', 'Band row|Band pulldown|Band pull-apart', 'bodyweight'],
  ['Band', 'Shoulders', 'Band lateral raise|Band shoulder press|Band face pull', 'bodyweight'],
  ['Band', 'Glutes', 'Banded side walk|Banded squat|Banded glute bridge|Banded kickback', 'bodyweight'],
  ['Band', 'Chest', 'Band chest press|Band fly', 'bodyweight'],
  ['Band', 'Biceps', 'Band curl', 'bodyweight'],
  ['Band', 'Triceps', 'Band pushdown', 'bodyweight'],
  ['Plate', 'Shoulders', 'Plate front raise|Plate halo'],
  ['Plate', 'Core', 'Weighted sit-up|Plate crunch'],
  ['Suspension', 'Back', 'Suspension row|Suspension high row', 'bodyweight'],
  ['Suspension', 'Chest', 'Suspension chest press|Suspension fly', 'bodyweight'],
  ['Suspension', 'Core', 'Suspension knee tuck|Suspension pike', 'bodyweight'],
  ['Suspension', 'Hamstrings', 'Suspension leg curl', 'bodyweight'],
  ['Cardio', 'Cardio', 'Running|Walking|Cycling|Swimming|Treadmill|Rowing|Stationary bike|Elliptical|Outdoor run|Hiking|Ski erg', 'distance'],
  ['Cardio', 'Cardio', 'Jump rope|Stair climber|Air bike|Battle ropes|Indoor cycling', 'duration'],
  ['Other', 'Full body', 'Medicine ball slam|Wall ball|Sandbag clean|Sled push|Sled pull'],
  ['Other', 'Full body', 'Mobility session|Stretching|Yoga', 'duration']
];
export const builtInExercises = groups.flatMap(([equipment, muscle, names, type]) =>
  names.split('|').map(name => ({
    id: name.toLowerCase().replaceAll(' ', '-'), name, equipment, muscle,
    type: type ?? (equipment === 'Bodyweight' ? 'bodyweight' : 'weighted')
  }))
);

// Preserve IDs from the original app when importing a backup.
export const templates = [
  ['Upper body', ['Dumbbell bench press', 'Seated cable row', 'Lateral raise', 'Hammer curl']],
  ['Lower body', ['Goblet squat', 'Romanian deadlift', 'Bulgarian split squat', 'Standing calf raise']],
  ['Cardio', ['Walking', 'Cycling', 'Rowing']],
  ['Full body', ['Bodyweight squat', 'Push-ups', 'Dumbbell row', 'Plank']],
  ['Push', ['Bench press', 'Overhead press', 'Dumbbell fly', 'Triceps pushdown']],
  ['Pull', ['Lat pulldown', 'Seated cable row', 'Face pull', 'Bicep curl']],
  ['Legs', ['Leg press', 'Seated leg curl', 'Leg extension', 'Calf press']],
  ['Core', ['Dead bug', 'Bird dog', 'Side plank', 'Reverse crunch']],
  ['At home', ['Push-ups', 'Glute bridge', 'Reverse lunge', 'Plank']],
  ['Bands', ['Band chest press', 'Band row', 'Banded squat', 'Band curl']],
  ['Kettlebells', ['Kettlebell deadlift', 'Kettlebell goblet squat', 'Kettlebell row', 'Kettlebell press']],
  ['Dumbbells', ['Dumbbell bench press', 'Dumbbell row', 'Dumbbell lunge', 'Dumbbell shoulder press']]
];
