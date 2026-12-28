import React from 'react';
import { History as HistoryIcon, Download, Trash2, FlaskConical } from 'lucide-react';
import { formatTwoDecimals } from '../utils/calculations';
import { exportHistoryToCSV } from '../utils/exportCSV';

export default function History({ history, onClearHistory, onGoToLab }) {
  const hasEntries = history.length > 0;

  return (
    <div className="space-y-5">
      {/* Page Banner */}
      <section className="bg-[#EAF3FF] border border-[#DCE3ED] rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#1769E0] text-white flex items-center justify-center shrink-0 mt-0.5">
            <HistoryIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#10233F]">Experiment History</h2>
            <p className="text-sm text-[#18365B] mt-0.5">
              Recorded simulation runs saved locally in your browser via localStorage.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasEntries}
            onClick={() => exportHistoryToCSV(history)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
              hasEntries
                ? 'bg-[#1769E0] hover:bg-[#145BC4] text-white'
                : 'bg-[#DCE3ED] text-[#66758A] cursor-not-allowed'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export History to CSV</span>
          </button>

          <button
            type="button"
            disabled={!hasEntries}
            onClick={onClearHistory}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
              hasEntries
                ? 'bg-white border-[#E5B8B8] text-[#B83232] hover:bg-[#FDF0F0]'
                : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </section>

      {/* History Table Card */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-wide">Recorded Runs</h3>
          <span className="text-xs text-[#C8D8EE]">{history.length} total</span>
        </div>

        {hasEntries ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#DCE3ED] text-left text-xs font-semibold uppercase tracking-wider text-[#66758A]">
                  <th className="py-3 px-4">Experiment Name</th>
                  <th className="py-3 px-4">Voltage</th>
                  <th className="py-3 px-4">Resistance</th>
                  <th className="py-3 px-4">Calculated Current</th>
                  <th className="py-3 px-4">Date / Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECF5]">
                {history.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F9FBFD]">
                    <td className="py-3 px-4 font-semibold text-[#10233F]">{entry.name}</td>
                    <td className="py-3 px-4 font-medium text-[#1769E0]">{entry.voltage} V</td>
                    <td className="py-3 px-4 font-medium text-[#7654D6]">{entry.resistance} Ω</td>
                    <td className="py-3 px-4 font-bold text-[#19A66A]">
                      {formatTwoDecimals(entry.current)} A
                    </td>
                    <td className="py-3 px-4 text-xs text-[#66758A]">{entry.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 px-6 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-full bg-[#EAF3FF] border border-[#C6D8F2] text-[#1769E0] flex items-center justify-center mx-auto mb-3">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h4 className="text-base font-bold text-[#10233F]">No Experiments Recorded Yet</h4>
            <p className="text-xs text-[#66758A] mt-1.5 leading-relaxed">
              Run <strong>Experiment A</strong>, <strong>Experiment B</strong>, or click{' '}
              <strong>Save Run</strong> in the Ohm&apos;s Law Lab to record real experimental data.
            </p>
            <button
              type="button"
              onClick={onGoToLab}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-[#1769E0] hover:bg-[#145BC4] text-white transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Go to Ohm&apos;s Law Lab</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
