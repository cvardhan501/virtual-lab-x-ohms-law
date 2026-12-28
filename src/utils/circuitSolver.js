/**
 * Graph-theoretic & Modified Nodal Analysis (MNA) DC circuit solver for Virtual Lab X.
 * Supports single, series, parallel, and mixed multi-resistor DC circuits,
 * multiple ammeters & voltmeters, topology detection, and strict validation.
 */

export const GRID_SIZE = 20;
export const CANVAS_WIDTH = 760;
export const CANVAS_HEIGHT = 480;

export const COMPONENT_DEFS = {
  battery: {
    type: 'battery',
    label: 'DC Battery',
    shortLabel: 'Battery',
    description: 'Provides DC potential difference (Voltage)',
    terminals: [
      { key: 'pos', label: '+', localX: -60, localY: 0 },
      { key: 'neg', label: '−', localX: 60, localY: 0 },
    ],
    defaultProps: { voltage: 12 },
  },
  resistor: {
    type: 'resistor',
    label: 'Resistor',
    shortLabel: 'Resistor',
    description: 'Opposes electric current (Resistance in Ω)',
    terminals: [
      { key: 'a', label: 'A', localX: -60, localY: 0 },
      { key: 'b', label: 'B', localX: 60, localY: 0 },
    ],
    defaultProps: { resistance: 6 },
  },
  ammeter: {
    type: 'ammeter',
    label: 'Ammeter',
    shortLabel: 'Ammeter',
    description: 'Measures current in Amperes (connect in series)',
    terminals: [
      { key: 'in', label: '+', localX: -60, localY: 0 },
      { key: 'out', label: '−', localX: 60, localY: 0 },
    ],
    defaultProps: {},
  },
  voltmeter: {
    type: 'voltmeter',
    label: 'Voltmeter',
    shortLabel: 'Voltmeter',
    description: 'Measures voltage in Volts (connect in parallel)',
    terminals: [
      { key: 'p1', label: '+', localX: -60, localY: 0 },
      { key: 'p2', label: '−', localX: 60, localY: 0 },
    ],
    defaultProps: {},
  },
  switch: {
    type: 'switch',
    label: 'Switch',
    shortLabel: 'Switch',
    description: 'Opens or closes the electrical circuit',
    terminals: [
      { key: 's1', label: '1', localX: -60, localY: 0 },
      { key: 's2', label: '2', localX: 60, localY: 0 },
    ],
    defaultProps: { closed: true },
  },
};

export function snapToGrid(value) {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

export function clampToCanvas(x, y) {
  return {
    x: Math.max(80, Math.min(CANVAS_WIDTH - 80, snapToGrid(x))),
    y: Math.max(60, Math.min(CANVAS_HEIGHT - 60, snapToGrid(y))),
  };
}

/**
 * Compute absolute SVG coordinates for each terminal of a placed component.
 */
export function getComponentTerminals(component) {
  if (!component || typeof component !== 'object') return [];
  const def = COMPONENT_DEFS[component.type];
  if (!def) return [];
  const cx = Number.isFinite(component.x) ? component.x : 0;
  const cy = Number.isFinite(component.y) ? component.y : 0;
  const rad = ((Number(component.rotation) || 0) * Math.PI) / 180;
  const cos = Math.round(Math.cos(rad));
  const sin = Math.round(Math.sin(rad));

  return def.terminals.map((t) => {
    const rx = t.localX * cos - t.localY * sin;
    const ry = t.localX * sin + t.localY * cos;
    return {
      id: `${component.id}:${t.key}`,
      componentId: component.id,
      key: t.key,
      label: t.label,
      x: cx + rx,
      y: cy + ry,
    };
  });
}

export function parseTerminalId(terminalId) {
  const [componentId, key] = String(terminalId).split(':');
  return { componentId, key };
}

/**
 * Build Single-Resistor Preset A (12 V, 6 Ω -> 2.00 A) or Preset B (12 V, 12 Ω -> 1.00 A).
 */
export function createBuilderPreset(presetKey = 'A') {
  const resistance = presetKey === 'B' ? 12 : 6;
  const voltage = 12;

  const components = [
    { id: 'bat-1', type: 'battery', x: 140, y: 240, rotation: 90, voltage },
    { id: 'sw-1', type: 'switch', x: 260, y: 120, rotation: 0, closed: true },
    { id: 'amm-1', type: 'ammeter', x: 440, y: 120, rotation: 0 },
    { id: 'res-1', type: 'resistor', x: 540, y: 240, rotation: 90, resistance },
    { id: 'volt-1', type: 'voltmeter', x: 660, y: 240, rotation: 90 },
  ];

  const wires = [
    { id: 'w-1', from: 'bat-1:pos', to: 'sw-1:s1' },
    { id: 'w-2', from: 'sw-1:s2', to: 'amm-1:in' },
    { id: 'w-3', from: 'amm-1:out', to: 'res-1:a' },
    { id: 'w-4', from: 'res-1:b', to: 'bat-1:neg' },
    { id: 'w-5', from: 'res-1:a', to: 'volt-1:p1' },
    { id: 'w-6', from: 'res-1:b', to: 'volt-1:p2' },
  ];

  return { components, wires };
}

/**
 * Build a 2-resistor Series Circuit Preset:
 * 12 V battery, Switch, Ammeter A1, R1 (4 Ω), R2 (8 Ω), V1 across R1, V2 across R2.
 * Req = 12 Ω, I = 1.00 A, V1 = 4.00 V, V2 = 8.00 V.
 */
export function createSeriesPreset() {
  const components = [
    { id: 'bat-1', type: 'battery', x: 120, y: 240, rotation: 90, voltage: 12 },
    { id: 'sw-1', type: 'switch', x: 220, y: 100, rotation: 0, closed: true },
    { id: 'amm-1', type: 'ammeter', x: 400, y: 100, rotation: 0 },
    { id: 'res-1', type: 'resistor', x: 540, y: 180, rotation: 90, resistance: 4 },
    { id: 'res-2', type: 'resistor', x: 540, y: 340, rotation: 90, resistance: 8 },
    { id: 'volt-1', type: 'voltmeter', x: 680, y: 180, rotation: 90 },
    { id: 'volt-2', type: 'voltmeter', x: 680, y: 340, rotation: 90 },
  ];

  const wires = [
    { id: 'w-1', from: 'bat-1:pos', to: 'sw-1:s1' },
    { id: 'w-2', from: 'sw-1:s2', to: 'amm-1:in' },
    { id: 'w-3', from: 'amm-1:out', to: 'res-1:a' },
    { id: 'w-4', from: 'res-1:b', to: 'res-2:a' },
    { id: 'w-5', from: 'res-2:b', to: 'bat-1:neg' },
    { id: 'w-6', from: 'res-1:a', to: 'volt-1:p1' },
    { id: 'w-7', from: 'res-1:b', to: 'volt-1:p2' },
    { id: 'w-8', from: 'res-2:a', to: 'volt-2:p1' },
    { id: 'w-9', from: 'res-2:b', to: 'volt-2:p2' },
  ];

  return { components, wires };
}

/**
 * Build a 2-branch Parallel Circuit Preset:
 * 12 V battery, Switch, Main Ammeter A1, Branch 1 (A2 + R1=6Ω), Branch 2 (A3 + R2=12Ω), Voltmeter V1.
 * Req = 4 Ω, I_total = 3.00 A, I1 = 2.00 A, I2 = 1.00 A, V = 12.00 V.
 */
export function createParallelPreset() {
  const components = [
    { id: 'bat-1', type: 'battery', x: 100, y: 240, rotation: 90, voltage: 12 },
    { id: 'sw-1', type: 'switch', x: 180, y: 100, rotation: 0, closed: true },
    { id: 'amm-1', type: 'ammeter', x: 320, y: 100, rotation: 0 },
    { id: 'amm-2', type: 'ammeter', x: 460, y: 160, rotation: 90 },
    { id: 'res-1', type: 'resistor', x: 460, y: 300, rotation: 90, resistance: 6 },
    { id: 'amm-3', type: 'ammeter', x: 580, y: 160, rotation: 90 },
    { id: 'res-2', type: 'resistor', x: 580, y: 300, rotation: 90, resistance: 12 },
    { id: 'volt-1', type: 'voltmeter', x: 680, y: 300, rotation: 90 },
  ];

  const wires = [
    { id: 'w-1', from: 'bat-1:pos', to: 'sw-1:s1' },
    { id: 'w-2', from: 'sw-1:s2', to: 'amm-1:in' },
    { id: 'w-3', from: 'amm-1:out', to: 'amm-2:in' },
    { id: 'w-4', from: 'amm-2:out', to: 'res-1:a' },
    { id: 'w-5', from: 'amm-1:out', to: 'amm-3:in' },
    { id: 'w-6', from: 'amm-3:out', to: 'res-2:a' },
    { id: 'w-7', from: 'res-1:b', to: 'bat-1:neg' },
    { id: 'w-8', from: 'res-2:b', to: 'bat-1:neg' },
    { id: 'w-9', from: 'res-2:a', to: 'volt-1:p1' },
    { id: 'w-10', from: 'res-2:b', to: 'volt-1:p2' },
  ];

  return { components, wires };
}

class UnionFind {
  constructor() {
    this.parent = new Map();
  }
  find(x) {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root);
    }
    let cur = x;
    while (cur !== root) {
      const next = this.parent.get(cur);
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }
}

function buildAdjacency(edges) {
  const adj = new Map();
  for (const edge of edges) {
    if (!adj.has(edge.u)) adj.set(edge.u, []);
    if (!adj.has(edge.v)) adj.set(edge.v, []);
    adj.get(edge.u).push({ to: edge.v, edge });
    adj.get(edge.v).push({ to: edge.u, edge });
  }
  return adj;
}

function findSimplePath(start, target, edges) {
  if (start === target) return [];
  const adj = buildAdjacency(edges);
  const visited = new Set([start]);
  const parent = new Map();
  const queue = [start];

  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === target) {
      const path = [];
      let node = target;
      while (node !== start) {
        const info = parent.get(node);
        path.unshift(info.edge);
        node = info.prev;
      }
      return path;
    }
    const neighbors = adj.get(cur) || [];
    for (const { to, edge } of neighbors) {
      if (!visited.has(to)) {
        visited.add(to);
        parent.set(to, { prev: cur, edge });
        queue.push(to);
      }
    }
  }
  return null;
}

/**
 * Solve linear system A * x = b via Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  const mat = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    let maxVal = Math.abs(mat[col][col]);
    for (let r = col + 1; r < n; r += 1) {
      const val = Math.abs(mat[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-18) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = mat[col];
      mat[col] = mat[pivotRow];
      mat[pivotRow] = tmp;
    }
    const pivot = mat[col][col];
    for (let r = col + 1; r < n; r += 1) {
      const factor = mat[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c += 1) {
        mat[r][c] -= factor * mat[col][c];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = mat[i][n];
    for (let j = i + 1; j < n; j += 1) {
      sum -= mat[i][j] * x[j];
    }
    x[i] = sum / mat[i][i];
  }
  return x;
}

/**
 * Prune dead-end degree-1 vertices (except source and sink) so only edges
 * participating in closed current-carrying paths between source and sink remain.
 */
function findActiveEdgesBetween(source, sink, edges) {
  const adj = buildAdjacency(edges);
  const reachableFromSource = new Set([source]);
  const queue = [source];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const { to } of adj.get(cur) || []) {
      if (!reachableFromSource.has(to)) {
        reachableFromSource.add(to);
        queue.push(to);
      }
    }
  }
  if (!reachableFromSource.has(sink)) {
    return new Set();
  }

  const remaining = new Set(
    edges.filter((e) => reachableFromSource.has(e.u) && reachableFromSource.has(e.v)).map((e) => e.id)
  );
  let changed = true;
  while (changed) {
    changed = false;
    const deg = new Map();
    for (const e of edges) {
      if (!remaining.has(e.id)) continue;
      if (e.u === e.v) {
        remaining.delete(e.id);
        changed = true;
        continue;
      }
      deg.set(e.u, (deg.get(e.u) || 0) + 1);
      deg.set(e.v, (deg.get(e.v) || 0) + 1);
    }
    for (const e of edges) {
      if (!remaining.has(e.id)) continue;
      const du = deg.get(e.u) || 0;
      const dv = deg.get(e.v) || 0;
      if ((e.u !== source && e.u !== sink && du <= 1) || (e.v !== source && e.v !== sink && dv <= 1)) {
        remaining.delete(e.id);
        changed = true;
      }
    }
  }
  return remaining;
}

/**
 * Solve MNA conductances with a given excitation voltage across mnaPos and mnaNeg.
 */
function solveMnaNodePotentials({
  activeResistors,
  activeAmmeters,
  mnaUF,
  mnaPos,
  mnaNeg,
  excitationVoltage,
  ammeterShuntOhms,
}) {
  const mnaNodesSet = new Set([mnaPos, mnaNeg]);
  for (const r of activeResistors) {
    mnaNodesSet.add(mnaUF.find(`${r.id}:a`));
    mnaNodesSet.add(mnaUF.find(`${r.id}:b`));
  }
  for (const a of activeAmmeters) {
    mnaNodesSet.add(mnaUF.find(`${a.id}:in`));
    mnaNodesSet.add(mnaUF.find(`${a.id}:out`));
  }

  const unknownNodes = [...mnaNodesSet].filter((n) => n !== mnaPos && n !== mnaNeg);
  const nodeIndex = new Map(unknownNodes.map((n, i) => [n, i]));
  const dim = unknownNodes.length;

  const nodePotential = new Map();
  nodePotential.set(mnaNeg, 0);
  nodePotential.set(mnaPos, excitationVoltage);

  if (dim > 0) {
    const G = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const rhs = new Array(dim).fill(0);

    const stampConductance = (n1, n2, g) => {
      if (n1 === n2) return;
      const i1 = nodeIndex.get(n1);
      const i2 = nodeIndex.get(n2);

      if (i1 !== undefined) {
        G[i1][i1] += g;
        if (i2 !== undefined) {
          G[i1][i2] -= g;
        } else {
          rhs[i1] += g * (nodePotential.get(n2) || 0);
        }
      }
      if (i2 !== undefined) {
        G[i2][i2] += g;
        if (i1 !== undefined) {
          G[i2][i1] -= g;
        } else {
          rhs[i2] += g * (nodePotential.get(n1) || 0);
        }
      }
    };

    for (const r of activeResistors) {
      stampConductance(mnaUF.find(`${r.id}:a`), mnaUF.find(`${r.id}:b`), 1 / r.resistance);
    }

    for (const a of activeAmmeters) {
      stampConductance(mnaUF.find(`${a.id}:in`), mnaUF.find(`${a.id}:out`), 1 / ammeterShuntOhms);
    }

    const solved = solveLinearSystem(G, rhs);
    if (!solved) {
      return null;
    }
    unknownNodes.forEach((n, idx) => {
      nodePotential.set(n, solved[idx]);
    });
  }

  let totalCurrent = 0;
  for (const r of activeResistors) {
    const nA = mnaUF.find(`${r.id}:a`);
    const nB = mnaUF.find(`${r.id}:b`);
    if (nA === mnaPos && nB !== mnaPos) {
      totalCurrent += (excitationVoltage - (nodePotential.get(nB) ?? 0)) / r.resistance;
    } else if (nB === mnaPos && nA !== mnaPos) {
      totalCurrent += (excitationVoltage - (nodePotential.get(nA) ?? 0)) / r.resistance;
    }
  }
  for (const a of activeAmmeters) {
    const nIn = mnaUF.find(`${a.id}:in`);
    const nOut = mnaUF.find(`${a.id}:out`);
    if (nIn === mnaPos && nOut !== mnaPos) {
      totalCurrent += (excitationVoltage - (nodePotential.get(nOut) ?? 0)) / ammeterShuntOhms;
    } else if (nOut === mnaPos && nIn !== mnaPos) {
      totalCurrent += (excitationVoltage - (nodePotential.get(nIn) ?? 0)) / ammeterShuntOhms;
    }
  }

  return { nodePotential, totalCurrent };
}

/**
 * Solve arbitrary DC circuits with 1 DC Battery, multiple Resistors, Switches, Ammeters, and Voltmeters.
 */
export function solveCircuit(rawComponents, rawWires) {
  const safeInputComponents = Array.isArray(rawComponents) ? rawComponents : [];
  const safeInputWires = Array.isArray(rawWires) ? rawWires : [];

  // Filter & validate components safely without crashing on malformed entries
  const invalidComponents = [];
  const components = [];
  for (const comp of safeInputComponents) {
    if (!comp || typeof comp !== 'object' || !comp.id || !COMPONENT_DEFS[comp.type]) {
      invalidComponents.push(comp);
      continue;
    }
    components.push(comp);
  }

  const batteries = components.filter((c) => c.type === 'battery');
  const resistors = components.filter((c) => c.type === 'resistor');
  const ammeters = components.filter((c) => c.type === 'ammeter');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');
  const switches = components.filter((c) => c.type === 'switch');

  const componentLabels = new Map();
  resistors.forEach((r, idx) => componentLabels.set(r.id, `R${idx + 1}`));
  ammeters.forEach((a, idx) => componentLabels.set(a.id, `A${idx + 1}`));
  voltmeters.forEach((v, idx) => componentLabels.set(v.id, `V${idx + 1}`));
  batteries.forEach((b, idx) => componentLabels.set(b.id, batteries.length > 1 ? `B${idx + 1}` : 'Battery'));
  switches.forEach((s, idx) => componentLabels.set(s.id, switches.length > 1 ? `SW${idx + 1}` : 'Switch'));

  const validTerminalIds = new Set();
  for (const comp of components) {
    for (const t of getComponentTerminals(comp)) {
      validTerminalIds.add(t.id);
    }
  }

  // Validate wires against known terminal IDs and deduplicate wire pairs
  const wires = [];
  const invalidWires = [];
  const seenWirePairs = new Set();
  for (const w of safeInputWires) {
    if (
      !w ||
      typeof w !== 'object' ||
      typeof w.from !== 'string' ||
      typeof w.to !== 'string' ||
      !validTerminalIds.has(w.from) ||
      !validTerminalIds.has(w.to) ||
      w.from === w.to
    ) {
      invalidWires.push(w);
      continue;
    }
    const pairKey = w.from < w.to ? `${w.from}|${w.to}` : `${w.to}|${w.from}`;
    if (seenWirePairs.has(pairKey)) {
      continue;
    }
    seenWirePairs.add(pairKey);
    wires.push(w);
  }

  const wireUF = new UnionFind();
  for (const tid of validTerminalIds) {
    wireUF.find(tid);
  }
  for (const w of wires) {
    wireUF.union(w.from, w.to);
  }

  const emptyResistorReadings = resistors.map((r, idx) => ({
    id: r.id,
    label: `R${idx + 1}`,
    resistance:
      typeof r.resistance === 'number' && Number.isFinite(r.resistance) ? r.resistance : null,
    voltageDrop: null,
    current: null,
    isConnected: false,
  }));

  const emptyAmmeterReadings = ammeters.map((a, idx) => ({
    id: a.id,
    label: `A${idx + 1}`,
    current: null,
    isConnected: false,
  }));

  const emptyVoltmeterReadings = voltmeters.map((v, idx) => ({
    id: v.id,
    label: `V${idx + 1}`,
    voltage: null,
    isConnected: false,
  }));

  const baseChecklist = {
    hasBattery: batteries.length === 1,
    hasResistor: resistors.length >= 1,
    hasMultipleResistors: resistors.length >= 2,
    hasAmmeter: ammeters.length >= 1,
    hasVoltmeter: voltmeters.length >= 1,
    hasClosedLoop: false,
    ammeterInSeries: false,
    voltmeterInParallel: false,
    switchClosed: switches.length === 0 || switches.every((s) => s.closed),
  };

  const batteryVoltageValid =
    batteries.length === 1 &&
    typeof batteries[0].voltage === 'number' &&
    Number.isFinite(batteries[0].voltage) &&
    batteries[0].voltage >= 0;

  const makeFailureResult = (overrides) => ({
    isCompleteLoop: false,
    topology: 'none',
    status: 'incomplete',
    statusTitle: 'Incomplete Circuit',
    statusMessage: '',
    warnings: [],
    voltage: batteryVoltageValid ? batteries[0].voltage : null,
    resistance: null,
    equivalentResistance: null,
    circuitCurrent: null,
    ammeterConnectedInSeries: false,
    ammeterReading: null,
    voltmeterConnectedInParallel: false,
    voltmeterReading: null,
    resistorReadings: emptyResistorReadings,
    ammeterReadings: emptyAmmeterReadings,
    voltmeterReadings: emptyVoltmeterReadings,
    componentLabels,
    activeWireIds: new Set(),
    wireFlowDirections: new Map(),
    checklist: baseChecklist,
    ...overrides,
  });

  if (invalidComponents.length > 0) {
    return makeFailureResult({
      status: 'invalid_component',
      statusTitle: 'Invalid Component Definition',
      statusMessage: 'One or more components have missing or invalid identifiers or types.',
      voltage: null,
    });
  }

  if (batteries.length === 0) {
    return makeFailureResult({
      status: 'no_battery',
      statusTitle: 'No DC Battery',
      statusMessage: 'Place a DC Battery onto the canvas to provide circuit voltage.',
      voltage: null,
    });
  }

  if (batteries.length > 1) {
    return makeFailureResult({
      status: 'multiple_batteries',
      statusTitle: 'Multiple Batteries',
      statusMessage: 'Keep a single DC Battery on the canvas for this experiment.',
      voltage: null,
    });
  }

  const battery = batteries[0];
  if (!batteryVoltageValid) {
    return makeFailureResult({
      status: 'invalid_battery',
      statusTitle: 'Invalid Battery Voltage',
      statusMessage: 'DC Battery voltage must be a finite number greater than or equal to 0 V.',
      voltage: null,
    });
  }

  if (resistors.length === 0) {
    return makeFailureResult({
      status: 'no_resistor',
      statusTitle: 'No Resistor',
      statusMessage: 'Add one or more Resistors to limit current and prevent a short circuit.',
    });
  }

  // Validate all resistor values strictly (no 0 Ω, negative, NaN, Infinity, or missing)
  for (let i = 0; i < resistors.length; i += 1) {
    const r = resistors[i];
    if (typeof r.resistance !== 'number' || !Number.isFinite(r.resistance) || r.resistance <= 0) {
      return makeFailureResult({
        status: 'invalid_resistor',
        statusTitle: `Invalid Resistance on R${i + 1}`,
        statusMessage: `Resistor R${i + 1} must have a finite positive resistance greater than 0 Ω (0 Ω acts as a short circuit).`,
      });
    }
  }

  const safeVoltage = battery.voltage;
  const posNode = wireUF.find(`${battery.id}:pos`);
  const negNode = wireUF.find(`${battery.id}:neg`);

  const buildConductiveEdges = ({ includeResistors = true, forceSwitchesClosed = false } = {}) => {
    const edges = [];
    for (const sw of switches) {
      if (sw.closed || forceSwitchesClosed) {
        edges.push({
          id: sw.id,
          kind: 'switch',
          u: wireUF.find(`${sw.id}:s1`),
          v: wireUF.find(`${sw.id}:s2`),
        });
      }
    }
    for (const amm of ammeters) {
      edges.push({
        id: amm.id,
        kind: 'ammeter',
        u: wireUF.find(`${amm.id}:in`),
        v: wireUF.find(`${amm.id}:out`),
      });
    }
    if (includeResistors) {
      for (const r of resistors) {
        edges.push({
          id: r.id,
          kind: 'resistor',
          resistance: r.resistance,
          u: wireUF.find(`${r.id}:a`),
          v: wireUF.find(`${r.id}:b`),
        });
      }
    }
    return edges;
  };

  // 1. Short circuit check: distinguish direct wire/switch shorts from parallel ammeter shorts
  const wireSwitchOnlyEdges = buildConductiveEdges({ includeResistors: false }).filter(
    (e) => e.kind !== 'ammeter'
  );
  const zeroResEdges = buildConductiveEdges({ includeResistors: false });

  // Direct wire/switch short across Battery (+ to -)
  if (findSimplePath(posNode, negNode, wireSwitchOnlyEdges) !== null) {
    return makeFailureResult({
      status: 'short_circuit',
      statusTitle: 'Short Circuit Detected',
      statusMessage:
        'Battery (+) is directly connected to Battery (−) without passing through any Resistor. Remove the bypass wire.',
    });
  }

  // Direct wire/switch short across any Resistor that is connected to Battery
  const allWireResEdges = buildConductiveEdges({ includeResistors: true });
  for (const r of resistors) {
    const rU = wireUF.find(`${r.id}:a`);
    const rV = wireUF.find(`${r.id}:b`);
    const connectedToBattery =
      findSimplePath(posNode, rU, allWireResEdges) !== null ||
      findSimplePath(posNode, rV, allWireResEdges) !== null;
    if (!connectedToBattery) continue;
    if (rU === rV || findSimplePath(rU, rV, wireSwitchOnlyEdges) !== null) {
      const rLabel = componentLabels.get(r.id);
      return makeFailureResult({
        status: 'short_circuit',
        statusTitle: `${rLabel} Short-Circuited`,
        statusMessage: `Both terminals of ${rLabel} are connected together by a zero-resistance wire path. Remove the bypass wire.`,
      });
    }
  }

  // Ammeter short across Battery (+ to - requiring an Ammeter)
  const shortPath = findSimplePath(posNode, negNode, zeroResEdges);
  if (shortPath !== null) {
    return makeFailureResult({
      status: 'invalid_ammeter',
      statusTitle: 'Short Circuit via Ammeter',
      statusMessage:
        'An Ammeter creates a zero-resistance path directly across the Battery or bypasses all resistors. Connect Ammeters in series with a Resistor.',
    });
  }

  // 2. Active current-carrying subnetwork
  const loopEdges = buildConductiveEdges({ includeResistors: true });
  const activeEdgeIds = findActiveEdgesBetween(posNode, negNode, loopEdges);
  const activeResistors = resistors.filter((r) => activeEdgeIds.has(r.id));

  if (activeEdgeIds.size === 0 || activeResistors.length === 0) {
    const hasOpenSwitch = switches.some((s) => !s.closed);
    if (hasOpenSwitch) {
      const forcedEdges = buildConductiveEdges({ includeResistors: true, forceSwitchesClosed: true });
      const forcedActive = findActiveEdgesBetween(posNode, negNode, forcedEdges);
      if (resistors.some((r) => forcedActive.has(r.id))) {
        return makeFailureResult({
          status: 'open_switch',
          statusTitle: 'Switch is OFF (Open Circuit)',
          statusMessage:
            'Your circuit connections are valid, but the Switch is OFF. Click the Switch or toggle it ON in the Properties Panel to close the loop.',
          checklist: {
            ...baseChecklist,
            switchClosed: false,
          },
        });
      }
    }

    if (voltmeters.length > 0) {
      const voltEdges = [
        ...loopEdges,
        ...voltmeters.map((vm) => ({
          id: vm.id,
          kind: 'voltmeter',
          u: wireUF.find(`${vm.id}:p1`),
          v: wireUF.find(`${vm.id}:p2`),
        })),
      ];
      const pathThroughVoltmeter = findSimplePath(posNode, negNode, voltEdges);
      if (pathThroughVoltmeter && pathThroughVoltmeter.some((e) => e.kind === 'voltmeter')) {
        return makeFailureResult({
          status: 'series_voltmeter',
          statusTitle: 'Voltmeter Placed in Series',
          statusMessage:
            'A Voltmeter has extremely high internal resistance and blocks current if placed in series. Wire the main loop without the Voltmeter, then connect the Voltmeter in parallel across a Resistor.',
        });
      }
    }

    return makeFailureResult({
      status: 'incomplete',
      statusTitle: 'Open / Incomplete Circuit',
      statusMessage:
        'Connect the Battery (+), Switch, Ammeter, and Resistor(s) in a closed loop back to Battery (−).',
    });
  }

  // 3. Check if any connected resistor is shorted (bypassed by zero-resistance path, including self-loop)
  const loopAdj = buildAdjacency(loopEdges);
  const reachableFromPos = new Set([posNode]);
  const rQueue = [posNode];
  while (rQueue.length > 0) {
    const cur = rQueue.shift();
    for (const { to } of loopAdj.get(cur) || []) {
      if (!reachableFromPos.has(to)) {
        reachableFromPos.add(to);
        rQueue.push(to);
      }
    }
  }

  for (const r of resistors) {
    const rU = wireUF.find(`${r.id}:a`);
    const rV = wireUF.find(`${r.id}:b`);
    if (!reachableFromPos.has(rU) && !reachableFromPos.has(rV)) continue;
    if (rU === rV || findSimplePath(rU, rV, zeroResEdges) !== null) {
      const bypassPath = rU === rV ? [] : findSimplePath(rU, rV, zeroResEdges);
      const viaAmmeter = bypassPath.some((e) => e.kind === 'ammeter');
      const rLabel = componentLabels.get(r.id);
      return makeFailureResult({
        status: viaAmmeter ? 'invalid_ammeter' : 'short_circuit',
        statusTitle: viaAmmeter ? `Ammeter Shorting ${rLabel}` : `${rLabel} Short-Circuited`,
        statusMessage: viaAmmeter
          ? `An Ammeter is connected in parallel across ${rLabel}, creating a zero-resistance short. Ammeters must be wired in series.`
          : `Both terminals of ${rLabel} are connected together by a zero-resistance wire path. Remove the bypass wire.`,
      });
    }
  }

  // 4. Modified Nodal Analysis (MNA) over Wires + Closed Switches merged nodes
  const mnaUF = new UnionFind();
  for (const tid of validTerminalIds) {
    mnaUF.find(tid);
  }
  for (const w of wires) {
    mnaUF.union(w.from, w.to);
  }
  for (const sw of switches) {
    if (sw.closed) {
      mnaUF.union(`${sw.id}:s1`, `${sw.id}:s2`);
    }
  }

  const mnaPos = mnaUF.find(`${battery.id}:pos`);
  const mnaNeg = mnaUF.find(`${battery.id}:neg`);
  const activeAmmeters = ammeters.filter((a) => activeEdgeIds.has(a.id));

  // Adaptive ammeter shunt keeps numerical error < 1e-6 across micro-ohm to giga-ohm networks
  const minActiveR = Math.min(...activeResistors.map((r) => r.resistance));
  const ammeterShuntOhms = Math.max(1e-12, Math.min(1e-6, minActiveR * 1e-6));

  // Solve unit 1V excitation first so Req and topology remain exact even when V = 0 V
  const unitSolved = solveMnaNodePotentials({
    activeResistors,
    activeAmmeters,
    mnaUF,
    mnaPos,
    mnaNeg,
    excitationVoltage: 1,
    ammeterShuntOhms,
  });

  if (!unitSolved || unitSolved.totalCurrent <= 0) {
    return makeFailureResult({
      status: 'incomplete',
      statusTitle: 'Solver Error',
      statusMessage: 'Unable to solve circuit configuration. Check for disconnected or redundant loops.',
    });
  }

  const equivalentResistance = 1 / unitSolved.totalCurrent;
  const totalCurrent = safeVoltage * unitSolved.totalCurrent;

  const nodePotential = new Map();
  for (const [node, vUnit] of unitSolved.nodePotential.entries()) {
    nodePotential.set(node, vUnit * safeVoltage);
  }

  // 5. Per-resistor voltage drop & current
  const resistorReadings = resistors.map((r, idx) => {
    if (!activeEdgeIds.has(r.id)) {
      return {
        id: r.id,
        label: `R${idx + 1}`,
        resistance: r.resistance,
        voltageDrop: null,
        current: null,
        isConnected: false,
      };
    }
    const vA = nodePotential.get(mnaUF.find(`${r.id}:a`)) ?? 0;
    const vB = nodePotential.get(mnaUF.find(`${r.id}:b`)) ?? 0;
    const vDrop = Math.abs(vA - vB);
    const current = vDrop / r.resistance;
    return {
      id: r.id,
      label: `R${idx + 1}`,
      resistance: r.resistance,
      voltageDrop: vDrop,
      current,
      isConnected: true,
    };
  });

  // 6. Per-Ammeter readings
  const ammeterReadings = ammeters.map((a, idx) => {
    if (!activeEdgeIds.has(a.id)) {
      return {
        id: a.id,
        label: `A${idx + 1}`,
        current: null,
        isConnected: false,
      };
    }
    const vIn = nodePotential.get(mnaUF.find(`${a.id}:in`)) ?? 0;
    const vOut = nodePotential.get(mnaUF.find(`${a.id}:out`)) ?? 0;
    const current = Math.abs(vIn - vOut) / ammeterShuntOhms;
    return {
      id: a.id,
      label: `A${idx + 1}`,
      current,
      isConnected: true,
    };
  });

  // 7. Per-Voltmeter readings
  let anyVoltmeterSameNode = false;
  let anyVoltmeterConnectedProperly = false;
  const voltmeterReadings = voltmeters.map((vm, idx) => {
    const n1 = mnaUF.find(`${vm.id}:p1`);
    const n2 = mnaUF.find(`${vm.id}:p2`);
    const bothInActive = nodePotential.has(n1) && nodePotential.has(n2);
    if (!bothInActive) {
      return {
        id: vm.id,
        label: `V${idx + 1}`,
        voltage: null,
        isConnected: false,
      };
    }
    const v1 = nodePotential.get(n1);
    const v2 = nodePotential.get(n2);
    const diff = Math.abs(v1 - v2);
    if (n1 === n2 || (safeVoltage > 0 && diff <= Math.max(1e-12, safeVoltage * 1e-8))) {
      anyVoltmeterSameNode = true;
      return {
        id: vm.id,
        label: `V${idx + 1}`,
        voltage: 0,
        isConnected: true,
        sameNode: true,
      };
    }
    anyVoltmeterConnectedProperly = true;
    return {
      id: vm.id,
      label: `V${idx + 1}`,
      voltage: diff,
      isConnected: true,
      sameNode: false,
    };
  });

  // 8. Scale-invariant topology classification (using 1V unit solution so 0V & high-R circuits classify accurately)
  const activeUnitReadings = activeResistors.map((r) => {
    const vA = unitSolved.nodePotential.get(mnaUF.find(`${r.id}:a`)) ?? 0;
    const vB = unitSolved.nodePotential.get(mnaUF.find(`${r.id}:b`)) ?? 0;
    const vUnit = Math.abs(vA - vB);
    return { vUnit, iUnit: vUnit / r.resistance };
  });

  let topology = 'single';
  if (activeUnitReadings.length >= 2) {
    const iTotalUnit = unitSolved.totalCurrent;
    const allSameCurrent = activeUnitReadings.every(
      (r) => Math.abs(r.iUnit - iTotalUnit) <= Math.max(1e-12, iTotalUnit * 1e-4)
    );
    const allSameVoltage = activeUnitReadings.every(
      (r) => Math.abs(r.vUnit - 1) <= 1e-4
    );
    if (allSameCurrent) {
      topology = 'series';
    } else if (allSameVoltage) {
      topology = 'parallel';
    } else {
      topology = 'mixed';
    }
  }

  // 9. Detect disconnected components & dangling/invalid wires, and trace conventional flow
  const disconnectedResistors = resistorReadings.filter((r) => !r.isConnected);
  const disconnectedAmmeters = ammeterReadings.filter((a) => !a.isConnected);
  const disconnectedVoltmeters = voltmeterReadings.filter((v) => !v.isConnected);

  const validVoltmeterWireTerminals = new Set();
  for (const vm of voltmeters) {
    const vr = voltmeterReadings.find((item) => item.id === vm.id);
    if (vr?.isConnected && !vr.sameNode) {
      validVoltmeterWireTerminals.add(wireUF.find(`${vm.id}:p1`));
      validVoltmeterWireTerminals.add(wireUF.find(`${vm.id}:p2`));
    }
  }

  const activeWireIds = new Set();
  const wireFlowDirections = new Map();

  if (safeVoltage > 0) {
    const activeNodeEdges = [];
    for (const w of wires) {
      activeNodeEdges.push({ id: w.id, kind: 'wire', u: w.from, v: w.to });
    }
    for (const sw of switches) {
      if (activeEdgeIds.has(sw.id)) {
        activeNodeEdges.push({ id: sw.id, kind: 'switch', u: `${sw.id}:s1`, v: `${sw.id}:s2` });
      }
    }

    const termAdj = buildAdjacency(activeNodeEdges);
    const clusterSources = new Set([`${battery.id}:pos`]);
    const clusterSinks = new Set([`${battery.id}:neg`]);
    for (const r of activeResistors) {
      const vA = nodePotential.get(mnaUF.find(`${r.id}:a`)) ?? 0;
      const vB = nodePotential.get(mnaUF.find(`${r.id}:b`)) ?? 0;
      if (vA >= vB) {
        clusterSinks.add(`${r.id}:a`);
        clusterSources.add(`${r.id}:b`);
      } else {
        clusterSinks.add(`${r.id}:b`);
        clusterSources.add(`${r.id}:a`);
      }
    }
    for (const a of activeAmmeters) {
      const vIn = nodePotential.get(mnaUF.find(`${a.id}:in`)) ?? 0;
      const vOut = nodePotential.get(mnaUF.find(`${a.id}:out`)) ?? 0;
      if (vIn >= vOut) {
        clusterSinks.add(`${a.id}:in`);
        clusterSources.add(`${a.id}:out`);
      } else {
        clusterSinks.add(`${a.id}:out`);
        clusterSources.add(`${a.id}:in`);
      }
    }

    const visitedClusterEdges = new Set();
    for (const src of clusterSources) {
      const srcMna = mnaUF.find(src);
      const parent = new Map();
      const visited = new Set([src]);
      const queue = [src];
      while (queue.length > 0) {
        const cur = queue.shift();
        if (cur !== src && clusterSinks.has(cur)) {
          let cursor = cur;
          while (cursor !== src) {
            const info = parent.get(cursor);
            if (info.edge.kind === 'wire' && !visitedClusterEdges.has(info.edge.id)) {
              visitedClusterEdges.add(info.edge.id);
              activeWireIds.add(info.edge.id);
              wireFlowDirections.set(info.edge.id, info.edge.u === info.prev);
            }
            cursor = info.prev;
          }
        }
        for (const { to, edge } of termAdj.get(cur) || []) {
          if (!visited.has(to) && mnaUF.find(to) === srcMna) {
            visited.add(to);
            parent.set(to, { prev: cur, edge });
            queue.push(to);
          }
        }
      }
    }
  }

  const disconnectedWires = wires.filter((w) => {
    if (safeVoltage > 0 && activeWireIds.has(w.id)) return false;
    if (safeVoltage === 0) {
      // At 0 V, verify wire endpoint lies on active MNA nodes or valid voltmeter leads
      if (nodePotential.has(mnaUF.find(w.from))) return false;
    }
    const node = mnaUF.find(w.from);
    if (validVoltmeterWireTerminals.has(node)) {
      const isVmWire = voltmeters.some(
        (vm) => mnaUF.find(`${vm.id}:p1`) === node || mnaUF.find(`${vm.id}:p2`) === node
      );
      if (isVmWire) return false;
    }
    return true;
  });

  const warnings = [];
  if (invalidWires.length > 0) {
    warnings.push(`${invalidWires.length} invalid wire reference(s) ignored.`);
  }
  if (disconnectedResistors.length > 0) {
    warnings.push(
      `Disconnected resistor(s): ${disconnectedResistors.map((r) => r.label).join(', ')} not in a closed loop.`
    );
  }
  if (disconnectedAmmeters.length > 0) {
    warnings.push(
      `Ammeter(s) ${disconnectedAmmeters.map((a) => a.label).join(', ')} not connected in series on an active path.`
    );
  }
  if (disconnectedVoltmeters.length > 0) {
    warnings.push(
      `Voltmeter(s) ${disconnectedVoltmeters.map((v) => v.label).join(', ')} have unconnected probe(s).`
    );
  }
  if (anyVoltmeterSameNode) {
    warnings.push('A Voltmeter has both leads on the same electrical node (reads 0.00 V).');
  }
  if (disconnectedWires.length > 0) {
    warnings.push(`${disconnectedWires.length} open/dangling wire(s) detected outside the closed loop.`);
  }

  const primaryAmmeter = ammeterReadings.find((a) => a.isConnected) || null;
  const primaryVoltmeter =
    voltmeterReadings.find((v) => v.isConnected && !v.sameNode) || null;

  let status = 'valid';
  let statusTitle =
    topology === 'series'
      ? 'Series Circuit Active'
      : topology === 'parallel'
        ? 'Parallel Circuit Active'
        : topology === 'mixed'
          ? 'Series-Parallel Network Active'
          : 'Complete Circuit Active';

  let statusMessage = `Equivalent resistance Req = ${equivalentResistance.toFixed(2)} Ω • Total current I = ${totalCurrent.toFixed(2)} A.`;

  if (warnings.length > 0) {
    status = 'partial_instruments';
    statusTitle = `${statusTitle} (Check Connections)`;
    statusMessage = warnings[0];
  } else if (ammeters.length === 0) {
    status = 'partial_instruments';
    statusTitle = `${statusTitle} — Add Ammeter`;
    statusMessage = 'Add an Ammeter in series to read live current directly on a meter.';
  } else if (voltmeters.length === 0) {
    status = 'partial_instruments';
    statusTitle = `${statusTitle} — Add Voltmeter`;
    statusMessage = 'Connect a Voltmeter in parallel across a Resistor to measure its voltage drop.';
  }

  return {
    isCompleteLoop: true,
    topology,
    status,
    statusTitle,
    statusMessage,
    warnings,
    voltage: safeVoltage,
    resistance: equivalentResistance,
    equivalentResistance,
    circuitCurrent: totalCurrent,
    ammeterConnectedInSeries: activeAmmeters.length > 0,
    ammeterReading: primaryAmmeter?.current ?? null,
    voltmeterConnectedInParallel: anyVoltmeterConnectedProperly,
    voltmeterReading: primaryVoltmeter?.voltage ?? null,
    resistorReadings,
    ammeterReadings,
    voltmeterReadings,
    componentLabels,
    activeWireIds,
    wireFlowDirections,
    checklist: {
      ...baseChecklist,
      hasClosedLoop: true,
      ammeterInSeries: activeAmmeters.length > 0,
      voltmeterInParallel: anyVoltmeterConnectedProperly,
      switchClosed: true,
    },
  };
}
