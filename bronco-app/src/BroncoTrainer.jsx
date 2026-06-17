import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Activity, Target, Settings, Check, Zap, Dumbbell, TrendingUp, X, Flame, Snowflake, Calendar } from 'lucide-react';

// ============== HELPERS ==============

const parseTime = (t) => {
  if (!t) return null;
  const [m, s] = t.split(':').map(Number);
  if (isNaN(m) || isNaN(s)) return null;
  return m * 60 + s;
};

const formatTime = (sec) => {
  if (!sec) return '—';
  return `${Math.floor(sec / 60)}:${Math.round(sec % 60).toString().padStart(2, '0')}`;
};

const fmt = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

const fmtDay = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'long' });
};

const isToday = (dateStr) => {
  const today = new Date();
  const d = new Date(dateStr + 'T12:00:00');
  return d.toDateString() === today.toDateString();
};

const isPast = (dateStr) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const d = new Date(dateStr + 'T12:00:00');
  return d < today;
};

const calcSplits = (goalSec) => {
  const b = goalSec / 5;
  return [Math.round(b-1), Math.round(b), Math.round(b), Math.round(b), Math.round(b-1)];
};

const calcCumulative = (splits) => {
  let c = 0; return splits.map(s => { c += s; return c; });
};

// ============== PROTOCOL LIBRARY ==============

const PROTOCOLS = {
  'wu-sprint': {
    title: 'Sprint Warm-Up', duration: '12–15 min',
    intent: 'Raise core temp, prime CNS, and rehearse sprint mechanics. Skipping dramatically increases hamstring/calf injury risk.',
    blocks: [
      { name: 'Raise', items: ['3 min easy jog', '2 min skipping or pogo hops'] },
      { name: 'Mobilise', items: ['Leg swings forward/back: 10/leg', 'Leg swings lateral: 10/leg', "World's greatest stretch: 5/side", 'Hip circles: 8 each direction', 'Ankle rolls: 10 each direction'] },
      { name: 'Drills (~15 m each)', items: ['A-skips ×2', 'B-skips ×2', 'High knees ×2', 'Butt kicks ×2', 'Straight-leg bounds ×2', 'Carioca ×2'] },
      { name: 'Potentiate', items: ['3–4 build-up runs over 40–50 m', 'Build: 60% → 80% → 90% → 95%', 'Walk back between each', 'Last run should feel sharp, not tired'] }
    ]
  },
  'wu-gym': {
    title: 'Gym Warm-Up', duration: '8–10 min',
    intent: 'Get blood into working muscles, prime joints, rehearse movement patterns. Always ramp into first lift with progressive sets.',
    blocks: [
      { name: 'Raise', items: ['3–5 min easy bike, row, or skip', 'Get a light sweat going'] },
      { name: 'Mobilise', items: ["World's greatest stretch: 5/side", 'Cossack squat: 5/side', 'T-spine rotations: 8/side', 'Cat-cow: 8 reps', 'Glute bridge: 10 reps'] },
      { name: 'Activate', items: ['Banded glute walk: 10 steps each direction', 'Band pull-aparts: 12 reps', 'Dead bug: 6/side'] },
      { name: 'Ramp into first lift', items: ['Empty bar ×8', '40% 1RM ×5', '60% 1RM ×3', '75% 1RM ×2', '85% 1RM ×1', 'Then start working sets'] }
    ]
  },
  'wu-bronco': {
    title: 'Bronco Interval Warm-Up', duration: '12 min',
    intent: "Prepare aerobic and anaerobic systems for sustained high-intensity shuttle running. Don't skip the strides — they prime the neuromuscular system.",
    blocks: [
      { name: 'Raise', items: ['5 min easy jog', 'Build last minute slightly faster'] },
      { name: 'Mobilise', items: ['Leg swings forward/back: 10/leg', 'Leg swings lateral: 10/leg', 'Hip openers: 8/side', 'Ankle bounces: 20'] },
      { name: 'Drills (~15 m)', items: ['A-skips ×2', 'B-skips ×2', 'High knees ×2', 'Lateral shuffle ×2'] },
      { name: 'Strides', items: ['4 × 50 m strides at 70% → 85%', 'Walk back recovery', 'Practice a sharp turn at the end of the last one'] }
    ]
  },
  'wu-test': {
    title: 'Test Day Warm-Up', duration: '15–18 min',
    intent: "Prime everything without burning a match. Finish 5–10 min before the start so HR settles slightly. Don't over-cook this.",
    blocks: [
      { name: 'Raise', items: ['5 min easy jog', 'Last minute build to moderate pace'] },
      { name: 'Mobilise', items: ['Leg swings: 10 each direction/leg', "World's greatest stretch: 3/side", 'Hip circles: 8 each direction', 'Ankle bounces: 20'] },
      { name: 'Drills (~15 m)', items: ['A-skips ×2', 'B-skips ×2', 'High knees ×1', 'Lateral shuffle ×1'] },
      { name: 'Strides', items: ['3 × 50 m strides: 70% → 85% → 95%', 'Last stride fast but controlled', 'Walk back recovery'] },
      { name: 'Final prep', items: ['2 turns at race pace on the line', 'Small sip of water', '5–10 min relaxed before start', 'Mental rehearsal of pacing plan'] }
    ]
  },
  'cd-sprint': {
    title: 'Sprint / Plyo Cool-Down', duration: '8–10 min',
    intent: "Bring HR down gradually and start recovery. Don't skip — sprint sessions create significant tissue stress.",
    blocks: [
      { name: 'Easy aerobic', items: ['5 min easy jog or walk'] },
      { name: 'Static stretch (30 s each)', items: ['Standing hamstring — each leg', 'Couch stretch (hip flexor) — each side', 'Pigeon stretch — each side', 'Calf (straight + bent knee) — each leg', 'Standing quad — each leg'] },
      { name: 'Refuel', items: ['500 ml water minimum', '20–40 g protein within 30–60 min', 'Carbs to replace glycogen'] }
    ]
  },
  'cd-gym': {
    title: 'Gym Cool-Down', duration: '5–8 min',
    intent: 'Quick wind-down and basic mobility for worked muscles.',
    blocks: [
      { name: 'Static stretch (30 s each)', items: ['Lower session: hamstrings, quads, glutes, calves', 'Upper session: pecs, lats, posterior shoulder', 'Full body: cover all of the above'] },
      { name: 'Recovery', items: ['500 ml water', '30–40 g protein within an hour', 'Foam roll problem areas'] }
    ]
  },
  'cd-bronco': {
    title: 'Bronco Interval Cool-Down', duration: '8 min',
    intent: 'Lactate clearance is faster with active cool-down than passive rest. Critical for recovery.',
    blocks: [
      { name: 'Active recovery', items: ['5 min easy jog (or 8 min walk)', 'HR should drop to <120 bpm by end'] },
      { name: 'Static stretch (30 s each)', items: ['Hamstring — each leg', 'Calf — each leg', 'Hip flexor — each side', 'Glute (figure-4) — each side'] },
      { name: 'Refuel', items: ['500–750 ml water + electrolytes', 'Carbs + protein within 30 min'] }
    ]
  }
};

// ============== PROGRAM ==============

const buildProgram = (broncoSec, goalSec) => {
  const mas = 1200 / broncoSec;
  const dist105 = Math.round(mas * 1.05 * 30);
  const dist110 = Math.round(mas * 1.10 * 30);
  const goalSetPace = goalSec / 5;
  const brokenTarget = Math.round(goalSetPace / 0.9);
  const rehearsalTotal = Math.round(broncoSec / 0.9);
  const primerTarget = Math.round(goalSetPace / 0.85);

  const lift = (id, name, sets, reps, notes = '') => ({ type: 'lift', id, name, sets, reps, notes });
  const note = (text) => ({ type: 'note', text });
  const hdr = (text) => ({ type: 'header', text });
  const proto = (id, label) => ({ type: 'protocol', id, label });

  const SESSIONS = {

    // ── PHASE 2 SESSIONS ──────────────────────────────────────────
    'lower-power': {
      title: 'Lower Power + Acceleration',
      tag: 'POWER',
      items: [
        proto('wu-sprint', 'Sprint Warm-Up'),
        hdr('TRACK / PLYOS'),
        note('Pogo jumps: 3×10–12 contacts'),
        note('Broad jump: 4×3'),
        note('10 m sprints: 6×10 m @ 90–95%'),
        note('20 m sprints: 4–5×20 m @ 90–95%'),
        note('30 m sprints: 3×30 m @ 90–95%'),
        hdr('GYM'),
        lift('p2-tbdl', 'Trap bar deadlift', '4', '4–5', 'Build to RPE 8'),
        lift('p2-bss', 'Bulgarian split squat', '3', '6/leg', 'Loaded, controlled'),
        lift('p2-nordic', 'Nordic hamstring curl', '3', '5–6', '4–5 s eccentric'),
        lift('p2-hlr', 'Hanging leg raise', '3', '10–12'),
        lift('p2-pallof', 'Pallof press', '3', '10/side'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'upper-power': {
      title: 'Upper Power',
      tag: 'GYM',
      items: [
        proto('wu-gym', 'Gym Warm-Up'),
        lift('p2-mbcp', 'Med ball chest pass', '4', '5', 'Explosive — log ball weight'),
        lift('p2-bench', 'Bench press', '4', '5', 'RPE 8'),
        lift('p2-wpu', 'Weighted pull-up', '4', '5'),
        lift('p2-pp', 'Single-arm DB push press', '3', '5/side', 'Drive from legs'),
        lift('p2-csr', 'Chest-supported row', '3', '8'),
        lift('p2-fp', 'Face pull', '3', '12'),
        lift('p2-sc', 'Suitcase carry', '3', '30 m/side'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'bronco-30-30': {
      title: 'Bronco Intervals — 30-30s',
      tag: 'BRONCO',
      items: [
        proto('wu-bronco', 'Bronco Warm-Up'),
        note(`30-30s @ 105% MAS: ${dist105} m in 30 s`),
        note('W1 (17–20 Jun): 2 sets of 8 reps'),
        note('W2 (23 Jun+): 2 sets of 10 reps'),
        note('3 min rest between sets'),
        proto('cd-bronco', 'Cool-Down'),
      ]
    },
    'speed-plyos': {
      title: 'Speed + Plyos',
      tag: 'SPEED',
      items: [
        proto('wu-sprint', 'Sprint Warm-Up'),
        hdr('TRACK / PLYOS'),
        note('Box jump (50–60 cm): 4×3'),
        note('Single-leg bound: 3×5/leg'),
        note('Flying 20s: 4–5×20 m @ 90–100%'),
        note('40 m build-ups: 3×40 m'),
        hdr('GYM (LIGHT)'),
        lift('p2-ht', 'Hip thrust', '3', '8', 'Pause 1 s at top'),
        lift('p2-cope', 'Copenhagen plank', '3', '20 s/side'),
        lift('p2-calf', 'Calf raise (bent knee)', '3', '12'),
        proto('cd-sprint', 'Cool-Down'),
      ]
    },
    'full-body': {
      title: 'Full-Body Strength',
      tag: 'GYM',
      items: [
        proto('wu-gym', 'Gym Warm-Up'),
        lift('p2-sq', 'Back squat', '4', '4–5', 'RPE 8'),
        lift('p2-rdl', 'Romanian deadlift', '3', '6'),
        lift('p2-idp', 'Incline DB press', '3', '8'),
        lift('p2-slrdl', 'Single-leg RDL', '3', '8/leg'),
        lift('p2-pu', 'Pull-up', '3', 'AMRAP-1'),
        lift('p2-aw', 'Ab wheel rollout', '3', '8'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'bronco-b': {
      title: 'Bronco Intervals B + Agility',
      tag: 'BRONCO',
      items: [
        proto('wu-bronco', 'Bronco Warm-Up'),
        note('5-10-5 pro agility: 6×1 rep'),
        note(`Broken Bronco: ${brokenTarget} s per 240 m set`),
        note('W1 (17–20 Jun): 3 sets  |  W2 (23 Jun+): 4 sets'),
        note('75 s rest between sets'),
        proto('cd-bronco', 'Cool-Down'),
      ]
    },

    // ── PHASE 3 SESSIONS ──────────────────────────────────────────
    'p3-lower-power': {
      title: 'Lower Power + Top-End Speed',
      tag: 'POWER',
      items: [
        proto('wu-sprint', 'Sprint Warm-Up'),
        hdr('TRACK / PLYOS'),
        note('Depth jump (40 cm): 4×3'),
        note('Hurdle hops: 3×5'),
        note('Flying 30s: 4×30 m fly @ 95–100%'),
        note('40 m sprints: 3×40 m @ 95%'),
        hdr('GYM (SPEED EMPHASIS)'),
        lift('p3-tbj', 'Trap bar jump (light)', '5', '3', 'Max bar speed'),
        lift('p3-sqs', 'Squat (speed reps)', '5', '3', '60–65% 1RM, fastest concentric'),
        lift('p3-bss', 'Bulgarian split squat', '3', '5/leg'),
        lift('p3-nordic', 'Nordic hamstring curl', '3', '6'),
        lift('p3-pallof', 'Pallof press', '3', '10/side'),
        proto('cd-sprint', 'Cool-Down'),
      ]
    },
    'p3-upper-power': {
      title: 'Upper Power',
      tag: 'GYM',
      items: [
        proto('wu-gym', 'Gym Warm-Up'),
        lift('p3-mbrt', 'Med ball rotational throw', '4', '4/side', 'Hip drive — log ball weight'),
        lift('p3-bens', 'Bench (speed reps)', '5', '3', '60% 1RM, fastest possible'),
        lift('p3-wpu', 'Weighted pull-up', '4', '3', 'Heavy'),
        lift('p3-pp', 'Push press', '4', '3'),
        lift('p3-csr', 'Chest-supported row', '3', '8'),
        lift('p3-sc', 'Suitcase carry', '3', '40 m/side'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'p3-recovery': {
      title: 'Active Recovery',
      tag: 'RECOVERY',
      items: [
        note('25 min easy bike or swim (zone 2)'),
        note('Mobility flow: 15 min'),
        note('Soft tissue / foam roll: 10 min'),
        note('HR should stay below 130 bpm throughout'),
      ]
    },
    'p3-max-vel': {
      title: 'Max Velocity + Plyos',
      tag: 'SPEED',
      items: [
        proto('wu-sprint', 'Sprint Warm-Up'),
        hdr('TRACK / PLYOS'),
        note('Single-leg box jump: 3×3/leg'),
        note('Bounding (alternate-leg): 4×20 m'),
        note('Flying 20s (TIMED): 4×20 m @ 100%'),
        note('50 m sprints: 3×50 m @ 95–100%'),
        note('60 m sprint (TIMED): 1×60 m @ 100% — record time'),
        hdr('GYM (LIGHT)'),
        lift('p3-ht', 'Hip thrust', '3', '6', 'Heavy + pause'),
        lift('p3-cope', 'Copenhagen plank', '3', '30 s/side'),
        proto('cd-sprint', 'Cool-Down'),
      ]
    },
    'p3-strength': {
      title: 'Strength (reduced)',
      tag: 'GYM',
      items: [
        proto('wu-gym', 'Gym Warm-Up'),
        lift('p3-sq', 'Back squat', '3', '3', 'RPE 7'),
        lift('p3-rdl', 'Romanian deadlift', '3', '5'),
        lift('p3-idp', 'Incline DB press', '3', '6'),
        lift('p3-pu', 'Pull-up', '3', 'AMRAP-2', 'Leave 2 in tank'),
        lift('p3-aw', 'Ab wheel rollout', '3', '10'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'p3-rehearsal': {
      title: 'BRONCO REHEARSAL',
      tag: 'BRONCO',
      items: [
        proto('wu-test', 'Test-Style Warm-Up'),
        note(`Bronco @ 90% target pace: ${formatTime(rehearsalTotal)} total`),
        note('DO NOT go all-out. Practice pacing, turns, breathing.'),
        note(`Set pace: ~${Math.round(rehearsalTotal / 5)} s per 240 m set`),
        proto('cd-bronco', 'Cool-Down'),
      ]
    },

    // ── PHASE 4 SESSIONS ──────────────────────────────────────────
    'p4-light-power': {
      title: 'Light Power',
      tag: 'GYM',
      items: [
        proto('wu-gym', 'Gym Warm-Up'),
        lift('p4-bj', 'Broad jump', '3', '3', '100% effort — log distance'),
        lift('p4-tbj', 'Trap bar jump (light)', '3', '3', 'Fast'),
        lift('p4-sq', 'Squat', '3', '3', 'RPE 7 — sharp, not heavy'),
        lift('p4-pu', 'Pull-up', '2', '5', 'Crisp'),
        lift('p4-pallof', 'Pallof press', '2', '10/side'),
        proto('cd-gym', 'Cool-Down'),
      ]
    },
    'p4-speed-touch': {
      title: 'Speed Touch',
      tag: 'SPEED',
      items: [
        proto('wu-sprint', 'Sprint Warm-Up'),
        note('10 m sprints: 3×10 m @ 100%'),
        note('Flying 20s: 3×20 m @ 100%'),
        note('Walk away feeling FRESH — stop here'),
        proto('cd-sprint', 'Cool-Down'),
      ]
    },
    'p4-primer': {
      title: 'Bronco Primer',
      tag: 'BRONCO',
      items: [
        proto('wu-bronco', 'Bronco Warm-Up'),
        note(`1 set of 240 m @ 85% pace: ${primerTarget} s target`),
        note('4×50 m strides, walk back'),
        note('Stop. Walk away feeling sharp.'),
        proto('cd-bronco', 'Cool-Down'),
      ]
    },
    'p4-activation': {
      title: 'Activation (Day Before)',
      tag: 'PREP',
      items: [
        note('5 min easy jog'),
        note('Dynamic mobility + A-skips, B-skips'),
        note('3×30 m strides @ 70–80%'),
        note('Stop. Eat normally. Sleep early.'),
        note('No new foods tonight — stick to what you know.'),
      ]
    },
    'p4-test': {
      title: '🏆 BRONCO TEST',
      tag: 'TEST',
      items: [
        note('Breakfast 2–3 h before (carbs + protein)'),
        note('500 ml water + electrolytes 60–90 min before'),
        proto('wu-test', 'Test Day Warm-Up'),
        note('PACING: see Pacing tab for your exact splits'),
        note('Set 1: deliberately controlled'),
        note('Sets 2–3: lock breathing pattern'),
        note('Set 4: where the test is won'),
        note('Set 5: empty the tank'),
      ]
    },

    // ── REST / OFF ─────────────────────────────────────────────────
    'rest-away': {
      title: 'Rest — Away Weekend',
      tag: 'REST',
      items: [
        note('Full rest. Enjoy the weekend.'),
        note('Eat and sleep well — fuel the block ahead.'),
      ]
    },
    'off': {
      title: 'Off',
      tag: 'OFF',
      items: [
        note('Complete rest.'),
        note('Sleep 8+ hours. Hydrate. Eat well.'),
      ]
    },
  };

  // ── DATED CALENDAR ────────────────────────────────────────────────────────
  // Every entry: { date, phaseId, sessionKey }

  const calendar = [
    // === PHASE 2: 17 Jun – 30 Jun ===
    { date: '2026-06-17', phaseId: 2, sessionKey: 'bronco-30-30' },
    { date: '2026-06-18', phaseId: 2, sessionKey: 'speed-plyos' },
    { date: '2026-06-19', phaseId: 2, sessionKey: 'full-body' },
    { date: '2026-06-20', phaseId: 2, sessionKey: 'bronco-b' },
    { date: '2026-06-21', phaseId: 2, sessionKey: 'rest-away' },
    { date: '2026-06-22', phaseId: 2, sessionKey: 'rest-away' },
    { date: '2026-06-23', phaseId: 2, sessionKey: 'lower-power' },
    { date: '2026-06-24', phaseId: 2, sessionKey: 'upper-power' },
    { date: '2026-06-25', phaseId: 2, sessionKey: 'bronco-30-30' },
    { date: '2026-06-26', phaseId: 2, sessionKey: 'speed-plyos' },
    { date: '2026-06-27', phaseId: 2, sessionKey: 'full-body' },
    { date: '2026-06-28', phaseId: 2, sessionKey: 'bronco-b' },
    { date: '2026-06-29', phaseId: 2, sessionKey: 'off' },
    { date: '2026-06-30', phaseId: 2, sessionKey: 'lower-power' },
    // === PHASE 3: 1 Jul – 8 Jul ===
    { date: '2026-07-01', phaseId: 3, sessionKey: 'p3-upper-power' },
    { date: '2026-07-02', phaseId: 3, sessionKey: 'p3-recovery' },
    { date: '2026-07-03', phaseId: 3, sessionKey: 'p3-max-vel' },
    { date: '2026-07-04', phaseId: 3, sessionKey: 'p3-strength' },
    { date: '2026-07-05', phaseId: 3, sessionKey: 'p3-rehearsal' },
    { date: '2026-07-06', phaseId: 3, sessionKey: 'off' },
    { date: '2026-07-07', phaseId: 3, sessionKey: 'p3-lower-power' },
    { date: '2026-07-08', phaseId: 3, sessionKey: 'p3-upper-power' },
    // === PHASE 4: 9 Jul – 15 Jul ===
    { date: '2026-07-09', phaseId: 4, sessionKey: 'p4-light-power' },
    { date: '2026-07-10', phaseId: 4, sessionKey: 'p4-speed-touch' },
    { date: '2026-07-11', phaseId: 4, sessionKey: 'off' },
    { date: '2026-07-12', phaseId: 4, sessionKey: 'p4-primer' },
    { date: '2026-07-13', phaseId: 4, sessionKey: 'off' },
    { date: '2026-07-14', phaseId: 4, sessionKey: 'p4-activation' },
    { date: '2026-07-15', phaseId: 4, sessionKey: 'p4-test' },
  ];

  const PHASES = {
    2: { name: 'Strength-Speed', color: '#dc2626', focus: 'Heavy compounds, acceleration sprints, Bronco intervals begin.' },
    3: { name: 'Speed-Power & Bronco Sharpening', color: '#ea580c', focus: 'Speed reps in gym, max velocity sprints, full Bronco rehearsal.' },
    4: { name: 'Taper & Bronco Peak', color: '#7c3aed', focus: 'Volume cut 50%, intensity preserved. Peak on 15 Jul.' },
  };

  return {
    mas: (1200 / broncoSec).toFixed(2),
    dist105, dist110, brokenTarget, rehearsalTotal, primerTarget,
    splits: calcSplits(goalSec),
    calendar,
    SESSIONS,
    PHASES,
  };
};

// ============== STORAGE ==============

const STORAGE_KEY = 'bronco-trainer-v3';

const saveData = async (data) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (e) { console.error('Save failed:', e); }
};

const loadData = async () => {
  try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : null; }
  catch (e) { return null; }
};

// ============== TAG COLOURS ==============

const TAG_COLORS = {
  POWER:    { bg: '#1a0d0d', border: '#7f1d1d', text: '#fca5a5' },
  GYM:      { bg: '#0d1117', border: '#1e3a5f', text: '#93c5fd' },
  BRONCO:   { bg: '#0d1a0d', border: '#14532d', text: '#86efac' },
  SPEED:    { bg: '#1a120d', border: '#7c2d12', text: '#fdba74' },
  RECOVERY: { bg: '#0d1117', border: '#1e3a5f', text: '#a5b4fc' },
  REST:     { bg: '#111111', border: '#333333', text: '#888888' },
  OFF:      { bg: '#111111', border: '#333333', text: '#666666' },
  PREP:     { bg: '#1a1a0d', border: '#713f12', text: '#fde68a' },
  TEST:     { bg: '#1a0a1a', border: '#581c87', text: '#d8b4fe' },
};

// ============== APP ==============

export default function BroncoTrainer() {
  const [view, setView] = useState('loading');
  const [data, setData] = useState({
    previousBronco: '4:58', goalBronco: '4:50', bodyweight: '', units: 'kg',
    sessionLogs: {}, completedSessions: {}
  });
  const [activeEntry, setActiveEntry] = useState(null); // { date, phaseId, sessionKey }
  const [activeLift, setActiveLift] = useState(null);
  const [activeProtocol, setActiveProtocol] = useState(null);

  useEffect(() => {
    (async () => {
      const stored = await loadData();
      if (stored) { setData({ units: 'kg', sessionLogs: {}, ...stored }); setView('dashboard'); }
      else setView('setup');
    })();
  }, []);

  useEffect(() => {
    if (view !== 'loading' && view !== 'setup') saveData(data);
  }, [data, view]);

  const broncoSec = parseTime(data.previousBronco);
  const goalSec = parseTime(data.goalBronco);
  const program = (broncoSec && goalSec) ? buildProgram(broncoSec, goalSec) : null;

  const updateField = (f, v) => setData(d => ({ ...d, [f]: v }));

  const toggleComplete = (date) => {
    setData(d => ({ ...d, completedSessions: { ...d.completedSessions, [date]: !d.completedSessions[date] } }));
  };

  const getLastEntry = (liftId) => {
    const all = [];
    Object.values(data.sessionLogs || {}).forEach(sl => { if (sl[liftId]) all.push(...sl[liftId]); });
    if (!all.length) return null;
    return all.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  };

  const getLiftHistory = (liftId) => {
    const all = [];
    Object.entries(data.sessionLogs || {}).forEach(([k, sl]) => {
      if (sl[liftId]) sl[liftId].forEach(e => all.push({ ...e, sessionKey: k }));
    });
    return all.sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const saveLiftEntry = (dateKey, liftId, sets) => {
    const entry = { date: new Date().toISOString(), sets: sets.filter(s => s.weight || s.reps) };
    setData(d => {
      const sl = { ...d.sessionLogs };
      if (!sl[dateKey]) sl[dateKey] = {};
      sl[dateKey][liftId] = [...(sl[dateKey][liftId] || []), entry];
      return { ...d, sessionLogs: sl };
    });
  };

  const sessionHasLogs = (dateKey) => {
    const sl = data.sessionLogs?.[dateKey];
    return sl && Object.keys(sl).length > 0;
  };

  const totalCompleted = Object.values(data.completedSessions || {}).filter(Boolean).length;
  const totalSessions = program ? program.calendar.filter(e => !['rest-away', 'off'].includes(e.sessionKey)).length : 0;
  const totalLogged = Object.values(data.sessionLogs || {}).reduce((s, sl) =>
    s + Object.values(sl).reduce((s2, es) => s2 + es.length, 0), 0);

  // ── STYLES ────────────────────────────────────────────────────────────────
  const styles = `
    @import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=JetBrains+Mono:wght@400;700&family=Inter:wght@400;500;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    body, html, #root { background: #0a0a0a; }
    .app { min-height: 100vh; min-height: 100dvh; background: #0a0a0a; color: #f5f5f5; font-family: 'Inter', sans-serif; max-width: 480px; margin: 0 auto; padding-bottom: calc(80px + env(safe-area-inset-bottom)); padding-top: env(safe-area-inset-top); }
    .mono { font-family: 'JetBrains Mono', monospace; }
    .top-bar { padding: 20px 20px 14px; border-bottom: 1px solid #1a1a1a; background: #0a0a0a; position: sticky; top: 0; z-index: 10; }
    .brand { font-family: 'Archivo Black', sans-serif; font-size: 13px; letter-spacing: 0.15em; color: #f5f5f5; text-transform: uppercase; }
    .brand-accent { color: #ff3838; }
    .page-title { font-family: 'Archivo Black', sans-serif; font-size: 30px; line-height: 0.95; margin-top: 8px; text-transform: uppercase; }
    .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 14px 20px; }
    .stat-card { background: #141414; border: 1px solid #1f1f1f; padding: 12px 14px; border-radius: 4px; }
    .stat-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.15em; color: #666; text-transform: uppercase; margin-bottom: 5px; }
    .stat-value { font-family: 'Archivo Black', sans-serif; font-size: 20px; }
    .stat-value.accent { color: #ff3838; }
    .stat-value.success { color: #22c55e; }
    .progress-bar-bg { height: 4px; background: #1a1a1a; border-radius: 2px; overflow: hidden; margin: 0 20px 4px; }
    .progress-bar-fill { height: 100%; background: linear-gradient(90deg, #ff3838, #ff8c42); transition: width 0.4s ease; }
    /* ── PHASE BLOCK ── */
    .phase-block { margin: 0 0 4px; }
    .phase-block-header { padding: 18px 20px 10px; display: flex; align-items: center; gap: 10px; position: sticky; top: 61px; background: #0a0a0a; z-index: 8; border-bottom: 1px solid #111; }
    .phase-block-bar { width: 3px; height: 20px; border-radius: 2px; flex-shrink: 0; }
    .phase-block-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #666; }
    .phase-block-name { font-family: 'Archivo Black', sans-serif; font-size: 16px; text-transform: uppercase; color: #f5f5f5; margin-top: 1px; }
    .phase-block-focus { font-size: 12px; color: #777; margin-top: 2px; line-height: 1.3; }
    /* ── DAY CARD ── */
    .day-row { display: flex; gap: 0; padding: 0 20px; margin-bottom: 6px; align-items: stretch; }
    .day-spine { display: flex; flex-direction: column; align-items: center; width: 44px; flex-shrink: 0; padding-top: 4px; }
    .day-dot { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #444; flex-shrink: 0; margin-top: 4px; }
    .day-dot.today { background: #ff3838; border-color: #ff3838; box-shadow: 0 0 0 3px rgba(255,56,56,0.2); }
    .day-dot.complete { background: #22c55e; border-color: #22c55e; }
    .day-dot.past { background: #333; border-color: #333; }
    .day-dot.rest { background: transparent; border-color: #333; }
    .day-line { width: 1px; background: #222; flex: 1; min-height: 8px; }
    .day-date { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #888; text-align: center; letter-spacing: -0.02em; line-height: 1.2; padding-top: 2px; }
    .day-date.today { color: #ff3838; font-weight: 700; }
    .day-card { flex: 1; background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; padding: 12px 14px; cursor: pointer; transition: all 0.15s; min-width: 0; }
    .day-card:hover { border-color: #333; }
    .day-card.today { border-color: #ff3838; border-width: 1.5px; }
    .day-card.complete { opacity: 0.5; }
    .day-card.rest-card { cursor: default; opacity: 0.45; }
    .day-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .day-title { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; color: #f5f5f5; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .day-tag { font-family: 'JetBrains Mono', monospace; font-size: 8px; letter-spacing: 0.15em; text-transform: uppercase; padding: 2px 6px; border-radius: 3px; flex-shrink: 0; border: 1px solid; }
    .day-meta { display: flex; align-items: center; gap: 8px; margin-top: 5px; }
    .day-logged { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #ff3838; letter-spacing: 0.1em; }
    .day-lift-count { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #555; display: flex; align-items: center; gap: 3px; }
    /* ── SESSION DETAIL ── */
    .session-detail-list { padding: 14px 20px 100px; }
    .detail-note { padding: 11px 13px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 5px; font-size: 14px; line-height: 1.5; color: #d5d5d5; }
    .detail-header { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #ff3838; letter-spacing: 0.2em; text-transform: uppercase; padding: 14px 4px 7px; }
    .lift-card { background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; padding: 13px; margin-bottom: 5px; cursor: pointer; transition: all 0.15s; }
    .lift-card:hover { border-color: #2a2a2a; }
    .lift-card.has-data { border-left: 3px solid #ff3838; }
    .lift-row1 { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
    .lift-name { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; color: #f5f5f5; flex: 1; }
    .lift-prescribed { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #888; flex-shrink: 0; }
    .lift-notes { font-size: 11px; color: #777; margin-top: 5px; font-style: italic; line-height: 1.4; }
    .lift-last { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #ff8c42; margin-top: 7px; padding-top: 7px; border-top: 1px dashed #2a2a2a; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    /* ── PROTOCOL CARD ── */
    .protocol-card { background: linear-gradient(135deg,#14140f,#141414); border: 1px solid #2a2618; border-radius: 6px; padding: 12px 14px; margin-bottom: 5px; cursor: pointer; display: flex; align-items: center; gap: 12px; transition: all 0.15s; }
    .protocol-card:hover { border-color: #3a3528; }
    .protocol-card.cooldown { background: linear-gradient(135deg,#0f1418,#141414); border-color: #1f2a30; }
    .protocol-card.cooldown:hover { border-color: #2a3a44; }
    .protocol-icon { width: 34px; height: 34px; border-radius: 6px; background: rgba(255,140,66,0.12); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #ff8c42; }
    .protocol-icon.cooldown { background: rgba(56,189,248,0.1); color: #38bdf8; }
    .protocol-info { flex: 1; min-width: 0; }
    .protocol-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.2em; text-transform: uppercase; color: #ff8c42; }
    .protocol-label.cooldown { color: #38bdf8; }
    .protocol-name { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 14px; color: #f5f5f5; margin-top: 2px; }
    /* ── NAV ── */
    .nav-bar { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 100%; max-width: 480px; background: #0f0f0f; border-top: 1px solid #222; padding: 12px 20px calc(12px + env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; z-index: 20; }
    .nav-btn { background: transparent; border: none; color: #555; padding: 8px 4px; font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px; transition: color 0.15s; }
    .nav-btn.active { color: #ff3838; }
    /* ── BACK BTN ── */
    .back-btn { background: transparent; border: 1px solid #333; color: #aaa; padding: 8px 12px; font-family: 'JetBrains Mono', monospace; font-size: 11px; cursor: pointer; border-radius: 4px; display: inline-flex; align-items: center; gap: 6px; margin: 0 20px 12px; }
    /* ── SETUP ── */
    .setup-screen { padding: 40px 24px; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; }
    .setup-title { font-family: 'Archivo Black', sans-serif; font-size: 40px; line-height: 0.95; margin-bottom: 8px; text-transform: uppercase; }
    .setup-sub { color: #888; margin-bottom: 32px; font-size: 14px; }
    .input-group { margin-bottom: 16px; }
    .input-label { font-family: 'JetBrains Mono', monospace; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #888; margin-bottom: 6px; display: block; }
    .input { width: 100%; background: #141414; border: 1px solid #2a2a2a; color: #f5f5f5; padding: 14px 16px; font-family: 'JetBrains Mono', monospace; font-size: 18px; border-radius: 4px; outline: none; transition: border-color 0.15s; }
    .input:focus { border-color: #ff3838; }
    .btn-primary { width: 100%; background: #ff3838; color: #0a0a0a; border: none; padding: 16px; font-family: 'Archivo Black', sans-serif; font-size: 14px; letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer; border-radius: 4px; margin-top: 16px; }
    .btn-secondary { width: 100%; background: transparent; color: #aaa; border: 1px solid #333; padding: 14px; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; cursor: pointer; border-radius: 4px; margin-top: 8px; }
    /* ── LIFT LOG ── */
    .log-header { padding: 20px 20px 14px; border-bottom: 1px solid #1a1a1a; }
    .log-name { font-family: 'Archivo Black', sans-serif; font-size: 22px; line-height: 1; margin-top: 6px; text-transform: uppercase; }
    .log-prescribed { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: #ff3838; margin-top: 6px; }
    .log-section { padding: 18px 20px; }
    .set-row { display: grid; grid-template-columns: 44px 1fr 1fr 28px; gap: 8px; align-items: center; margin-bottom: 8px; }
    .set-row.header { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #666; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 10px; }
    .set-num { font-family: 'Archivo Black', sans-serif; font-size: 14px; color: #ff3838; text-align: center; }
    .set-input { background: #141414; border: 1px solid #2a2a2a; color: #f5f5f5; padding: 12px; font-family: 'JetBrains Mono', monospace; font-size: 16px; border-radius: 4px; outline: none; width: 100%; text-align: center; transition: border-color 0.15s; }
    .set-input:focus { border-color: #ff3838; }
    .set-remove { background: transparent; border: none; color: #555; cursor: pointer; padding: 4px; display: flex; align-items: center; }
    .set-remove:hover { color: #ff3838; }
    .add-set-btn { width: 100%; background: transparent; border: 1px dashed #333; color: #888; padding: 10px; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; border-radius: 4px; cursor: pointer; margin-top: 4px; }
    .history-row { display: grid; grid-template-columns: 1fr auto; padding: 11px 13px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 5px; align-items: center; gap: 10px; }
    .history-date { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #888; }
    .history-sets { font-family: 'JetBrains Mono', monospace; font-size: 12px; display: flex; flex-wrap: wrap; gap: 3px; justify-content: flex-end; }
    .history-set-tag { background: #1f1f1f; padding: 3px 6px; border-radius: 3px; color: #ff8c42; }
    .empty-history { padding: 22px 14px; text-align: center; color: #555; font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; border: 1px dashed #222; border-radius: 4px; }
    /* ── PACING ── */
    .pacing-table { margin: 12px 20px; background: #141414; border: 1px solid #1f1f1f; border-radius: 6px; overflow: hidden; }
    .pacing-row { display: grid; grid-template-columns: 1fr 1fr 1fr; padding: 13px 15px; border-bottom: 1px solid #1f1f1f; align-items: center; }
    .pacing-row:last-child { border-bottom: none; }
    .pacing-row.header { background: #0a0a0a; font-family: 'JetBrains Mono', monospace; font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: #666; }
    .pacing-set { font-family: 'Archivo Black', sans-serif; font-size: 14px; text-transform: uppercase; }
    .pacing-time { font-family: 'JetBrains Mono', monospace; font-size: 16px; color: #ff3838; font-weight: 700; }
    .pacing-cum { font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #888; }
    .insight-card { background: linear-gradient(135deg,#1a0a0a,#141414); border: 1px solid #2a1f1f; padding: 14px; margin: 0 20px 8px; border-radius: 6px; }
    .insight-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #ff3838; letter-spacing: 0.2em; text-transform: uppercase; margin-bottom: 6px; }
    .insight-text { font-size: 13px; color: #d5d5d5; line-height: 1.5; }
    /* ── PROTOCOL MODAL ── */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.75); z-index: 200; display: flex; align-items: flex-end; justify-content: center; animation: fadeIn 0.15s ease; }
    @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
    @keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }
    .modal-sheet { background: #0f0f0f; width: 100%; max-width: 480px; max-height: 88vh; border-radius: 16px 16px 0 0; border-top: 1px solid #2a2a2a; overflow-y: auto; animation: slideUp 0.25s ease; }
    .modal-handle { width: 36px; height: 4px; background: #333; border-radius: 2px; margin: 10px auto 0; }
    .modal-header { padding: 14px 20px 14px; border-bottom: 1px solid #1a1a1a; position: sticky; top: 0; background: #0f0f0f; z-index: 5; }
    .modal-header-row { display: flex; align-items: center; gap: 12px; }
    .modal-close { background: transparent; border: none; color: #555; cursor: pointer; padding: 4px; display: flex; margin-left: auto; }
    .modal-close:hover { color: #f5f5f5; }
    .modal-title { font-family: 'Archivo Black', sans-serif; font-size: 20px; text-transform: uppercase; }
    .modal-meta { font-family: 'JetBrains Mono', monospace; font-size: 10px; letter-spacing: 0.15em; text-transform: uppercase; color: #888; margin-top: 3px; }
    .modal-body { padding: 18px 20px 40px; }
    .modal-intent { font-size: 13px; color: #aaa; line-height: 1.5; padding: 13px; background: #141414; border-left: 3px solid #ff8c42; border-radius: 0 4px 4px 0; margin-bottom: 18px; }
    .modal-intent.cooldown { border-color: #38bdf8; }
    .proto-block { margin-bottom: 16px; }
    .proto-block-header { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #ff8c42; letter-spacing: 0.2em; text-transform: uppercase; padding: 0 4px 7px; border-bottom: 1px solid #2a2618; margin-bottom: 7px; }
    .proto-block-header.cooldown { color: #38bdf8; border-color: #1f2a30; }
    .proto-item { padding: 9px 13px; background: #141414; border: 1px solid #1f1f1f; border-radius: 4px; margin-bottom: 4px; font-size: 13px; line-height: 1.45; color: #d5d5d5; }
    /* ── SECTION HEADER ── */
    .section-header { padding: 20px 20px 8px; display: flex; align-items: baseline; justify-content: space-between; }
    .section-title { font-family: 'Archivo Black', sans-serif; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #888; }
    .section-meta { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #555; }
  `;

  if (view === 'loading') return <div style={{ background: '#0a0a0a', minHeight: '100vh' }} />;

  // ── SETUP ────────────────────────────────────────────────────────────────
  if (view === 'setup') return (
    <><style>{styles}</style>
    <div className="app">
      <div className="setup-screen">
        <div className="brand">BRONCO<span className="brand-accent">.</span>RUN</div>
        <h1 className="setup-title">Set your<br/>baseline.</h1>
        <p className="setup-sub">All paces and targets are calculated from your Bronco times.</p>
        {[
          ['previousBronco', 'Previous Bronco Time', '4:58'],
          ['goalBronco', 'Goal Bronco Time', '4:50'],
          ['bodyweight', 'Bodyweight (optional)', '92'],
        ].map(([f, label, ph]) => (
          <div key={f} className="input-group">
            <label className="input-label">{label}</label>
            <input className="input" type="text" placeholder={ph} value={data[f]} onChange={e => updateField(f, e.target.value)} />
          </div>
        ))}
        <div className="input-group">
          <label className="input-label">Units</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {['kg', 'lb'].map(u => (
              <button key={u} onClick={() => updateField('units', u)} style={{
                flex: 1, padding: 14, background: data.units === u ? '#ff3838' : '#141414',
                color: data.units === u ? '#0a0a0a' : '#888', border: '1px solid #2a2a2a',
                fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 700,
                borderRadius: 4, cursor: 'pointer', textTransform: 'uppercase'
              }}>{u}</button>
            ))}
          </div>
        </div>
        <button className="btn-primary" onClick={() => {
          if (parseTime(data.previousBronco) && parseTime(data.goalBronco)) setView('dashboard');
        }}>Generate Program →</button>
      </div>
    </div></>
  );

  if (!program) return <div style={{ background: '#0a0a0a', color: '#f5f5f5', padding: 40 }}>Invalid time format.</div>;

  // ── SESSION DETAIL ────────────────────────────────────────────────────────
  if (view === 'session' && activeEntry) {
    const { date, phaseId, sessionKey } = activeEntry;
    const session = program.SESSIONS[sessionKey];
    const phase = program.PHASES[phaseId];
    const complete = data.completedSessions[date];
    const isRestSession = ['rest-away', 'off'].includes(sessionKey);

    return (
      <><style>{styles}</style>
      <div className="app">
        <div className="top-bar">
          <div className="brand" style={{ color: phase.color }}>{phase.name.toUpperCase()}</div>
          <h1 className="page-title" style={{ fontSize: 24 }}>{session.title}</h1>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#888', marginTop: 6 }}>
            {fmtDay(date)}, {fmt(date)}
          </div>
        </div>
        <button className="back-btn" onClick={() => setView('dashboard')} style={{ marginTop: 14 }}>
          <ChevronLeft size={14}/> Back
        </button>
        <div className="session-detail-list">
          {session.items.map((item, i) => {
            if (item.type === 'header') return <div key={i} className="detail-header">{item.text}</div>;
            if (item.type === 'note') return <div key={i} className="detail-note">{item.text}</div>;
            if (item.type === 'protocol') {
              const isCd = item.id.startsWith('cd-');
              const proto = PROTOCOLS[item.id];
              return (
                <div key={i} className={`protocol-card ${isCd ? 'cooldown' : ''}`} onClick={() => setActiveProtocol(item.id)}>
                  <div className={`protocol-icon ${isCd ? 'cooldown' : ''}`}>
                    {isCd ? <Snowflake size={17}/> : <Flame size={17}/>}
                  </div>
                  <div className="protocol-info">
                    <div className={`protocol-label ${isCd ? 'cooldown' : ''}`}>{isCd ? 'COOL-DOWN' : 'WARM-UP'} · {proto?.duration}</div>
                    <div className="protocol-name">{item.label}</div>
                  </div>
                  <ChevronRight size={16} color="#444"/>
                </div>
              );
            }
            // lift
            const last = getLastEntry(item.id);
            return (
              <div key={i} className={`lift-card ${last ? 'has-data' : ''}`}
                   onClick={() => { setActiveLift({ ...item, dateKey: date }); setView('lift'); }}>
                <div className="lift-row1">
                  <div className="lift-name">{item.name}</div>
                  <div className="lift-prescribed">{item.sets} × {item.reps}</div>
                </div>
                {item.notes && <div className="lift-notes">{item.notes}</div>}
                {last && (
                  <div className="lift-last">
                    <TrendingUp size={11}/>
                    <span>LAST: {last.sets.map(s => `${s.weight||'—'}${data.units}×${s.reps||'—'}`).join('  ')}</span>
                  </div>
                )}
              </div>
            );
          })}
          {!isRestSession && (
            <button className="btn-primary" style={{ marginTop: 22 }}
                    onClick={() => { toggleComplete(date); setView('dashboard'); }}>
              {complete ? '✕ Mark Incomplete' : '✓ Mark Complete'}
            </button>
          )}
        </div>
        {activeProtocol && <ProtocolDetail protocolId={activeProtocol} onClose={() => setActiveProtocol(null)} />}
        <NavBar view={view} setView={setView} />
      </div></>
    );
  }

  // ── LIFT LOGGER ───────────────────────────────────────────────────────────
  if (view === 'lift' && activeLift) return (
    <LiftLogger
      lift={activeLift}
      units={data.units || 'kg'}
      history={getLiftHistory(activeLift.id)}
      lastEntry={getLastEntry(activeLift.id)}
      onSave={(sets) => { saveLiftEntry(activeLift.dateKey, activeLift.id, sets); setView('session'); }}
      onCancel={() => setView('session')}
      styles={styles}
    />
  );

  // ── PACING ────────────────────────────────────────────────────────────────
  if (view === 'pacing') {
    const cum = calcCumulative(program.splits);
    return (
      <><style>{styles}</style>
      <div className="app">
        <div className="top-bar">
          <div className="brand">PACING<span className="brand-accent">.</span>PLAN</div>
          <h1 className="page-title">Test Day<br/>Splits.</h1>
        </div>
        <div className="stat-grid">
          <div className="stat-card"><div className="stat-label">Previous</div><div className="stat-value">{data.previousBronco}</div></div>
          <div className="stat-card"><div className="stat-label">Goal</div><div className="stat-value accent">{data.goalBronco}</div></div>
        </div>
        <div className="section-header"><div className="section-title">Goal-Pace Splits</div><div className="section-meta">240 m × 5</div></div>
        <div className="pacing-table">
          <div className="pacing-row header"><div>Set</div><div>Split</div><div>Cumulative</div></div>
          {program.splits.map((s, i) => (
            <div key={i} className="pacing-row">
              <div className="pacing-set">SET {i+1}</div>
              <div className="pacing-time">{s}s</div>
              <div className="pacing-cum">{formatTime(cum[i])}</div>
            </div>
          ))}
        </div>
        {[
          ['SET 1 → controlled', "If it doesn't feel almost too easy, you're going too fast. Bank energy here."],
          ['SETS 2–3 → lock in', "Breathing rhythm: 2 in / 2 out. This is where most athletes lose pace control."],
          ['SET 4 → win the test', "Drive arms, attack the turns. The test is decided here."],
          ['SET 5 → empty the tank', "Nothing left at the finish? You paced it right."],
        ].map(([label, text]) => (
          <div key={label} className="insight-card">
            <div className="insight-label">{label}</div>
            <div className="insight-text">{text}</div>
          </div>
        ))}
        <div className="section-header"><div className="section-title">Interval Targets</div><div className="section-meta">MAS = {program.mas} m/s</div></div>
        <div className="pacing-table">
          <div className="pacing-row header"><div>Intensity</div><div>Speed</div><div>Dist / 30 s</div></div>
          <div className="pacing-row">
            <div className="pacing-set" style={{fontSize:12}}>105% MAS</div>
            <div className="pacing-time" style={{fontSize:13}}>{(parseFloat(program.mas)*1.05).toFixed(2)} m/s</div>
            <div className="pacing-cum" style={{color:'#ff3838',fontWeight:700}}>{program.dist105} m</div>
          </div>
          <div className="pacing-row">
            <div className="pacing-set" style={{fontSize:12}}>110% MAS</div>
            <div className="pacing-time" style={{fontSize:13}}>{(parseFloat(program.mas)*1.10).toFixed(2)} m/s</div>
            <div className="pacing-cum" style={{color:'#888'}}>{program.dist110} m</div>
          </div>
        </div>
        <div style={{padding:'0 20px 24px'}}>
          <div className="insight-card" style={{margin:0}}>
            <div className="insight-label">BROKEN BRONCO TARGET</div>
            <div className="insight-text">
              <strong style={{color:'#ff3838',fontFamily:'JetBrains Mono,monospace',fontSize:16}}>{program.brokenTarget}s</strong> per 240 m set in Phase 2 Saturday sessions.
            </div>
          </div>
        </div>
        <NavBar view={view} setView={setView}/>
      </div></>
    );
  }

  // ── SETTINGS ──────────────────────────────────────────────────────────────
  if (view === 'log') return (
    <><style>{styles}</style>
    <div className="app">
      <div className="top-bar">
        <div className="brand">SETTINGS<span className="brand-accent">.</span></div>
        <h1 className="page-title">Adjust.</h1>
      </div>
      <div style={{padding:'20px 20px 0'}}>
        {[['previousBronco','Previous Bronco'],['goalBronco','Goal Bronco'],['bodyweight','Bodyweight']].map(([f,label]) => (
          <div key={f} className="input-group">
            <label className="input-label">{label}</label>
            <input className="input" type="text" value={data[f]} onChange={e => updateField(f, e.target.value)}/>
          </div>
        ))}
        <div className="input-group">
          <label className="input-label">Units</label>
          <div style={{display:'flex',gap:8}}>
            {['kg','lb'].map(u => (
              <button key={u} onClick={() => updateField('units',u)} style={{
                flex:1,padding:14,background:data.units===u?'#ff3838':'#141414',
                color:data.units===u?'#0a0a0a':'#888',border:'1px solid #2a2a2a',
                fontFamily:'JetBrains Mono,monospace',fontSize:14,fontWeight:700,
                borderRadius:4,cursor:'pointer',textTransform:'uppercase'
              }}>{u}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="section-header">
        <div className="section-title">Progress</div>
        <div className="section-meta">{totalCompleted}/{totalSessions} sessions · {totalLogged} lifts</div>
      </div>
      <div style={{padding:'0 20px 8px'}}>
        <div className="progress-bar-bg" style={{margin:0}}>
          <div className="progress-bar-fill" style={{width:`${totalSessions > 0 ? (totalCompleted/totalSessions)*100 : 0}%`}}/>
        </div>
        <div style={{fontFamily:'JetBrains Mono,monospace',fontSize:11,color:'#666',marginTop:6}}>
          {totalSessions > 0 ? Math.round((totalCompleted/totalSessions)*100) : 0}% complete
        </div>
      </div>
      <div style={{padding:'8px 20px'}}>
        <button className="btn-secondary" onClick={() => {
          if (window.confirm('Reset all progress and lift logs?')) {
            setData({ previousBronco:'4:58', goalBronco:'4:50', bodyweight:'', units:'kg', sessionLogs:{}, completedSessions:{} });
          }
        }}>Reset All Data</button>
      </div>
      <NavBar view={view} setView={setView}/>
    </div></>
  );

  // ── DASHBOARD (calendar timeline) ─────────────────────────────────────────
  // Group calendar entries by phase
  const phaseGroups = {};
  program.calendar.forEach(entry => {
    if (!phaseGroups[entry.phaseId]) phaseGroups[entry.phaseId] = [];
    phaseGroups[entry.phaseId].push(entry);
  });

  return (
    <><style>{styles}</style>
    <div className="app">
      <div className="top-bar">
        <div className="brand">BRONCO<span className="brand-accent">.</span>RUN</div>
        <h1 className="page-title">17 Jun →<br/>15 Jul.</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="stat-label">Previous</div><div className="stat-value mono">{data.previousBronco}</div></div>
        <div className="stat-card"><div className="stat-label">Target</div><div className="stat-value accent mono">{data.goalBronco}</div></div>
        <div className="stat-card"><div className="stat-label">Your MAS</div><div className="stat-value mono" style={{fontSize:18}}>{program.mas} <span style={{fontSize:11,color:'#666'}}>m/s</span></div></div>
        <div className="stat-card"><div className="stat-label">Lifts Logged</div><div className="stat-value success">{totalLogged}</div></div>
      </div>

      <div className="progress-bar-bg">
        <div className="progress-bar-fill" style={{width:`${totalSessions > 0 ? (totalCompleted/totalSessions)*100 : 0}%`}}/>
      </div>
      <div style={{padding:'4px 20px 8px',fontFamily:'JetBrains Mono,monospace',fontSize:10,color:'#555'}}>
        {totalCompleted}/{totalSessions} sessions complete
      </div>

      {[2, 3, 4].map(phaseId => {
        const phase = program.PHASES[phaseId];
        const entries = phaseGroups[phaseId] || [];
        return (
          <div key={phaseId} className="phase-block">
            <div className="phase-block-header">
              <div className="phase-block-bar" style={{ background: phase.color }}/>
              <div>
                <div className="phase-block-label">PHASE {phaseId}</div>
                <div className="phase-block-name">{phase.name}</div>
                <div className="phase-block-focus">{phase.focus}</div>
              </div>
            </div>

            {entries.map((entry, idx) => {
              const session = program.SESSIONS[entry.sessionKey];
              const isRest = ['rest-away', 'off'].includes(entry.sessionKey);
              const complete = data.completedSessions[entry.date];
              const today = isToday(entry.date);
              const past = isPast(entry.date);
              const hasLogs = sessionHasLogs(entry.date);
              const liftCount = session.items.filter(i => i.type === 'lift').length;
              const tagColors = TAG_COLORS[session.tag] || TAG_COLORS.OFF;
              const isLast = idx === entries.length - 1;

              const [dayStr, dateNum, monthStr] = fmt(entry.date).split(' ');

              return (
                <div key={entry.date} className="day-row">
                  <div className="day-spine">
                    <div className={`day-dot ${today ? 'today' : complete ? 'complete' : past ? 'past' : isRest ? 'rest' : ''}`}/>
                    {!isLast && <div className="day-line"/>}
                  </div>
                  <div>
                    <div className={`day-date ${today ? 'today' : ''}`} style={{width:36}}>
                      <div>{dayStr}</div>
                      <div style={{fontWeight:700}}>{dateNum}</div>
                      <div>{monthStr}</div>
                    </div>
                  </div>
                  <div style={{width:8}}/>
                  <div
                    className={`day-card ${today ? 'today' : ''} ${complete ? 'complete' : ''} ${isRest ? 'rest-card' : ''}`}
                    onClick={() => {
                      if (!isRest) { setActiveEntry(entry); setView('session'); }
                    }}
                  >
                    <div className="day-card-top">
                      <div className="day-title">{session.title}</div>
                      <div className="day-tag" style={{ background: tagColors.bg, borderColor: tagColors.border, color: tagColors.text }}>
                        {session.tag}
                      </div>
                    </div>
                    <div className="day-meta">
                      {complete && <span style={{fontFamily:'JetBrains Mono,monospace',fontSize:9,color:'#22c55e',letterSpacing:'0.1em'}}>✓ DONE</span>}
                      {hasLogs && !complete && <span className="day-logged">● LOGGED</span>}
                      {liftCount > 0 && (
                        <span className="day-lift-count"><Dumbbell size={10}/>{liftCount} lifts</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}

      <div style={{height:20}}/>
      <NavBar view={view} setView={setView}/>
    </div></>
  );
}

// ── LIFT LOGGER ───────────────────────────────────────────────────────────────

function LiftLogger({ lift, units, history, lastEntry, onSave, onCancel, styles }) {
  const init = lastEntry?.sets.length
    ? lastEntry.sets.map(s => ({ weight: s.weight||'', reps: s.reps||'' }))
    : Array(Math.min(parseInt(lift.sets)||3, 5)).fill(null).map(() => ({ weight:'', reps:'' }));

  const [sets, setSets] = useState(init);
  const upd = (i, f, v) => setSets(s => s.map((x, j) => j===i ? {...x,[f]:v} : x));
  const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day:'numeric', month:'short' });

  return (
    <><style>{styles}</style>
    <div className="app">
      <div className="log-header">
        <div className="brand"><Dumbbell size={12} style={{display:'inline',marginRight:4}}/> LOG LIFT</div>
        <h1 className="log-name">{lift.name}</h1>
        <div className="log-prescribed">PRESCRIBED: {lift.sets} × {lift.reps}</div>
        {lift.notes && <div style={{fontSize:11,color:'#888',marginTop:6,fontStyle:'italic'}}>{lift.notes}</div>}
      </div>
      <button className="back-btn" onClick={onCancel} style={{marginTop:14}}><ChevronLeft size={14}/> Cancel</button>
      <div className="log-section">
        <div className="set-row header"><div>Set</div><div>Weight ({units})</div><div>Reps</div><div/></div>
        {sets.map((set, i) => (
          <div key={i} className="set-row">
            <div className="set-num">{i+1}</div>
            <input className="set-input" type="text" inputMode="decimal" placeholder="—" value={set.weight} onChange={e => upd(i,'weight',e.target.value)}/>
            <input className="set-input" type="text" inputMode="numeric" placeholder="—" value={set.reps} onChange={e => upd(i,'reps',e.target.value)}/>
            <button className="set-remove" onClick={() => setSets(s => s.filter((_,j)=>j!==i))}><X size={15}/></button>
          </div>
        ))}
        <button className="add-set-btn" onClick={() => setSets(s => [...s, {weight:'',reps:''}])}>+ Add Set</button>
        {lastEntry && <button className="btn-secondary" onClick={() => setSets(lastEntry.sets.map(s=>({weight:s.weight||'',reps:s.reps||''})))}>↺ Copy Last Session</button>}
        <button className="btn-primary" onClick={() => onSave(sets)} disabled={!sets.some(s=>s.weight||s.reps)} style={{opacity:sets.some(s=>s.weight||s.reps)?1:0.4}}>Save Entry</button>
      </div>
      <div className="section-header"><div className="section-title">History</div><div className="section-meta">{history.length} entries</div></div>
      <div style={{padding:'0 20px 100px'}}>
        {history.length === 0
          ? <div className="empty-history">No history yet. Save your first entry above.</div>
          : history.map((h, i) => (
            <div key={i} className="history-row">
              <div className="history-date">{fmtDate(h.date)}</div>
              <div className="history-sets">
                {h.sets.map((s,j) => <span key={j} className="history-set-tag">{s.weight||'—'}{units}×{s.reps||'—'}</span>)}
              </div>
            </div>
          ))
        }
      </div>
    </div></>
  );
}

// ── PROTOCOL DETAIL ───────────────────────────────────────────────────────────

function ProtocolDetail({ protocolId, onClose }) {
  const proto = PROTOCOLS[protocolId];
  if (!proto) return null;
  const isCd = protocolId.startsWith('cd-');
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()}>
        <div className="modal-handle"/>
        <div className="modal-header">
          <div className="modal-header-row">
            <div className={`protocol-icon ${isCd?'cooldown':''}`}>{isCd ? <Snowflake size={17}/> : <Flame size={17}/>}</div>
            <div style={{flex:1}}>
              <div className={`protocol-label ${isCd?'cooldown':''}`}>{isCd?'COOL-DOWN':'WARM-UP'}</div>
              <div className="modal-title">{proto.title}</div>
            </div>
            <button className="modal-close" onClick={onClose}><X size={20}/></button>
          </div>
          <div className="modal-meta">⏱ {proto.duration}</div>
        </div>
        <div className="modal-body">
          {proto.intent && <div className={`modal-intent ${isCd?'cooldown':''}`}>{proto.intent}</div>}
          {proto.blocks.map((block, i) => (
            <div key={i} className="proto-block">
              <div className={`proto-block-header ${isCd?'cooldown':''}`}>{block.name}</div>
              {block.items.map((item, j) => <div key={j} className="proto-item">{item}</div>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── NAV BAR ───────────────────────────────────────────────────────────────────

function NavBar({ view, setView }) {
  return (
    <div className="nav-bar">
      <button className={`nav-btn ${view==='dashboard'?'active':''}`} onClick={() => setView('dashboard')}><Activity size={18}/>Plan</button>
      <button className={`nav-btn ${view==='pacing'?'active':''}`} onClick={() => setView('pacing')}><Target size={18}/>Pacing</button>
      <button className={`nav-btn ${view==='log'?'active':''}`} onClick={() => setView('log')}><Settings size={18}/>Settings</button>
      <button className="nav-btn" onClick={() => setView('setup')}><Zap size={18}/>Edit</button>
    </div>
  );
}
