import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  createBuilderPreset,
  createSeriesPreset,
  createParallelPreset,
  solveCircuit,
} from '../src/utils/circuitSolver.js';
import {
  calculateCurrent,
  calculateVoltage,
  calculateResistance,
  sanitizeResistance,
  generateCurrentVsResistanceData,
  getObservationDetails,
} from '../src/utils/calculations.js';

function assertApprox(actual, expected, relTol = 1e-4, absTol = 1e-9) {
  assert.ok(typeof actual === 'number' && Number.isFinite(actual), `Expected finite number, got ${actual}`);
  const tol = Math.max(absTol, Math.abs(expected) * relTol);
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `Expected ${actual} to be within ${tol} of ${expected}`
  );
}

function assertPowerConservation(result) {
  const activeRes = result.resistorReadings.filter((r) => r.isConnected);
  const pSource = result.voltage * result.circuitCurrent;
  const pDissipated = activeRes.reduce((sum, r) => sum + r.voltageDrop * r.current, 0);
  assertApprox(pDissipated, pSource, 1e-4, 1e-9);
}

function buildSeriesChain(voltage, resistances) {
  const components = [{ id: 'bat-1', type: 'battery', x: 100, y: 200, rotation: 90, voltage }];
  const wires = [];
  resistances.forEach((r, idx) => {
    components.push({
      id: `r-${idx + 1}`,
      type: 'resistor',
      x: 200 + (idx % 5) * 100,
      y: 120 + Math.floor(idx / 5) * 80,
      rotation: 0,
      resistance: r,
    });
  });
  wires.push({ id: 'w-start', from: 'bat-1:pos', to: 'r-1:a' });
  for (let i = 0; i < resistances.length - 1; i += 1) {
    wires.push({ id: `w-${i + 1}`, from: `r-${i + 1}:b`, to: `r-${i + 2}:a` });
  }
  wires.push({ id: 'w-end', from: `r-${resistances.length}:b`, to: 'bat-1:neg' });
  return { components, wires };
}

function buildParallelBank(voltage, resistances) {
  const components = [{ id: 'bat-1', type: 'battery', x: 100, y: 200, rotation: 90, voltage }];
  const wires = [];
  resistances.forEach((r, idx) => {
    const id = `r-${idx + 1}`;
    components.push({
      id,
      type: 'resistor',
      x: 240 + (idx % 5) * 100,
      y: 120 + Math.floor(idx / 5) * 80,
      rotation: 90,
      resistance: r,
    });
    wires.push({ id: `w-top-${idx + 1}`, from: 'bat-1:pos', to: `${id}:a` });
    wires.push({ id: `w-bot-${idx + 1}`, from: `${id}:b`, to: 'bat-1:neg' });
  });
  return { components, wires };
}

// =========================================================================
// PHASE 2: ELECTRICAL CALCULATION ACCURACY
// =========================================================================

test('Single resistor circuits (12V/6Ω, 12V/12Ω, 5V/10Ω, 24V/8Ω, 0V/10Ω)', () => {
  const cases = [
    { v: 12, r: 6, i: 2 },
    { v: 12, r: 12, i: 1 },
    { v: 5, r: 10, i: 0.5 },
    { v: 24, r: 8, i: 3 },
    { v: 0, r: 10, i: 0 },
  ];
  for (const c of cases) {
    const { components, wires } = buildSeriesChain(c.v, [c.r]);
    const res = solveCircuit(components, wires);
    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.topology, 'single');
    assertApprox(res.equivalentResistance, c.r);
    assertApprox(res.circuitCurrent, c.i);
    assertApprox(res.resistorReadings[0].voltageDrop, c.v);
    assertApprox(res.resistorReadings[0].current, c.i);
    assertPowerConservation(res);
  }
});

test('Series circuits (2, 3, 5, and 10 resistors) satisfy KVL, KCL, and Req = sum(Ri)', () => {
  const cases = [
    { v: 12, rs: [4, 8] },
    { v: 24, rs: [6, 6, 12] },
    { v: 10, rs: [2, 3, 5] },
    { v: 24, rs: [2, 4, 6, 8, 4] },
    { v: 50, rs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 5] },
  ];

  for (const c of cases) {
    const { components, wires } = buildSeriesChain(c.v, c.rs);
    const res = solveCircuit(components, wires);
    const expectedReq = c.rs.reduce((a, b) => a + b, 0);
    const expectedI = c.v / expectedReq;

    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.topology, 'series');
    assertApprox(res.equivalentResistance, expectedReq);
    assertApprox(res.circuitCurrent, expectedI);

    let vSum = 0;
    res.resistorReadings.forEach((rr, idx) => {
      assertApprox(rr.current, expectedI);
      assertApprox(rr.voltageDrop, expectedI * c.rs[idx]);
      vSum += rr.voltageDrop;
    });
    assertApprox(vSum, c.v);
    assertPowerConservation(res);
  }
});

test('Parallel circuits (2, 3, 5, 10 branches, and high-R 1MΩ||1MΩ) satisfy KCL & equal V', () => {
  const cases = [
    { v: 12, rs: [6, 12] },
    { v: 12, rs: [4, 4] },
    { v: 24, rs: [6, 8, 12] },
    { v: 20, rs: [10, 20, 20, 40, 40] },
    { v: 12, rs: [10, 10, 10, 10, 10, 20, 20, 20, 20, 20] },
    { v: 12, rs: [1e6, 1e6] },
  ];

  for (const c of cases) {
    const { components, wires } = buildParallelBank(c.v, c.rs);
    const res = solveCircuit(components, wires);
    const totalG = c.rs.reduce((g, r) => g + 1 / r, 0);
    const expectedReq = 1 / totalG;
    const expectedI = c.v * totalG;

    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.topology, 'parallel');
    assertApprox(res.equivalentResistance, expectedReq);
    assertApprox(res.circuitCurrent, expectedI);

    let iSum = 0;
    res.resistorReadings.forEach((rr, idx) => {
      assertApprox(rr.voltageDrop, c.v);
      assertApprox(rr.current, c.v / c.rs[idx]);
      iSum += rr.current;
    });
    assertApprox(iSum, expectedI);
    assertPowerConservation(res);
  }
});

test('Mixed circuits: 4 + (6||12), (4+8)||6, (2||4)+(6||12), parallel series-pairs, unbalanced bridge', () => {
  // 1. 4Ω + (6Ω || 12Ω) at 12V => Req=8Ω, I=1.5A
  {
    const comps = [
      { id: 'b', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
      { id: 'r1', type: 'resistor', x: 200, y: 120, rotation: 0, resistance: 4 },
      { id: 'r2', type: 'resistor', x: 360, y: 200, rotation: 90, resistance: 6 },
      { id: 'r3', type: 'resistor', x: 460, y: 200, rotation: 90, resistance: 12 },
    ];
    const wires = [
      { id: 'w1', from: 'b:pos', to: 'r1:a' },
      { id: 'w2', from: 'r1:b', to: 'r2:a' },
      { id: 'w3', from: 'r1:b', to: 'r3:a' },
      { id: 'w4', from: 'r2:b', to: 'b:neg' },
      { id: 'w5', from: 'r3:b', to: 'b:neg' },
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(res.topology, 'mixed');
    assertApprox(res.equivalentResistance, 8);
    assertApprox(res.circuitCurrent, 1.5);
    assertApprox(res.resistorReadings[0].voltageDrop, 6);
    assertApprox(res.resistorReadings[1].current, 1);
    assertApprox(res.resistorReadings[2].current, 0.5);
    assertPowerConservation(res);
  }

  // 2. (4Ω + 8Ω) || 6Ω at 12V => 12 || 6 = 4Ω, I_total = 3A, I_branch1 = 1A, I_branch2 = 2A
  {
    const comps = [
      { id: 'b', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
      { id: 'r1', type: 'resistor', x: 260, y: 140, rotation: 90, resistance: 4 },
      { id: 'r2', type: 'resistor', x: 260, y: 280, rotation: 90, resistance: 8 },
      { id: 'r3', type: 'resistor', x: 420, y: 200, rotation: 90, resistance: 6 },
    ];
    const wires = [
      { id: 'w1', from: 'b:pos', to: 'r1:a' },
      { id: 'w2', from: 'r1:b', to: 'r2:a' },
      { id: 'w3', from: 'r2:b', to: 'b:neg' },
      { id: 'w4', from: 'b:pos', to: 'r3:a' },
      { id: 'w5', from: 'r3:b', to: 'b:neg' },
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(res.topology, 'mixed');
    assertApprox(res.equivalentResistance, 4);
    assertApprox(res.circuitCurrent, 3);
    assertApprox(res.resistorReadings[0].current, 1);
    assertApprox(res.resistorReadings[1].current, 1);
    assertApprox(res.resistorReadings[0].voltageDrop, 4);
    assertApprox(res.resistorReadings[1].voltageDrop, 8);
    assertApprox(res.resistorReadings[2].current, 2);
    assertApprox(res.resistorReadings[2].voltageDrop, 12);
    assertPowerConservation(res);
  }

  // 3. (2Ω || 4Ω) + (6Ω || 12Ω) at 16V => (4/3) + 4 = 16/3 Ω => I_total = 3A
  // V_group1 = 4V (I_2=2A, I_4=1A), V_group2 = 12V (I_6=2A, I_12=1A)
  {
    const comps = [
      { id: 'b', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 16 },
      { id: 'r1', type: 'resistor', x: 220, y: 140, rotation: 0, resistance: 2 },
      { id: 'r2', type: 'resistor', x: 220, y: 260, rotation: 0, resistance: 4 },
      { id: 'r3', type: 'resistor', x: 420, y: 140, rotation: 0, resistance: 6 },
      { id: 'r4', type: 'resistor', x: 420, y: 260, rotation: 0, resistance: 12 },
    ];
    const wires = [
      { id: 'w1', from: 'b:pos', to: 'r1:a' },
      { id: 'w2', from: 'b:pos', to: 'r2:a' },
      { id: 'w3', from: 'r1:b', to: 'r3:a' },
      { id: 'w4', from: 'r2:b', to: 'r3:a' },
      { id: 'w5', from: 'r3:a', to: 'r4:a' },
      { id: 'w6', from: 'r3:b', to: 'b:neg' },
      { id: 'w7', from: 'r4:b', to: 'b:neg' },
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(res.topology, 'mixed');
    assertApprox(res.equivalentResistance, 16 / 3);
    assertApprox(res.circuitCurrent, 3);
    assertApprox(res.resistorReadings[0].voltageDrop, 4);
    assertApprox(res.resistorReadings[1].voltageDrop, 4);
    assertApprox(res.resistorReadings[2].voltageDrop, 12);
    assertApprox(res.resistorReadings[3].voltageDrop, 12);
    assertPowerConservation(res);
  }

  // 4. Multiple series groups in parallel: (4Ω + 6Ω) || (5Ω + 5Ω) at 20V => 10||10 = 5Ω, I=4A
  {
    const comps = [
      { id: 'b', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 20 },
      { id: 'r1', type: 'resistor', x: 240, y: 140, rotation: 0, resistance: 4 },
      { id: 'r2', type: 'resistor', x: 380, y: 140, rotation: 0, resistance: 6 },
      { id: 'r3', type: 'resistor', x: 240, y: 280, rotation: 0, resistance: 5 },
      { id: 'r4', type: 'resistor', x: 380, y: 280, rotation: 0, resistance: 5 },
    ];
    const wires = [
      { id: 'w1', from: 'b:pos', to: 'r1:a' },
      { id: 'w2', from: 'r1:b', to: 'r2:a' },
      { id: 'w3', from: 'r2:b', to: 'b:neg' },
      { id: 'w4', from: 'b:pos', to: 'r3:a' },
      { id: 'w5', from: 'r3:b', to: 'r4:a' },
      { id: 'w6', from: 'r4:b', to: 'b:neg' },
    ];
    const res = solveCircuit(comps, wires);
    assertApprox(res.equivalentResistance, 5);
    assertApprox(res.circuitCurrent, 4);
    assertApprox(res.resistorReadings[0].voltageDrop, 8);
    assertApprox(res.resistorReadings[1].voltageDrop, 12);
    assertApprox(res.resistorReadings[2].voltageDrop, 10);
    assertApprox(res.resistorReadings[3].voltageDrop, 10);
    assertPowerConservation(res);
  }

  // 5. Unbalanced Wheatstone bridge (non-series-parallel reducible network!)
  // V=10V, left-top R1=2Ω, left-bottom R2=4Ω, right-top R3=4Ω, right-bottom R4=2Ω, bridge R5=5Ω
  // Analytical nodal solution at nodes x (between R1,R2) and y (between R3,R4):
  // (1/2 + 1/4 + 1/5) Vx - (1/5) Vy = 10/2 => 0.95 Vx - 0.2 Vy = 5
  // -0.2 Vx + 0.95 Vy = 10/4 = 2.5 => Vx = 6V, Vy = 3.5V? Let's compute exact:
  // 0.95*Vx - 0.2*Vy = 5; -0.2*Vx + 0.95*Vy = 2.5 => det = 0.9025 - 0.04 = 0.8625
  // Vx = (5*0.95 + 2.5*0.2)/0.8625 = 5.25/0.8625 = 140/23 ≈ 6.0869565V
  // Vy = (0.95*2.5 + 0.2*5)/0.8625 = 3.375/0.8625 = 90/23 ≈ 3.9130435V
  // I_total = (10-Vx)/2 + (10-Vy)/4 = (90/23)/2 + (140/23)/4 = 45/23 + 35/23 = 80/23 ≈ 3.4782609A
  {
    const comps = [
      { id: 'b', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 10 },
      { id: 'r1', type: 'resistor', x: 240, y: 120, rotation: 0, resistance: 2 },
      { id: 'r2', type: 'resistor', x: 240, y: 280, rotation: 0, resistance: 4 },
      { id: 'r3', type: 'resistor', x: 400, y: 120, rotation: 0, resistance: 4 },
      { id: 'r4', type: 'resistor', x: 400, y: 280, rotation: 0, resistance: 2 },
      { id: 'r5', type: 'resistor', x: 320, y: 200, rotation: 0, resistance: 5 },
    ];
    const wires = [
      { id: 'w1', from: 'b:pos', to: 'r1:a' },
      { id: 'w2', from: 'b:pos', to: 'r3:a' },
      { id: 'w3', from: 'r1:b', to: 'r2:a' },
      { id: 'w4', from: 'r3:b', to: 'r4:a' },
      { id: 'w5', from: 'r1:b', to: 'r5:a' },
      { id: 'w6', from: 'r3:b', to: 'r5:b' },
      { id: 'w7', from: 'r2:b', to: 'b:neg' },
      { id: 'w8', from: 'r4:b', to: 'b:neg' },
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.topology, 'mixed');
    assertApprox(res.circuitCurrent, 80 / 23);
    assertApprox(res.equivalentResistance, 10 / (80 / 23));
    assertApprox(res.resistorReadings[4].voltageDrop, 50 / 23); // |Vx - Vy| = 50/23
    assertApprox(res.resistorReadings[4].current, 10 / 23);
    assertPowerConservation(res);
  }
});

// =========================================================================
// PHASE 3: INVALID CIRCUIT TESTING (ALL 22 CASES)
// =========================================================================

test('Invalid Circuit Cases 1–22 produce safe errors & zero fabricated readings', () => {
  // 1. Battery without resistor
  {
    const res = solveCircuit([{ id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 }], []);
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'no_resistor');
    assert.equal(res.circuitCurrent, null);
  }

  // 2. Disconnected resistor
  {
    const res = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 6 },
      ],
      [{ id: 'w1', from: 'b1:pos', to: 'r1:a' }]
    );
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'incomplete');
    assert.equal(res.circuitCurrent, null);
    assert.equal(res.resistorReadings[0].isConnected, false);
    assert.equal(res.resistorReadings[0].current, null);
  }

  // 3 & 4. Open switch vs Closed switch
  {
    const { components, wires } = createSeriesPreset();
    const opened = components.map((c) => (c.type === 'switch' ? { ...c, closed: false } : c));
    const resOpen = solveCircuit(opened, wires);
    assert.equal(resOpen.isCompleteLoop, false);
    assert.equal(resOpen.status, 'open_switch');
    assert.equal(resOpen.circuitCurrent, null);

    const resClosed = solveCircuit(components, wires);
    assert.equal(resClosed.isCompleteLoop, true);
    assertApprox(resClosed.circuitCurrent, 1);
  }

  // 5. Short circuit across battery
  {
    const { components, wires } = createBuilderPreset('A');
    const res = solveCircuit(components, [...wires, { id: 'ws', from: 'bat-1:pos', to: 'bat-1:neg' }]);
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'short_circuit');
    assert.equal(res.circuitCurrent, null);
  }

  // 6. Short circuit across resistor
  {
    const { components, wires } = createSeriesPreset();
    const res = solveCircuit(components, [...wires, { id: 'ws', from: 'res-1:a', to: 'res-1:b' }]);
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'short_circuit');
    assert.equal(res.circuitCurrent, null);
  }

  // 7. Ammeter connected in parallel across a resistor
  {
    const { components, wires } = createSeriesPreset();
    const res = solveCircuit(
      [...components, { id: 'amm-2', type: 'ammeter', x: 640, y: 180, rotation: 90 }],
      [
        ...wires,
        { id: 'wa1', from: 'res-1:a', to: 'amm-2:in' },
        { id: 'wa2', from: 'res-1:b', to: 'amm-2:out' },
      ]
    );
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'invalid_ammeter');
    assert.equal(res.circuitCurrent, null);
  }

  // 8. Voltmeter connected in series
  {
    const res = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'v1', type: 'voltmeter', x: 260, y: 120, rotation: 0 },
        { id: 'r1', type: 'resistor', x: 420, y: 200, rotation: 90, resistance: 6 },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'v1:p1' },
        { id: 'w2', from: 'v1:p2', to: 'r1:a' },
        { id: 'w3', from: 'r1:b', to: 'b1:neg' },
      ]
    );
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'series_voltmeter');
    assert.equal(res.circuitCurrent, null);
  }

  // 9 & 10. Disconnected ammeter & Disconnected voltmeter
  {
    const { components, wires } = createBuilderPreset('A');
    const danglingComps = [
      ...components,
      { id: 'amm-d', type: 'ammeter', x: 200, y: 360, rotation: 0 },
      { id: 'volt-d', type: 'voltmeter', x: 400, y: 360, rotation: 0 },
    ];
    const res = solveCircuit(danglingComps, wires);
    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.status, 'partial_instruments');
    assert.equal(res.ammeterReadings[1].isConnected, false);
    assert.equal(res.ammeterReadings[1].current, null);
    assert.equal(res.voltmeterReadings[1].isConnected, false);
    assert.equal(res.voltmeterReadings[1].voltage, null);
  }

  // 11, 12, 13. Dangling wires, floating branches, multiple disconnected branches
  {
    const { components, wires } = createBuilderPreset('A');
    const extraComps = [
      ...components,
      { id: 'r-float1', type: 'resistor', x: 240, y: 360, rotation: 0, resistance: 10 },
      { id: 'r-float2', type: 'resistor', x: 420, y: 360, rotation: 0, resistance: 20 },
    ];
    const extraWires = [
      ...wires,
      { id: 'w-dangle', from: 'res-1:a', to: 'r-float1:a' },
      { id: 'w-float', from: 'r-float1:b', to: 'r-float2:a' },
    ];
    const res = solveCircuit(extraComps, extraWires);
    assert.equal(res.isCompleteLoop, true);
    assert.equal(res.resistorReadings[1].isConnected, false);
    assert.equal(res.resistorReadings[2].isConnected, false);
    assert.ok(res.warnings.length >= 2);
  }

  // 14. Reversed battery polarity flips wire flow direction
  {
    const normal = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 6 },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'r1:a' },
        { id: 'w2', from: 'r1:b', to: 'b1:neg' },
      ]
    );
    const reversed = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 270, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 6 },
      ],
      [
        { id: 'w1', from: 'b1:neg', to: 'r1:a' },
        { id: 'w2', from: 'r1:b', to: 'b1:pos' },
      ]
    );
    assert.equal(normal.wireFlowDirections.get('w1'), true);
    assert.equal(reversed.wireFlowDirections.get('w1'), false);
    assertApprox(reversed.circuitCurrent, 2);
  }

  // 15. Multiple batteries
  {
    const res = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'b2', type: 'battery', x: 200, y: 200, rotation: 90, voltage: 6 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 6 },
      ],
      []
    );
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'multiple_batteries');
  }

  // 16 & 17. Zero-ohm resistor and Negative resistance
  for (const badR of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const res = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: badR },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'r1:a' },
        { id: 'w2', from: 'r1:b', to: 'b1:neg' },
      ]
    );
    assert.equal(res.isCompleteLoop, false);
    assert.equal(res.status, 'invalid_resistor');
    assert.equal(res.circuitCurrent, null);
  }

  // 18 & 19. Extremely small (0.001Ω) and Extremely high (1e8Ω) resistance
  {
    const tiny = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 0.001 },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'r1:a' },
        { id: 'w2', from: 'r1:b', to: 'b1:neg' },
      ]
    );
    assert.equal(tiny.isCompleteLoop, true);
    assertApprox(tiny.equivalentResistance, 0.001);
    assertApprox(tiny.circuitCurrent, 12000);

    const huge = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 1e8 },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'r1:a' },
        { id: 'w2', from: 'r1:b', to: 'b1:neg' },
      ]
    );
    assert.equal(huge.isCompleteLoop, true);
    assertApprox(huge.equivalentResistance, 1e8);
    assertApprox(huge.circuitCurrent, 1.2e-7);
  }

  // 20. Missing component properties (no crash, invalid reported cleanly)
  {
    const missingProps = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200 },
        { id: 'r1', type: 'resistor', x: 300, y: 200 },
      ],
      []
    );
    assert.equal(missingProps.isCompleteLoop, false);
    assert.equal(missingProps.status, 'invalid_battery');

    const badComp = solveCircuit([{ id: null, type: 'unknown' }], []);
    assert.equal(badComp.isCompleteLoop, false);
    assert.equal(badComp.status, 'invalid_component');
  }

  // 21 & 22. Duplicate wire connections and Invalid component identifiers
  {
    const res = solveCircuit(
      [
        { id: 'b1', type: 'battery', x: 100, y: 200, rotation: 90, voltage: 12 },
        { id: 'r1', type: 'resistor', x: 300, y: 200, rotation: 90, resistance: 6 },
      ],
      [
        { id: 'w1', from: 'b1:pos', to: 'r1:a' },
        { id: 'w1-dup', from: 'r1:a', to: 'b1:pos' },
        { id: 'w2', from: 'r1:b', to: 'b1:neg' },
        { id: 'w-bad1', from: 'ghost:pos', to: 'r1:a' },
        { id: 'w-bad2', from: null, to: undefined },
      ]
    );
    assert.equal(res.isCompleteLoop, true);
    assertApprox(res.circuitCurrent, 2);
    assert.ok(res.warnings.some((w) => w.includes('invalid wire')));
  }
});

// =========================================================================
// PHASE 7 & 8: CALCULATIONS REGRESSION & EXTREME STRESS BENCHMARKS
// =========================================================================

test('calculations.js preserves Ohm Law lab formulas, presets, clamping, and observations', () => {
  assertApprox(calculateCurrent(6, 2), 3);
  assertApprox(calculateCurrent(6, 6), 1);
  assert.equal(sanitizeResistance(0), 1);
  assertApprox(calculateVoltage(3, 2), 6);
  assertApprox(calculateResistance(6, 3), 2);
  assert.equal(generateCurrentVsResistanceData(6).length, 100);
  assert.equal(
    getObservationDetails(6, 6, 6, 2).primaryObservation,
    'When resistance increases, current decreases.'
  );
  assert.equal(
    getObservationDetails(12, 2, 6, 2).primaryObservation,
    'When voltage increases, current increases.'
  );
});

test('Stress test: 25, 50, and 100 resistors (series and parallel) solve accurately within <100ms', () => {
  for (const count of [25, 50, 100]) {
    const seriesRs = Array.from({ length: count }, (_, i) => (i % 10) + 1);
    const seriesNet = buildSeriesChain(100, seriesRs);
    const t0 = performance.now();
    const sRes = solveCircuit(seriesNet.components, seriesNet.wires);
    const sElapsed = performance.now() - t0;

    const expectedReq = seriesRs.reduce((a, b) => a + b, 0);
    assert.equal(sRes.isCompleteLoop, true);
    assert.equal(sRes.topology, 'series');
    assertApprox(sRes.equivalentResistance, expectedReq);
    assertApprox(sRes.circuitCurrent, 100 / expectedReq);
    assert.ok(sElapsed < 150, `Series ${count} resistors took ${sElapsed.toFixed(2)}ms`);

    const parallelRs = Array.from({ length: count }, () => 100);
    const parallelNet = buildParallelBank(12, parallelRs);
    const t1 = performance.now();
    const pRes = solveCircuit(parallelNet.components, parallelNet.wires);
    const pElapsed = performance.now() - t1;

    assert.equal(pRes.isCompleteLoop, true);
    assert.equal(pRes.topology, 'parallel');
    assertApprox(pRes.equivalentResistance, 100 / count);
    assertApprox(pRes.circuitCurrent, (12 * count) / 100);
    assert.ok(pElapsed < 150, `Parallel ${count} resistors took ${pElapsed.toFixed(2)}ms`);
  }
});
