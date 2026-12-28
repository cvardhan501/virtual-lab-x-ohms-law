/**
 * Automatic circuit evaluation engine for VIRTUAL LAB X Guided Practical Experiments.
 * Validates physical component counts, terminal wiring, series/parallel topology,
 * meter placement, and two-setting Ohm's Law verification without trusting manual UI state.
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
      'Place 1 DC Battery, 1 Resistor, and 1 Ammeter onto the canvas (optional Switch ON).',
      'Connect Battery (+) → Ammeter (+) → Ammeter (−) → Resistor (A) → Resistor (B) → Battery (−).',
      'Ensure no terminals are left disconnected and no short-circuit bypass wires exist.',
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
      'Add 1 Voltmeter onto the canvas.',
      'Connect Voltmeter (+) to one side of the Resistor and Voltmeter (−) to the opposite side (parallel).',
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
      'Click "Record Setting 1" to capture your baseline voltage, resistance, and current.',
      'Keep Battery Voltage unchanged, adjust Resistor resistance to a new value, and click "Record Setting 2" (or "Check My Circuit").',
      'Confirm that increasing resistance decreases the measured electric current.',
    ],
  },
];

/**
 * Count valid wire attachments per terminal ID.
 */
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

/**
 * Collect detailed per-terminal disconnection issues from actual components and wires.
 */
function findUnconnectedTerminalIssues(components, wires, solver, requireVoltmeter) {
  const counts = getTerminalWireCounts(components, wires);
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
        expectedConnection = `Connect ${label} (+) to Resistor R1 (A) and ${label} (−) to Resistor R1 (B) in parallel.`;
      } else if (comp.type === 'ammeter') {
        expectedConnection = `Connect ${label} (+) and ${label} (−) inline (in series) between Battery (+) and Resistor R1.`;
      } else if (comp.type === 'resistor') {
        expectedConnection = `Connect ${label} (A) to the incoming series lead and ${label} (B) back toward Battery (−).`;
      } else if (comp.type === 'battery') {
        expectedConnection = 'Connect Battery (+) to the start of the series loop and Battery (−) to the return wire.';
      }

      issues.push({
        componentLabel: label,
        terminalInfo: termNames,
        problem: `Disconnected terminal(s) on ${label}: ${openTerms.map((t) => t.key).join(', ')}`,
        reason:
          'Electric current requires an unbroken conducting path; any unconnected terminal leaves an open circuit.',
        expectedConnection,
      });
    }
  }
  return issues;
}

/**
 * Compute automatic, non-fakeable checklist state directly from components, wires, and solver.
 */
export function getExperimentChecklist(experimentId, components, wires, options = {}) {
  const { exp3Readings = [] } = options;
  const solver = options.solver || solveCircuit(components, wires);

  const batteries = components.filter((c) => c.type === 'battery');
  const resistors = components.filter((c) => c.type === 'resistor');
  const ammeters = components.filter((c) => c.type === 'ammeter');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');

  const hasOneBattery = batteries.length === 1;
  const hasOneResistor = resistors.length === 1;
  const hasOneAmmeter = ammeters.length === 1;
  const hasOneVoltmeter = voltmeters.length === 1;

  const validSingleSeriesBase =
    hasOneBattery &&
    hasOneResistor &&
    hasOneAmmeter &&
    solver.isCompleteLoop &&
    solver.ammeterConnectedInSeries &&
    solver.status !== 'short_circuit' &&
    solver.status !== 'invalid_ammeter' &&
    solver.status !== 'series_voltmeter' &&
    solver.warnings.length === 0;

  if (experimentId === 'exp1') {
    const steps = [
      { id: 'bat', label: 'Place 1 DC Battery onto the canvas', done: hasOneBattery },
      { id: 'res', label: 'Place 1 Resistor onto the canvas', done: hasOneResistor },
      { id: 'amm', label: 'Place 1 Ammeter onto the canvas', done: hasOneAmmeter },
      {
        id: 'loop',
        label: 'Wire Battery, Ammeter (in series), and Resistor in a closed loop',
        done: validSingleSeriesBase,
      },
    ];
    return { steps, completedCount: steps.filter((s) => s.done).length, totalCount: steps.length };
  }

  if (experimentId === 'exp2') {
    const validParallelVoltmeter =
      validSingleSeriesBase && hasOneVoltmeter && solver.voltmeterConnectedInParallel;
    const steps = [
      {
        id: 'base',
        label: 'Place 1 DC Battery, 1 Resistor, and 1 Ammeter',
        done: hasOneBattery && hasOneResistor && hasOneAmmeter,
      },
      { id: 'vm', label: 'Place 1 Voltmeter onto the canvas', done: hasOneVoltmeter },
      {
        id: 'series',
        label: 'Connect the main loop with the Ammeter in series',
        done: validSingleSeriesBase,
      },
      {
        id: 'parallel_vm',
        label: 'Connect the Voltmeter in parallel across the Resistor',
        done: validParallelVoltmeter,
      },
    ];
    return { steps, completedCount: steps.filter((s) => s.done).length, totalCount: steps.length };
  }

  // Experiment 3: Resistance and Current
  const r1 = exp3Readings[0];
  const r2 = exp3Readings[1];
  const hasTwoValidReadings =
    Boolean(r1 && r2) &&
    r1.voltage === r2.voltage &&
    r1.resistance !== r2.resistance;
  const inverseConfirmed =
    hasTwoValidReadings &&
    ((r2.resistance > r1.resistance && r2.current < r1.current) ||
      (r1.resistance > r2.resistance && r1.current < r2.current));

  const steps = [
    {
      id: 'circuit',
      label: 'Build a valid closed series circuit (1 Battery, 1 Resistor, 1 Series Ammeter)',
      done: validSingleSeriesBase,
    },
    {
      id: 'setting1',
      label: 'Record Setting 1 (baseline voltage, resistance, and current)',
      done: exp3Readings.length >= 1,
    },
    {
      id: 'setting2',
      label: 'Keep voltage constant, change resistance, and record Setting 2',
      done: hasTwoValidReadings,
    },
    {
      id: 'confirm',
      label: 'Confirm increasing resistance decreases current (I ∝ 1/R)',
      done: inverseConfirmed,
    },
  ];
  return { steps, completedCount: steps.filter((s) => s.done).length, totalCount: steps.length };
}

/**
 * Evaluate the actual circuit state against the selected guided experiment.
 * Returns a detailed structured evaluation report for UI & automated testing.
 */
export function evaluateExperimentCircuit(experimentId, components, wires, options = {}) {
  const { exp3Readings = [] } = options;
  const solver = solveCircuit(components, wires);

  const batteries = components.filter((c) => c.type === 'battery');
  const resistors = components.filter((c) => c.type === 'resistor');
  const ammeters = components.filter((c) => c.type === 'ammeter');
  const voltmeters = components.filter((c) => c.type === 'voltmeter');
  const switches = components.filter((c) => c.type === 'switch');

  const requireVoltmeter = experimentId === 'exp2';
  const issues = [];

  // 1. Check required components for single-resistor guided experiments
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
      expectedConnection: 'Add 1 Resistor and connect it in series after the Ammeter.',
    });
  } else if (resistors.length > 1) {
    issues.push({
      componentLabel: 'Resistor',
      terminalInfo: `${resistors.length} resistors found`,
      problem: `Expected 1 Resistor for this guided experiment (found ${resistors.length})`,
      reason: 'Guided Experiments 1–3 focus on single-resistor Ohm’s Law verification.',
      expectedConnection: 'Keep exactly 1 Resistor (R1) wired in series with the Battery and Ammeter.',
    });
  }

  if (ammeters.length === 0) {
    issues.push({
      componentLabel: 'Ammeter',
      terminalInfo: 'Ammeter (+) and (−)',
      problem: 'Missing Ammeter',
      reason: 'An ammeter is required in series to measure circuit current accurately.',
      expectedConnection: 'Add 1 Ammeter and connect Battery (+) → Ammeter (+) → Ammeter (−) → Resistor (A).',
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
        reason: 'Experiment 2 specifically requires measuring voltage drop across the resistor.',
        expectedConnection: 'Add 1 Voltmeter and connect p1 (+) to Resistor R1 (A) and p2 (−) to Resistor R1 (B).',
      });
    } else if (voltmeters.length > 1) {
      issues.push({
        componentLabel: 'Voltmeter',
        terminalInfo: `${voltmeters.length} voltmeters found`,
        problem: `Expected 1 Voltmeter (found ${voltmeters.length})`,
        reason: 'Only one voltmeter is needed across the single resistor.',
        expectedConnection: 'Keep 1 Voltmeter connected in parallel across Resistor R1.',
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
    issues.push({
      componentLabel: solver.statusTitle.includes('R1') ? 'Resistor R1' : 'DC Battery',
      terminalInfo: solver.statusTitle.includes('R1') ? 'R1 (A ↔ B)' : 'Battery (+ ↔ −)',
      problem: solver.statusTitle,
      reason:
        'A zero-resistance wire bypasses the resistor (or shorts battery + directly to −), causing an invalid short circuit.',
      expectedConnection:
        'Remove the bypass wire so current must flow through Resistor R1 between Battery (+) and (−).',
    });
  } else if (solver.status === 'invalid_ammeter') {
    issues.push({
      componentLabel: 'Ammeter A1',
      terminalInfo: 'A1 (in ↔ out)',
      problem: 'Incorrect Ammeter placement (connected in parallel / shorting)',
      reason:
        'An ideal ammeter has near-zero internal resistance. Placing it in parallel across the battery or resistor creates a short circuit.',
      expectedConnection:
        'Wire Ammeter A1 in series: Battery (+) → A1 (+), and A1 (−) → Resistor R1 (A).',
    });
  } else if (solver.status === 'series_voltmeter') {
    issues.push({
      componentLabel: 'Voltmeter V1',
      terminalInfo: 'V1 (p1 ↔ p2)',
      problem: 'Incorrect Voltmeter placement (connected in series)',
      reason:
        'An ideal voltmeter has extremely high internal resistance, which blocks current flow when placed in series.',
      expectedConnection:
        'Remove Voltmeter V1 from the main loop, close the series loop without it, and connect V1 (+) and V1 (−) in parallel across R1 (A and B).',
    });
  } else if (solver.status === 'invalid_battery' || solver.status === 'invalid_resistor') {
    issues.push({
      componentLabel: solver.status === 'invalid_battery' ? 'DC Battery' : 'Resistor R1',
      terminalInfo: 'Component parameter',
      problem: solver.statusTitle,
      reason: solver.statusMessage,
      expectedConnection:
        solver.status === 'invalid_battery'
          ? 'Set Battery voltage to a valid positive value (e.g., 12 V).'
          : 'Set Resistor resistance to a positive value greater than 0 Ω (e.g., 6 Ω).',
    });
  }

  // 3. Check disconnected terminals on all relevant components
  const terminalIssues = findUnconnectedTerminalIssues(
    components,
    wires,
    solver,
    requireVoltmeter || voltmeters.length > 0
  );
  for (const ti of terminalIssues) {
    // Avoid duplicating when component is completely absent
    issues.push(ti);
  }

  // 4. If loop is complete, check series Ammeter & parallel Voltmeter rules specifically
  if (solver.isCompleteLoop) {
    if (ammeters.length === 1 && !solver.ammeterConnectedInSeries) {
      issues.push({
        componentLabel: 'Ammeter A1',
        terminalInfo: 'A1 (in / out)',
        problem: 'Ammeter A1 is not connected in series in the active loop',
        reason:
          'Current must flow through the ammeter to be measured; a bypassed or dangling ammeter reads "---".',
        expectedConnection:
          'Break the main loop wire and insert Ammeter A1 inline: Battery (+) → A1 (+) → A1 (−) → Resistor R1 (A).',
      });
    }

    if (requireVoltmeter && voltmeters.length === 1 && !solver.voltmeterConnectedInParallel) {
      const vmReading = solver.voltmeterReadings[0];
      const sameNode = Boolean(vmReading?.sameNode);
      issues.push({
        componentLabel: 'Voltmeter V1',
        terminalInfo: sameNode ? 'V1 (p1 & p2 on same node)' : 'V1 (p1 / p2)',
        problem: sameNode
          ? 'Both Voltmeter leads are connected to the same side of Resistor R1 (0.00 V)'
          : 'Voltmeter V1 is not connected in parallel across Resistor R1',
        reason:
          'A voltmeter measures potential difference between two distinct points across a component.',
        expectedConnection:
          'Connect Voltmeter V1 (+) to Resistor R1 (A) and Voltmeter V1 (−) to Resistor R1 (B).',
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
      expectedConnection:
        'Wire Battery (+) → Ammeter (+) → Ammeter (−) → Resistor (A) → Resistor (B) → Battery (−).',
    });
  }

  // Deduplicate identical problem messages cleanly
  const uniqueIssues = [];
  const seen = new Set();
  for (const item of issues) {
    const key = `${item.componentLabel}|${item.problem}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueIssues.push(item);
    }
  }

  // Base circuit validity for Exp 1, 2, 3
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

    // Build effective pair of readings: use recorded readings, or if 1 reading is recorded and current live setting differs, treat live as Setting 2!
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
        explanation: `Your series circuit is valid (${solver.voltage} V, ${solver.resistorReadings[0].resistance} Ω → ${solver.ammeterReading.toFixed(2)} A). Click "Capture Setting 1", then change the Resistor value at the same voltage and capture Setting 2 to complete Experiment 3.`,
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
        explanation: `Setting 1 recorded (${effectiveReadings[0].voltage} V, ${effectiveReadings[0].resistance} Ω → ${effectiveReadings[0].current.toFixed(2)} A). Select Resistor R1, change its resistance while keeping Battery at ${effectiveReadings[0].voltage} V, and click "Check My Circuit" again.`,
        issues: [
          {
            componentLabel: 'Resistor R1',
            terminalInfo: `Currently ${solver.resistorReadings[0].resistance} Ω`,
            problem: 'Second resistance setting not yet tested',
            reason:
              'Experiment 3 requires comparing current at two different resistances under constant voltage.',
            expectedConnection: `Change Resistor R1 to a value other than ${effectiveReadings[0].resistance} Ω while keeping Battery at ${effectiveReadings[0].voltage} V.`,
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
        explanation: `Setting 1 used ${s1.voltage} V while Setting 2 used ${s2.voltage} V. To isolate the effect of resistance on current, keep Battery Voltage constant across both readings.`,
        issues: [
          {
            componentLabel: 'DC Battery',
            terminalInfo: `${s1.voltage} V vs ${s2.voltage} V`,
            problem: 'Voltage changed between Setting 1 and Setting 2',
            reason: 'Changing both voltage and resistance prevents observing the pure inverse relationship I ∝ 1/R.',
            expectedConnection: `Set DC Battery back to ${s1.voltage} V (or reset settings) and vary only Resistor R1.`,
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
        explanation: `Both settings used ${s1.resistance} Ω. Adjust Resistor R1 to a different resistance value for Setting 2.`,
        issues: [
          {
            componentLabel: 'Resistor R1',
            terminalInfo: `${s1.resistance} Ω`,
            problem: 'Setting 1 and Setting 2 have identical resistance',
            reason: 'Comparing two identical resistances produces identical current.',
            expectedConnection: `Change Resistor R1 to a different value (e.g., double it from ${s1.resistance} Ω to ${Math.min(100, s1.resistance * 2)} Ω).`,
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
        explanation: 'Expected higher resistance to produce lower current at constant voltage.',
        issues: [],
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
      ? `Battery (${solver.voltage} V), Ammeter A1 (in series), and Resistor R1 (${rRes.resistance} Ω) form a closed loop carrying ${solver.ammeterReading.toFixed(2)} A, while Voltmeter V1 is connected in parallel across R1 to accurately measure its ${solver.voltmeterReading.toFixed(2)} V drop.`
      : `Battery (${solver.voltage} V), Ammeter A1 (connected in series), and Resistor R1 (${rRes.resistance} Ω) form a valid closed single-loop circuit. By Ohm’s Law, I = ${solver.voltage} V / ${rRes.resistance} Ω = ${solver.ammeterReading.toFixed(2)} A.`;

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
