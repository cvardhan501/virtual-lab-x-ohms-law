/**
 * Automatic circuit evaluation engine for VIRTUAL LAB X Guided Practical Experiments.
 * Inspects actual component types, terminal connections, wire topology, and electrical rules
 * without depending on predefined component IDs, wire IDs, or canvas coordinates.
 */

import { getComponentTerminals, solveCircuit } from './circuitSolver.js';

export const GUIDED_EXPERIMENTS = [
  {
    id: 'exp1',
    number: 1,
    title: 'Experiment 1: Basic Series Circuit',
    shortTitle: 'Exp 1: Basic Series',
    objective:
      'Build a closed single-loop series circuit with one DC battery, one resistor, and one ammeter connected in series.',
    instructions: [
      'Place 1 DC Battery, 1 Resistor, and 1 Ammeter anywhere on the canvas (optional Switch ON).',
      'Connect Battery (+), Ammeter, and Resistor in a single closed series loop back to Battery (−).',
      'Ensure every terminal is wired and no short-circuit bypass wires exist.',
      'Click "Check My Circuit" to verify series connectivity and current calculation.',
    ],
  },
  {
    id: 'exp2',
    number: 2,
    title: 'Experiment 2: Voltage Measurement',
    shortTitle: 'Exp 2: Voltage Measurement',
    objective:
      'Extend the series circuit by connecting a voltmeter in parallel across the resistor to measure potential difference.',
    instructions: [
      'Build the closed series loop with 1 DC Battery, 1 Resistor, and 1 Ammeter in series.',
      'Place 1 Voltmeter on the canvas.',
      'Connect Voltmeter (+) to one terminal of the Resistor and Voltmeter (−) to the opposite terminal (parallel).',
      'Click "Check My Circuit" to verify both series current and parallel voltage readings.',
    ],
  },
  {
    id: 'exp3',
    number: 3,
    title: 'Experiment 3: Resistance and Current',
    shortTitle: 'Exp 3: Resistance & Current',
    objective:
      'Measure electric current across two different resistance settings while keeping battery voltage constant to confirm I ∝ 1/R.',
    instructions: [
      'Build a valid closed series circuit with 1 DC Battery, 1 Resistor, and 1 Ammeter in series.',
      'Click "Capture Setting 1" to record your baseline voltage, resistance, and current.',
      'Keep Battery Voltage unchanged, adjust Resistor resistance to a new value, and click "Capture Setting 2".',
      'Click "Check My Circuit" to confirm increasing resistance decreases current (I = V / R).',
    ],
  },
];

/**
 * Union-find over wires and closed switches (excluding Ammeters/Resistors)
 * so we can verify whether a Voltmeter is wired directly across the Resistor's two terminals.
 */
function buildWireAndSwitchNodes(components, wires) {
  const parent = new Map();
  const find = (x) => {
    if (!parent.has(x)) {
      parent.set(x, x);
      return x;
    }
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root);
    let cur = x;
    while (cur !== root) {
      const next = parent.get(cur);
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  const validIds = new Set();
  for (const comp of components) {
    for (const t of getComponentTerminals(comp)) {
      validIds.add(t.id);
      find(t.id);
    }
  }
  for (const w of wires) {
    if (w && validIds.has(w.from) && validIds.has(w.to) && w.from !== w.to) {
      union(w.from, w.to);
    }
  }
  for (const comp of components) {
    if (comp.type === 'switch' && comp.closed) {
      union(`${comp.id}:s1`, `${comp.id}:s2`);
    }
  }
  return { find, validIds };
}

function getTerminalWireCounts(components, wires) {
  const validIds = new Set();
  for (const comp of components) {
    for (const t of getComponentTerminals(comp)) {
      validIds.add(t.id);
    }
  }
  const counts = new Map();
  for (const id of validIds) counts.set(id, 0);

  for (const w of wires) {
    if (!w || !validIds.has(w.from) || !validIds.has(w.to) || w.from === w.to) continue;
    counts.set(w.from, (counts.get(w.from) || 0) + 1);
    counts.set(w.to, (counts.get(w.to) || 0) + 1);
  }
  return counts;
}

function isVoltmeterDirectlyAcrossResistor(components, wires) {
  const resistors = components.filter((c) => c.type === 'resistor');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');
  if (resistors.length !== 1 || voltmeters.length !== 1) return false;

  const { find } = buildWireAndSwitchNodes(components, wires);
  const r = resistors[0];
  const vm = voltmeters[0];
  const rA = find(`${r.id}:a`);
  const rB = find(`${r.id}:b`);
  const v1 = find(`${vm.id}:p1`);
  const v2 = find(`${vm.id}:p2`);

  return rA !== rB && ((v1 === rA && v2 === rB) || (v1 === rB && v2 === rA));
}

function findUnconnectedTerminalIssues(components, wires, solver, requireVoltmeter) {
  const counts = getTerminalWireCounts(components, wires);
  const resistors = components.filter((c) => c.type === 'resistor');
  const resLabel = resistors[0] ? solver.componentLabels.get(resistors[0].id) || 'Resistor' : 'Resistor';
  const issues = [];

  for (const comp of components) {
    if (comp.type === 'voltmeter' && !requireVoltmeter) continue;
    const label = solver.componentLabels.get(comp.id) || comp.type;
    const terms = getComponentTerminals(comp);
    const openTerms = terms.filter((t) => (counts.get(t.id) || 0) === 0);

    if (openTerms.length > 0) {
      const termNames = openTerms.map((t) => `${label} (${t.label})`).join(', ');
      let expectedConnection = `Connect ${termNames} into the closed circuit loop.`;
      if (comp.type === 'voltmeter') {
        expectedConnection = `Connect ${label} (+) to ${resLabel} (A) and ${label} (−) to ${resLabel} (B) in parallel.`;
      } else if (comp.type === 'ammeter') {
        expectedConnection = `Connect ${label} (+) and ${label} (−) inline (in series) between Battery (+) and ${resLabel}.`;
      } else if (comp.type === 'resistor') {
        expectedConnection = `Connect ${label} (A) to the incoming series wire and ${label} (B) back toward Battery (−).`;
      } else if (comp.type === 'battery') {
        expectedConnection = 'Connect Battery (+) to the start of the series loop and Battery (−) to the return wire.';
      }

      issues.push({
        componentLabel: label,
        terminalInfo: termNames,
        problem: `Disconnected terminal(s) on ${label}: ${openTerms.map((t) => t.key).join(', ')}`,
        reason:
          'Electric current requires a continuous closed path; any unconnected terminal leaves an open circuit.',
        expectedConnection,
      });
    }
  }
  return issues;
}

/**
 * Compute automatic, non-fakeable checklist state directly from components, wires, and solver.
 * Each step has status: 'completed' | 'incorrect' | 'pending' and optional detail text.
 */
export function getExperimentChecklist(experimentId, components, wires, options = {}) {
  const { exp3Readings = [] } = options;
  const solver = options.solver || solveCircuit(components, wires);

  const batteries = components.filter((c) => c.type === 'battery');
  const resistors = components.filter((c) => c.type === 'resistor');
  const ammeters = components.filter((c) => c.type === 'ammeter');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');

  const hasOneBattery = batteries.length === 1;
  const validBattery =
    hasOneBattery &&
    typeof batteries[0].voltage === 'number' &&
    Number.isFinite(batteries[0].voltage) &&
    batteries[0].voltage >= 0;

  const hasOneResistor = resistors.length === 1;
  const validResistor =
    hasOneResistor &&
    typeof resistors[0].resistance === 'number' &&
    Number.isFinite(resistors[0].resistance) &&
    resistors[0].resistance > 0;

  const hasOneAmmeter = ammeters.length === 1;
  const hasOneVoltmeter = voltmeters.length === 1;
  const voltmeterAcrossR = isVoltmeterDirectlyAcrossResistor(components, wires);

  const hasCircuitFault =
    solver.status === 'open_switch' ||
    solver.status === 'short_circuit' ||
    solver.status === 'invalid_ammeter' ||
    solver.status === 'series_voltmeter' ||
    solver.status === 'invalid_battery' ||
    solver.status === 'invalid_resistor' ||
    solver.warnings.length > 0;

  const validSingleSeriesBase =
    validBattery &&
    validResistor &&
    hasOneAmmeter &&
    solver.isCompleteLoop &&
    solver.ammeterConnectedInSeries &&
    !hasCircuitFault;

  const buildResult = (steps) => {
    const completedCount = steps.filter((s) => s.status === 'completed').length;
    const totalCount = steps.length;
    const progressPercent = Math.round((completedCount / totalCount) * 100);
    return { steps, completedCount, totalCount, progressPercent };
  };

  if (experimentId === 'exp1') {
    const batStatus =
      batteries.length > 1 || (hasOneBattery && !validBattery)
        ? 'incorrect'
        : validBattery
          ? 'completed'
          : 'pending';

    const resStatus =
      resistors.length > 1 || (hasOneResistor && !validResistor)
        ? 'incorrect'
        : validResistor
          ? 'completed'
          : 'pending';

    const ammStatus =
      ammeters.length > 1 ||
      solver.status === 'invalid_ammeter' ||
      (hasOneAmmeter && solver.isCompleteLoop && !solver.ammeterConnectedInSeries)
        ? 'incorrect'
        : hasOneAmmeter && solver.isCompleteLoop && solver.ammeterConnectedInSeries
          ? 'completed'
          : 'pending';

    const loopStatus = validSingleSeriesBase
      ? 'completed'
      : hasCircuitFault
        ? 'incorrect'
        : 'pending';

    return buildResult([
      {
        id: 'bat',
        label: 'Place 1 DC Battery onto the canvas',
        status: batStatus,
        done: batStatus === 'completed',
      },
      {
        id: 'res',
        label: 'Place 1 Resistor onto the canvas',
        status: resStatus,
        done: resStatus === 'completed',
      },
      {
        id: 'amm',
        label: 'Connect 1 Ammeter in series',
        status: ammStatus,
        done: ammStatus === 'completed',
      },
      {
        id: 'loop',
        label: 'Complete a closed series loop with no shorts or open terminals',
        status: loopStatus,
        done: loopStatus === 'completed',
      },
    ]);
  }

  if (experimentId === 'exp2') {
    const basePlacedStatus =
      batteries.length > 1 ||
      resistors.length > 1 ||
      (hasOneBattery && !validBattery) ||
      (hasOneResistor && !validResistor)
        ? 'incorrect'
        : validBattery && validResistor
          ? 'completed'
          : 'pending';

    const ammStatus =
      ammeters.length > 1 ||
      solver.status === 'invalid_ammeter' ||
      (hasOneAmmeter && solver.isCompleteLoop && !solver.ammeterConnectedInSeries)
        ? 'incorrect'
        : hasOneAmmeter && solver.isCompleteLoop && solver.ammeterConnectedInSeries
          ? 'completed'
          : 'pending';

    const vmSameNode = Boolean(voltmeters.length === 1 && solver.voltmeterReadings?.[0]?.sameNode);
    const vmStatus =
      voltmeters.length > 1 ||
      solver.status === 'series_voltmeter' ||
      vmSameNode ||
      (hasOneVoltmeter && solver.isCompleteLoop && !voltmeterAcrossR)
        ? 'incorrect'
        : hasOneVoltmeter && solver.isCompleteLoop && voltmeterAcrossR
          ? 'completed'
          : 'pending';

    const loopStatus =
      validSingleSeriesBase && hasOneVoltmeter && voltmeterAcrossR
        ? 'completed'
        : hasCircuitFault
          ? 'incorrect'
          : 'pending';

    return buildResult([
      {
        id: 'base',
        label: 'Place 1 DC Battery and 1 Resistor',
        status: basePlacedStatus,
        done: basePlacedStatus === 'completed',
      },
      {
        id: 'series_amm',
        label: 'Connect 1 Ammeter in series on the main loop',
        status: ammStatus,
        done: ammStatus === 'completed',
      },
      {
        id: 'parallel_vm',
        label: 'Connect 1 Voltmeter in parallel across the Resistor terminals',
        status: vmStatus,
        done: vmStatus === 'completed',
      },
      {
        id: 'complete',
        label: 'Complete closed circuit with valid current and voltage readings',
        status: loopStatus,
        done: loopStatus === 'completed',
      },
    ]);
  }

  // Experiment 3: Resistance and Current
  const r1 = exp3Readings[0];
  const r2 = exp3Readings[1];
  const hasTwoReadings = Boolean(r1 && r2);
  const validPair =
    hasTwoReadings && r1.voltage === r2.voltage && r1.resistance !== r2.resistance;
  const inverseConfirmed =
    validPair &&
    ((r2.resistance > r1.resistance && r2.current < r1.current) ||
      (r1.resistance > r2.resistance && r1.current < r2.current));

  const circuitStatus = validSingleSeriesBase
    ? 'completed'
    : hasCircuitFault
      ? 'incorrect'
      : 'pending';
  const s1Status = r1 ? 'completed' : 'pending';
  const s2Status = validPair ? 'completed' : hasTwoReadings ? 'incorrect' : 'pending';
  const confirmStatus = inverseConfirmed ? 'completed' : hasTwoReadings ? 'incorrect' : 'pending';

  return buildResult([
    {
      id: 'circuit',
      label: 'Build a valid closed series circuit (1 Battery, 1 Resistor, 1 Series Ammeter)',
      status: circuitStatus,
      done: circuitStatus === 'completed',
    },
    {
      id: 'setting1',
      label: 'Capture Setting 1 (baseline voltage, resistance, and current)',
      status: s1Status,
      done: s1Status === 'completed',
    },
    {
      id: 'setting2',
      label: 'Keep voltage constant, change resistance, and capture Setting 2',
      status: s2Status,
      done: s2Status === 'completed',
    },
    {
      id: 'confirm',
      label: 'Confirm increasing resistance decreases current (I ∝ 1/R)',
      status: confirmStatus,
      done: confirmStatus === 'completed',
    },
  ]);
}

/**
 * Evaluate the actual circuit state against the selected guided experiment.
 * Evaluates actual electrical topology, terminal connections, and component rules.
 */
export function evaluateExperimentCircuit(experimentId, components, wires, options = {}) {
  const { exp3Readings = [] } = options;
  const solver = solveCircuit(components, wires);

  const batteries = components.filter((c) => c.type === 'battery');
  const resistors = components.filter((c) => c.type === 'resistor');
  const ammeters = components.filter((c) => c.type === 'ammeter');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');
  const switches = components.filter((c) => c.type === 'switch');

  const resLabel = resistors[0] ? solver.componentLabels.get(resistors[0].id) || 'Resistor' : 'Resistor';
  const ammLabel = ammeters[0] ? solver.componentLabels.get(ammeters[0].id) || 'Ammeter' : 'Ammeter';
  const vmLabel = voltmeters[0] ? solver.componentLabels.get(voltmeters[0].id) || 'Voltmeter' : 'Voltmeter';

  const requireVoltmeter = experimentId === 'exp2';
  const issues = [];

  // 1. Required component checks
  if (batteries.length === 0) {
    issues.push({
      componentLabel: 'DC Battery',
      terminalInfo: 'Battery (+) and (−)',
      problem: 'Missing DC Battery',
      reason: 'A DC voltage source is required to establish potential difference and drive current.',
      expectedConnection: 'Drag a DC Battery onto the canvas and connect (+) to the loop and (−) to the return path.',
    });
  } else if (batteries.length > 1) {
    issues.push({
      componentLabel: 'DC Battery',
      terminalInfo: `${batteries.length} batteries found`,
      problem: 'Multiple batteries placed',
      reason: 'This guided experiment evaluates a single DC source loop.',
      expectedConnection: 'Remove extra batteries so exactly 1 DC Battery remains.',
    });
  }

  if (resistors.length === 0) {
    issues.push({
      componentLabel: 'Resistor',
      terminalInfo: 'Resistor (A) and (B)',
      problem: 'Missing Resistor',
      reason: 'Without a resistor, connecting a battery forms a zero-resistance short circuit.',
      expectedConnection: `Add 1 Resistor and connect it in series between ${ammLabel} (−) and Battery (−).`,
    });
  } else if (resistors.length > 1) {
    issues.push({
      componentLabel: 'Resistor',
      terminalInfo: `${resistors.length} resistors found`,
      problem: `Expected 1 Resistor for this guided experiment (found ${resistors.length})`,
      reason: 'Guided Experiments 1–3 evaluate single-resistor Ohm’s Law verification.',
      expectedConnection: 'Keep exactly 1 Resistor wired in series with the Battery and Ammeter.',
    });
  }

  if (ammeters.length === 0) {
    issues.push({
      componentLabel: 'Ammeter',
      terminalInfo: 'Ammeter (+) and (−)',
      problem: 'Missing Ammeter',
      reason: 'An ammeter is required in series to measure circuit current accurately.',
      expectedConnection: `Add 1 Ammeter and connect Battery (+) → Ammeter (+) → Ammeter (−) → ${resLabel} (A).`,
    });
  } else if (ammeters.length > 1) {
    issues.push({
      componentLabel: 'Ammeter',
      terminalInfo: `${ammeters.length} ammeters found`,
      problem: `Expected 1 Ammeter (found ${ammeters.length})`,
      reason: 'A single series ammeter measures the total current in this loop.',
      expectedConnection: 'Keep 1 Ammeter connected inline in series.',
    });
  }

  if (requireVoltmeter) {
    if (voltmeters.length === 0) {
      issues.push({
        componentLabel: 'Voltmeter',
        terminalInfo: 'Voltmeter (+) and (−)',
        problem: 'Missing Voltmeter',
        reason: 'Experiment 2 requires measuring potential difference across the resistor.',
        expectedConnection: `Add 1 Voltmeter and connect (+) to ${resLabel} (A) and (−) to ${resLabel} (B) in parallel.`,
      });
    } else if (voltmeters.length > 1) {
      issues.push({
        componentLabel: 'Voltmeter',
        terminalInfo: `${voltmeters.length} voltmeters found`,
        problem: `Expected 1 Voltmeter (found ${voltmeters.length})`,
        reason: 'Only one voltmeter is needed across the single resistor.',
        expectedConnection: `Keep 1 Voltmeter connected in parallel across ${resLabel}.`,
      });
    }
  }

  // 2. Electrical topology & meter placement diagnostics from actual solver
  if (solver.status === 'open_switch') {
    const openSw = switches.find((s) => !s.closed);
    const swLabel = openSw ? solver.componentLabels.get(openSw.id) || 'Switch' : 'Switch';
    issues.push({
      componentLabel: swLabel,
      terminalInfo: `${swLabel} (s1 ↔ s2)`,
      problem: `${swLabel} is OPEN (OFF)`,
      reason: 'An open switch breaks the conducting loop so no electric current can flow.',
      expectedConnection: `Click ${swLabel} on the canvas or turn it ON in the Properties Panel to close the circuit.`,
    });
  } else if (solver.status === 'short_circuit') {
    const isResShort = resistors[0] && solver.statusTitle.includes(resLabel);
    issues.push({
      componentLabel: isResShort ? resLabel : 'DC Battery',
      terminalInfo: isResShort ? `${resLabel} (A ↔ B)` : 'Battery (+ ↔ −)',
      problem: solver.statusTitle,
      reason:
        'A zero-resistance wire bypasses the resistor (or shorts battery + directly to −), causing an invalid short circuit.',
      expectedConnection: `Remove the bypass wire so current flows strictly through ${resLabel} between Battery (+) and (−).`,
    });
  } else if (solver.status === 'invalid_ammeter') {
    issues.push({
      componentLabel: ammLabel,
      terminalInfo: `${ammLabel} (in ↔ out)`,
      problem: 'Ammeter is connected in parallel instead of series',
      reason:
        'An ideal ammeter has near-zero internal resistance. Placing it in parallel across the battery or resistor creates a short circuit.',
      expectedConnection: `Wire ${ammLabel} in series: Battery (+) → ${ammLabel} (+), and ${ammLabel} (−) → ${resLabel} (A).`,
    });
  } else if (solver.status === 'series_voltmeter') {
    issues.push({
      componentLabel: vmLabel,
      terminalInfo: `${vmLabel} (p1 ↔ p2)`,
      problem: 'Voltmeter is connected in series instead of parallel',
      reason:
        'An ideal voltmeter has extremely high internal resistance, which blocks current flow when placed in series.',
      expectedConnection: `Remove ${vmLabel} from the main loop, close the series loop without it, and connect ${vmLabel} (+) and ${vmLabel} (−) in parallel across ${resLabel} (A and B).`,
    });
  } else if (solver.status === 'invalid_battery' || solver.status === 'invalid_resistor') {
    issues.push({
      componentLabel: solver.status === 'invalid_battery' ? 'DC Battery' : resLabel,
      terminalInfo: 'Component parameter',
      problem: solver.statusTitle,
      reason: solver.statusMessage,
      expectedConnection:
        solver.status === 'invalid_battery'
          ? 'Set Battery voltage to a valid non-negative value (e.g., 12 V).'
          : 'Set Resistor resistance to a positive value greater than 0 Ω (e.g., 6 Ω).',
    });
  }

  // 3. Disconnected terminals on any placed component
  const terminalIssues = findUnconnectedTerminalIssues(
    components,
    wires,
    solver,
    requireVoltmeter || voltmeters.length > 0
  );
  for (const ti of terminalIssues) {
    issues.push(ti);
  }

  // 4. Series Ammeter & Parallel Voltmeter placement checks when loop closes
  const voltmeterAcrossR = isVoltmeterDirectlyAcrossResistor(components, wires);
  if (solver.isCompleteLoop) {
    if (ammeters.length === 1 && !solver.ammeterConnectedInSeries) {
      issues.push({
        componentLabel: ammLabel,
        terminalInfo: `${ammLabel} (in / out)`,
        problem: `${ammLabel} is not connected in series in the active loop`,
        reason:
          'Current must flow through the ammeter to be measured; a bypassed or dangling ammeter reads "---".',
        expectedConnection: `Break the main loop wire and insert ${ammLabel} inline: Battery (+) → ${ammLabel} (+) → ${ammLabel} (−) → ${resLabel} (A).`,
      });
    }

    if (requireVoltmeter && voltmeters.length === 1 && (!solver.voltmeterConnectedInParallel || !voltmeterAcrossR)) {
      const vmReading = solver.voltmeterReadings[0];
      const sameNode = Boolean(vmReading?.sameNode);
      issues.push({
        componentLabel: vmLabel,
        terminalInfo: sameNode ? `${vmLabel} (p1 & p2 on same node)` : `${vmLabel} (p1 / p2)`,
        problem: sameNode
          ? `Both Voltmeter leads are connected to the same side of ${resLabel} (0.00 V)`
          : `${vmLabel} is not connected directly across ${resLabel}'s terminals`,
        reason: sameNode
          ? 'A voltmeter measures potential difference between two distinct points; probes on the same node always read zero.'
          : `For accurate voltage measurement of the resistor, connect ${vmLabel} directly across ${resLabel}'s two terminals in parallel.`,
        expectedConnection: `Connect ${vmLabel} (+) to ${resLabel} (A) and ${vmLabel} (−) to ${resLabel} (B).`,
      });
    }
  } else if (
    issues.length === 0 ||
    (solver.status === 'incomplete' && terminalIssues.length === 0)
  ) {
    issues.push({
      componentLabel: 'Circuit Wiring',
      terminalInfo: 'Main series loop',
      problem: 'Circuit does not form a closed loop between Battery (+) and (−)',
      reason: 'A continuous closed path from Battery (+) through the Ammeter and Resistor back to Battery (−) is required.',
      expectedConnection: `Wire Battery (+) → ${ammLabel} (+) → ${ammLabel} (−) → ${resLabel} (A) → ${resLabel} (B) → Battery (−).`,
    });
  }

  // Deduplicate issues cleanly
  const uniqueIssues = [];
  const seen = new Set();
  for (const item of issues) {
    const key = `${item.componentLabel}|${item.problem}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueIssues.push(item);
    }
  }

  const baseCircuitPassed = uniqueIssues.length === 0 && solver.isCompleteLoop;

  // Experiment 3 two-setting comparison validation
  if (experimentId === 'exp3') {
    if (!baseCircuitPassed) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: false,
        score: 0,
        headline: 'Circuit Configuration Incorrect',
        explanation:
          'Fix the highlighted circuit issues first so your series circuit measures valid current before comparing two resistance settings.',
        issues: uniqueIssues,
        measurements: null,
        solver,
      };
    }

    let effectiveReadings = [...exp3Readings];
    if (effectiveReadings.length === 1) {
      const liveV = solver.voltage;
      const liveR = solver.resistorReadings[0].resistance;
      const liveI = solver.ammeterReading;
      if (liveR !== effectiveReadings[0].resistance || liveV !== effectiveReadings[0].voltage) {
        effectiveReadings = [
          effectiveReadings[0],
          { voltage: liveV, resistance: liveR, current: liveI },
        ];
      }
    }

    if (effectiveReadings.length === 0) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: true,
        score: 50,
        headline: 'Valid Circuit Built — Capture Two Resistance Settings',
        explanation: `Your series circuit is valid (${solver.voltage} V, ${solver.resistorReadings[0].resistance} Ω → ${solver.ammeterReading.toFixed(2)} A). Click "Capture Setting 1", then change ${resLabel} at the same voltage and capture Setting 2 to complete Experiment 3.`,
        issues: [],
        measurements: {
          voltage: solver.voltage,
          resistance: solver.resistorReadings[0].resistance,
          current: solver.ammeterReading,
        },
        solver,
      };
    }

    if (effectiveReadings.length === 1) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: true,
        score: 60,
        headline: 'Setting 1 Recorded — Change Resistance for Setting 2',
        explanation: `Setting 1 recorded (${effectiveReadings[0].voltage} V, ${effectiveReadings[0].resistance} Ω → ${effectiveReadings[0].current.toFixed(2)} A). Select ${resLabel}, change its resistance while keeping Battery at ${effectiveReadings[0].voltage} V, and click "Capture Setting 2" or "Check My Circuit".`,
        issues: [
          {
            componentLabel: resLabel,
            terminalInfo: `Currently ${solver.resistorReadings[0].resistance} Ω`,
            problem: 'Second resistance setting not yet tested',
            reason:
              'Experiment 3 requires comparing current at two different resistances under constant voltage.',
            expectedConnection: `Change ${resLabel} to a value other than ${effectiveReadings[0].resistance} Ω while keeping Battery at ${effectiveReadings[0].voltage} V.`,
          },
        ],
        measurements: {
          voltage: solver.voltage,
          resistance: solver.resistorReadings[0].resistance,
          current: solver.ammeterReading,
        },
        solver,
      };
    }

    const [s1, s2] = effectiveReadings.slice(-2);
    if (s1.voltage !== s2.voltage) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: true,
        score: 50,
        headline: 'Voltage Must Remain Constant Between Settings',
        explanation: `Setting 1 used ${s1.voltage} V while Setting 2 used ${s2.voltage} V. Keep Battery Voltage constant across both readings to isolate the effect of resistance.`,
        issues: [
          {
            componentLabel: 'DC Battery',
            terminalInfo: `${s1.voltage} V vs ${s2.voltage} V`,
            problem: 'Voltage changed between Setting 1 and Setting 2',
            reason: 'Changing both voltage and resistance prevents observing the pure inverse relationship I ∝ 1/R.',
            expectedConnection: `Set DC Battery back to ${s1.voltage} V (or clear trials) and vary only ${resLabel}.`,
          },
        ],
        measurements: {
          voltage: solver.voltage,
          resistance: solver.resistorReadings[0].resistance,
          current: solver.ammeterReading,
        },
        solver,
      };
    }

    if (s1.resistance === s2.resistance) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: true,
        score: 60,
        headline: 'Use Two Different Resistance Values',
        explanation: `Both settings used ${s1.resistance} Ω. Adjust ${resLabel} to a different resistance value for Setting 2.`,
        issues: [
          {
            componentLabel: resLabel,
            terminalInfo: `${s1.resistance} Ω`,
            problem: 'Setting 1 and Setting 2 have identical resistance',
            reason: 'Comparing two identical resistances produces identical current.',
            expectedConnection: `Change ${resLabel} to a different value (e.g., ${Math.min(100, s1.resistance * 2)} Ω).`,
          },
        ],
        measurements: {
          voltage: solver.voltage,
          resistance: solver.resistorReadings[0].resistance,
          current: solver.ammeterReading,
        },
        solver,
      };
    }

    const lowR = s1.resistance < s2.resistance ? s1 : s2;
    const highR = s1.resistance < s2.resistance ? s2 : s1;
    const inverseValid = highR.resistance > lowR.resistance && highR.current < lowR.current;

    if (!inverseValid) {
      return {
        experimentId,
        passed: false,
        needsSecondSetting: false,
        score: 50,
        headline: 'Inverse Relationship Not Confirmed',
        explanation: 'At positive constant voltage, higher resistance must produce lower current (I = V / R).',
        issues: [
          {
            componentLabel: 'DC Battery',
            terminalInfo: `${lowR.voltage} V`,
            problem: 'Zero voltage cannot show current change with resistance',
            reason: 'At 0 V, current remains 0.00 A regardless of resistance.',
            expectedConnection: 'Set DC Battery voltage above 0 V (e.g., 12 V), clear trials, and capture two resistance settings.',
          },
        ],
        measurements: null,
        solver,
      };
    }

    return {
      experimentId,
      passed: true,
      needsSecondSetting: false,
      score: 100,
      headline: 'Experiment 3 Completed! Inverse Relationship Confirmed',
      explanation: `At constant ${lowR.voltage} V, increasing resistance from ${lowR.resistance} Ω to ${highR.resistance} Ω reduced electric current from ${lowR.current.toFixed(2)} A to ${highR.current.toFixed(2)} A. This confirms Ohm’s Law (I = V / R): current is inversely proportional to resistance.`,
      issues: [],
      measurements: {
        voltage: solver.voltage,
        resistance: solver.resistorReadings[0].resistance,
        current: solver.ammeterReading,
        settingLow: lowR,
        settingHigh: highR,
      },
      solver,
    };
  }

  // Experiment 1 & Experiment 2 result
  if (!baseCircuitPassed) {
    return {
      experimentId,
      passed: false,
      needsSecondSetting: false,
      score: 0,
      headline: 'Incorrect Circuit Configuration',
      explanation:
        'Review the connection diagnostics below and compare your wiring against the reference diagram.',
      issues: uniqueIssues,
      measurements: null,
      solver,
    };
  }

  const rRes = solver.resistorReadings[0];
  const successExplanation =
    experimentId === 'exp2'
      ? `Battery (${solver.voltage} V), ${ammLabel} (in series), and ${resLabel} (${rRes.resistance} Ω) form a closed loop carrying ${solver.ammeterReading.toFixed(2)} A, while ${vmLabel} is connected in parallel across ${resLabel} to measure its ${solver.voltmeterReading.toFixed(2)} V drop.`
      : `Battery (${solver.voltage} V), ${ammLabel} (connected in series), and ${resLabel} (${rRes.resistance} Ω) form a valid closed single-loop circuit. By Ohm’s Law, I = ${solver.voltage} V / ${rRes.resistance} Ω = ${solver.ammeterReading.toFixed(2)} A.`;

  return {
    experimentId,
    passed: true,
    needsSecondSetting: false,
    score: 100,
    headline:
      experimentId === 'exp2'
        ? 'Experiment 2 Completed! Accurate Series & Parallel Metering'
        : 'Experiment 1 Completed! Valid Closed Series Circuit',
    explanation: successExplanation,
    issues: [],
    measurements: {
      voltage: solver.voltage,
      resistance: rRes.resistance,
      current: solver.ammeterReading,
      voltmeterReading: experimentId === 'exp2' ? solver.voltmeterReading : null,
    },
    solver,
  };
}
