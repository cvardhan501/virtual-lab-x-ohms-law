import React from 'react';
import { Table2, Download } from 'lucide-react';
import {
  EXPERIMENT_PRESETS,
  calculateCurrent,
  formatTwoDecimals,
  getActivePreset,
} from '../utils/calculations';
import { downloadExperimentReport } from '../utils/exportCSV';

export default function ComparisonTable({
  voltage,
  resistance,
  onSelectExperimentA,
  onSelectExperimentB,
}) {
  const activePreset = getActivePreset(voltage, resistance);

  const rows = [
    {
      key: 'A',
      label: 'A',
      voltage: EXPERIMENT_PRESETS.A.voltage,
      resistance: EXPERIMENT_PRESETS.A.resistance,
      current: calculateCurrent(EXPERIMENT_PRESETS.A.voltage, EXPERIMENT_PRESETS.A.resistance),
      onSelect: onSelectExperimentA,
    },
    {
      key: 'B',
      label: 'B',
      voltage: EXPERIMENT_PRESETS.B.voltage,
      resistance: EXPERIMENT_PRESETS.B.resistance,
      current: calculateCurrent(EXPERIMENT_PRESETS.B.voltage, EXPERIMENT_PRESETS.B.resistance),
      onSelect: onSelectExperimentB,
    },
  ];

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
      {/* Navy Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Table2 className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Experiment Comparison</h3>
        </div>
        <button
          type="button"
          onClick={() => downloadExperimentReport(voltage, resistance)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold bg-[#1769E0] hover:bg-[#145BC4] text-white transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Experiment Report</span>
        </button>
      </div>

      <div className="p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-[#DCE3ED] text-left text-xs font-semibold uppercase tracking-wider text-[#66758A]">
                <th className="py-2.5 px-3">Experiment</th>
                <th className="py-2.5 px-3">Voltage</th>
                <th className="py-2.5 px-3">Resistance</th>
                <th className="py-2.5 px-3">Current</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECF5]">
              {rows.map((row) => {
                const isSelected = activePreset === row.key;
                return (
                  <tr
                    key={row.key}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#EAF3FF]' : 'hover:bg-[#F9FBFD]'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold text-[#10233F]">
                      <div className="flex items-center gap-2">
                        <span>{row.label}</span>
                        {isSelected && (
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#1769E0] text-white">
                            Active
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[#172B4D] font-medium">{row.voltage} V</td>
                    <td className="py-2.5 px-3 text-[#7654D6] font-medium">{row.resistance} Ω</td>
                    <td className="py-2.5 px-3 text-[#19A66A] font-bold">
                      {formatTwoDecimals(row.current)} A
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={row.onSelect}
                        className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                          isSelected
                            ? 'bg-[#1769E0] text-white border-[#1769E0]'
                            : 'bg-white text-[#1769E0] border-[#BFD7F8] hover:bg-[#EAF3FF]'
                        }`}
                      >
                        {isSelected ? 'Selected' : `Load ${row.label}`}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-[#66758A] bg-[#F5F7FA] border border-[#E6ECF5] rounded px-3 py-2">
          Compare the two settings to understand how resistance affects electric current when
          voltage is constant.
        </p>
      </div>
    </section>
  );
}
