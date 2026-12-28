import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuilderPreset } from '../src/utils/circuitSolver.js';
import {
  evaluateExperimentCircuit,
  getExperimentChecklist,
} from '../src/utils/experimentEvaluator.js';

function assertApprox(actual, expected, tol = 1e-4) {
  assert.ok(
    typeof actual === 'number' && Math.abs(actual - expected) <= tol,
    `Expected ${actual} to be within ${tol} of ${expected}`
  );
}

function makeExp1Valid() {
  return {
    components: [
      { id: 'bat-1', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 },
      { id: 'amm-1', type: 'ammeter', x: 340, y: 120, rotation: 0 },
      { id: 'res-1', type: 'resistor', x: 540, y: 240, rotation: 90, resistance: 6 },
    ],
    wires: [
      { id: 'w-1', from: 'bat-1:pos', to: 'amm-1:in' },
      { id: 'w-2', from: 'amm-1:out', to: 'res-1:a' },
      { id: 'w-3', from: 'res-1:b', to: 'bat-1:neg' },
    ],
  };
}

test('Experiment 1: Basic Series Circuit passes valid series loop and verifies checklist', () => {
  const { components, wires } = makeExp1Valid();
  const checklist = getExperimentChecklist('exp1', components, wires);
  assert.equal(checklist.completedCount, 4);
  assert.equal(checklist.totalCount, 4);

  const evalRes = evaluateExperimentCircuit('exp1', components, wires);
  assert.equal(evalRes.passed, true);
  assert.equal(evalRes.score, 100);
  assertApprox(evalRes.measurements.voltage, 12);
  assertApprox(evalRes.measurements.resistance, 6);
  assertApprox(evalRes.measurements.current, 2);
});

test('Experiment 2: Voltage Measurement requires parallel voltmeter across resistor', () => {
  // Preset A has Battery + Switch(ON) + Ammeter(series) + Resistor + Voltmeter(parallel)
  const { components, wires } = createBuilderPreset('A');
  const checklist = getExperimentChecklist('exp2', components, wires);
  assert.equal(checklist.completedCount, 4);

  const evalRes = evaluateExperimentCircuit('exp2', components, wires);
  assert.equal(evalRes.passed, true);
  assert.equal(evalRes.score, 100);
  assertApprox(evalRes.measurements.voltmeterReading, 12);
  assertApprox(evalRes.measurements.current, 2);

  // Exp 1 circuit without voltmeter fails Exp 2
  const exp1 = makeExp1Valid();
  const failNoVm = evaluateExperimentCircuit('exp2', exp1.components, exp1.wires);
  assert.equal(failNoVm.passed, false);
  assert.ok(failNoVm.issues.some((i) => i.componentLabel === 'Voltmeter'));
});

test('Experiment 3: Resistance and Current validates constant voltage and two different resistances', () => {
  const { components, wires } = makeExp1Valid();

  // Valid pair: 12V, 6Ω -> 2A and 12V, 12Ω -> 1A
  const passEval = evaluateExperimentCircuit('exp3', components, wires, {
    exp3Readings: [
      { voltage: 12, resistance: 6, current: 2 },
      { voltage: 12, resistance: 12, current: 1 },
    ],
  });
  assert.equal(passEval.passed, true);
  assert.equal(passEval.score, 100);

  // Invalid: voltage changed between Setting 1 and Setting 2
  const failVoltageChanged = evaluateExperimentCircuit('exp3', components, wires, {
    exp3Readings: [
      { voltage: 6, resistance: 6, current: 1 },
      { voltage: 12, resistance: 12, current: 1 },
    ],
  });
  assert.equal(failVoltageChanged.passed, false);
  assert.ok(failVoltageChanged.issues.some((i) => i.componentLabel === 'DC Battery'));

  // Invalid: resistance unchanged between Setting 1 and Setting 2
  const failSameR = evaluateExperimentCircuit('exp3', components, wires, {
    exp3Readings: [
      { voltage: 12, resistance: 6, current: 2 },
      { voltage: 12, resistance: 6, current: 2 },
    ],
  });
  assert.equal(failSameR.passed, false);
  assert.ok(failSameR.issues.some((i) => i.componentLabel === 'R1'));
});

test('All 3 experiments reject invalid configurations with exact diagnostics and no fabricated readings', () => {
  for (const expId of ['exp1', 'exp2', 'exp3']) {
    // 1. Missing resistor
    {
      const comps = [
        { id: 'bat-1', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 },
        { id: 'amm-1', type: 'ammeter', x: 340, y: 120, rotation: 0 },
        ...(expId === 'exp2' ? [{ id: 'volt-1', type: 'voltmeter', x: 540, y: 240, rotation: 90 }] : []),
      ];
      const res = evaluateExperimentCircuit(expId, comps, []);
      assert.equal(res.passed, false);
      assert.equal(res.measurements, null);
      assert.ok(res.issues.some((i) => i.componentLabel === 'Resistor'));
    }

    // 2. Missing ammeter
    {
      const comps = [
        { id: 'bat-1', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 },
        { id: 'res-1', type: 'resistor', x: 540, y: 240, rotation: 90, resistance: 6 },
        ...(expId === 'exp2' ? [{ id: 'volt-1', type: 'voltmeter', x: 660, y: 240, rotation: 90 }] : []),
      ];
      const wires = [
        { id: 'w1', from: 'bat-1:pos', to: 'res-1:a' },
        { id: 'w2', from: 'res-1:b', to: 'bat-1:neg' },
      ];
      const res = evaluateExperimentCircuit(expId, comps, wires);
      assert.equal(res.passed, false);
      assert.ok(res.issues.some((i) => i.componentLabel === 'Ammeter'));
    }

    // 3. Incorrect ammeter placement (parallel across resistor)
    {
      const { components, wires } = createBuilderPreset('A');
      const badWires = [
        { id: 'w1', from: 'bat-1:pos', to: 'sw-1:s1' },
        { id: 'w2', from: 'sw-1:s2', to: 'res-1:a' },
        { id: 'w3', from: 'res-1:b', to: 'bat-1:neg' },
        { id: 'w4', from: 'res-1:a', to: 'amm-1:in' },
        { id: 'w5', from: 'res-1:b', to: 'amm-1:out' },
        { id: 'w6', from: 'res-1:a', to: 'volt-1:p1' },
        { id: 'w7', from: 'res-1:b', to: 'volt-1:p2' },
      ];
      const res = evaluateExperimentCircuit(expId, components, badWires);
      assert.equal(res.passed, false);
      assert.equal(res.measurements, null);
      assert.ok(res.issues.some((i) => i.componentLabel === 'A1' || i.problem.includes('Ammeter')));
    }

    // 4. Disconnected wire (pinpoints disconnected terminal)
    {
      const { components, wires } = createBuilderPreset('A');
      const partialWires = wires.filter((w) => w.id !== 'w-4'); // disconnect res-1:b -> bat-1:neg
      const res = evaluateExperimentCircuit(expId, components, partialWires);
      assert.equal(res.passed, false);
      assert.equal(res.measurements, null);
      assert.ok(res.issues.some((i) => i.problem.includes('Disconnected terminal')));
    }

    // 5. Open switch
    {
      const { components, wires } = createBuilderPreset('A');
      const openComps = components.map((c) => (c.type === 'switch' ? { ...c, closed: false } : c));
      const res = evaluateExperimentCircuit(expId, openComps, wires);
      assert.equal(res.passed, false);
      assert.equal(res.measurements, null);
      assert.ok(res.issues.some((i) => i.problem.includes('OPEN')));
    }

    // 6. Short circuit
    {
      const { components, wires } = createBuilderPreset('A');
      const shorted = evaluateExperimentCircuit(expId, components, [
        ...wires,
        { id: 'ws', from: 'res-1:a', to: 'res-1:b' },
      ]);
      assert.equal(shorted.passed, false);
      assert.equal(shorted.measurements, null);
      assert.ok(shorted.issues.some((i) => i.problem.includes('Short')));
    }
  }
});

test('Evaluator accepts arbitrary component IDs, canvas positions, and terminal connection sequences', () => {
  // Battery on RIGHT, Resistor on TOP, Ammeter on BOTTOM, custom IDs, reversed terminal sequence
  const customComps = [
    { id: 'src-xyz', type: 'battery', x: 640, y: 260, rotation: 270, voltage: 18 },
    { id: 'load-top', type: 'resistor', x: 360, y: 80, rotation: 180, resistance: 9 },
    { id: 'meter-bot', type: 'ammeter', x: 360, y: 400, rotation: 180 },
  ];
  const customWires = [
    { id: 'route-a', from: 'src-xyz:pos', to: 'load-top:b' },
    { id: 'route-b', from: 'load-top:a', to: 'meter-bot:out' },
    { id: 'route-c', from: 'meter-bot:in', to: 'src-xyz:neg' },
  ];

  const exp1Res = evaluateExperimentCircuit('exp1', customComps, customWires);
  assert.equal(exp1Res.passed, true);
  assert.equal(exp1Res.score, 100);
  assertApprox(exp1Res.measurements.current, 2);

  // Add Voltmeter on LEFT connected across Resistor terminals in reversed polarity
  const withVmComps = [
    ...customComps,
    { id: 'vm-left', type: 'voltmeter', x: 140, y: 240, rotation: 90 },
  ];
  const withVmWires = [
    ...customWires,
    { id: 'vm-w1', from: 'vm-left:p1', to: 'load-top:a' },
    { id: 'vm-w2', from: 'vm-left:p2', to: 'load-top:b' },
  ];

  const exp2Res = evaluateExperimentCircuit('exp2', withVmComps, withVmWires);
  assert.equal(exp2Res.passed, true);
  assertApprox(exp2Res.measurements.voltmeterReading, 18);
  assertApprox(exp2Res.measurements.current, 2);
});

test('Experiment 2 detects voltmeter connected across battery+ammeter instead of resistor terminals', () => {
  const comps = [
    { id: 'b1', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 },
    { id: 'a1', type: 'ammeter', x: 340, y: 120, rotation: 0 },
    { id: 'r1', type: 'resistor', x: 540, y: 240, rotation: 90, resistance: 6 },
    { id: 'v1', type: 'voltmeter', x: 260, y: 340, rotation: 0 },
  ];
  const wires = [
    { id: 'w1', from: 'b1:pos', to: 'a1:in' },
    { id: 'w2', from: 'a1:out', to: 'r1:a' },
    { id: 'w3', from: 'r1:b', to: 'b1:neg' },
    // Connected across battery terminals (spanning ammeter too), not directly across resistor R1
    { id: 'w4', from: 'v1:p1', to: 'b1:pos' },
    { id: 'w5', from: 'v1:p2', to: 'b1:neg' },
  ];
  const res = evaluateExperimentCircuit('exp2', comps, wires);
  assert.equal(res.passed, false);
  assert.ok(res.issues.some((i) => i.componentLabel === 'V1'));
});

test('Dynamic checklist reflects current circuit state including reverting when a wire is removed', () => {
  const { components, wires } = makeExp1Valid();
  const validList = getExperimentChecklist('exp1', components, wires);
  assert.equal(validList.progressPercent, 100);
  assert.ok(validList.steps.every((s) => s.status === 'completed'));

  // Disconnect return wire -> checklist must immediately revert!
  const brokenList = getExperimentChecklist(
    'exp1',
    components,
    wires.filter((w) => w.id !== 'w-3')
  );
  assert.ok(brokenList.progressPercent < 100);
  assert.equal(brokenList.steps[2].status, 'pending');
  assert.equal(brokenList.steps[3].status, 'pending');

  // Connect ammeter in parallel -> step 3 & 4 show 'incorrect'
  const parallelAmmList = getExperimentChecklist('exp1', components, [
    { id: 'w1', from: 'bat-1:pos', to: 'res-1:a' },
    { id: 'w2', from: 'res-1:b', to: 'bat-1:neg' },
    { id: 'w3', from: 'res-1:a', to: 'amm-1:in' },
    { id: 'w4', from: 'res-1:b', to: 'amm-1:out' },
  ]);
  assert.equal(parallelAmmList.steps[2].status, 'incorrect');
  assert.equal(parallelAmmList.steps[3].status, 'incorrect');
});

test('Experiment 2 specifically catches incorrect voltmeter placement (series & same-node)', () => {
  // Voltmeter placed in series
  const seriesVoltComps = [
    { id: 'bat-1', type: 'battery', x: 140, y: 240, rotation: 90, voltage: 12 },
    { id: 'amm-1', type: 'ammeter', x: 260, y: 120, rotation: 0 },
    { id: 'volt-1', type: 'voltmeter', x: 420, y: 120, rotation: 0 },
    { id: 'res-1', type: 'resistor', x: 540, y: 240, rotation: 90, resistance: 6 },
  ];
  const seriesVoltWires = [
    { id: 'w1', from: 'bat-1:pos', to: 'amm-1:in' },
    { id: 'w2', from: 'amm-1:out', to: 'volt-1:p1' },
    { id: 'w3', from: 'volt-1:p2', to: 'res-1:a' },
    { id: 'w4', from: 'res-1:b', to: 'bat-1:neg' },
  ];
  const resSeriesVm = evaluateExperimentCircuit('exp2', seriesVoltComps, seriesVoltWires);
  assert.equal(resSeriesVm.passed, false);
  assert.equal(resSeriesVm.measurements, null);
  assert.ok(resSeriesVm.issues.some((i) => i.problem.includes('Voltmeter is connected in series')));

  // Voltmeter both leads on same side of resistor (0.00 V)
  const { components, wires } = createBuilderPreset('A');
  const sameNodeWires = wires.map((w) =>
    w.id === 'w-6' ? { ...w, from: 'res-1:a' } : w
  );
  const resSameNode = evaluateExperimentCircuit('exp2', components, sameNodeWires);
  assert.equal(resSameNode.passed, false);
  assert.ok(resSameNode.issues.some((i) => i.componentLabel === 'V1'));
});
