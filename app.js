(() => {
  'use strict';

  const STORAGE_KEY = 'daycraft_state_v1';
  const THEME_KEY = 'daycraft_theme_v1';

  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const pad = (n) => String(n).padStart(2, '0');

  const todayISO = (offsetDays = 0) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const formatShortDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const formatFullDate = (d = new Date()) =>
    d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const formatClock = (totalSeconds) => {
    const s = Math.max(0, Math.floor(totalSeconds));
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  };

  const formatMinutes = (mins) => {
    const m = Math.round(mins);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}m` : `${h}h`;
  };

  const parseTimeToMins = (hhmm) => {
    const [h, m] = (hhmm || '09:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const minsToDisplay = (mins) => {
    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return `${h24 % 12 || 12}:${pad(m)} ${h24 >= 12 ? 'PM' : 'AM'}`;
  };

  // Icons
  const ICONS = {
    today: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    work: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    focus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    learn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    notes: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    review: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    play: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
    reset: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    skip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
    flame: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    sun: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    back: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  };

  const DAILY_QUOTES = [
    'Small, uninterrupted blocks of focus outperform frantic multitasking every single time.',
    'Learn something deeply enough to explain it in three plain sentences.',
    'Protect your first deep work block like a meeting with your future self.',
    'Consistency compounds faster than intensity. Show up for one focused session.',
    'Write down what you learn today so tomorrow starts on higher ground.',
    'Done thoughtfully beats waiting for perfect conditions.',
  ];

  // Theme
  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = theme === 'dark' ? ICONS.sun : ICONS.moon;
    const d = document.getElementById('theme-toggle-desktop');
    const m = document.getElementById('theme-toggle-mobile');
    if (d) d.innerHTML = icon;
    if (m) m.innerHTML = icon;
    if (ui.view === 'review') {
      const box = document.getElementById('weekly-chart-container');
      if (box) box.innerHTML = buildWeeklyChartSVG();
    }
  };

  window.toggleTheme = () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    applyTheme(next);
  };

  // Sample Data
  const createSampleState = () => {
    const t0 = todayISO(0), t1 = todayISO(-1), t2 = todayISO(-2), t3 = todayISO(-3), t4 = todayISO(-4), t5 = todayISO(-5), t6 = todayISO(-6);
    return {
      settings: { dailyGoalMinutes: 180, pomodoroWork: 25, pomodoroBreak: 5, pomodoroLong: 15, soundEnabled: true, ambientVolume: 0.35, dayStartHour: 6, dayEndHour: 22 },
      intentions: { [t0]: 'Ship the key feature milestone and complete 1 focused hour of spaced-repetition learning.' },
      topPriorities: [
        { id: 'p1', text: 'Finish core implementation & write clean tests', done: false, date: t0 },
        { id: 'p2', text: 'Review due flashcards & summarize 1 chapter', done: false, date: t0 },
        { id: 'p3', text: 'Clear afternoon messages & plan tomorrow', done: false, date: t0 },
      ],
      schedule: [
        { id: 'b1', date: t0, start: '09:00', end: '10:30', title: 'Deep Work: Build primary feature', category: 'work', done: true },
        { id: 'b2', date: t0, start: '10:30', end: '10:45', title: 'Walk & hydrate away from screen', category: 'break', done: true },
        { id: 'b3', date: t0, start: '11:00', end: '12:00', title: 'Learning: System Design & Caching notes', category: 'learning', done: false },
        { id: 'b4', date: t0, start: '14:00', end: '15:00', title: 'Team sync & code reviews', category: 'meeting', done: false },
        { id: 'b5', date: t0, start: '15:30', end: '17:00', title: 'Deep Work: Refactor & polish UI edge cases', category: 'work', done: false },
        { id: 'b6', date: t0, start: '18:30', end: '19:00', title: 'Flashcard review & daily shutdown note', category: 'learning', done: false },
      ],
      tasks: [
        { id: 'tk1', title: 'Outline weekly project priorities', notes: 'Pick 3 measurable outcomes before starting sprint work.', category: 'Work', priority: 'High', status: 'done', due: t0, estPoms: 1, donePoms: 1 },
        { id: 'tk2', title: 'Complete main feature & verify edge cases', notes: 'Check empty states, mobile layout, and error handling.', category: 'Work', priority: 'High', status: 'in_progress', due: t0, estPoms: 3, donePoms: 1 },
        { id: 'tk3', title: 'Study caching strategies & invalidation patterns', notes: 'Compare write-through, write-back, and cache-aside.', category: 'Learning', priority: 'High', status: 'in_progress', due: t0, estPoms: 2, donePoms: 0 },
        { id: 'tk4', title: 'Summarize key takeaways into permanent notes', notes: 'Use Feynman technique: explain with one concrete example.', category: 'Learning', priority: 'Medium', status: 'todo', due: t0, estPoms: 1, donePoms: 0 },
        { id: 'tk5', title: 'Reply to pending emails & review calendar', notes: 'Batch communications into one 25-minute block.', category: 'Admin', priority: 'Low', status: 'todo', due: t0, estPoms: 1, donePoms: 0 },
        { id: 'tk6', title: 'Read 20 pages of current non-fiction book', notes: 'Highlight passages worth turning into flashcards.', category: 'Personal', priority: 'Medium', status: 'todo', due: todayISO(1), estPoms: 1, donePoms: 0 },
      ],
      sessions: [
        { id: 's1', date: t0, mode: 'work', minutes: 50, taskTitle: 'Complete main feature & verify edge cases', time: '09:05' },
        { id: 's2', date: t0, mode: 'learning', minutes: 25, taskTitle: 'Study caching strategies', time: '10:02' },
        { id: 's3', date: t1, mode: 'work', minutes: 100, taskTitle: 'API integration sprint', time: '11:15' },
        { id: 's4', date: t1, mode: 'learning', minutes: 50, taskTitle: 'Algorithm practice', time: '16:20' },
        { id: 's5', date: t2, mode: 'work', minutes: 75, taskTitle: 'Docs & PR reviews', time: '10:30' },
        { id: 's6', date: t2, mode: 'learning', minutes: 45, taskTitle: 'Database indexing notes', time: '18:10' },
        { id: 's7', date: t3, mode: 'work', minutes: 125, taskTitle: 'Architecture cleanup', time: '14:00' },
        { id: 's8', date: t3, mode: 'learning', minutes: 30, taskTitle: 'Flashcards & reading', time: '19:00' },
        { id: 's9', date: t4, mode: 'work', minutes: 90, taskTitle: 'Frontend polish', time: '09:40' },
        { id: 's10', date: t4, mode: 'learning', minutes: 60, taskTitle: 'Design systems study', time: '15:20' },
        { id: 's11', date: t5, mode: 'work', minutes: 50, taskTitle: 'Weekly planning', time: '10:00' },
        { id: 's12', date: t5, mode: 'learning', minutes: 25, taskTitle: 'Review notes', time: '17:45' },
        { id: 's13', date: t6, mode: 'learning', minutes: 40, taskTitle: 'Deep reading', time: '11:00' },
      ],
      decks: [
        {
          id: 'dk1', name: 'Effective Learning & Focus', description: 'Cognitive science principles for lasting retention.',
          cards: [
            { id: 'c1', front: 'What is Active Recall?', back: 'Actively retrieving information from memory (testing yourself) instead of passively re-reading. Strengthens neural pathways far more effectively.', reps: 0, interval: 0, ease: 2.5, due: t0 },
            { id: 'c2', front: 'Why does Spaced Repetition beat cramming?', back: 'Reviewing right before you forget interrupts the forgetting curve and increases long-term memory stability with less total study time.', reps: 0, interval: 0, ease: 2.5, due: t0 },
            { id: 'c3', front: 'What is the Feynman Technique?', back: 'Explain a concept in plain language as if teaching a beginner. Gaps instantly show what to re-learn.', reps: 0, interval: 0, ease: 2.5, due: t0 },
            { id: 'c4', front: 'What is Attention Residue?', back: 'After switching tasks, part of your attention stays stuck on the previous task, lowering focus capacity for 15–20 minutes.', reps: 0, interval: 0, ease: 2.5, due: t0 },
          ],
        },
        {
          id: 'dk2', name: 'Web & System Design', description: 'High-leverage backend, frontend, and architecture mental models.',
          cards: [
            { id: 'c6', front: 'Cache-Aside (Lazy Loading) pattern', back: 'App checks cache first; on miss it reads DB, populates cache, and returns data. Resilient to cache failure.', reps: 0, interval: 0, ease: 2.5, due: t0 },
            { id: 'c7', front: 'What is Idempotency in HTTP APIs?', back: 'Repeating a request leaves the server in the same state (e.g., GET, PUT, DELETE). Crucial for safe retries.', reps: 0, interval: 0, ease: 2.5, due: t0 },
            { id: 'c8', front: 'Latency vs Throughput', back: 'Latency is time per single request (ms). Throughput is requests completed per unit time (req/s).', reps: 1, interval: 3, ease: 2.5, due: todayISO(1) },
          ],
        },
      ],
      tracks: [
        {
          id: 'tr1', title: 'Full-Stack Problem Solving', category: 'Engineering',
          modules: [
            { id: 'm1', title: 'HTTP semantics, caching headers & CORS', hours: 2, done: true },
            { id: 'm2', title: 'Database indexing & query plans', hours: 3, done: true },
            { id: 'm3', title: 'Async queues & retry idempotency', hours: 3, done: false },
            { id: 'm4', title: 'Frontend performance & accessibility audits', hours: 2, done: false },
          ],
        },
        {
          id: 'tr2', title: 'Clear Writing & Synthesis', category: 'Skill',
          modules: [
            { id: 'm6', title: 'Capture atomic notes instead of highlights', hours: 1, done: true },
            { id: 'm7', title: 'Link 5 notes in a weekly synthesis', hours: 2, done: false },
            { id: 'm8', title: 'Publish a concise 500-word explainer', hours: 3, done: false },
          ],
        },
      ],
      notes: [
        {
          id: 'n1', title: 'Daily Learning Workflow', tag: 'Learning', pinned: true, updatedAt: Date.now() - 3600000,
          body: `# My Daily Learning Loop\n\nA reliable system beats bursts of motivation.\n\n## Morning\n- [x] Pick **one** concrete priority in Today\n- [ ] Protect a 50-minute deep work block\n\n## Afternoon Study\n1. Review due **flashcards** (10 min)\n2. Summarize one concept in your own words\n\n> "If you can't explain it simply, you haven't finished learning it yet."`,
        },
        {
          id: 'n2', title: 'Caching Patterns Cheat Sheet', tag: 'Summary', pinned: false, updatedAt: Date.now() - 7200000,
          body: `## Cache-Aside vs Write-Through\n\n- **Cache-Aside**: App handles cache misses lazily.\n- **Write-Through**: Writes go to cache and DB together.\n- **TTL**: Always set expiration with slight jitter.`,
        },
      ],
      habits: [
        { id: 'h1', name: '60m Deep Work', checks: { [t0]: true, [t1]: true, [t2]: true, [t3]: true, [t4]: true, [t5]: true } },
        { id: 'h2', name: '30m Active Learning', checks: { [t0]: false, [t1]: true, [t2]: true, [t3]: true, [t4]: true, [t5]: false } },
        { id: 'h3', name: 'Review Flashcards', checks: { [t0]: false, [t1]: true, [t2]: true, [t3]: false, [t4]: true, [t5]: true } },
        { id: 'h4', name: 'Daily Shutdown Note', checks: { [t0]: false, [t1]: true, [t2]: true, [t3]: true, [t4]: false, [t5]: true } },
      ],
      reflections: [
        { id: 'r1', date: t1, wins: 'Finished API integration cleanly without rushing edge cases.', learned: 'Jittered TTLs prevent synchronized cache expirations.', tomorrow: 'Ship core milestone and summarize notes.' },
      ],
    };
  };

  let state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state = raw ? Object.assign(createSampleState(), JSON.parse(raw)) : createSampleState();
  } catch (e) {
    state = createSampleState();
  }
  const saveState = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} };

  const ui = {
    view: 'today',
    taskViewMode: 'list',
    taskFilter: 'all',
    taskSearch: '',
    learnTab: 'cards',
    activeDeckId: state.decks[0]?.id || null,
    studySession: null,
    noteSearch: '',
    noteTagFilter: 'all',
    activeNoteId: state.notes[0]?.id || null,
    notePreview: false,
    mobileNoteOpen: false,
    draggedTaskId: null,
    resetConfirmPending: false,
  };

  const timer = {
    preset: 'pomodoro',
    phase: 'work',
    workMode: 'work',
    durationSec: (state.settings.pomodoroWork || 25) * 60,
    remainingSec: (state.settings.pomodoroWork || 25) * 60,
    running: false,
    intervalId: null,
    linkedTaskId: state.tasks.find(t => t.status === 'in_progress')?.id || '',
    customWorkMins: 40,
    customBreakMins: 8,
    ambientType: 'none',
  };

  let audioCtx = null;
  let ambientNodes = null;
  const getAudioCtx = () => {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  };
  const playChime = () => {
    if (!state.settings.soundEnabled) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.85);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + idx * 0.14); osc.stop(now + idx * 0.14 + 0.9);
      });
    } catch (e) {}
  };
  const stopAmbient = () => {
    if (ambientNodes) {
      try { ambientNodes.source.stop(); ambientNodes.source.disconnect(); ambientNodes.gain.disconnect(); } catch (e) {}
      ambientNodes = null;
    }
  };
  const startAmbient = (type) => {
    stopAmbient();
    timer.ambientType = type;
    if (type === 'none') return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      if (type === 'brown' || type === 'hum') {
        let last = 0;
        for (let i = 0; i < len; i++) {
          last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
          data[i] = last * (type === 'brown' ? 3.2 : 2.1);
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555;
          b1 = 0.99332 * b1 + w * 0.075;
          b2 = 0.969 * b2 + w * 0.153;
          data[i] = (b0 + b1 + b2 + w * 0.2) * 0.08;
        }
      }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = type === 'rain' ? 'bandpass' : 'lowpass'; flt.frequency.value = type === 'rain' ? 1150 : 380;
      const gain = ctx.createGain(); gain.gain.value = (state.settings.ambientVolume ?? 0.35) * 0.35;
      src.connect(flt); flt.connect(gain); gain.connect(ctx.destination); src.start();
      ambientNodes = { source: src, gain };
    } catch (e) {}
  };

  // Helpers
  const getTodayMinutes = (mode = null) => state.sessions.filter(s => s.date === todayISO(0) && (!mode || s.mode === mode)).reduce((a, b) => a + b.minutes, 0);
  const getDueCardsCount = (deckId = null) => state.decks.filter(d => !deckId || d.id === deckId).reduce((a, d) => a + d.cards.filter(c => (c.due || todayISO(0)) <= todayISO(0)).length, 0);
  const getStreakDays = () => {
    const active = new Set(state.sessions.map(s => s.date));
    state.habits.forEach(h => Object.entries(h.checks || {}).forEach(([dt, v]) => { if (v) active.add(dt); }));
    let s = 0;
    for (let i = 0; i < 60; i++) {
      if (active.has(todayISO(-i))) s++;
      else if (i === 0) continue;
      else break;
    }
    return s;
  };
  const getHabitStreak = (h) => {
    let s = 0;
    for (let i = 0; i < 60; i++) {
      if (h.checks && h.checks[todayISO(-i)]) s++;
      else if (i === 0) continue;
      else break;
    }
    return s;
  };

  const computeSM2 = (card, q) => {
    let reps = card.reps || 0, interval = card.interval || 0, ease = card.ease || 2.5;
    if (q === 1) return { reps: 0, interval: 0, ease: Math.max(1.3, +(ease - 0.2).toFixed(2)), due: todayISO(0), label: 'Again now' };
    if (q === 2) { ease = Math.max(1.3, ease - 0.15); interval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2)); }
    else if (q === 3) { interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease); }
    else { ease += 0.15; interval = reps === 0 ? 4 : Math.max(4, Math.round(interval * ease * 1.3)); }
    return { reps: reps + 1, interval, ease: +ease.toFixed(2), due: todayISO(interval), label: `${interval}d` };
  };

  const toast = (msg, tone = 'ok') => {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const el = document.createElement('div');
    el.className = 'toast';
    const col = tone === 'error' ? 'var(--error)' : tone === 'warn' ? 'var(--warning)' : 'var(--success)';
    el.innerHTML = `<span class="dot" style="background:${col}"></span><span>${esc(msg)}</span>`;
    c.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  };

  const openModal = (title, body, onMount) => {
    const root = document.getElementById('modal-root');
    root.classList.remove('hidden');
    root.innerHTML = `<div class="modal-dialog"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" onclick="closeModal()">${ICONS.close}</button></div><div class="modal-body">${body}</div></div>`;
    root.onclick = (e) => { if (e.target === root) closeModal(); };
    if (onMount) onMount(root);
  };
  window.closeModal = () => { const r = document.getElementById('modal-root'); r.classList.add('hidden'); r.innerHTML = ''; };

  const renderMarkdown = (src) => {
    const blocks = [];
    let text = String(src || '').replace(/```([\s\S]*?)```/g, (_, code) => { blocks.push(`<pre><code>${esc(code.replace(/^\w*\n/, ''))}</code></pre>`); return `@@CB${blocks.length - 1}@@`; });
    const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    const out = [];
    let ul = false, ol = false;
    const close = () => { if (ul) { out.push('</ul>'); ul = false; } if (ol) { out.push('</ol>'); ol = false; } };
    for (const line of text.split('\n')) {
      const t = line.trim();
      if (/^@@CB(\d+)@@$/.test(t)) { close(); out.push(blocks[Number(t.match(/\d+/)[0])] || ''); continue; }
      if (t.startsWith('### ')) { close(); out.push(`<h3>${inline(t.slice(4))}</h3>`); continue; }
      if (t.startsWith('## ')) { close(); out.push(`<h2>${inline(t.slice(3))}</h2>`); continue; }
      if (t.startsWith('# ')) { close(); out.push(`<h1>${inline(t.slice(2))}</h1>`); continue; }
      if (t.startsWith('> ')) { close(); out.push(`<blockquote>${inline(t.slice(2))}</blockquote>`); continue; }
      if (/^[-*] \[( |x|X)\] /.test(t)) {
        if (!ul) { close(); out.push('<ul style="list-style:none;padding-left:0">'); ul = true; }
        const ok = /^[-*] \[(x|X)\] /.test(t);
        out.push(`<li class="row" style="align-items:flex-start"><span class="check-btn check-btn--sm ${ok ? 'is-checked' : ''}">${ok ? '✓' : ''}</span><span class="${ok ? 'strike' : ''}">${inline(t.slice(6))}</span></li>`);
        continue;
      }
      if (/^[-*] /.test(t)) { if (!ul) { close(); out.push('<ul>'); ul = true; } out.push(`<li>${inline(t.slice(2))}</li>`); continue; }
      if (/^\d+\. /.test(t)) { if (!ol) { close(); out.push('<ol>'); ol = true; } out.push(`<li>${inline(t.replace(/^\d+\. /, ''))}</li>`); continue; }
      if (!t) { close(); continue; }
      close(); out.push(`<p>${inline(line)}</p>`);
    }
    close();
    return out.join('');
  };

  // Timer engine
  const getDurs = (p) => p === 'deep' ? { work: 50, break: 10, long: 20 } : p === 'sprint' ? { work: 15, break: 3, long: 10 } : p === 'custom' ? { work: timer.customWorkMins, break: timer.customBreakMins, long: 15 } : { work: state.settings.pomodoroWork || 25, break: state.settings.pomodoroBreak || 5, long: state.settings.pomodoroLong || 15 };
  const pauseTimer = () => { timer.running = false; if (timer.intervalId) { clearInterval(timer.intervalId); timer.intervalId = null; } updateTimerDisplays(); };
  const applyPhase = (phase) => { pauseTimer(); timer.phase = phase; timer.durationSec = getDurs(timer.preset)[phase] * 60; timer.remainingSec = timer.durationSec; updateTimerDisplays(); if (ui.view === 'focus') renderMain(); };
  const completeSession = () => {
    pauseTimer(); playChime();
    if (timer.phase === 'work') {
      const mins = Math.max(1, Math.round(timer.durationSec / 60));
      const tk = state.tasks.find(t => t.id === timer.linkedTaskId);
      const now = new Date();
      state.sessions.unshift({ id: uid(), date: todayISO(0), mode: timer.workMode, minutes: mins, taskTitle: tk ? tk.title : (timer.workMode === 'learning' ? 'Free Learning' : 'Deep Work'), time: `${pad(now.getHours())}:${pad(now.getMinutes())}` });
      if (tk) tk.donePoms = (tk.donePoms || 0) + 1;
      saveState(); toast(`Logged ${mins}m of ${timer.workMode === 'learning' ? 'Learning' : 'Work'}`);
      applyPhase('break');
    } else { toast('Break complete.'); applyPhase('work'); }
    renderNav(); renderMain();
  };
  const toggleTimer = () => {
    if (timer.running) return pauseTimer();
    timer.running = true;
    timer.intervalId = setInterval(() => {
      if (!timer.running) return;
      if (--timer.remainingSec <= 0) completeSession();
      else updateTimerDisplays();
    }, 1000);
    updateTimerDisplays();
  };
  const updateTimerDisplays = () => {
    const txt = formatClock(timer.remainingSec);
    const c = document.getElementById('focus-clock-display');
    if (c) c.textContent = txt;
    const ring = document.getElementById('focus-ring-progress');
    if (ring) { const circ = 2 * Math.PI * 104; ring.style.strokeDashoffset = String(circ * (1 - (timer.durationSec ? 1 - timer.remainingSec / timer.durationSec : 0))); }
    const btn = document.getElementById('focus-toggle-btn');
    if (btn) btn.innerHTML = timer.running ? `${ICONS.pause} Pause` : `${ICONS.play} ${timer.remainingSec < timer.durationSec ? 'Resume' : 'Start Focus'}`;
    renderMiniTimer();
  };

  // Nav
  const NAV = [
    { id: 'today', label: 'Today', icon: 'today' },
    { id: 'work', label: 'Work', icon: 'work' },
    { id: 'focus', label: 'Focus', icon: 'focus' },
    { id: 'learn', label: 'Learn', icon: 'learn' },
    { id: 'notes', label: 'Notes', icon: 'notes' },
    { id: 'review', label: 'Review', icon: 'review' },
  ];

  const renderMiniTimer = () => {
    const lbl = timer.phase === 'work' ? (timer.workMode === 'learning' ? 'Learning' : 'Deep Work') : 'Break';
    const w = document.getElementById('sidebar-timer-widget');
    if (w) w.innerHTML = `<div class="row-between text-xs"><span class="row muted"><span class="dot ${timer.running ? 'dot--running' : 'dot--idle'}"></span>${lbl}</span><button class="btn-link" onclick="setView('focus')">Open</button></div><div class="row-between"><span class="mono" style="font-size:18px;font-weight:650">${formatClock(timer.remainingSec)}</span><button class="btn btn-primary btn-sm" onclick="toggleTimer()" aria-label="Play or pause">${timer.running ? ICONS.pause : ICONS.play}</button></div>`;
    const mp = document.getElementById('mobile-timer-pill');
    if (mp) mp.innerHTML = `<span class="dot ${timer.running ? 'dot--running' : 'dot--idle'}"></span>${formatClock(timer.remainingSec)}`;
  };

  const renderNav = () => {
    const activeTasks = state.tasks.filter(t => t.status !== 'done').length;
    const due = getDueCardsCount();
    const s = document.getElementById('sidebar-nav');
    if (s) s.innerHTML = NAV.map(it => `<button class="nav-btn ${ui.view === it.id ? 'is-active' : ''}" onclick="setView('${it.id}')">${ICONS[it.icon]}<span>${it.label}</span>${it.id === 'work' && activeTasks ? `<span class="nav-badge">${activeTasks}</span>` : ''}${it.id === 'learn' && due ? `<span class="nav-badge nav-badge--strong">${due}</span>` : ''}</button>`).join('');
    const m = document.getElementById('mobile-nav');
    if (m) m.innerHTML = NAV.map(it => `<button class="mobile-nav-btn ${ui.view === it.id ? 'is-active' : ''}" onclick="setView('${it.id}')">${ICONS[it.icon]}<span>${it.label}</span></button>`).join('');
    renderMiniTimer();
  };

  // Views
  const renderToday = () => {
    const now = new Date(), h = now.getHours(), t0 = todayISO(0);
    const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const wMins = getTodayMinutes('work'), lMins = getTodayMinutes('learning'), tot = wMins + lMins;
    const goal = state.settings.dailyGoalMinutes || 180, pct = Math.min(100, Math.round((tot / goal) * 100));
    const blocks = state.schedule.filter(b => b.date === t0).sort((a, b) => parseTimeToMins(a.start) - parseTimeToMins(b.start));
    const nowMins = h * 60 + now.getMinutes();
    const refl = state.reflections.find(r => r.date === t0) || { wins: '', learned: '', tomorrow: '' };

    return `<div class="page-stack">
      <div class="page-head">
        <div>
          <div class="eyebrow">${formatFullDate(now)}</div>
          <h1>${greeting}</h1>
          <p class="subtitle">${esc(DAILY_QUOTES[now.getDate() % DAILY_QUOTES.length])}</p>
        </div>
        <div class="row">
          <button class="btn btn-primary" onclick="setView('focus')">${ICONS.play} Start Focus Block</button>
          <button class="btn btn-outline" onclick="openScheduleModal()">${ICONS.plus} Time Block</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="card stack-sm"><div class="row-between text-xs muted"><span>Focus Today</span><span class="tabular">${pct}%</span></div><div class="kpi-val">${formatMinutes(tot)} <span>/ ${formatMinutes(goal)}</span></div><div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div></div>
        <div class="card stack-sm"><div class="row-between text-xs muted"><span>Tasks Done</span><button class="btn-link" onclick="setView('work')">View</button></div><div class="kpi-val">${state.tasks.filter(t => t.status === 'done').length} <span>/ ${state.tasks.length}</span></div><div class="text-xs muted">${formatMinutes(wMins)} work · ${formatMinutes(lMins)} learn</div></div>
        <div class="card stack-sm"><div class="row-between text-xs muted"><span>Cards Due</span><button class="btn-link" onclick="startQuickStudy()">Study</button></div><div class="kpi-val">${getDueCardsCount()}</div><div class="text-xs muted">${state.decks.length} active decks</div></div>
        <div class="card stack-sm"><div class="row-between text-xs muted"><span>Daily Streak</span><span style="color:var(--warning)">${ICONS.flame}</span></div><div class="kpi-val">${getStreakDays()} <span>days</span></div><div class="text-xs muted">Keep momentum going</div></div>
      </div>

      <div class="split-12">
        <div class="col-5 stack-lg">
          <section class="card stack-sm">
            <div class="row-between"><h2>Main Focus of the Day</h2><span class="text-xs muted">Auto-saved</span></div>
            <textarea class="textarea" rows="2" placeholder="What single outcome makes today a win?" oninput="updateIntention(this.value)">${esc(state.intentions[t0] || '')}</textarea>
          </section>
          <section class="card stack-sm">
            <div class="row-between"><h2>Top 3 Priorities</h2><span class="text-xs muted tabular">${state.topPriorities.filter(p => p.done).length}/${state.topPriorities.length}</span></div>
            ${state.topPriorities.map(p => `<div class="item-box row"><button class="check-btn ${p.done ? 'is-checked' : ''}" onclick="togglePriority('${p.id}')">${p.done ? ICONS.check : ''}</button><input class="flex-1 ${p.done ? 'strike' : ''}" style="border:0;background:transparent;outline:none;font-size:13px" value="${esc(p.text)}" onchange="editPriority('${p.id}',this.value)" /></div>`).join('')}
          </section>
          <section class="card stack-sm">
            <div class="row-between"><h2>Evening Shutdown Check-in</h2><button class="btn-link" onclick="saveReflectionToNote()">Save to Notes</button></div>
            <form class="stack-sm" onsubmit="saveReflection(event)">
              <input class="input" name="wins" value="${esc(refl.wins)}" placeholder="Today's win..." />
              <input class="input" name="learned" value="${esc(refl.learned)}" placeholder="Key lesson learned..." />
              <input class="input" name="tomorrow" value="${esc(refl.tomorrow)}" placeholder="Tomorrow's #1 priority..." />
              <button class="btn btn-secondary" type="submit">Save Daily Reflection</button>
            </form>
          </section>
        </div>

        <div class="col-7">
          <section class="card stack-md">
            <div class="row-between row-wrap">
              <div><h2>Today's Time Blocks</h2><p class="subtitle">Click Focus on any block to launch the timer.</p></div>
              <button class="btn-link row" onclick="openScheduleModal()">${ICONS.plus} Add block</button>
            </div>
            <div class="stack-sm">
              ${blocks.map(b => {
                const s = parseTimeToMins(b.start), e = Math.max(s + 15, parseTimeToMins(b.end)), isNow = nowMins >= s && nowMins < e;
                return `<div class="item-box ${isNow ? 'item-box--now' : ''} row-between row-wrap">
                  <div class="row flex-1">
                    <button class="check-btn ${b.done ? 'is-checked' : ''}" onclick="toggleBlock('${b.id}')">${b.done ? ICONS.check : ''}</button>
                    <div class="mono text-xs muted" style="width:76px;flex-shrink:0"><div>${minsToDisplay(s)}</div><div>${e - s}m</div></div>
                    <div class="flex-1"><div class="text-sm ${b.done ? 'strike' : ''}" style="font-weight:500">${esc(b.title)}</div><div class="row" style="margin-top:4px"><span class="pill">${b.category}</span>${isNow ? '<span class="text-xs" style="color:var(--primary);font-weight:600">Now</span>' : ''}</div></div>
                  </div>
                  <div class="row">
                    <button class="btn btn-outline btn-sm" onclick="launchBlockFocus('${b.id}')">${ICONS.play} Focus</button>
                    <button class="icon-btn" onclick="openScheduleModal('${b.id}')" title="Edit">${ICONS.edit}</button>
                    <button class="icon-btn icon-btn--danger" onclick="deleteBlock('${b.id}')" title="Delete">${ICONS.trash}</button>
                  </div>
                </div>`;
              }).join('') || '<div class="empty-box">No time blocks scheduled yet.</div>'}
            </div>
          </section>
        </div>
      </div>
    </div>`;
  };

  const renderTaskCard = (t, isBoard) => `<div class="task-card" ${isBoard ? `draggable="true" ondragstart="onDragStart(event,'${t.id}')" ondragend="onDragEnd()"` : ''}>
    <div class="row" style="align-items:flex-start">
      <button class="check-btn check-btn--sm ${t.status === 'done' ? 'is-checked' : ''}" onclick="cycleTaskDone('${t.id}')">${t.status === 'done' ? ICONS.check : ''}</button>
      <div class="flex-1"><div class="text-sm ${t.status === 'done' ? 'strike' : ''}" style="font-weight:500">${esc(t.title)}</div>${t.notes ? `<div class="text-xs muted" style="margin-top:2px">${esc(t.notes)}</div>` : ''}</div>
    </div>
    <div class="row-between row-wrap">
      <div class="row row-wrap"><span class="pill">${esc(t.category)}</span><span class="prio-${t.priority}">${t.priority}</span><span class="text-xs muted tabular">${t.donePoms || 0}/${t.estPoms || 1} pom</span></div>
      <div class="row">
        ${isBoard && t.status !== 'todo' ? `<button class="icon-btn" onclick="moveTaskStatus('${t.id}','${t.status === 'done' ? 'in_progress' : 'todo'}')">←</button>` : ''}
        ${isBoard && t.status !== 'done' ? `<button class="icon-btn" onclick="moveTaskStatus('${t.id}','${t.status === 'todo' ? 'in_progress' : 'done'}')">→</button>` : ''}
        ${t.status !== 'done' ? `<button class="btn btn-secondary btn-sm" onclick="focusTask('${t.id}')">${ICONS.play}</button>` : ''}
        <button class="icon-btn" onclick="openTaskModal('${t.id}')">${ICONS.edit}</button>
        <button class="icon-btn icon-btn--danger" onclick="deleteTask('${t.id}')">${ICONS.trash}</button>
      </div>
    </div>
  </div>`;

  const renderWork = () => {
    const q = ui.taskSearch.trim().toLowerCase();
    const list = state.tasks.filter(t => (!q || `${t.title} ${t.notes}`.toLowerCase().includes(q)) && (ui.taskFilter === 'all' || (ui.taskFilter === 'active' && t.status !== 'done') || (ui.taskFilter === 'done' && t.status === 'done') || (ui.taskFilter === 'High' && t.priority === 'High' && t.status !== 'done') || t.category === ui.taskFilter));
    return `<div class="page-stack">
      <div class="page-head page-head--center">
        <div><h1>Work &amp; Tasks</h1><p class="subtitle">Organize tasks and launch focused sessions directly.</p></div>
        <div class="row">
          <div class="segmented"><button class="seg-btn ${ui.taskViewMode === 'list' ? 'is-active' : ''}" onclick="setTaskViewMode('list')">List</button><button class="seg-btn ${ui.taskViewMode === 'board' ? 'is-active' : ''}" onclick="setTaskViewMode('board')">Board</button></div>
          <button class="btn btn-primary" onclick="openTaskModal()">${ICONS.plus} New Task</button>
        </div>
      </div>
      <form class="card row row-wrap" onsubmit="quickAddTask(event)" style="padding:12px">
        <input class="input flex-1" name="title" required placeholder="Add a new task or study goal..." />
        <select class="select select-inline" name="category"><option>Work</option><option>Learning</option><option>Admin</option><option>Personal</option></select>
        <select class="select select-inline" name="priority"><option>High</option><option selected>Medium</option><option>Low</option></select>
        <button class="btn btn-primary" type="submit">Add</button>
      </form>
      <div class="row-between row-wrap">
        <div class="chip-strip">${['all', 'active', 'High', 'Work', 'Learning', 'done'].map(f => `<button class="chip ${ui.taskFilter === f ? 'is-active' : ''}" onclick="setTaskFilter('${f}')">${f === 'all' ? 'All' : f === 'active' ? 'Active' : f === 'done' ? 'Completed' : f}</button>`).join('')}</div>
        <input class="input input-inline" value="${esc(ui.taskSearch)}" oninput="setTaskSearch(this.value)" placeholder="Search tasks..." />
      </div>
      ${ui.taskViewMode === 'list' ? `<div class="stack-sm">${list.map(t => renderTaskCard(t, false)).join('') || '<div class="empty-box">No tasks match your filter.</div>'}</div>` :
        `<div class="board-grid">${[{ id: 'todo', label: 'To Do' }, { id: 'in_progress', label: 'In Progress' }, { id: 'done', label: 'Done' }].map(c => {
          const items = list.filter(t => t.status === c.id);
          return `<div class="board-col" ondragover="onColOver(event)" ondragleave="onColLeave(event)" ondrop="onColDrop(event,'${c.id}')"><div class="row-between text-xs muted" style="font-weight:600;text-transform:uppercase"><span>${c.label}</span><span class="pill">${items.length}</span></div>${items.map(t => renderTaskCard(t, true)).join('') || '<div class="empty-box">Drop tasks here</div>'}</div>`;
        }).join('')}</div>`}
    </div>`;
  };

  const renderFocus = () => {
    const circ = 2 * Math.PI * 104, off = circ * (1 - (timer.durationSec ? 1 - timer.remainingSec / timer.durationSec : 0));
    const ringCol = timer.phase === 'work' ? (timer.workMode === 'learning' ? 'var(--success)' : 'var(--primary)') : 'var(--warning)';
    const todaySessions = state.sessions.filter(s => s.date === todayISO(0));
    return `<div class="page-stack">
      <div><h1>Focus Studio</h1><p class="subtitle">Timed work and learning blocks with offline Web Audio soundscapes. Press <span class="kbd">Space</span> to start/pause, <span class="kbd">R</span> to reset.</p></div>
      <div class="split-12">
        <section class="col-7 card timer-card">
          <div class="row-between row-wrap" style="width:100%">
            <div class="segmented">${['work', 'break', 'long'].map(p => `<button class="seg-btn ${timer.phase === p ? 'is-active' : ''}" onclick="setPhase('${p}')">${p === 'work' ? 'Focus' : p === 'break' ? 'Short Break' : 'Long Break'}</button>`).join('')}</div>
            <div class="segmented">${['work', 'learning'].map(m => `<button class="seg-btn seg-btn--soft ${timer.workMode === m ? 'is-active' : ''}" onclick="setMode('${m}')">${m === 'work' ? 'Work' : 'Learning'}</button>`).join('')}</div>
          </div>
          <div class="timer-ring-wrap">
            <svg class="timer-ring-svg" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="104" fill="none" stroke="var(--secondary)" stroke-width="10"/>
              <circle id="focus-ring-progress" class="timer-ring-progress" cx="120" cy="120" r="104" fill="none" stroke="${ringCol}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/>
            </svg>
            <div class="timer-ring-center">
              <span class="eyebrow" style="text-transform:uppercase;letter-spacing:0.06em">${timer.phase === 'work' ? (timer.workMode === 'learning' ? 'Learning' : 'Deep Work') : 'Recharge'}</span>
              <span id="focus-clock-display" class="timer-clock">${formatClock(timer.remainingSec)}</span>
            </div>
          </div>
          <div class="row">
            <button class="btn btn-outline" onclick="resetTimer()" title="Reset">${ICONS.reset}</button>
            <button id="focus-toggle-btn" class="btn btn-primary btn-lg" onclick="toggleTimer()">${timer.running ? `${ICONS.pause} Pause` : `${ICONS.play} ${timer.remainingSec < timer.durationSec ? 'Resume' : 'Start Focus'}`}</button>
            <button class="btn btn-outline" onclick="completeSession()" title="Complete & log now">${ICONS.skip}</button>
          </div>
          <div class="preset-grid">
            ${[{ id: 'pomodoro', l: 'Classic', d: `${state.settings.pomodoroWork}/${state.settings.pomodoroBreak}` }, { id: 'deep', l: 'Deep Work', d: '50/10' }, { id: 'sprint', l: 'Sprint', d: '15/3' }, { id: 'custom', l: 'Custom', d: `${timer.customWorkMins}/${timer.customBreakMins}` }].map(p => `<button class="preset-btn ${timer.preset === p.id ? 'is-active' : ''}" onclick="setPreset('${p.id}')"><div class="text-xs" style="font-weight:600">${p.l}</div><div class="text-xs muted tabular">${p.d}m</div></button>`).join('')}
          </div>
          ${timer.preset === 'custom' ? `<div class="row text-xs muted" style="justify-content:center;gap:14px"><label class="row">Focus <input class="input tabular" type="number" min="1" max="180" value="${timer.customWorkMins}" onchange="updateCustomTimer('work',this.value)" style="width:62px;text-align:center"/>m</label><label class="row">Break <input class="input tabular" type="number" min="1" max="60" value="${timer.customBreakMins}" onchange="updateCustomTimer('break',this.value)" style="width:62px;text-align:center"/>m</label></div>` : ''}
        </section>
        <div class="col-5 stack-lg">
          <section class="card stack-sm">
            <h2>Active Task Link</h2>
            <select class="select" onchange="setLinkedTask(this.value)"><option value="">Free session</option>${state.tasks.filter(t => t.status !== 'done').map(t => `<option value="${t.id}" ${timer.linkedTaskId === t.id ? 'selected' : ''}>${esc(t.title)} (${t.category})</option>`).join('')}</select>
          </section>
          <section class="card stack-sm">
            <div class="row-between"><h2>Ambient Sound</h2><button class="btn-link" onclick="toggleChime()">${state.settings.soundEnabled ? 'Chime On' : 'Chime Off'}</button></div>
            <div class="preset-grid">${[{ id: 'none', l: 'Off' }, { id: 'rain', l: 'Rain' }, { id: 'brown', l: 'Warm' }, { id: 'hum', l: 'Hum' }].map(s => `<button class="preset-btn ${timer.ambientType === s.id ? 'is-active' : ''}" onclick="pickAmbient('${s.id}')">${s.l}</button>`).join('')}</div>
            <label class="row text-xs muted">Volume <input class="flex-1" type="range" min="0" max="1" step="0.05" value="${state.settings.ambientVolume ?? 0.35}" oninput="setAmbVol(this.value)"/></label>
          </section>
          <section class="card stack-sm">
            <div class="row-between"><h2>Today's Sessions</h2><span class="text-xs tabular" style="font-weight:600">${formatMinutes(getTodayMinutes())}</span></div>
            <div class="stack-sm scroll-box">${todaySessions.map(s => `<div class="item-box row-between text-xs"><div class="flex-1"><div class="truncate" style="font-weight:500">${esc(s.taskTitle)}</div><div class="muted">${s.time} · ${s.mode}</div></div><span class="mono">${s.minutes}m</span></div>`).join('') || '<div class="empty-box">No sessions logged today yet.</div>'}</div>
          </section>
        </div>
      </div>
    </div>`;
  };

  const renderLearn = () => {
    if (ui.studySession) {
      const sess = ui.studySession, deck = state.decks.find(d => d.id === sess.deckId);
      if (!deck || !sess.queue.length) return `<div class="card stack-md" style="max-width:460px;margin:40px auto;text-align:center"><h2>Session Complete</h2><p class="subtitle">Reviewed ${sess.reviewed} cards from <strong>${esc(deck?.name || '')}</strong>.</p><div><button class="btn btn-primary" onclick="exitStudy()">Back to Decks</button></div></div>`;
      const card = deck.cards.find(c => c.id === sess.queue[0]);
      if (!card) { sess.queue.shift(); return renderLearn(); }
      return `<div class="page-stack" style="max-width:680px;margin:0 auto">
        <div class="row-between"><button class="btn-link row" onclick="exitStudy()">${ICONS.back} Exit Study</button><span class="text-xs muted tabular">${esc(deck.name)} · ${sess.queue.length} left</span></div>
        <div class="flip-scene" onclick="flipCard()"><div class="flip-card ${sess.flipped ? 'is-flipped' : ''}">
          <div class="flip-face"><span class="eyebrow" style="text-transform:uppercase">Question</span><div style="font-size:20px;font-weight:550;text-align:center;padding:20px 0">${esc(card.front)}</div><div class="text-xs muted" style="text-align:center">Click or press Space to reveal</div></div>
          <div class="flip-face flip-back"><span class="eyebrow" style="text-transform:uppercase;color:var(--primary)">Answer</span><div class="text-sm" style="text-align:center;padding:20px 0;line-height:1.65">${esc(card.back)}</div><div class="text-xs muted" style="text-align:center">Rate your recall below</div></div>
        </div></div>
        ${sess.flipped ? `<div class="rate-grid">${[{ q: 1, l: 'Again', cls: 'rate-again' }, { q: 2, l: 'Hard', cls: 'rate-hard' }, { q: 3, l: 'Good', cls: 'rate-good' }, { q: 4, l: 'Easy', cls: 'rate-easy' }].map(o => `<button class="rate-btn ${o.cls}" onclick="rateCard(${o.q})"><div style="font-weight:650">${o.l}</div><div class="text-xs muted tabular">${computeSM2(card, o.q).label} (${o.q})</div></button>`).join('')}</div>` : `<button class="btn btn-primary btn-lg" onclick="flipCard()">Reveal Answer</button>`}
      </div>`;
    }
    const deck = state.decks.find(d => d.id === ui.activeDeckId) || state.decks[0];
    return `<div class="page-stack">
      <div class="page-head page-head--center">
        <div><h1>Learning Studio</h1><p class="subtitle">Spaced-repetition flashcards (SM-2) and structured roadmaps.</p></div>
        <div class="segmented"><button class="seg-btn ${ui.learnTab === 'cards' ? 'is-active' : ''}" onclick="setLearnTab('cards')">Flashcards</button><button class="seg-btn ${ui.learnTab === 'tracks' ? 'is-active' : ''}" onclick="setLearnTab('tracks')">Learning Tracks</button></div>
      </div>
      ${ui.learnTab === 'cards' ? `<div class="split-12">
        <div class="col-4 stack-sm"><div class="row-between"><h2>Decks</h2><button class="btn-link row" onclick="openDeckModal()">${ICONS.plus} New</button></div>
          ${state.decks.map(d => `<div class="card" style="cursor:pointer;padding:14px;border-color:${deck && deck.id === d.id ? 'var(--primary)' : 'var(--border)'}" onclick="selectDeck('${d.id}')"><div class="row-between"><strong class="text-sm">${esc(d.name)}</strong><span class="pill ${getDueCardsCount(d.id) ? 'pill--strong' : ''}">${getDueCardsCount(d.id)} due</span></div><div class="text-xs muted" style="margin-top:4px">${esc(d.description || '')}</div></div>`).join('')}
        </div>
        <div class="col-8">${deck ? `<section class="card stack-md">
          <div class="row-between row-wrap"><div><h2>${esc(deck.name)}</h2><p class="subtitle">${esc(deck.description || '')}</p></div><div class="row row-wrap"><button class="btn btn-primary btn-sm" onclick="startStudy('${deck.id}')">${ICONS.play} Study Due (${getDueCardsCount(deck.id)})</button><button class="btn btn-secondary btn-sm" onclick="startStudy('${deck.id}',true)">Practice All</button><button class="btn btn-outline btn-sm" onclick="openCardModal('${deck.id}')">${ICONS.plus} Card</button></div></div>
          <div class="stack-sm">${deck.cards.map(c => `<div class="item-box row-between" style="align-items:flex-start"><div class="flex-1"><div class="text-sm" style="font-weight:500">${esc(c.front)}</div><div class="text-xs muted" style="margin-top:3px">${esc(c.back)}</div></div><button class="icon-btn icon-btn--danger" onclick="deleteCard('${deck.id}','${c.id}')">${ICONS.trash}</button></div>`).join('') || '<div class="empty-box">No cards in this deck yet.</div>'}</div>
        </section>` : ''}</div>
      </div>` : `<div class="stack-md">
        <div class="row" style="justify-content:flex-end"><button class="btn btn-primary btn-sm" onclick="openTrackModal()">${ICONS.plus} New Track</button></div>
        <div class="grid-2">${state.tracks.map(tr => {
          const done = tr.modules.filter(m => m.done).length, pct = tr.modules.length ? Math.round((done / tr.modules.length) * 100) : 0;
          return `<section class="card stack-md"><div class="row-between"><div><span class="pill">${esc(tr.category)}</span><h2 style="margin-top:6px">${esc(tr.title)}</h2></div><button class="icon-btn icon-btn--danger" onclick="deleteTrack('${tr.id}')">${ICONS.trash}</button></div>
            <div><div class="row-between text-xs muted tabular" style="margin-bottom:5px"><span>${done}/${tr.modules.length} done</span><span>${pct}%</span></div><div class="progress"><div class="progress-fill progress-fill--success" style="width:${pct}%"></div></div></div>
            <div class="stack-sm">${tr.modules.map(m => `<div class="item-box row text-xs"><button class="check-btn check-btn--sm check-btn--success ${m.done ? 'is-checked' : ''}" onclick="toggleModule('${tr.id}','${m.id}')">${m.done ? ICONS.check : ''}</button><span class="flex-1 ${m.done ? 'strike' : ''}">${esc(m.title)}</span><span class="muted tabular">${m.hours}h</span></div>`).join('')}</div>
            <form class="row" onsubmit="addModule(event,'${tr.id}')"><input class="input flex-1" name="title" required placeholder="Add milestone..." /><input class="input" name="hours" type="number" step="0.5" value="1" style="width:62px" /><button class="btn btn-secondary btn-sm" type="submit">Add</button></form>
          </section>`;
        }).join('')}</div>
      </div>`}
    </div>`;
  };

  const renderNotes = () => {
    const q = ui.noteSearch.trim().toLowerCase();
    const list = state.notes.filter(n => (ui.noteTagFilter === 'all' || n.tag === ui.noteTagFilter) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q))).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
    const active = state.notes.find(n => n.id === ui.activeNoteId) || list[0];
    if (active) ui.activeNoteId = active.id;
    const words = active && active.body.trim() ? active.body.trim().split(/\s+/).length : 0;
    return `<div class="page-stack">
      <div class="page-head page-head--center">
        <div><h1>Notes &amp; Knowledge</h1><p class="subtitle">Markdown-ready notes and daily scratchpad.</p></div>
        <div class="row"><button class="btn btn-outline" onclick="createDailyNote()">Daily Template</button><button class="btn btn-primary" onclick="createNote()">${ICONS.plus} New Note</button></div>
      </div>
      <div class="notes-grid">
        <div class="stack-sm ${ui.mobileNoteOpen ? 'note-list-hidden' : ''}">
          <input class="input" value="${esc(ui.noteSearch)}" oninput="setNoteSearch(this.value)" placeholder="Search notes..." />
          <div class="chip-strip">${['all', 'Work', 'Learning', 'Summary', 'Idea'].map(tg => `<button class="chip ${ui.noteTagFilter === tg ? 'is-active' : ''}" onclick="setNoteTag('${tg}')">${tg === 'all' ? 'All' : tg}</button>`).join('')}</div>
          <div class="stack-sm scroll-notes">${list.map(n => `<button class="card" style="text-align:left;padding:12px;border-color:${active && active.id === n.id ? 'var(--primary)' : 'var(--border)'}" onclick="selectNote('${n.id}')"><div class="row-between"><strong class="text-sm truncate">${esc(n.title || 'Untitled')}</strong>${n.pinned ? `<span style="color:var(--primary)">${ICONS.pin}</span>` : ''}</div><div class="text-xs muted truncate" style="margin-top:4px">${esc(n.body.replace(/[#>*_`]/g, '').slice(0, 75) || 'Empty note...')}</div></button>`).join('') || '<div class="empty-box">No notes found.</div>'}</div>
        </div>
        <div class="${ui.mobileNoteOpen ? '' : 'note-editor-hidden'}">
          ${active ? `<section class="card note-editor-card">
            <div class="note-toolbar">
              <div class="row"><button class="btn btn-secondary btn-sm mobile-only" onclick="closeMobileNote()">${ICONS.back} Back</button><select class="select select-inline" onchange="updateNote('${active.id}','tag',this.value)">${['Work', 'Learning', 'Summary', 'Idea'].map(tg => `<option ${active.tag === tg ? 'selected' : ''}>${tg}</option>`).join('')}</select></div>
              <div class="row"><button class="btn btn-outline btn-sm" onclick="toggleNotePreview()">${ui.notePreview ? 'Edit' : 'Preview'}</button><button class="icon-btn" onclick="pinNote('${active.id}')" style="${active.pinned ? 'color:var(--primary)' : ''}">${ICONS.pin}</button><button class="icon-btn icon-btn--danger" onclick="deleteNote('${active.id}')">${ICONS.trash}</button></div>
            </div>
            <input class="note-title-input" value="${esc(active.title)}" oninput="updateNote('${active.id}','title',this.value)" placeholder="Note title..." />
            ${ui.notePreview ? `<div class="md-body">${renderMarkdown(active.body)}</div>` : `<textarea class="note-body-input" oninput="updateNote('${active.id}','body',this.value)" placeholder="Write in Markdown...">${esc(active.body)}</textarea>`}
            <div class="note-footer"><span id="note-word-count" class="tabular">${words} words</span><span>Auto-saved</span></div>
          </section>` : '<div class="empty-box">Select or create a note.</div>'}
        </div>
      </div>
    </div>`;
  };

  const buildWeeklyChartSVG = () => {
    const cs = getComputedStyle(document.documentElement);
    const workCol = cs.getPropertyValue('--chart-1').trim(), learnCol = cs.getPropertyValue('--chart-2').trim();
    const muted = cs.getPropertyValue('--muted-foreground').trim(), border = cs.getPropertyValue('--border').trim();
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = todayISO(-(6 - i)), [y, m, d] = iso.split('-').map(Number);
      const w = state.sessions.filter(s => s.date === iso && s.mode === 'work').reduce((a, b) => a + b.minutes, 0);
      const l = state.sessions.filter(s => s.date === iso && s.mode === 'learning').reduce((a, b) => a + b.minutes, 0);
      return { label: new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short' }), w, l, tot: w + l };
    });
    const maxV = Math.max(60, ...days.map(d => d.tot)), W = 520, H = 185, pL = 38, pB = 28, pT = 12, pR = 12, cW = W - pL - pR, cH = H - pT - pB, bW = 36;
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
    [0, Math.round(maxV / 2), maxV].forEach(t => {
      const y = pT + cH - (t / maxV) * cH;
      svg += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="${border}" stroke-dasharray="${t ? '3 3' : ''}"/><text x="${pL - 8}" y="${y + 4}" text-anchor="end" fill="${muted}" font-size="11">${t}m</text>`;
    });
    days.forEach((d, i) => {
      const cx = pL + (cW / 7) * i + cW / 14, x = cx - bW / 2, wh = (d.w / maxV) * cH, lh = (d.l / maxV) * cH;
      if (d.w) svg += `<rect x="${x}" y="${pT + cH - wh}" width="${bW}" height="${wh}" rx="${d.l ? 0 : 4}" fill="${workCol}"/>`;
      if (d.l) svg += `<rect x="${x}" y="${pT + cH - wh - lh}" width="${bW}" height="${lh}" rx="4" fill="${learnCol}"/>`;
      svg += `<text x="${cx}" y="${H - 8}" text-anchor="middle" fill="${muted}" font-size="11">${d.label}</text>`;
    });
    return svg + '</svg>';
  };

  const renderReview = () => {
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const iso = todayISO(-(6 - i)), [y, m, d] = iso.split('-').map(Number);
      return { iso, day: new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'narrow' }) };
    });
    const heat = Array.from({ length: 28 }, (_, i) => {
      const iso = todayISO(-(27 - i));
      const mins = state.sessions.filter(s => s.date === iso).reduce((a, b) => a + b.minutes, 0);
      const hc = state.habits.filter(h => h.checks && h.checks[iso]).length;
      const sc = mins + hc * 15;
      return { iso, mins, hc, op: sc === 0 ? 0 : sc < 40 ? 0.25 : sc < 90 ? 0.5 : sc < 150 ? 0.75 : 1 };
    });
    return `<div class="page-stack">
      <div><h1>Review &amp; Analytics</h1><p class="subtitle">Track weekly focus, habits, reflections, and local backups.</p></div>
      <div class="split-12">
        <section class="col-7 card stack-sm">
          <div class="row-between"><h2>7-Day Focus Breakdown</h2><div class="row text-xs muted"><span class="row"><span class="dot" style="background:var(--chart-1)"></span>Work</span><span class="row"><span class="dot" style="background:var(--chart-2)"></span>Learning</span></div></div>
          <div id="weekly-chart-container">${buildWeeklyChartSVG()}</div>
        </section>
        <section class="col-5 card stack-sm">
          <div class="row-between"><h2>28-Day Activity</h2><span class="text-xs muted tabular">${getStreakDays()}d streak</span></div>
          <div class="heat-grid">${heat.map(h => `<div class="heat-cell" title="${formatShortDate(h.iso)}: ${h.mins}m focus, ${h.hc} habits">${h.op ? `<div class="heat-fill" style="opacity:${h.op}"></div>` : ''}</div>`).join('')}</div>
        </section>
      </div>
      <section class="card stack-md">
        <div class="row-between row-wrap"><h2>Daily Habits</h2><form class="row" onsubmit="addHabit(event)"><input class="input" name="name" required placeholder="New habit..." style="width:170px"/><button class="btn btn-primary btn-sm" type="submit">Add</button></form></div>
        <div class="table-wrap"><table class="habits-table"><thead><tr><th>Habit</th>${last7.map(d => `<th>${d.day}</th>`).join('')}<th>Streak</th><th></th></tr></thead><tbody>
          ${state.habits.map(h => `<tr><td><strong>${esc(h.name)}</strong></td>${last7.map(d => `<td><button class="check-btn ${h.checks && h.checks[d.iso] ? 'is-checked' : ''}" onclick="toggleHabit('${h.id}','${d.iso}')">${h.checks && h.checks[d.iso] ? ICONS.check : ''}</button></td>`).join('')}<td class="tabular muted">${getHabitStreak(h)}d</td><td><button class="icon-btn icon-btn--danger" onclick="deleteHabit('${h.id}')">${ICONS.trash}</button></td></tr>`).join('')}
        </tbody></table></div>
      </section>
      <div class="split-12">
        <section class="col-7 card stack-sm"><h2>Reflection Archive</h2><div class="stack-sm scroll-box">${state.reflections.slice().sort((a, b) => b.date.localeCompare(a.date)).map(r => `<div class="item-box text-xs stack-sm" style="gap:4px"><strong>${formatShortDate(r.date)}</strong>${r.wins ? `<div><span class="muted">Win:</span> ${esc(r.wins)}</div>` : ''}${r.learned ? `<div><span class="muted">Learned:</span> ${esc(r.learned)}</div>` : ''}${r.tomorrow ? `<div><span class="muted">Next:</span> ${esc(r.tomorrow)}</div>` : ''}</div>`).join('') || '<div class="empty-box">No reflections saved yet.</div>'}</div></section>
        <section class="col-5 card stack-md">
          <h2>Preferences &amp; Backup</h2>
          <label class="row-between text-xs"><span class="muted">Daily goal (minutes)</span><input class="input tabular" type="number" style="width:82px;text-align:right" value="${state.settings.dailyGoalMinutes}" onchange="setSetting('dailyGoalMinutes',Number(this.value))"/></label>
          <label class="row-between text-xs"><span class="muted">Default Pomodoro (min)</span><input class="input tabular" type="number" style="width:82px;text-align:right" value="${state.settings.pomodoroWork}" onchange="setSetting('pomodoroWork',Number(this.value))"/></label>
          <div class="divider-top row row-wrap">
            <button class="btn btn-secondary btn-sm" onclick="exportData()">${ICONS.download} Export JSON</button>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('import-file-input').click()">${ICONS.upload} Import</button>
            ${ui.resetConfirmPending ? `<button class="btn btn-danger btn-sm" onclick="confirmReset()">Confirm</button><button class="btn btn-outline btn-sm" onclick="cancelReset()">Cancel</button>` : `<button class="btn btn-outline btn-sm" style="color:var(--error)" onclick="askReset()">Reset Data</button>`}
          </div>
        </section>
      </div>
    </div>`;
  };

  const renderMain = () => {
    const c = document.getElementById('main-content');
    if (!c) return;
    c.innerHTML = ({ today: renderToday, work: renderWork, focus: renderFocus, learn: renderLearn, notes: renderNotes, review: renderReview }[ui.view] || renderToday)();
  };

  // Global Actions
  window.setView = (v) => { ui.view = v; renderNav(); renderMain(); window.scrollTo({ top: 0 }); };
  window.toggleTimer = toggleTimer;
  window.resetTimer = () => { pauseTimer(); timer.remainingSec = timer.durationSec; updateTimerDisplays(); };
  window.completeSession = completeSession;
  window.setPhase = applyPhase;
  window.setMode = (m) => { timer.workMode = m; renderMain(); renderMiniTimer(); };
  window.setPreset = (p) => { timer.preset = p; applyPhase('work'); };
  window.updateCustomTimer = (which, val) => { const n = Math.max(1, Math.min(180, Number(val) || 25)); if (which === 'work') timer.customWorkMins = n; else timer.customBreakMins = n; applyPhase('work'); };
  window.setLinkedTask = (id) => { timer.linkedTaskId = id; };
  window.toggleChime = () => { state.settings.soundEnabled = !state.settings.soundEnabled; saveState(); renderMain(); };
  window.pickAmbient = (t) => { startAmbient(t); renderMain(); };
  window.setAmbVol = (v) => { state.settings.ambientVolume = Number(v); saveState(); if (ambientNodes) ambientNodes.gain.gain.value = v * 0.35; };

  window.updateIntention = (v) => { state.intentions[todayISO(0)] = v; saveState(); };
  window.togglePriority = (id) => { const p = state.topPriorities.find(x => x.id === id); if (p) { p.done = !p.done; saveState(); renderMain(); } };
  window.editPriority = (id, v) => { const p = state.topPriorities.find(x => x.id === id); if (p) { p.text = v.trim() || p.text; saveState(); } };
  window.saveReflection = (e) => {
    e.preventDefault();
    const t0 = todayISO(0), rec = { id: uid(), date: t0, wins: e.target.wins.value.trim(), learned: e.target.learned.value.trim(), tomorrow: e.target.tomorrow.value.trim() };
    const i = state.reflections.findIndex(r => r.date === t0);
    if (i >= 0) state.reflections[i] = rec; else state.reflections.unshift(rec);
    saveState(); toast('Daily reflection saved');
  };
  window.saveReflectionToNote = () => {
    const t0 = todayISO(0), r = state.reflections.find(x => x.date === t0);
    if (!r) return toast('Save a reflection first', 'warn');
    const n = { id: uid(), title: `Reflection — ${formatShortDate(t0)}`, tag: 'Learning', pinned: false, updatedAt: Date.now(), body: `## Reflection (${t0})\n- **Win:** ${r.wins}\n- **Learned:** ${r.learned}\n- **Next:** ${r.tomorrow}` };
    state.notes.unshift(n); ui.activeNoteId = n.id; ui.view = 'notes'; saveState(); renderNav(); renderMain(); toast('Exported to Notes');
  };

  window.openScheduleModal = (editId = null) => {
    const b = editId ? state.schedule.find(x => x.id === editId) : { start: '13:00', end: '14:00', title: '', category: 'work' };
    openModal(editId ? 'Edit Time Block' : 'Add Time Block', `<form id="sf" class="stack-sm">
      <input class="input" name="title" required value="${esc(b.title)}" placeholder="Block title..." />
      <div class="row"><input class="input" name="start" type="time" required value="${b.start}"/><input class="input" name="end" type="time" required value="${b.end}"/></div>
      <select class="select" name="category">${['work', 'learning', 'meeting', 'break'].map(c => `<option value="${c}" ${b.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <div class="row" style="justify-content:flex-end;margin-top:6px"><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
    </form>`, (root) => {
      root.querySelector('#sf').onsubmit = (e) => {
        e.preventDefault(); const f = e.target;
        if (editId) Object.assign(b, { title: f.title.value.trim(), start: f.start.value, end: f.end.value, category: f.category.value });
        else state.schedule.push({ id: uid(), date: todayISO(0), title: f.title.value.trim(), start: f.start.value, end: f.end.value, category: f.category.value, done: false });
        saveState(); closeModal(); renderMain();
      };
    });
  };
  window.toggleBlock = (id) => { const b = state.schedule.find(x => x.id === id); if (b) { b.done = !b.done; saveState(); renderMain(); } };
  window.deleteBlock = (id) => { state.schedule = state.schedule.filter(x => x.id !== id); saveState(); renderMain(); };
  window.launchBlockFocus = (id) => {
    const b = state.schedule.find(x => x.id === id); if (!b) return;
    const dur = Math.max(5, Math.min(180, parseTimeToMins(b.end) - parseTimeToMins(b.start)));
    timer.preset = 'custom'; timer.customWorkMins = dur; timer.workMode = b.category === 'learning' ? 'learning' : 'work';
    applyPhase('work'); ui.view = 'focus'; renderNav(); renderMain(); toast(`Loaded ${dur}m block`);
  };

  window.setTaskViewMode = (m) => { ui.taskViewMode = m; renderMain(); };
  window.setTaskFilter = (f) => { ui.taskFilter = f; renderMain(); };
  window.setTaskSearch = (v) => { ui.taskSearch = v; renderMain(); };
  window.quickAddTask = (e) => {
    e.preventDefault();
    state.tasks.unshift({ id: uid(), title: e.target.title.value.trim(), notes: '', category: e.target.category.value, priority: e.target.priority.value, status: 'todo', due: todayISO(0), estPoms: 1, donePoms: 0 });
    saveState(); renderNav(); renderMain(); toast('Task added');
  };
  window.openTaskModal = (editId = null) => {
    const t = editId ? state.tasks.find(x => x.id === editId) : { title: '', notes: '', category: 'Work', priority: 'Medium', estPoms: 1 };
    openModal(editId ? 'Edit Task' : 'New Task', `<form id="tf" class="stack-sm">
      <input class="input" name="title" required value="${esc(t.title)}" placeholder="Task title..." />
      <textarea class="textarea" name="notes" rows="2" placeholder="Optional notes...">${esc(t.notes || '')}</textarea>
      <div class="row"><select class="select" name="category">${['Work', 'Learning', 'Admin', 'Personal'].map(c => `<option ${t.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select><select class="select" name="priority">${['High', 'Medium', 'Low'].map(p => `<option ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      <div class="row" style="justify-content:flex-end;margin-top:6px"><button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
    </form>`, (root) => {
      root.querySelector('#tf').onsubmit = (e) => {
        e.preventDefault(); const f = e.target;
        if (editId) Object.assign(t, { title: f.title.value.trim(), notes: f.notes.value.trim(), category: f.category.value, priority: f.priority.value });
        else state.tasks.unshift({ id: uid(), title: f.title.value.trim(), notes: f.notes.value.trim(), category: f.category.value, priority: f.priority.value, status: 'todo', due: todayISO(0), estPoms: 1, donePoms: 0 });
        saveState(); closeModal(); renderNav(); renderMain();
      };
    });
  };
  window.cycleTaskDone = (id) => { const t = state.tasks.find(x => x.id === id); if (t) { t.status = t.status === 'done' ? 'todo' : 'done'; saveState(); renderNav(); renderMain(); } };
  window.moveTaskStatus = (id, s) => { const t = state.tasks.find(x => x.id === id); if (t) { t.status = s; saveState(); renderNav(); renderMain(); } };
  window.deleteTask = (id) => { state.tasks = state.tasks.filter(x => x.id !== id); saveState(); renderNav(); renderMain(); };
  window.focusTask = (id) => { const t = state.tasks.find(x => x.id === id); if (!t) return; timer.linkedTaskId = t.id; timer.workMode = t.category === 'Learning' ? 'learning' : 'work'; if (t.status === 'todo') t.status = 'in_progress'; applyPhase('work'); ui.view = 'focus'; saveState(); renderNav(); renderMain(); };
  window.onDragStart = (e, id) => { ui.draggedTaskId = id; e.dataTransfer.setData('text/plain', id); };
  window.onDragEnd = () => { ui.draggedTaskId = null; document.querySelectorAll('.drop-active').forEach(el => el.classList.remove('drop-active')); };
  window.onColOver = (e) => { e.preventDefault(); e.currentTarget.classList.add('drop-active'); };
  window.onColLeave = (e) => e.currentTarget.classList.remove('drop-active');
  window.onColDrop = (e, s) => { e.preventDefault(); e.currentTarget.classList.remove('drop-active'); const id = ui.draggedTaskId || e.dataTransfer.getData('text/plain'); if (id) window.moveTaskStatus(id, s); };

  window.setLearnTab = (t) => { ui.learnTab = t; renderMain(); };
  window.selectDeck = (id) => { ui.activeDeckId = id; renderMain(); };
  window.openDeckModal = () => openModal('New Deck', `<form id="df" class="stack-sm"><input class="input" name="name" required placeholder="Deck name"/><input class="input" name="desc" placeholder="Description"/><div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary">Create</button></div></form>`, (r) => { r.querySelector('#df').onsubmit = (e) => { e.preventDefault(); const d = { id: uid(), name: e.target.name.value.trim(), description: e.target.desc.value.trim(), cards: [] }; state.decks.push(d); ui.activeDeckId = d.id; saveState(); closeModal(); renderNav(); renderMain(); }; });
  window.openCardModal = (dkId) => openModal('Add Flashcard', `<form id="cf" class="stack-sm"><textarea class="textarea" name="front" required rows="2" placeholder="Question"></textarea><textarea class="textarea" name="back" required rows="3" placeholder="Answer"></textarea><div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary">Add Card</button></div></form>`, (r) => { r.querySelector('#cf').onsubmit = (e) => { e.preventDefault(); const d = state.decks.find(x => x.id === dkId); if (d) d.cards.push({ id: uid(), front: e.target.front.value.trim(), back: e.target.back.value.trim(), reps: 0, interval: 0, ease: 2.5, due: todayISO(0) }); saveState(); closeModal(); renderNav(); renderMain(); }; });
  window.deleteCard = (dkId, cId) => { const d = state.decks.find(x => x.id === dkId); if (d) { d.cards = d.cards.filter(c => c.id !== cId); saveState(); renderNav(); renderMain(); } };
  window.startStudy = (dkId, all = false) => { const d = state.decks.find(x => x.id === dkId); if (!d || !d.cards.length) return toast('Add cards first', 'warn'); const q = d.cards.filter(c => all || (c.due || todayISO(0)) <= todayISO(0)).map(c => c.id); if (!q.length) return toast('All cards caught up!'); ui.studySession = { deckId: dkId, queue: q, flipped: false, reviewed: 0 }; renderMain(); };
  window.startQuickStudy = () => { const d = state.decks.find(x => getDueCardsCount(x.id) > 0); ui.view = 'learn'; ui.learnTab = 'cards'; if (d) { ui.activeDeckId = d.id; window.startStudy(d.id); } renderNav(); renderMain(); };
  window.flipCard = () => { if (ui.studySession) { ui.studySession.flipped = !ui.studySession.flipped; renderMain(); } };
  window.rateCard = (q) => {
    const s = ui.studySession; if (!s) return;
    const d = state.decks.find(x => x.id === s.deckId), cid = s.queue.shift(), c = d?.cards.find(x => x.id === cid);
    if (c) { const res = computeSM2(c, q); Object.assign(c, { reps: res.reps, interval: res.interval, ease: res.ease, due: res.due }); if (q === 1) s.queue.push(cid); else s.reviewed++; }
    s.flipped = false; saveState(); renderNav(); renderMain();
  };
  window.exitStudy = () => { ui.studySession = null; renderNav(); renderMain(); };
  window.openTrackModal = () => openModal('New Learning Track', `<form id="trf" class="stack-sm"><input class="input" name="title" required placeholder="Track title"/><input class="input" name="cat" value="Skill" placeholder="Category"/><div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary">Create</button></div></form>`, (r) => { r.querySelector('#trf').onsubmit = (e) => { e.preventDefault(); state.tracks.unshift({ id: uid(), title: e.target.title.value.trim(), category: e.target.cat.value.trim(), modules: [] }); saveState(); closeModal(); renderMain(); }; });
  window.deleteTrack = (id) => { state.tracks = state.tracks.filter(t => t.id !== id); saveState(); renderMain(); };
  window.toggleModule = (trId, mId) => { const m = state.tracks.find(t => t.id === trId)?.modules.find(x => x.id === mId); if (m) { m.done = !m.done; saveState(); renderMain(); } };
  window.addModule = (e, trId) => { e.preventDefault(); const tr = state.tracks.find(t => t.id === trId); if (tr) { tr.modules.push({ id: uid(), title: e.target.title.value.trim(), hours: Number(e.target.hours.value) || 1, done: false }); saveState(); renderMain(); } };

  window.setNoteSearch = (v) => { ui.noteSearch = v; renderMain(); };
  window.setNoteTag = (t) => { ui.noteTagFilter = t; renderMain(); };
  window.selectNote = (id) => { ui.activeNoteId = id; ui.mobileNoteOpen = true; ui.notePreview = false; renderMain(); };
  window.closeMobileNote = () => { ui.mobileNoteOpen = false; renderMain(); };
  window.toggleNotePreview = () => { ui.notePreview = !ui.notePreview; renderMain(); };
  window.createNote = () => { const n = { id: uid(), title: 'Untitled Note', tag: 'Learning', pinned: false, updatedAt: Date.now(), body: '' }; state.notes.unshift(n); ui.activeNoteId = n.id; ui.mobileNoteOpen = true; saveState(); renderMain(); };
  window.createDailyNote = () => { const t0 = todayISO(0), n = { id: uid(), title: `Daily Log — ${formatShortDate(t0)}`, tag: 'Learning', pinned: false, updatedAt: Date.now(), body: `# Daily Log (${t0})\n\n## Top Focus\n- [ ] \n\n## Learned Today\n- ` }; state.notes.unshift(n); ui.activeNoteId = n.id; ui.mobileNoteOpen = true; saveState(); renderMain(); };
  window.updateNote = (id, f, v) => { const n = state.notes.find(x => x.id === id); if (!n) return; n[f] = v; n.updatedAt = Date.now(); saveState(); if (f === 'body') { const el = document.getElementById('note-word-count'); if (el) el.textContent = `${v.trim() ? v.trim().split(/\s+/).length : 0} words`; } };
  window.pinNote = (id) => { const n = state.notes.find(x => x.id === id); if (n) { n.pinned = !n.pinned; saveState(); renderMain(); } };
  window.deleteNote = (id) => { state.notes = state.notes.filter(x => x.id !== id); ui.activeNoteId = state.notes[0]?.id || null; ui.mobileNoteOpen = false; saveState(); renderMain(); };

  window.toggleHabit = (hId, iso) => { const h = state.habits.find(x => x.id === hId); if (h) { h.checks = h.checks || {}; h.checks[iso] = !h.checks[iso]; saveState(); renderMain(); } };
  window.addHabit = (e) => { e.preventDefault(); state.habits.push({ id: uid(), name: e.target.name.value.trim(), checks: {} }); saveState(); renderMain(); };
  window.deleteHabit = (id) => { state.habits = state.habits.filter(h => h.id !== id); saveState(); renderMain(); };
  window.setSetting = (k, v) => { state.settings[k] = v; if (k === 'pomodoroWork' && timer.preset === 'pomodoro' && timer.phase === 'work' && !timer.running) { timer.durationSec = v * 60; timer.remainingSec = v * 60; } saveState(); updateTimerDisplays(); toast('Saved'); };
  window.exportData = () => { const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `daycraft-backup-${todayISO(0)}.json`; a.click(); URL.revokeObjectURL(u); toast('Exported JSON'); };
  window.askReset = () => { ui.resetConfirmPending = true; renderMain(); };
  window.cancelReset = () => { ui.resetConfirmPending = false; renderMain(); };
  window.confirmReset = () => { state = createSampleState(); ui.resetConfirmPending = false; ui.activeDeckId = state.decks[0]?.id || null; ui.activeNoteId = state.notes[0]?.id || null; saveState(); renderNav(); renderMain(); toast('Reset complete'); };

  document.getElementById('import-file-input').addEventListener('change', (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const p = JSON.parse(String(r.result));
        if (!Array.isArray(p.tasks) || !Array.isArray(p.decks)) return toast('Invalid backup', 'error');
        state = Object.assign(createSampleState(), p); saveState(); renderNav(); renderMain(); toast('Backup imported');
      } catch (err) { toast('Invalid JSON file', 'error'); }
    };
    r.readAsText(f); e.target.value = '';
  });

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (ui.view === 'focus') {
      if (e.code === 'Space') { e.preventDefault(); toggleTimer(); }
      if (e.key.toLowerCase() === 'r') { e.preventDefault(); resetTimer(); }
    } else if (ui.view === 'learn' && ui.studySession) {
      if (e.code === 'Space') { e.preventDefault(); flipCard(); }
      if (ui.studySession.flipped && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); rateCard(Number(e.key)); }
    }
  });

  // Boot
  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) {}
  applyTheme(savedTheme);
  renderNav();
  renderMain();
})();
