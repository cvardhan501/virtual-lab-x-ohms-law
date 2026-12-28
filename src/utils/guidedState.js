/**
 * Pure state helpers & localStorage persistence for Guided Practical Experiment controls.
 * Kept strictly separate from Circuit Builder canvas state.
 */

export const GUIDED_STORAGE_KEY = 'virtual_lab_x_guided_progress_v1';

const VALID_EXP_IDS = ['exp1', 'exp2', 'exp3'];

export function createDefaultExperimentEntry() {
  return {
    status: 'not_started', // 'not_started' | 'in_progress' | 'paused' | 'completed'
    completed: false,
    bestScore: 0,
    currentScore: 0,
    attempts: 0,
    elapsedSeconds: 0,
    completedAt: null,
  };
}

export const DEFAULT_GUIDED_STATE = {
  activeExperimentId: 'exp1',
  experiments: {
    exp1: createDefaultExperimentEntry(),
    exp2: createDefaultExperimentEntry(),
    exp3: createDefaultExperimentEntry(),
  },
  exp3Readings: [],
};

function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function normalizeExperimentEntry(rawEntry) {
  const base = createDefaultExperimentEntry();
  if (!rawEntry || typeof rawEntry !== 'object') return base;

  const completed = Boolean(rawEntry.completed);
  const bestScore = Number.isFinite(Number(rawEntry.bestScore))
    ? Number(rawEntry.bestScore)
    : Number.isFinite(Number(rawEntry.score))
      ? Number(rawEntry.score)
      : 0;
  const currentScore = Number.isFinite(Number(rawEntry.currentScore))
    ? Number(rawEntry.currentScore)
    : bestScore;
  const attempts = Number.isFinite(Number(rawEntry.attempts))
    ? Math.max(0, Number(rawEntry.attempts))
    : 0;
  const elapsedSeconds = Number.isFinite(Number(rawEntry.elapsedSeconds))
    ? Math.max(0, Number(rawEntry.elapsedSeconds))
    : 0;

  let status = rawEntry.status;
  if (!['not_started', 'in_progress', 'paused', 'completed'].includes(status)) {
    status = completed ? 'completed' : attempts > 0 ? 'in_progress' : 'not_started';
  }
  if (completed) {
    status = 'completed';
  }

  return {
    status,
    completed,
    bestScore,
    currentScore,
    attempts,
    elapsedSeconds,
    completedAt: rawEntry.completedAt ?? null,
  };
}

export function loadGuidedState(storage = getBrowserStorage()) {
  if (!storage) return DEFAULT_GUIDED_STATE;
  try {
    const raw = storage.getItem(GUIDED_STORAGE_KEY);
    if (!raw) return DEFAULT_GUIDED_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_GUIDED_STATE;
    return {
      activeExperimentId: VALID_EXP_IDS.includes(parsed.activeExperimentId)
        ? parsed.activeExperimentId
        : 'exp1',
      experiments: {
        exp1: normalizeExperimentEntry(parsed.experiments?.exp1),
        exp2: normalizeExperimentEntry(parsed.experiments?.exp2),
        exp3: normalizeExperimentEntry(parsed.experiments?.exp3),
      },
      exp3Readings: Array.isArray(parsed.exp3Readings)
        ? parsed.exp3Readings.filter(
            (r) =>
              r &&
              Number.isFinite(Number(r.voltage)) &&
              Number.isFinite(Number(r.resistance)) &&
              Number.isFinite(Number(r.current))
          )
        : [],
    };
  } catch {
    return DEFAULT_GUIDED_STATE;
  }
}

export function saveGuidedState(state, storage = getBrowserStorage()) {
  if (!storage || !state) return;
  try {
    storage.setItem(GUIDED_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function selectGuidedExperiment(state, expId) {
  if (!VALID_EXP_IDS.includes(expId)) return state;
  return {
    ...state,
    activeExperimentId: expId,
  };
}

export function startExperimentState(state, expId = state.activeExperimentId) {
  if (!VALID_EXP_IDS.includes(expId)) return state;
  const entry = state.experiments?.[expId] || createDefaultExperimentEntry();
  return {
    ...state,
    activeExperimentId: expId,
    experiments: {
      ...state.experiments,
      [expId]: {
        ...entry,
        status: entry.completed ? 'completed' : 'in_progress',
      },
    },
  };
}

export function pauseExperimentState(state, expId = state.activeExperimentId) {
  if (!VALID_EXP_IDS.includes(expId)) return state;
  const entry = state.experiments?.[expId] || createDefaultExperimentEntry();
  if (entry.status !== 'in_progress') return state;
  return {
    ...state,
    experiments: {
      ...state.experiments,
      [expId]: {
        ...entry,
        status: 'paused',
      },
    },
  };
}

export function resumeExperimentState(state, expId = state.activeExperimentId) {
  if (!VALID_EXP_IDS.includes(expId)) return state;
  const entry = state.experiments?.[expId] || createDefaultExperimentEntry();
  if (entry.completed) return state;
  return {
    ...state,
    experiments: {
      ...state.experiments,
      [expId]: {
        ...entry,
        status: 'in_progress',
      },
    },
  };
}

export function resetExperimentState(state, expId = state.activeExperimentId) {
  if (!VALID_EXP_IDS.includes(expId)) return state;
  return {
    ...state,
    experiments: {
      ...state.experiments,
      [expId]: createDefaultExperimentEntry(),
    },
    exp3Readings: expId === 'exp3' ? [] : state.exp3Readings,
  };
}

export function recordExperimentEvaluation(state, expId, evaluation) {
  if (!VALID_EXP_IDS.includes(expId) || !evaluation) return state;
  const existing = state.experiments?.[expId] || createDefaultExperimentEntry();
  const isNowCompleted = existing.completed || Boolean(evaluation.passed);
  const evalScore = Number.isFinite(Number(evaluation.score)) ? Number(evaluation.score) : 0;

  return {
    ...state,
    experiments: {
      ...state.experiments,
      [expId]: {
        ...existing,
        completed: isNowCompleted,
        status: isNowCompleted ? 'completed' : 'in_progress',
        currentScore: evalScore,
        bestScore: Math.max(existing.bestScore || 0, evalScore),
        attempts: (existing.attempts || 0) + 1,
        completedAt:
          existing.completedAt || (evaluation.passed ? new Date().toLocaleString() : null),
      },
    },
  };
}

export function tickExperimentTimer(state) {
  const expId = state.activeExperimentId;
  const entry = state.experiments?.[expId];
  if (!entry || entry.status !== 'in_progress') return state;
  return {
    ...state,
    experiments: {
      ...state.experiments,
      [expId]: {
        ...entry,
        elapsedSeconds: (entry.elapsedSeconds || 0) + 1,
      },
    },
  };
}

export function formatElapsedTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
