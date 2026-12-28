import { EXPERIMENT_PRESETS, calculateCurrent, formatTwoDecimals } from './calculations';

/**
 * Escape a CSV cell value safely.
 */
function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Trigger a browser CSV file download.
 */
function triggerCsvDownload(filename, rows) {
  const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export the standard Experiment Report CSV containing both preset experiments
 * (Experiment A and Experiment B) plus the active custom configuration if different.
 */
export function downloadExperimentReport(currentVoltage, currentResistance) {
  const expA = EXPERIMENT_PRESETS.A;
  const expB = EXPERIMENT_PRESETS.B;
  const currentA = calculateCurrent(expA.voltage, expA.resistance);
  const currentB = calculateCurrent(expB.voltage, expB.resistance);

  const rows = [
    ['Experiment', 'Voltage (V)', 'Resistance (Ohm)', 'Current (A)', 'Observation'],
    [
      'Experiment A',
      `${expA.voltage} V`,
      `${expA.resistance} Ohm`,
      `${formatTwoDecimals(currentA)} A`,
      'Baseline low resistance at 6 V results in higher current (3.00 A).',
    ],
    [
      'Experiment B',
      `${expB.voltage} V`,
      `${expB.resistance} Ohm`,
      `${formatTwoDecimals(currentB)} A`,
      'Increasing resistance from 2 Ohm to 6 Ohm at constant 6 V reduces current from 3.00 A to 1.00 A.',
    ],
  ];

  const matchesA =
    currentVoltage === expA.voltage && currentResistance === expA.resistance;
  const matchesB =
    currentVoltage === expB.voltage && currentResistance === expB.resistance;

  if (!matchesA && !matchesB) {
    const activeCurrent = calculateCurrent(currentVoltage, currentResistance);
    rows.push([
      'Current Simulator Setting',
      `${currentVoltage} V`,
      `${currentResistance} Ohm`,
      `${formatTwoDecimals(activeCurrent)} A`,
      'Custom learner configuration verifying I = V / R.',
    ]);
  }

  triggerCsvDownload('virtual-lab-x-ohms-law-report.csv', rows);
}

/**
 * Export recorded experiment history entries to CSV.
 */
export function exportHistoryToCSV(historyEntries) {
  const rows = [
    ['Experiment Name', 'Voltage (V)', 'Resistance (Ohm)', 'Calculated Current (A)', 'Date / Time'],
    ...historyEntries.map((entry) => [
      entry.name,
      `${entry.voltage} V`,
      `${entry.resistance} Ohm`,
      `${formatTwoDecimals(entry.current)} A`,
      entry.timestamp,
    ]),
  ];

  triggerCsvDownload('virtual-lab-x-experiment-history.csv', rows);
}
