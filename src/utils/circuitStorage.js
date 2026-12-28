/**
 * Persistent Circuit Builder state helper.
 * Explicitly distinguishes an uninitialized first-time launch (null in storage)
 * from an intentionally cleared empty canvas (cleared: true, components: [], wires: []).
 */

import { createBuilderPreset } from './circuitSolver.js';

export const CIRCUIT_STORAGE_KEY = 'virtual_lab_x_circuit_builder_v1';

function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function createInitialCircuitState() {
  const preset = createBuilderPreset('A');
  return {
    initialized: true,
    cleared: false,
    components: preset.components,
    wires: preset.wires,
    isSimulating: true,
    activePreset: 'A',
  };
}

export function createClearedCircuitState() {
  return {
    initialized: true,
    cleared: true,
    components: [],
    wires: [],
    isSimulating: false,
    activePreset: null,
  };
}

/**
 * Load saved Circuit Builder state from storage.
 * Returns Preset A ONLY on first-time initialization (no saved record).
 * Returns an empty canvas whenever the user intentionally cleared the circuit.
 */
export function loadCircuitState(storage = getBrowserStorage()) {
  if (!storage) {
    return createInitialCircuitState();
  }

  try {
    const raw = storage.getItem(CIRCUIT_STORAGE_KEY);
    if (raw === null || raw === undefined) {
      return createInitialCircuitState();
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return createInitialCircuitState();
    }

    const components = Array.isArray(parsed.components) ? parsed.components : [];
    const wires = Array.isArray(parsed.wires) ? parsed.wires : [];

    // Explicit cleared flag OR initialized empty arrays must stay empty
    if (parsed.cleared === true || (parsed.initialized === true && components.length === 0 && wires.length === 0)) {
      return createClearedCircuitState();
    }

    return {
      initialized: true,
      cleared: false,
      components,
      wires,
      isSimulating: typeof parsed.isSimulating === 'boolean' ? parsed.isSimulating : true,
      activePreset: parsed.activePreset ?? null,
    };
  } catch {
    return createInitialCircuitState();
  }
}

/**
 * Persist Circuit Builder state to storage.
 */
export function saveCircuitState(state, storage = getBrowserStorage()) {
  if (!storage || !state) return;
  try {
    const components = Array.isArray(state.components) ? state.components : [];
    const wires = Array.isArray(state.wires) ? state.wires : [];
    const isEmpty = components.length === 0 && wires.length === 0;

    const payload = {
      initialized: true,
      cleared: Boolean(state.cleared) || isEmpty,
      components,
      wires,
      isSimulating: isEmpty ? false : Boolean(state.isSimulating),
      activePreset: isEmpty ? null : (state.activePreset ?? null),
    };
    storage.setItem(CIRCUIT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors gracefully
  }
}
