import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Activity, Target, Settings, Check, Zap, Dumbbell, TrendingUp, X, Flame, Snowflake } from 'lucide-react';

// ============== CALCULATION HELPERS ==============

const parseTime = (timeStr) => {
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  if (parts.length !== 2) return null;
  const m = parseInt(parts[0]);
  const s = parseInt(parts[1]);
  if (isNaN(m) || isNaN(s)) return null;
  return m * 60 + s;
};

const formatTime = (seconds) => {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const calcMAS = (broncoSeconds) => 1200 / broncoSeconds;

const calcSplits = (goalSeconds) => {
  const setBase = goalSeconds / 5;
  return [
    Math.round(setBase - 1),
    Math.round(setBase),
    Math.round(setBase),
    Math.round(setBase),
    Math.round(setBase - 1),
  ];
};

const calcCumulative = (splits) => {
  let cum = 0;
  return splits.map(s => { cum += s; return cum; });
};

// ============== PROTOCOL LIBRARY ==============
// Detailed warm-up and cool-down protocols, keyed by id

const PROTOCOLS = {
  'wu-sprint': {
    title: 'Sprint Warm-Up',
    duration: '12–15 min',
    intent: 'Raise core temp, prime CNS, and rehearse sprint mechanics. Skipping this dramatically increases hamstring/calf injury risk on max-effort sprints.',
    blocks: [
      { name: 'Raise', items: [
        '3 min easy jog',
        '2 min skipping or pogo hops in place'
      ]},
      { name: 'Mobilise', items: [
        'Leg swings: 10 forward/back per leg',
        'Leg swings: 10 lateral per leg',
        'World\'s greatest stretch: 5 per side',
        'Hip circles: 8 each direction',
        'Ankle rolls: 10 each direction'
      ]},
      { name: 'Activate (sprint drills, ~15 m each)', items: [
        'A-skips × 2',
        'B-skips × 2',
        'High knees × 2',
        'Butt kicks × 2',
        'Straight-leg bounds × 2',
        'Carioca × 2'
      ]},
      { name: 'Potentiate', items: [
        '3–4 build-up runs over 40–50 m',
        'Build from 60% → 80% → 90% → 95%',
        'Walk back recovery between each',
        'Last build-up should feel sharp, not tired'
      ]}
    ]
  },
  'wu-gym': {
    title: 'Gym Warm-Up',
    duration: '8–10 min',
    intent: 'Get blood flow into working muscles, prime joints, rehearse movement patterns. Then ramp into the first lift with progressively heavier sets.',
    blocks: [
      { name: 'Raise', items: [
        '3–5 min easy bike, row, or skip',
        'Get a light sweat going'
      ]},
      { name: 'Mobilise', items: [
        'World\'s greatest stretch: 5 per side',
        'Cossack squat: 5 per side',
        'T-spine rotations: 8 per side',
        'Cat-cow: 8 reps',
        'Glute bridge: 10 reps'
      ]},
      { name: 'Activate', items: [
        'Banded glute walk: 10 steps each direction',
        'Scapular pull-ups or band pull-aparts: 12 reps',
        'Dead bug: 6 per side'
      ]},
      { name: 'Ramp into first lift', items: [
        'Empty bar × 8 reps',
        '40% 1RM × 5',
        '60% 1RM × 3',
        '75% 1RM × 2',
        '85% 1RM × 1',
        'Then start working sets'
      ]}
    ]
  },
  'wu-bronco': {
    title: 'Bronco Interval Warm-Up',
    duration: '12 min',
    intent: 'Prepare the aerobic and anaerobic systems for sustained high-intensity running with turns. Don\'t skip the strides — they prime the neuromuscular system for the speed required.',
    blocks: [
      { name: 'Raise', items: [
        '5 min easy jog',
        'Build the last minute slightly faster'
      ]},
      { name: 'Mobilise', items: [
        'Leg swings: 10 forward/back per leg',
        'Leg swings: 10 lateral per leg',
        'Hip openers: 8 per side',
        'Ankle bounces: 20 reps'
      ]},
      { name: 'Drills (~15 m each)', items: [
        'A-skips × 2',
        'B-skips × 2',
        'High knees × 2',
        'Lateral shuffle × 2'
      ]},
      { name: 'Strides', items: [
        '4 × 50 m strides',
        'Build from 70% to 85%',
        'Walk back recovery',
        'Practice one or two turns at the end of the last stride'
      ]}
    ]
  },
  'wu-tempo': {
    title: 'Tempo / Aerobic Warm-Up',
    duration: '10 min',
    intent: 'Light prep — tempo running is itself a warm-up of sorts, so keep this brief and easy.',
    blocks: [
      { name: 'Raise', items: [
        '5 min very easy jog',
        'Conversational pace'
      ]},
      { name: 'Mobilise', items: [
        'Leg swings: 10 each direction per leg',
        'Hip circles: 8 each direction'
      ]},
      { name: 'Drills (~15 m each)', items: [
        'A-skips × 1',
        'High knees × 1',
        'Butt kicks × 1'
      ]}
    ]
  },
  'wu-test': {
    title: 'Test Day Warm-Up (Bronco)',
    duration: '15–18 min',
    intent: 'Prime everything without burning a match. Finish 5–10 min before the test starts so HR settles slightly. Don\'t over-cook this.',
    blocks: [
      { name: 'Raise', items: [
        '5 min easy jog',
        'Last minute build to moderate pace'
      ]},
      { name: 'Mobilise', items: [
        'Leg swings: 10 each direction per leg',
        'World\'s greatest stretch: 3 per side',
        'Hip circles: 8 each direction',
        'Ankle bounces: 20'
      ]},
      { name: 'Drills (~15–20 m each)', items: [
        'A-skips × 2',
        'B-skips × 2',
        'High knees × 1',
        'Lateral shuffle × 1'
      ]},
      { name: 'Strides', items: [
        '3 × 50 m strides',
        'Build progressively: 70% → 85% → 95%',
        'Last stride should feel fast but easy',
        'Walk back recovery'
      ]},
      { name: 'Final prep', items: [
        'Practice 2 turns at the line at race pace',
        'Drink small sip of water',
        '5–10 min relaxed before the start',
        'Mental rehearsal of pacing plan'
      ]}
    ]
  },
  'cd-sprint': {
    title: 'Sprint / Plyo Cool-Down',
    duration: '8–10 min',
    intent: 'Bring HR down gradually and start the recovery process. Don\'t skip — sprint sessions create significant tissue stress.',
    blocks: [
      { name: 'Easy aerobic', items: [
        '5 min easy jog or walk',
        'Conversational, very relaxed'
      ]},
      { name: 'Static stretch (hold each 30 s)', items: [
        'Standing hamstring stretch — each leg',
        'Couch stretch (hip flexor) — each side',
        'Pigeon stretch — each side',
        'Calf stretch (straight + bent knee) — each leg',
        'Standing quad stretch — each leg'
      ]},
      { name: 'Hydrate + refuel', items: [
        '500 ml water minimum',
        '20–40 g protein within 30–60 min',
        'Carbs to replace glycogen'
      ]}
    ]
  },
  'cd-gym': {
    title: 'Gym Cool-Down',
    duration: '5–8 min',
    intent: 'Quick wind-down and basic mobility for what was worked. Optional but improves recovery.',
    blocks: [
      { name: 'Static stretch (hold each 30 s)', items: [
        'Stretch the muscles you trained most',
        'Lower body day: hamstrings, quads, glutes, calves',
        'Upper body day: pecs, lats, posterior shoulder'
      ]},
      { name: 'Recovery basics', items: [
        '500 ml water',
        '30–40 g protein within an hour',
        'Foam roll problem areas if you have a roller'
      ]}
    ]
  },
  'cd-bronco': {
    title: 'Bronco Interval Cool-Down',
    duration: '8 min',
    intent: 'Critical for recovery between Bronco interval days. Lactate clearance is faster with active cool-down than passive.',
    blocks: [
      { name: 'Active recovery', items: [
        '5 min easy jog',
        'Or 8 min easy walk if jogging is too much',
        'HR should drop to <120 bpm by end'
      ]},
      { name: 'Static stretch (hold each 30 s)', items: [
        'Hamstring stretch — each leg',
        'Calf stretch — each leg',
        'Hip flexor stretch — each side',
        'Glute stretch (figure-4) — each side'
      ]},
      { name: 'Hydrate + refuel', items: [
        '500–750 ml water + electrolytes',
        'Carbs + protein within 30 min',
        'Track session pace + RPE in app'
      ]}
    ]
  },
  'cd-tempo': {
    title: 'Tempo Cool-Down',
    duration: '8 min',
    intent: 'Light flush, gentle stretches.',
    blocks: [
      { name: 'Easy walk', items: [
        '3 min walk to bring HR down'
      ]},
      { name: 'Static stretch (hold each 30 s)', items: [
        'Hamstring stretch — each leg',
        'Calf stretch — each leg',
        'Hip flexor — each side',
        'Quad stretch — each leg'
      ]}
    ]
  }
};



const buildProgram = (broncoSeconds, goalSeconds) => {
  const mas = calcMAS(broncoSeconds);
  const dist105 = Math.round(mas * 1.05 * 30);
  const dist110 = Math.round(mas * 1.10 * 30);
  const goalSetPace = goalSeconds / 5;
  const brokenTarget = Math.round(goalSetPace / 0.9);
  const rehearsalTotal = Math.round(broncoSeconds / 0.9);
  const primerTarget = Math.round(goalSetPace / 0.85);

  const lift = (id, name, sets, reps, notes = '') => ({ type: 'lift', id, name, sets, reps, notes });
  const note = (text) => ({ type: 'note', text });
  const header = (text) => ({ type: 'header', text });
  const protocol = (id, label) => ({ type: 'protocol', id, label });

  return {
    mas: mas.toFixed(2),
    dist105, dist110, brokenTarget, rehearsalTotal, primerTarget,
    goalSetPace: Math.round(goalSetPace),
    splits: calcSplits(goalSeconds),
    phases: [
      {
        id: 0, name: 'Recovery', dates: '1–5 Jun', days: 5, color: '#6b7280',
        focus: 'Complete rest. Sleep, eat, decompress.',
        sessions: [
          { day: 'All days', title: 'Full Rest', items: [
            note('9+ hours sleep'),
            note('Eat to maintain bodyweight'),
            note('Light mobility if stiff'),
            note('No structured training')
          ]}
        ]
      },
      {
        id: 1, name: 'Holiday Reactivation', dates: '6–17 Jun', days: 12, color: '#0891b2',
        focus: 'Bodyweight + minimal equipment. Reintroduce running and plyos.',
        sessions: [
          { day: 'Mon & Thu', title: 'Sprint + Plyo', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            note('Pogo jumps: 3×10 contacts'),
            note('Broad jump: 4×3'),
            note('10 m sprints: 5×10 m @ 85%'),
            note('20 m sprints: 4×20 m @ 90%'),
            note('Thu only: 6×40 m on 30 s (RSA finisher)'),
            protocol('cd-sprint', 'Cool-Down')
          ]},
          { day: 'Tue & Fri', title: 'Bodyweight Strength', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p1-bss', 'Bulgarian split squat', '4', '8/leg', 'Add backpack with water bottles for load if available'),
            lift('p1-pu', 'Push-ups (decline/archer/weighted)', '4', '8–12'),
            lift('p1-glute', 'Single-leg glute bridge', '3', '10/leg', 'Pause 1 s at top'),
            lift('p1-pull', 'Pull-up or band row', '4', 'AMRAP-2', 'Leave 2 reps in reserve. Log load if banded/weighted.'),
            lift('p1-nordic', 'Nordic hamstring curl', '3', '5', 'Slow eccentric'),
            lift('p1-hollow', 'Hollow body hold', '3', '30 s'),
            lift('p1-side', 'Side plank reach-through', '3', '8/side'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Wed', title: 'Easy Aerobic', items: [
            note('30 min easy run/swim/bike (zone 2)'),
            note('Finish with 4×50 m strides @ 80%')
          ]},
          { day: 'Sat', title: 'Tempo Run', items: [
            protocol('wu-tempo', 'Tempo Warm-Up'),
            note('10×100 m @ 70%, walk-back rest'),
            protocol('cd-tempo', 'Cool-Down')
          ]},
          { day: 'Sun', title: 'Off', items: [note('Full rest')] }
        ]
      },
      {
        id: 2, name: 'Strength-Speed Block', dates: '18 Jun – 1 Jul', days: 14, color: '#dc2626',
        focus: 'Heavy compounds, low-amplitude plyos, acceleration sprints, Bronco intervals begin.',
        sessions: [
          { day: 'Mon', title: 'Lower Power + Acceleration', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            header('TRACK / PLYOS'),
            note('Pogo jumps: 3×10–12 contacts'),
            note('Broad jump: 4×3'),
            note('10 m sprints: 6×10 m @ 90–95%'),
            note('20 m sprints: 4–5×20 m @ 90–95%'),
            note('30 m sprints: 3×30 m @ 90–95%'),
            header('GYM'),
            lift('p2-tbdl', 'Trap bar deadlift', '4', '4–5', 'Build to RPE 8'),
            lift('p2-bss', 'Bulgarian split squat', '3', '6/leg', 'Loaded, controlled'),
            lift('p2-nordic', 'Nordic hamstring curl', '3', '5–6', '4–5 s eccentric'),
            lift('p2-hlr', 'Hanging leg raise', '3', '10–12'),
            lift('p2-pallof', 'Pallof press', '3', '10/side'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Tue', title: 'Upper Power', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p2-mbcp', 'Med ball chest pass', '4', '5', 'Explosive — log ball weight'),
            lift('p2-bench', 'Bench press', '4', '5', 'RPE 8'),
            lift('p2-wpu', 'Weighted pull-up', '4', '5'),
            lift('p2-pp', 'Single-arm DB push press', '3', '5/side', 'Drive from legs'),
            lift('p2-csr', 'Chest-supported row', '3', '8'),
            lift('p2-fp', 'Face pull', '3', '12'),
            lift('p2-sc', 'Suitcase carry', '3', '30 m/side'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Wed', title: 'Bronco Intervals — 30-30s', items: [
            protocol('wu-bronco', 'Bronco Warm-Up'),
            note(`30-30s @ 105% MAS: ${dist105} m in 30 s`),
            note('W1: 2 sets of 8 reps  |  W2: 2 sets of 10 reps'),
            note('3 min rest between sets'),
            protocol('cd-bronco', 'Cool-Down')
          ]},
          { day: 'Thu', title: 'Speed + Plyos', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            header('TRACK / PLYOS'),
            note('Box jump (50–60 cm): 4×3'),
            note('Single-leg bound: 3×5/leg'),
            note('Flying 20s: 4–5×20 m @ 90–100%'),
            note('40 m build-ups: 3×40 m'),
            header('GYM (LIGHT)'),
            lift('p2-ht', 'Hip thrust', '3', '8', 'Pause 1 s at top'),
            lift('p2-cope', 'Copenhagen plank', '3', '20 s/side'),
            lift('p2-calf', 'Calf raise (bent knee)', '3', '12'),
            protocol('cd-sprint', 'Cool-Down')
          ]},
          { day: 'Fri', title: 'Full-Body Strength', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p2-sq', 'Back squat', '4', '4–5', 'RPE 8'),
            lift('p2-rdl', 'Romanian deadlift', '3', '6'),
            lift('p2-idp', 'Incline DB press', '3', '8'),
            lift('p2-slrdl', 'Single-leg RDL', '3', '8/leg'),
            lift('p2-pu', 'Pull-up', '3', 'AMRAP-1'),
            lift('p2-aw', 'Ab wheel rollout', '3', '8'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Sat', title: 'Bronco Intervals B + Agility', items: [
            protocol('wu-bronco', 'Bronco Warm-Up'),
            note('5-10-5 pro agility: 6×1 rep'),
            note(`Broken Bronco: ${brokenTarget} s per 240 m set`),
            note('W1: 3 sets  |  W2: 4 sets'),
            note('75 s rest between sets'),
            protocol('cd-bronco', 'Cool-Down')
          ]},
          { day: 'Sun', title: 'Off', items: [note('Complete rest')] }
        ]
      },
      {
        id: 3, name: 'Speed-Power & Bronco Sharpening', dates: '2–8 Jul', days: 7, color: '#ea580c',
        focus: 'Speed reps in gym, max velocity sprints, full Bronco rehearsal.',
        sessions: [
          { day: 'Mon', title: 'Lower Power + Top-End Speed', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            header('TRACK / PLYOS'),
            note('Depth jump (40 cm): 4×3'),
            note('Hurdle hops: 3×5'),
            note('Flying 30s: 4×30 m fly @ 95–100%'),
            note('40 m sprints: 3×40 m @ 95%'),
            header('GYM (SPEED EMPHASIS)'),
            lift('p3-tbj', 'Trap bar jump (light)', '5', '3', 'Max bar speed'),
            lift('p3-sqs', 'Squat (speed reps)', '5', '3', '60–65% 1RM, fastest concentric'),
            lift('p3-bss', 'Bulgarian split squat', '3', '5/leg'),
            lift('p3-nordic', 'Nordic hamstring curl', '3', '6'),
            lift('p3-pallof', 'Pallof press', '3', '10/side'),
            protocol('cd-sprint', 'Cool-Down')
          ]},
          { day: 'Tue', title: 'Upper Power', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p3-mbrt', 'Med ball rotational throw', '4', '4/side', 'Hip drive — log ball weight'),
            lift('p3-bens', 'Bench (speed reps)', '5', '3', '60% 1RM, fastest possible'),
            lift('p3-wpu', 'Weighted pull-up', '4', '3', 'Heavy'),
            lift('p3-pp', 'Push press', '4', '3'),
            lift('p3-csr', 'Chest-supported row', '3', '8'),
            lift('p3-sc', 'Suitcase carry', '3', '40 m/side'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Wed', title: 'Active Recovery', items: [
            note('25 min easy bike or swim'),
            note('Mobility flow: 15 min'),
            note('Soft tissue work: 10 min')
          ]},
          { day: 'Thu', title: 'Max Velocity + Plyos', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            header('TRACK / PLYOS'),
            note('Single-leg box jump: 3×3/leg'),
            note('Bounding (alternate-leg): 4×20 m'),
            note('Flying 20s (TIMED): 4×20 m @ 100%'),
            note('50 m sprints: 3×50 m @ 95–100%'),
            note('60 m sprint (TIMED): 1×60 m @ 100%'),
            header('GYM (LIGHT)'),
            lift('p3-ht', 'Hip thrust', '3', '6', 'Heavy + pause'),
            lift('p3-cope', 'Copenhagen plank', '3', '30 s/side'),
            protocol('cd-sprint', 'Cool-Down')
          ]},
          { day: 'Fri', title: 'Strength (reduced)', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p3-sq', 'Back squat', '3', '3', 'RPE 7'),
            lift('p3-rdl', 'Romanian deadlift', '3', '5'),
            lift('p3-idp', 'Incline DB press', '3', '6'),
            lift('p3-pu', 'Pull-up', '3', 'AMRAP-2', 'Leave 2 in tank'),
            lift('p3-aw', 'Ab wheel rollout', '3', '10'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Sat', title: 'BRONCO REHEARSAL', items: [
            protocol('wu-test', 'Test-Style Warm-Up'),
            note(`Bronco @ 90% target pace: ${formatTime(rehearsalTotal)} target`),
            note('DO NOT go all-out. Practice pacing, turns, breathing.'),
            protocol('cd-bronco', 'Cool-Down')
          ]},
          { day: 'Sun', title: 'Off', items: [note('Complete rest')] }
        ]
      },
      {
        id: 4, name: 'Taper & Bronco Peak', dates: '9–14 Jul', days: 6, color: '#7c3aed',
        focus: 'Volume cut 50%, intensity preserved on key outputs.',
        sessions: [
          { day: 'Wed 9 Jul', title: 'Light Power', items: [
            protocol('wu-gym', 'Gym Warm-Up'),
            lift('p4-bj', 'Broad jump', '3', '3', '100% effort — log distance instead of weight'),
            lift('p4-tbj', 'Trap bar jump (light)', '3', '3', 'Fast'),
            lift('p4-sq', 'Squat', '3', '3', 'RPE 7 — feel sharp, not heavy'),
            lift('p4-pu', 'Pull-up', '2', '5', 'Crisp'),
            lift('p4-pallof', 'Pallof press', '2', '10/side'),
            protocol('cd-gym', 'Cool-Down')
          ]},
          { day: 'Thu 10 Jul', title: 'Speed Touch', items: [
            protocol('wu-sprint', 'Sprint Warm-Up'),
            note('10 m sprints: 3×10 m @ 100%'),
            note('Flying 20s: 3×20 m @ 100%'),
            note('Walk away feeling FRESH, not tired'),
            protocol('cd-sprint', 'Cool-Down')
          ]},
          { day: 'Fri 11 Jul', title: 'Off', items: [note('Complete rest')] },
          { day: 'Sat 12 Jul', title: 'Bronco Primer', items: [
            protocol('wu-bronco', 'Bronco Warm-Up'),
            note(`1 set of 240 m @ 85% pace: ${primerTarget} s target`),
            note('4×50 m strides, walk back'),
            protocol('cd-bronco', 'Cool-Down')
          ]},
          { day: 'Sun 13 Jul', title: 'Off', items: [
            note('Sleep, hydrate, carb-up'),
            note('No alcohol, no late nights')
          ]},
          { day: 'Mon 14 Jul', title: 'Activation (day before)', items: [
            note('5 min easy jog'),
            note('Dynamic mobility + A-skips, B-skips'),
            note('3×30 m strides @ 70–80%'),
            note('Stop. Eat normally. Sleep early.')
          ]},
          { day: 'Tue 15 Jul', title: '🏆 BRONCO TEST', items: [
            note('Breakfast 2–3 h before (carbs + protein)'),
            note('500 ml water + electrolytes 60–90 min before'),
            protocol('wu-test', 'Test Day Warm-Up'),
            note('PACING (see Pacing tab)'),
            note('Set 1: deliberately controlled'),
            note('Sets 2–3: lock breathing pattern'),
            note('Set 4: where the test is won'),
            note('Set 5: empty the tank')
          ]}
        ]
      }
    ]
  };
};

// ============== STORAGE ==============

const STORAGE_KEY = 'bronco-trainer-v2';

const saveData = async (data) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (e) { console.error('Save failed:', e); }
};

const loadData = async () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
};

// ============== APP ==============

export default function BroncoTrainer() {
  const [view, setView] = useState('loading');
  const [data, setData] = useState({
    previousBronco: '4:58',
    goalBronco: '4:50',
    bodyweight: '',
    sessionLogs: {},
    completedSessions: {},
    units: 'kg'
  });
  const [activePhase, setActivePhase] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [activeLift, setActiveLift] = useState(null);
  const [activeProtocol, setActiveProtocol] = useState(null);

  useEffect(() => {
    (async () => {
      const stored = await loadData();
      if (stored) {
        setData({ units: 'kg', sessionLogs: {}, ...stored });
        setView('dashboard');
      } else {
        setView('setup');
      }
    })();
  }, []);

  useEffect(() => {
    if (view !== 'loading' && view !== 'setup') saveData(data);
  }, [data, view]);

  const broncoSec = parseTime(data.previousBronco);
  const goalSec = parseTime(data.goalBronco);
  const program = (broncoSec && goalSec) ? buildProgram(broncoSec, goalSec) : null;

  const updateField = (field, value) => setData(d => ({ ...d, [field]: value }));

  const toggleSessionComplete = (phaseId, day) => {
    const key = `${phaseId}-${day}`;
    setData(d => ({
      ...d,
      completedSessions: { ...d.completedSessions, [key]: !d.completedSessions[key] }
    }));
  };

  const getLastEntry = (liftId) => {
    const allEntries = [];
    Object.values(data.sessionLogs || {}).forEach(sessionLog => {
      if (sessionLog[liftId]) allEntries.push(...sessionLog[liftId]);
    });
    if (allEntries.length === 0) return null;
    allEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
    return allEntries[0];
  };

  const getLiftHistory = (liftId) => {
    const allEntries = [];
    Object.entries(data.sessionLogs || {}).forEach(([sessionKey, sessionLog]) => {
      if (sessionLog[liftId]) {
        sessionLog[liftId].forEach(entry => allEntries.push({ ...entry, sessionKey }));
      }
    });
    allEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
    return allEntries;
  };

  const saveLiftEntry = (phaseId, day, liftId, sets) => {
    const sessionKey = `${phaseId}-${day}`;
    const entry = {
      date: new Date().toISOString(),
      sets: sets.filter(s => s.weight || s.reps)
    };
    setData(d => {
      const sessionLogs = { ...d.sessionLogs };
      if (!sessionLogs[sessionKey]) sessionLogs[sessionKey] = {};
      const liftEntries = sessionLogs[sessionKey][liftId] || [];
      sessionLogs[sessionKey][liftId] = [...liftEntries, entry];
      return { ...d, sessionLogs };
    });
  };

  const sessionHasLogs = (phaseId, day) => {
    const sessionKey = `${phaseId}-${day}`;
    const log = data.sessionLogs?.[sessionKey];
    return log && Object.keys(log).length > 0;
  };

  const totalCompleted = Object.values(data.completedSessions || {}).filter(Boolean).length;
  const totalSessions = program ? program.phases.reduce((sum, p) => sum + p.sessions.length, 0) : 0;
  const totalLogged = Object.values(data.sessionLogs || {}).reduce((sum, sl) =>
    sum + Object.values(sl).reduce((s, entries) => s + entries.length, 0), 0);

  const styles = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=JetBrains+Mono:wght@400;500;700&family=Inter:wght@400;500;600;700;800&display=swap');
    body, html, #root { background: #0a0a0a; }
    .app { min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5; font-family: 'Inter', sans-serif; max-width: 480px; margin: 0 auto; position: relative; padding-bottom: calc(80px + env(safe-area-inset-bottom)); padding-top: env(safe-area-inset-top); }
    .display-font { font-family: 'Archivo Black', sans-serif; letter-spacing: -0.02em; }
    .mono { font-family: 'JetBrains Mono', monospace; }
    .top-bar { padding: 24px 20px 16px; border-bottom: 1px solid #1a1a1a; background: linear-gradient(180deg, #0a0a0a 0%, #0f0f0f 100%); position: sticky; top: 0; z-index: 10; backdrop-filter: blur(20px); }
    .brand { font-family: 'Archivo Black', sans-serif; font-size: 14px; letter-spacing: 0.15em; color: #f5f5f5; text-transform: uppercase; }
    .brand-accent { color: #ff3838; }
    .page-title { font-family: 'Archivo Black', sans-serif; font-size: 32px; line-height: 0.95; margin-top: 8px; text-transform: uppercase; }
    .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 16px 20px; }
    .stat-card { background: #141414; border: 1px solid #1f1f1f; padding: 14px; border-radius: 4px; }
    .stat-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.15em; color: #666; text-transform: uppercase; margin-bottom: 6px; }
    .stat-value { font-family: 'Archivo Black', sans-serif; font-size: 22px; color: #f5f5f5; }
    .stat-value.accent { color: #ff3838; }
    .stat-value.success { color: #22c55e; }
    .section-header { padding: 24px 20px 8px; display: flex; align-items: baseline; justify-content: space-between; }
    .section-title { font-family: 'Archivo Black', sans-serif; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #888; }
    .section-meta { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #555; }
    .phase-list { padding: 0 20px; }
    .phase-card { background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; padding: 16px; margin-bottom: 8px; cursor: pointer; transition: all 0.15s ease; position: relative; overflow: hidden; }
    .phase-card:hover, .phase-card:active { border-color: #333; transform: translateY(-1px); }
    .phase-card-bar { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; }
    .phase-num { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #555; letter-spacing: 0.1em; }
    .phase-name { font-family: 'Archivo Black', sans-serif; font-size: 18px; margin: 4px 0 4px; text-transform: uppercase; }
    .phase-dates { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #888; }
    .phase-focus { font-size: 13px; color: #aaa; margin-top: 8px; line-height: 1.4; }
    .session-list { padding: 16px 20px 80px; }
    .session-card { background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; padding: 14px 16px; margin-bottom: 8px; cursor: pointer; display: flex; align-items: center; gap: 12px; transition: all 0.15s ease; }
    .session-card:hover { border-color: #333; }
    .session-card.complete { opacity: 0.5; }
    .check-box { width: 22px; height: 22px; border-radius: 4px; border: 1.5px solid #444; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s ease; }
    .check-box.complete { background: #ff3838; border-color: #ff3838; }
    .session-info { flex: 1; min-width: 0; }
    .session-day { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #666; text-transform: uppercase; letter-spacing: 0.15em; }
    .session-title { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; margin-top: 2px; color: #f5f5f5; display: flex; align-items: center; }
    .session-badge { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #ff3838; letter-spacing: 0.1em; margin-left: 8px; }
    .session-detail-list { padding: 16px 20px 100px; }
    .detail-note { padding: 12px 14px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 6px; font-size: 14px; line-height: 1.5; color: #d5d5d5; }
    .detail-header { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #ff3838; letter-spacing: 0.2em; text-transform: uppercase; padding: 16px 4px 8px; margin-top: 4px; }
    .lift-card { background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; padding: 14px; margin-bottom: 6px; cursor: pointer; transition: all 0.15s ease; position: relative; }
    .lift-card:hover, .lift-card:active { border-color: #2a2a2a; }
    .lift-card.has-data { border-left: 3px solid #ff3838; }
    .protocol-card { background: linear-gradient(135deg, #14140f 0%, #141414 100%); border: 1px solid #2a2618; border-radius: 6px; padding: 14px; margin-bottom: 6px; cursor: pointer; transition: all 0.15s ease; display: flex; align-items: center; gap: 12px; }
    .protocol-card:hover, .protocol-card:active { border-color: #3a3528; }
    .protocol-card.cooldown { background: linear-gradient(135deg, #0f1418 0%, #141414 100%); border-color: #1f2a30; }
    .protocol-card.cooldown:hover, .protocol-card.cooldown:active { border-color: #2a3a44; }
    .protocol-icon { width: 36px; height: 36px; border-radius: 6px; background: rgba(255, 140, 66, 0.12); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #ff8c42; }
    .protocol-icon.cooldown { background: rgba(56, 189, 248, 0.1); color: #38bdf8; }
    .protocol-info { flex: 1; min-width: 0; }
    .protocol-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #ff8c42; }
    .protocol-label.cooldown { color: #38bdf8; }
    .protocol-name { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; color: #f5f5f5; margin-top: 2px; }
    .proto-block { margin-bottom: 18px; }
    .proto-block-header { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #ff8c42; letter-spacing: 0.2em; text-transform: uppercase; padding: 0 4px 8px; border-bottom: 1px solid #2a2618; margin-bottom: 8px; }
    .proto-block-header.cooldown { color: #38bdf8; border-color: #1f2a30; }
    .proto-item { padding: 10px 14px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 4px; font-size: 13px; line-height: 1.45; color: #d5d5d5; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 200; display: flex; align-items: flex-end; justify-content: center; backdrop-filter: blur(4px); animation: fadeIn 0.2s ease; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    .modal-sheet { background: #0a0a0a; width: 100%; max-width: 480px; max-height: 90vh; border-radius: 16px 16px 0 0; border-top: 1px solid #2a2a2a; overflow-y: auto; animation: slideUp 0.25s ease; }
    .modal-handle { width: 40px; height: 4px; background: #333; border-radius: 2px; margin: 12px auto 0; }
    .modal-header { padding: 16px 20px; border-bottom: 1px solid #1a1a1a; position: sticky; top: 0; background: #0a0a0a; z-index: 5; }
    .modal-header-row { display: flex; align-items: center; gap: 12px; }
    .modal-close { background: transparent; border: none; color: #555; cursor: pointer; padding: 4px; display: flex; align-items: center; justify-content: center; margin-left: auto; }
    .modal-close:hover { color: #f5f5f5; }
    .modal-title { font-family: 'Archivo Black', sans-serif; font-size: 22px; line-height: 1; text-transform: uppercase; }
    .modal-meta { font-family: 'JetBrains Mono', monospace; font-size: 10px; letter-spacing: 0.15em; text-transform: uppercase; color: #888; margin-top: 4px; }
    .modal-body { padding: 20px; padding-bottom: 40px; }
    .modal-intent { font-size: 13px; color: #aaa; line-height: 1.5; padding: 14px; background: #141414; border-left: 3px solid #ff8c42; border-radius: 0 4px 4px 0; margin-bottom: 20px; }
    .modal-intent.cooldown { border-color: #38bdf8; }
    .lift-row1 { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
    .lift-name { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; color: #f5f5f5; flex: 1; }
    .lift-prescribed { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #888; flex-shrink: 0; }
    .lift-notes { font-size: 11px; color: #777; margin-top: 6px; line-height: 1.4; font-style: italic; }
    .lift-last { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #ff8c42; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #2a2a2a; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .nav-bar { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 100%; max-width: 480px; background: #0f0f0f; border-top: 1px solid #222; padding: 12px 20px calc(12px + env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; z-index: 20; }
    .nav-btn { background: transparent; border: none; color: #555; padding: 8px 4px; font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px; transition: color 0.15s; }
    .nav-btn.active { color: #ff3838; }
    .back-btn { background: transparent; border: 1px solid #333; color: #aaa; padding: 8px 12px; font-family: 'JetBrains Mono', monospace; font-size: 11px; cursor: pointer; border-radius: 4px; display: inline-flex; align-items: center; gap: 6px; margin: 0 20px 12px; }
    .setup-screen { padding: 40px 24px; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; }
    .setup-title { font-family: 'Archivo Black', sans-serif; font-size: 40px; line-height: 0.95; margin-bottom: 8px; text-transform: uppercase; }
    .setup-sub { color: #888; margin-bottom: 32px; font-size: 14px; }
    .input-group { margin-bottom: 16px; }
    .input-label { font-family: 'JetBrains Mono', monospace; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #888; margin-bottom: 6px; display: block; }
    .input { width: 100%; background: #141414; border: 1px solid #2a2a2a; color: #f5f5f5; padding: 14px 16px; font-family: 'JetBrains Mono', monospace; font-size: 18px; border-radius: 4px; outline: none; transition: border-color 0.15s; }
    .input:focus { border-color: #ff3838; }
    .btn-primary { width: 100%; background: #ff3838; color: #0a0a0a; border: none; padding: 16px; font-family: 'Archivo Black', sans-serif; font-size: 14px; letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer; border-radius: 4px; margin-top: 16px; transition: transform 0.1s ease; }
    .btn-primary:hover { transform: translateY(-1px); }
    .btn-primary:active { transform: translateY(0); }
    .btn-secondary { width: 100%; background: transparent; color: #aaa; border: 1px solid #333; padding: 14px; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer; border-radius: 4px; margin-top: 8px; }
    .btn-secondary:hover { border-color: #555; }
    .log-header { padding: 24px 20px 16px; border-bottom: 1px solid #1a1a1a; }
    .log-name { font-family: 'Archivo Black', sans-serif; font-size: 24px; line-height: 1; margin-top: 8px; text-transform: uppercase; }
    .log-prescribed { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #ff3838; margin-top: 8px; letter-spacing: 0.05em; }
    .log-section { padding: 20px; }
    .set-row { display: grid; grid-template-columns: 50px 1fr 1fr 30px; gap: 8px; align-items: center; margin-bottom: 8px; }
    .set-row.header { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #666; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 12px; }
    .set-num { font-family: 'Archivo Black', sans-serif; font-size: 14px; color: #ff3838; text-align: center; }
    .set-input { background: #141414; border: 1px solid #2a2a2a; color: #f5f5f5; padding: 12px; font-family: 'JetBrains Mono', monospace; font-size: 16px; border-radius: 4px; outline: none; width: 100%; transition: border-color 0.15s; text-align: center; }
    .set-input:focus { border-color: #ff3838; }
    .set-remove { background: transparent; border: none; color: #555; cursor: pointer; padding: 4px; display: flex; align-items: center; justify-content: center; }
    .set-remove:hover { color: #ff3838; }
    .add-set-btn { width: 100%; background: transparent; border: 1px dashed #333; color: #888; padding: 10px; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; border-radius: 4px; cursor: pointer; margin-top: 4px; }
    .add-set-btn:hover { border-color: #555; color: #aaa; }
    .history-row { display: grid; grid-template-columns: 1fr auto; padding: 12px 14px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 6px; align-items: center; gap: 12px; }
    .history-date { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #888; letter-spacing: 0.05em; }
    .history-sets { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #f5f5f5; display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
    .history-set-tag { background: #1f1f1f; padding: 3px 7px; border-radius: 3px; color: #ff8c42; }
    .empty-history { padding: 24px 14px; text-align: center; color: #555; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; border: 1px dashed #222; border-radius: 4px; }
    .pacing-table { margin: 16px 20px; background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; overflow: hidden; }
    .pacing-row { display: grid; grid-template-columns: 1fr 1fr 1fr; padding: 14px 16px; border-bottom: 1px solid #1f1f1f; align-items: center; }
    .pacing-row:last-child { border-bottom: none; }
    .pacing-row.header { background: #0a0a0a; font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: #666; }
    .pacing-set { font-family: 'Archivo Black', sans-serif; font-size: 14px; text-transform: uppercase; }
    .pacing-time { font-family: 'JetBrains Mono', monospace; font-size: 16px; color: #ff3838; font-weight: 700; }
    .pacing-cum { font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #888; }
    .insight-card { background: linear-gradient(135deg, #1a0a0a 0%, #141414 100%); border: 1px solid #2a1f1f; padding: 16px; margin: 0 20px 8px; border-radius: 6px; }
    .insight-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #ff3838; letter-spacing: 0.2em; text-transform: uppercase; margin-bottom: 8px; }
    .insight-text { font-size: 13px; color: #d5d5d5; line-height: 1.5; }
    .progress-bar-bg { height: 6px; background: #1a1a1a; border-radius: 3px; overflow: hidden; margin: 8px 0; }
    .progress-bar-fill { height: 100%; background: linear-gradient(90deg, #ff3838 0%, #ff8c42 100%); transition: width 0.3s ease; }
    .grain-overlay { position: fixed; inset: 0; pointer-events: none; opacity: 0.03; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='0.9'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); z-index: 100; }
  `;

  if (view === 'loading') {
    return <div style={{ background: '#0a0a0a', color: '#f5f5f5', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace' }}>...</div>;
  }

  if (view === 'setup') {
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div className="setup-screen">
            <div className="brand">BRONCO<span className="brand-accent">.</span>RUN</div>
            <h1 className="setup-title">Set your<br/>baseline.</h1>
            <p className="setup-sub">All training paces are calculated from your previous Bronco time and your goal.</p>
            <div className="input-group">
              <label className="input-label">Previous Bronco Time</label>
              <input className="input" type="text" placeholder="4:58" value={data.previousBronco} onChange={(e) => updateField('previousBronco', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Goal Bronco Time</label>
              <input className="input" type="text" placeholder="4:50" value={data.goalBronco} onChange={(e) => updateField('goalBronco', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Bodyweight (optional)</label>
              <input className="input" type="text" placeholder="92" value={data.bodyweight} onChange={(e) => updateField('bodyweight', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Units</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['kg', 'lb'].map(u => (
                  <button key={u} onClick={() => updateField('units', u)} style={{
                    flex: 1, padding: 14, background: data.units === u ? '#ff3838' : '#141414',
                    color: data.units === u ? '#0a0a0a' : '#888', border: '1px solid #2a2a2a',
                    fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 700,
                    borderRadius: 4, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.1em'
                  }}>{u}</button>
                ))}
              </div>
            </div>
            <button className="btn-primary" onClick={() => {
              if (parseTime(data.previousBronco) && parseTime(data.goalBronco)) setView('dashboard');
            }}>Generate Program →</button>
          </div>
        </div>
      </>
    );
  }

  if (view === 'phase' && activePhase !== null && program) {
    const phase = program.phases[activePhase];
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div className="grain-overlay"></div>
          <div className="top-bar">
            <div className="brand">PHASE <span className="brand-accent">{phase.id}</span> / {program.phases.length - 1}</div>
            <h1 className="page-title">{phase.name}</h1>
            <div style={{ marginTop: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#888' }}>
              {phase.dates} · {phase.days} days
            </div>
          </div>
          <button className="back-btn" onClick={() => setView('dashboard')} style={{ marginTop: 16 }}>
            <ChevronLeft size={14}/> Back
          </button>
          <div className="insight-card">
            <div className="insight-label">PHASE FOCUS</div>
            <div className="insight-text">{phase.focus}</div>
          </div>
          <div className="section-header">
            <div className="section-title">Sessions</div>
            <div className="section-meta">{phase.sessions.length} blocks</div>
          </div>
          <div className="session-list">
            {phase.sessions.map((s, i) => {
              const key = `${phase.id}-${s.day}`;
              const complete = data.completedSessions[key];
              const hasLogs = sessionHasLogs(phase.id, s.day);
              const liftCount = s.items.filter(it => it.type === 'lift').length;
              return (
                <div key={i} className={`session-card ${complete ? 'complete' : ''}`}
                     onClick={() => { setActiveSession(i); setView('session'); }}>
                  <div className={`check-box ${complete ? 'complete' : ''}`}
                       onClick={(e) => { e.stopPropagation(); toggleSessionComplete(phase.id, s.day); }}>
                    {complete && <Check size={14} color="#0a0a0a" strokeWidth={3} />}
                  </div>
                  <div className="session-info">
                    <div className="session-day">{s.day}</div>
                    <div className="session-title">
                      <span>{s.title}</span>
                      {hasLogs && <span className="session-badge">● LOGGED</span>}
                    </div>
                  </div>
                  {liftCount > 0 && (
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#666', marginRight: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Dumbbell size={11} />{liftCount}
                    </div>
                  )}
                  <ChevronRight size={18} color="#444" />
                </div>
              );
            })}
          </div>
          <NavBar view={view} setView={setView} />
        </div>
      </>
    );
  }

  if (view === 'session' && activePhase !== null && activeSession !== null && program) {
    const phase = program.phases[activePhase];
    const session = phase.sessions[activeSession];
    const key = `${phase.id}-${session.day}`;
    const complete = data.completedSessions[key];
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div className="grain-overlay"></div>
          <div className="top-bar">
            <div className="brand" style={{ color: phase.color }}>{phase.name.toUpperCase()}</div>
            <h1 className="page-title" style={{ fontSize: 26 }}>{session.title}</h1>
            <div style={{ marginTop: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#888' }}>
              {session.day}
            </div>
          </div>
          <button className="back-btn" onClick={() => setView('phase')} style={{ marginTop: 16 }}>
            <ChevronLeft size={14}/> Back to Phase
          </button>
          <div className="session-detail-list">
            {session.items.map((item, i) => {
              if (item.type === 'header') return <div key={i} className="detail-header">{item.text}</div>;
              if (item.type === 'note') return <div key={i} className="detail-note">{item.text}</div>;
              if (item.type === 'protocol') {
                const isCooldown = item.id.startsWith('cd-');
                const proto = PROTOCOLS[item.id];
                return (
                  <div key={i} className={`protocol-card ${isCooldown ? 'cooldown' : ''}`}
                       onClick={() => setActiveProtocol(item.id)}>
                    <div className={`protocol-icon ${isCooldown ? 'cooldown' : ''}`}>
                      {isCooldown ? <Snowflake size={18} /> : <Flame size={18} />}
                    </div>
                    <div className="protocol-info">
                      <div className={`protocol-label ${isCooldown ? 'cooldown' : ''}`}>
                        {isCooldown ? 'COOL-DOWN' : 'WARM-UP'} · {proto?.duration || ''}
                      </div>
                      <div className="protocol-name">{item.label}</div>
                    </div>
                    <ChevronRight size={18} color="#444" />
                  </div>
                );
              }
              const lastEntry = getLastEntry(item.id);
              const hasData = !!lastEntry;
              return (
                <div key={i} className={`lift-card ${hasData ? 'has-data' : ''}`}
                     onClick={() => { setActiveLift({ ...item, phaseId: phase.id, day: session.day }); setView('lift'); }}>
                  <div className="lift-row1">
                    <div className="lift-name">{item.name}</div>
                    <div className="lift-prescribed">{item.sets} × {item.reps}</div>
                  </div>
                  {item.notes && <div className="lift-notes">{item.notes}</div>}
                  {lastEntry && (
                    <div className="lift-last">
                      <TrendingUp size={11} />
                      <span>LAST: {lastEntry.sets.map(s => `${s.weight || '—'}${data.units}×${s.reps || '—'}`).join('  ')}</span>
                    </div>
                  )}
                </div>
              );
            })}
            <button className="btn-primary" style={{ marginTop: 24 }}
                    onClick={() => { toggleSessionComplete(phase.id, session.day); setView('phase'); }}>
              {complete ? '✕ Mark Incomplete' : '✓ Mark Complete'}
            </button>
          </div>
          {activeProtocol && <ProtocolDetail protocolId={activeProtocol} onClose={() => setActiveProtocol(null)} />}
          <NavBar view={view} setView={setView} />
        </div>
      </>
    );
  }

  if (view === 'lift' && activeLift && program) {
    return <LiftLogger
      lift={activeLift}
      units={data.units || 'kg'}
      history={getLiftHistory(activeLift.id)}
      lastEntry={getLastEntry(activeLift.id)}
      onSave={(sets) => {
        saveLiftEntry(activeLift.phaseId, activeLift.day, activeLift.id, sets);
        setView('session');
      }}
      onCancel={() => setView('session')}
      styles={styles}
    />;
  }

  if (view === 'pacing' && program) {
    const cum = calcCumulative(program.splits);
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div className="grain-overlay"></div>
          <div className="top-bar">
            <div className="brand">PACING<span className="brand-accent">.</span>PLAN</div>
            <h1 className="page-title">Test Day<br/>Splits.</h1>
          </div>
          <div className="stat-grid">
            <div className="stat-card"><div className="stat-label">Previous</div><div className="stat-value">{data.previousBronco}</div></div>
            <div className="stat-card"><div className="stat-label">Goal</div><div className="stat-value accent">{data.goalBronco}</div></div>
          </div>
          <div className="section-header">
            <div className="section-title">Goal-Pace Splits</div>
            <div className="section-meta">240 m × 5</div>
          </div>
          <div className="pacing-table">
            <div className="pacing-row header"><div>Set</div><div>Split</div><div>Cumulative</div></div>
            {program.splits.map((s, i) => (
              <div key={i} className="pacing-row">
                <div className="pacing-set">SET {i + 1}</div>
                <div className="pacing-time">{s}s</div>
                <div className="pacing-cum">{formatTime(cum[i])}</div>
              </div>
            ))}
          </div>
          <div className="insight-card"><div className="insight-label">SET 1 → controlled</div><div className="insight-text">If you're not slightly frustrated by how easy it feels, you're going too fast. Banking energy here wins the test.</div></div>
          <div className="insight-card"><div className="insight-label">SETS 2–3 → lock in</div><div className="insight-text">Focus on breathing rhythm (2 in / 2 out). This is where most athletes lose pace control.</div></div>
          <div className="insight-card"><div className="insight-label">SET 4 → win the test</div><div className="insight-text">Drive arms, attack the turns. The test is decided in this set.</div></div>
          <div className="insight-card"><div className="insight-label">SET 5 → empty the tank</div><div className="insight-text">If you have anything left at the finish line, you paced too conservatively.</div></div>
          <div className="section-header">
            <div className="section-title">Interval Targets</div>
            <div className="section-meta">MAS = {program.mas} m/s</div>
          </div>
          <div className="pacing-table">
            <div className="pacing-row header"><div>Intensity</div><div>Speed</div><div>Distance/30s</div></div>
            <div className="pacing-row">
              <div className="pacing-set" style={{ fontSize: 12 }}>105% MAS</div>
              <div className="pacing-time" style={{ fontSize: 13 }}>{(parseFloat(program.mas) * 1.05).toFixed(2)} m/s</div>
              <div className="pacing-cum" style={{ color: '#ff3838', fontWeight: 700 }}>{program.dist105} m</div>
            </div>
            <div className="pacing-row">
              <div className="pacing-set" style={{ fontSize: 12 }}>110% MAS</div>
              <div className="pacing-time" style={{ fontSize: 13 }}>{(parseFloat(program.mas) * 1.10).toFixed(2)} m/s</div>
              <div className="pacing-cum" style={{ color: '#888' }}>{program.dist110} m</div>
            </div>
          </div>
          <div style={{ padding: '0 20px', marginBottom: 24 }}>
            <div className="insight-card" style={{ margin: 0 }}>
              <div className="insight-label">BROKEN BRONCO TARGET</div>
              <div className="insight-text">
                <strong style={{ color: '#ff3838', fontFamily: 'JetBrains Mono, monospace', fontSize: 16 }}>{program.brokenTarget}s</strong> per 240 m set during Phase 2 Saturday sessions.
              </div>
            </div>
          </div>
          <NavBar view={view} setView={setView} />
        </div>
      </>
    );
  }

  if (view === 'log' && program) {
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div className="grain-overlay"></div>
          <div className="top-bar">
            <div className="brand">SETTINGS<span className="brand-accent">.</span></div>
            <h1 className="page-title">Adjust.</h1>
          </div>
          <div style={{ padding: '24px 20px' }}>
            <div className="input-group">
              <label className="input-label">Previous Bronco</label>
              <input className="input" type="text" value={data.previousBronco} onChange={(e) => updateField('previousBronco', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Goal Bronco</label>
              <input className="input" type="text" value={data.goalBronco} onChange={(e) => updateField('goalBronco', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Bodyweight</label>
              <input className="input" type="text" value={data.bodyweight} onChange={(e) => updateField('bodyweight', e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">Units</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['kg', 'lb'].map(u => (
                  <button key={u} onClick={() => updateField('units', u)} style={{
                    flex: 1, padding: 14, background: data.units === u ? '#ff3838' : '#141414',
                    color: data.units === u ? '#0a0a0a' : '#888', border: '1px solid #2a2a2a',
                    fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 700,
                    borderRadius: 4, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.1em'
                  }}>{u}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="section-header">
            <div className="section-title">Progress</div>
            <div className="section-meta">{totalCompleted}/{totalSessions} done · {totalLogged} lifts</div>
          </div>
          <div style={{ padding: '0 20px 24px' }}>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${(totalCompleted / totalSessions) * 100}%` }} />
            </div>
            <div className="mono" style={{ fontSize: 11, color: '#666', marginTop: 8 }}>
              {Math.round((totalCompleted / totalSessions) * 100)}% sessions complete
            </div>
          </div>
          <div style={{ padding: '0 20px' }}>
            <button onClick={() => {
              if (window.confirm('Reset all progress and lift logs? This cannot be undone.')) {
                setData({
                  previousBronco: '4:58', goalBronco: '4:50', bodyweight: '',
                  sessionLogs: {}, completedSessions: {}, units: 'kg'
                });
              }
            }} className="btn-secondary">Reset All Data</button>
          </div>
          <NavBar view={view} setView={setView} />
        </div>
      </>
    );
  }

  if (!program) {
    return (
      <>
        <style>{styles}</style>
        <div className="app">
          <div style={{ padding: 40, textAlign: 'center' }}>
            <p style={{ color: '#888', marginBottom: 20 }}>Invalid time format. Use M:SS (e.g. 4:58)</p>
            <button className="btn-primary" onClick={() => setView('setup')}>Back to Setup</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{styles}</style>
      <div className="app">
        <div className="grain-overlay"></div>
        <div className="top-bar">
          <div className="brand">BRONCO<span className="brand-accent">.</span>RUN</div>
          <h1 className="page-title">5-Phase<br/>Build.</h1>
        </div>
        <div className="stat-grid">
          <div className="stat-card"><div className="stat-label">Previous</div><div className="stat-value mono">{data.previousBronco}</div></div>
          <div className="stat-card"><div className="stat-label">Target</div><div className="stat-value accent mono">{data.goalBronco}</div></div>
          <div className="stat-card">
            <div className="stat-label">Your MAS</div>
            <div className="stat-value mono" style={{ fontSize: 18 }}>{program.mas} <span style={{ fontSize: 12, color: '#666' }}>m/s</span></div>
          </div>
          <div className="stat-card"><div className="stat-label">Lifts Logged</div><div className="stat-value success">{totalLogged}</div></div>
        </div>
        <div style={{ padding: '0 20px' }}>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: `${(totalCompleted / totalSessions) * 100}%` }} />
          </div>
        </div>
        <div className="section-header">
          <div className="section-title">Phases</div>
          <div className="section-meta">1 Jun → 15 Jul</div>
        </div>
        <div className="phase-list">
          {program.phases.map((phase, i) => (
            <div key={i} className="phase-card" onClick={() => { setActivePhase(i); setView('phase'); }}>
              <div className="phase-card-bar" style={{ background: phase.color }}></div>
              <div className="phase-num">PHASE 0{phase.id}</div>
              <div className="phase-name">{phase.name}</div>
              <div className="phase-dates">{phase.dates} · {phase.days} days</div>
              <div className="phase-focus">{phase.focus}</div>
            </div>
          ))}
        </div>
        <NavBar view={view} setView={setView} />
      </div>
    </>
  );
}

// ============== LIFT LOGGER ==============

function LiftLogger({ lift, units, history, lastEntry, onSave, onCancel, styles }) {
  const initialSets = (() => {
    if (lastEntry && lastEntry.sets.length > 0) {
      return lastEntry.sets.map(s => ({ weight: s.weight || '', reps: s.reps || '' }));
    }
    const setCount = parseInt(lift.sets) || 3;
    return Array(Math.min(setCount, 5)).fill(null).map(() => ({ weight: '', reps: '' }));
  })();

  const [workingSets, setWorkingSets] = useState(initialSets);

  const updateSet = (idx, field, value) => {
    setWorkingSets(sets => sets.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };
  const addSet = () => setWorkingSets(sets => [...sets, { weight: '', reps: '' }]);
  const removeSet = (idx) => setWorkingSets(sets => sets.filter((_, i) => i !== idx));
  const fillFromLast = () => {
    if (lastEntry) {
      setWorkingSets(lastEntry.sets.map(s => ({ weight: s.weight || '', reps: s.reps || '' })));
    }
  };

  const hasAnyData = workingSets.some(s => s.weight || s.reps);
  const formatHistoryDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  return (
    <>
      <style>{styles}</style>
      <div className="app">
        <div className="grain-overlay"></div>
        <div className="log-header">
          <div className="brand"><Dumbbell size={12} style={{ display: 'inline', marginRight: 4 }} /> LOG LIFT</div>
          <h1 className="log-name">{lift.name}</h1>
          <div className="log-prescribed">PRESCRIBED: {lift.sets} sets × {lift.reps}</div>
          {lift.notes && <div style={{ fontSize: 11, color: '#888', marginTop: 8, fontStyle: 'italic' }}>{lift.notes}</div>}
        </div>
        <button className="back-btn" onClick={onCancel} style={{ marginTop: 16 }}>
          <ChevronLeft size={14}/> Cancel
        </button>
        <div className="log-section">
          <div className="set-row header">
            <div>Set</div>
            <div>Weight ({units})</div>
            <div>Reps</div>
            <div></div>
          </div>
          {workingSets.map((set, i) => (
            <div key={i} className="set-row">
              <div className="set-num">{i + 1}</div>
              <input className="set-input" type="text" inputMode="decimal" placeholder="—"
                     value={set.weight} onChange={(e) => updateSet(i, 'weight', e.target.value)} />
              <input className="set-input" type="text" inputMode="numeric" placeholder="—"
                     value={set.reps} onChange={(e) => updateSet(i, 'reps', e.target.value)} />
              <button className="set-remove" onClick={() => removeSet(i)}>
                <X size={16} />
              </button>
            </div>
          ))}
          <button className="add-set-btn" onClick={addSet}>+ Add Set</button>
          {lastEntry && (
            <button className="btn-secondary" onClick={fillFromLast} style={{ marginTop: 12 }}>
              ↺ Copy Last Session
            </button>
          )}
          <button className="btn-primary" onClick={() => onSave(workingSets)} disabled={!hasAnyData}
                  style={{ opacity: hasAnyData ? 1 : 0.4 }}>
            Save Entry
          </button>
        </div>
        <div className="section-header">
          <div className="section-title">History</div>
          <div className="section-meta">{history.length} entries</div>
        </div>
        <div style={{ padding: '0 20px 100px' }}>
          {history.length === 0 ? (
            <div className="empty-history">No history yet. Save your first entry above.</div>
          ) : (
            history.map((h, i) => (
              <div key={i} className="history-row">
                <div className="history-date">{formatHistoryDate(h.date)}</div>
                <div className="history-sets">
                  {h.sets.map((s, j) => (
                    <span key={j} className="history-set-tag">
                      {s.weight || '—'}{units}×{s.reps || '—'}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function ProtocolDetail({ protocolId, onClose }) {
  const proto = PROTOCOLS[protocolId];
  if (!proto) return null;
  const isCooldown = protocolId.startsWith('cd-');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle"></div>
        <div className="modal-header">
          <div className="modal-header-row">
            <div className={`protocol-icon ${isCooldown ? 'cooldown' : ''}`}>
              {isCooldown ? <Snowflake size={18} /> : <Flame size={18} />}
            </div>
            <div style={{ flex: 1 }}>
              <div className={`protocol-label ${isCooldown ? 'cooldown' : ''}`}>
                {isCooldown ? 'COOL-DOWN' : 'WARM-UP'}
              </div>
              <div className="modal-title">{proto.title}</div>
            </div>
            <button className="modal-close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
          <div className="modal-meta">⏱ {proto.duration}</div>
        </div>
        <div className="modal-body">
          {proto.intent && (
            <div className={`modal-intent ${isCooldown ? 'cooldown' : ''}`}>
              {proto.intent}
            </div>
          )}
          {proto.blocks.map((block, i) => (
            <div key={i} className="proto-block">
              <div className={`proto-block-header ${isCooldown ? 'cooldown' : ''}`}>
                {block.name}
              </div>
              {block.items.map((item, j) => (
                <div key={j} className="proto-item">{item}</div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NavBar({ view, setView }) {
  return (
    <div className="nav-bar">
      <button className={`nav-btn ${view === 'dashboard' ? 'active' : ''}`} onClick={() => setView('dashboard')}>
        <Activity size={18} />Plan
      </button>
      <button className={`nav-btn ${view === 'pacing' ? 'active' : ''}`} onClick={() => setView('pacing')}>
        <Target size={18} />Pacing
      </button>
      <button className={`nav-btn ${view === 'log' ? 'active' : ''}`} onClick={() => setView('log')}>
        <Settings size={18} />Settings
      </button>
      <button className="nav-btn" onClick={() => setView('setup')}>
        <Zap size={18} />Edit
      </button>
    </div>
  );
}
