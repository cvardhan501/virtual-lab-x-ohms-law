import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT_STORAGE_KEY,
  createClearedCircuitState,
  createInitialCircuitState,
  loadCircuitState,
  saveCircuitState,
} from '../src/utils/circuitStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('First-time launch with no saved state loads Preset A', () => {
  const storage = createMemoryStorage();
  const state = loadCircuitState(storage);
  assert.equal(state.initialized, true);
  assert.equal(state.cleared, false);
  assert.equal(state.components.length, 5);
  assert.equal(state.wires.length, 6);
  assert.equal(state.activePreset, 'A');
});

test('Scenario A & B: Clear Circuit persists empty state across navigation and reload', () => {
  const storage = createMemoryStorage();

  // Save a non-empty circuit first
  saveCircuitState(createInitialCircuitState(), storage);
  assert.equal(loadCircuitState(storage).components.length, 5);

  // User clicks Clear Circuit
  saveCircuitState(createClearedCircuitState(), storage);

  // Simulate unmount/remount or browser reload
  const reloaded = loadCircuitState(storage);
  assert.equal(reloaded.initialized, true);
  assert.equal(reloaded.cleared, true);
  assert.equal(reloaded.components.length, 0);
  assert.equal(reloaded.wires.length, 0);
  assert.equal(reloaded.isSimulating, false);
  assert.equal(reloaded.activePreset, null);
});

test('Scenario C: Built custom circuit persists across navigation without clearing', () => {
  const storage = createMemoryStorage();
  const custom = {
    initialized: true,
    cleared: false,
    components: [
      { id: 'c-bat', type: 'battery', x: 500, y: 200, rotation: 180, voltage: 9 },
      { id: 'c-res', type: 'resistor', x: 200, y: 200, rotation: 0, resistance: 3 },
    ],
    wires: [
      { id: 'cw-1', from: 'c-bat:pos', to: 'c-res:a' },
      { id: 'cw-2', from: 'c-res:b', to: 'c-bat:neg' },
    ],
    isSimulating: true,
    activePreset: null,
  };
  saveCircuitState(custom, storage);

  const restored = loadCircuitState(storage);
  assert.equal(restored.cleared, false);
  assert.equal(restored.components.length, 2);
  assert.equal(restored.components[0].id, 'c-bat');
  assert.equal(restored.wires.length, 2);
});

test('Scenario D: Clear Circuit then manually add a battery restores only that battery', () => {
  const storage = createMemoryStorage();
  saveCircuitState(createInitialCircuitState(), storage);
  saveCircuitState(createClearedCircuitState(), storage);

  saveCircuitState(
    {
      initialized: true,
      cleared: false,
      components: [{ id: 'new-bat', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 }],
      wires: [],
      isSimulating: true,
      activePreset: null,
    },
    storage
  );

  const restored = loadCircuitState(storage);
  assert.equal(restored.cleared, false);
  assert.equal(restored.components.length, 1);
  assert.equal(restored.components[0].id, 'new-bat');
  assert.equal(restored.wires.length, 0);
});

test('Empty arrays with initialized flag remain cleared even without explicit cleared key', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    CIRCUIT_STORAGE_KEY,
    JSON.stringify({ initialized: true, components: [], wires: [] })
  );
  const restored = loadCircuitState(storage);
  assert.equal(restored.cleared, true);
  assert.equal(restored.components.length, 0);
  assert.equal(restored.wires.length, 0);
});
