import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GUIDED_STATE,
  formatElapsedTime,
  loadGuidedState,
  pauseExperimentState,
  recordExperimentEvaluation,
  resetExperimentState,
  resumeExperimentState,
  saveGuidedState,
  selectGuidedExperiment,
  startExperimentState,
  tickExperimentTimer,
} from '../src/utils/guidedState.js';
import { createBuilderPreset } from '../src/utils/circuitSolver.js';
import { evaluateExperimentCircuit } from '../src/utils/experimentEvaluator.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('Start, Pause, Resume, and Elapsed Timer transitions work accurately without completing', () => {
  let state = structuredClone(DEFAULT_GUIDED_STATE);
  assert.equal(state.experiments.exp1.status, 'not_started');

  // Start Experiment
  state = startExperimentState(state, 'exp1');
  assert.equal(state.experiments.exp1.status, 'in_progress');
  assert.equal(state.experiments.exp1.completed, false);

  // Timer ticks while in_progress
  state = tickExperimentTimer(state);
  state = tickExperimentTimer(state);
  assert.equal(state.experiments.exp1.elapsedSeconds, 2);
  assert.equal(formatElapsedTime(state.experiments.exp1.elapsedSeconds), '00:02');

  // Pause Experiment freezes timer without resetting progress
  state = pauseExperimentState(state, 'exp1');
  assert.equal(state.experiments.exp1.status, 'paused');
  state = tickExperimentTimer(state);
  assert.equal(state.experiments.exp1.elapsedSeconds, 2);

  // Resume Experiment resumes timer and remains incomplete
  state = resumeExperimentState(state, 'exp1');
  assert.equal(state.experiments.exp1.status, 'in_progress');
  state = tickExperimentTimer(state);
  assert.equal(state.experiments.exp1.elapsedSeconds, 3);
  assert.equal(state.experiments.exp1.completed, false);
});

test('Reset Experiment clears only that experiment state without affecting other experiments or circuit', () => {
  let state = structuredClone(DEFAULT_GUIDED_STATE);
  const { components, wires } = createBuilderPreset('A');
  const exp1Pass = evaluateExperimentCircuit('exp1', components, wires);

  state = startExperimentState(state, 'exp1');
  state = tickExperimentTimer(state);
  state = recordExperimentEvaluation(state, 'exp1', exp1Pass);
  assert.equal(state.experiments.exp1.completed, true);
  assert.equal(state.experiments.exp1.bestScore, 100);

  // Move to exp3, capture trial, then reset exp3
  state = selectGuidedExperiment(state, 'exp3');
  state = startExperimentState(state, 'exp3');
  state = {
    ...state,
    exp3Readings: [{ voltage: 12, resistance: 6, current: 2 }],
  };
  state = tickExperimentTimer(state);

  state = resetExperimentState(state, 'exp3');
  assert.equal(state.experiments.exp3.status, 'not_started');
  assert.equal(state.experiments.exp3.attempts, 0);
  assert.equal(state.experiments.exp3.elapsedSeconds, 0);
  assert.equal(state.exp3Readings.length, 0);

  // Exp 1 progress and circuit preset remain completely untouched
  assert.equal(state.experiments.exp1.completed, true);
  assert.equal(state.experiments.exp1.bestScore, 100);
  assert.equal(components.length, 5);
  assert.equal(wires.length, 6);
});

test('Failed evaluation increments attempts without marking completed; Next stays locked until passed', () => {
  let state = structuredClone(DEFAULT_GUIDED_STATE);
  const { components, wires } = createBuilderPreset('A');
  const brokenWires = wires.filter((w) => w.id !== 'w-4');

  const failEval = evaluateExperimentCircuit('exp1', components, brokenWires);
  assert.equal(failEval.passed, false);

  state = recordExperimentEvaluation(state, 'exp1', failEval);
  assert.equal(state.experiments.exp1.completed, false);
  assert.equal(state.experiments.exp1.status, 'in_progress');
  assert.equal(state.experiments.exp1.attempts, 1);
  assert.equal(state.experiments.exp1.bestScore, 0);

  // Fix circuit and pass
  const passEval = evaluateExperimentCircuit('exp1', components, wires);
  state = recordExperimentEvaluation(state, 'exp1', passEval);
  assert.equal(state.experiments.exp1.completed, true);
  assert.equal(state.experiments.exp1.status, 'completed');
  assert.equal(state.experiments.exp1.attempts, 2);
  assert.equal(state.experiments.exp1.bestScore, 100);
});

test('Previous Experiment preserves saved progress and storage persists across reloads', () => {
  const storage = createMemoryStorage();
  let state = structuredClone(DEFAULT_GUIDED_STATE);

  const { components, wires } = createBuilderPreset('A');
  const pass1 = evaluateExperimentCircuit('exp1', components, wires);
  state = recordExperimentEvaluation(state, 'exp1', pass1);
  state = selectGuidedExperiment(state, 'exp2');
  state = startExperimentState(state, 'exp2');
  state = tickExperimentTimer(state);

  // Navigate back to Exp 1 (Previous Experiment)
  state = selectGuidedExperiment(state, 'exp1');
  saveGuidedState(state, storage);

  const reloaded = loadGuidedState(storage);
  assert.equal(reloaded.activeExperimentId, 'exp1');
  assert.equal(reloaded.experiments.exp1.completed, true);
  assert.equal(reloaded.experiments.exp1.bestScore, 100);
  assert.equal(reloaded.experiments.exp2.status, 'in_progress');
  assert.equal(reloaded.experiments.exp2.elapsedSeconds, 1);
});
