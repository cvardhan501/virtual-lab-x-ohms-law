/**
 * Scientific calculations and presets for Ohm's Law (V = I × R)
 * Assumes an ideal ohmic resistor and negligible internal/wire resistance.
 */

export const VOLTAGE_MIN = 1;
export const VOLTAGE_MAX = 12;
export const VOLTAGE_DEFAULT = 6;

export const RESISTANCE_MIN = 1;
export const RESISTANCE_MAX = 100;
export const RESISTANCE_DEFAULT = 2;

export const EXPERIMENT_PRESETS = {
  A: {
    id: 'A',
    name: 'Experiment A',
    voltage: 6,
    resistance: 2,
    description: 'Low resistance (6 V, 2 Ω → 3.00 A)',
  },
  B: {
    id: 'B',
    name: 'Experiment B',
    voltage: 6,
    resistance: 6,
    description: 'Higher resistance (6 V, 6 Ω → 1.00 A)',
  },
};

/**
 * Clamp resistance >= 1 to guarantee resistance never becomes zero.
 */
export function sanitizeResistance(resistance) {
  const num = Number(resistance);
  if (!Number.isFinite(num) || num < RESISTANCE_MIN) {
    return RESISTANCE_MIN;
  }
  return Math.min(RESISTANCE_MAX, num);
}

/**
 * Calculate electric current I = V / R in Amperes.
 */
export function calculateCurrent(voltage, resistance) {
  const safeV = Math.max(VOLTAGE_MIN, Math.min(VOLTAGE_MAX, Number(voltage) || VOLTAGE_DEFAULT));
  const safeR = sanitizeResistance(resistance);
  return safeV / safeR;
}

/**
 * Calculate voltage V = I * R in Volts.
 */
export function calculateVoltage(current, resistance) {
  return Number(current) * sanitizeResistance(resistance);
}

/**
 * Calculate resistance R = V / I in Ohms.
 */
export function calculateResistance(voltage, current) {
  if (!Number.isFinite(current) || current <= 0) {
    return RESISTANCE_MIN;
  }
  return Number(voltage) / Number(current);
}

/**
 * Format numeric measurement to two decimal places.
 */
export function formatTwoDecimals(value) {
  return Number(value).toFixed(2);
}

/**
 * Identify whether current settings match a named preset experiment.
 */
export function getActivePreset(voltage, resistance) {
  if (voltage === EXPERIMENT_PRESETS.A.voltage && resistance === EXPERIMENT_PRESETS.A.resistance) {
    return 'A';
  }
  if (voltage === EXPERIMENT_PRESETS.B.voltage && resistance === EXPERIMENT_PRESETS.B.resistance) {
    return 'B';
  }
  return null;
}

/**
 * Generate I vs R curve points for resistance from 1 Ω to 100 Ω at the given voltage.
 */
export function generateCurrentVsResistanceData(voltage) {
  const data = [];
  for (let r = RESISTANCE_MIN; r <= RESISTANCE_MAX; r += 1) {
    const current = Number(calculateCurrent(voltage, r).toFixed(4));
    data.push({
      resistance: r,
      voltage,
      current,
    });
  }
  return data;
}

/**
 * Generate scientific observation text adapting to the learner's parameter changes.
 */
export function getObservationDetails(voltage, resistance, prevVoltage, prevResistance) {
  const current = calculateCurrent(voltage, resistance);
  const preset = getActivePreset(voltage, resistance);

  const voltageChanged = prevVoltage !== null && voltage !== prevVoltage;
  const resistanceChanged = prevResistance !== null && resistance !== prevResistance;

  let primaryObservation = 'At constant voltage, electric current decreases when resistance increases.';
  let changeSummary = '';

  if (voltageChanged && !resistanceChanged) {
    primaryObservation = 'When voltage increases, current increases.';
    changeSummary =
      voltage > prevVoltage
        ? `Voltage increased from ${prevVoltage} V to ${voltage} V at constant ${resistance} Ω, increasing current to ${formatTwoDecimals(current)} A.`
        : `Voltage decreased from ${prevVoltage} V to ${voltage} V at constant ${resistance} Ω, decreasing current to ${formatTwoDecimals(current)} A.`;
  } else if (resistanceChanged && !voltageChanged) {
    primaryObservation = 'When resistance increases, current decreases.';
    changeSummary =
      resistance > prevResistance
        ? `Resistance increased from ${prevResistance} Ω to ${resistance} Ω at constant ${voltage} V, reducing current to ${formatTwoDecimals(current)} A.`
        : `Resistance decreased from ${prevResistance} Ω to ${resistance} Ω at constant ${voltage} V, increasing current to ${formatTwoDecimals(current)} A.`;
  } else if (voltageChanged && resistanceChanged) {
    primaryObservation = "Current depends on both voltage and resistance according to Ohm's Law.";
    changeSummary = `Both voltage (${prevVoltage} V → ${voltage} V) and resistance (${prevResistance} Ω → ${resistance} Ω) changed, yielding ${formatTwoDecimals(current)} A.`;
  } else if (preset === 'A') {
    primaryObservation = 'When resistance increases, current decreases.';
    changeSummary = `Experiment A baseline: ${voltage} V across ${resistance} Ω produces ${formatTwoDecimals(current)} A.`;
  } else if (preset === 'B') {
    primaryObservation = 'When resistance increases, current decreases.';
    changeSummary = `Experiment B comparison: tripling resistance to ${resistance} Ω at ${voltage} V reduces current to one-third (${formatTwoDecimals(current)} A).`;
  } else {
    changeSummary = `At ${voltage} V and ${resistance} Ω, the circuit draws ${formatTwoDecimals(current)} A.`;
  }

  return {
    primaryObservation,
    changeSummary,
    conclusion: 'At constant voltage, electric current is inversely proportional to resistance.',
  };
}
