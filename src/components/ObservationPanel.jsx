import React from 'react';
import { Lightbulb, CheckCircle2 } from 'lucide-react';
import { getObservationDetails } from '../utils/calculations';

export default function ObservationPanel({ voltage, resistance, prevVoltage, prevResistance }) {
  const { primaryObservation, changeSummary, conclusion } = getObservationDetails(
    voltage,
    resistance,
    prevVoltage,
    prevResistance
  );

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      {/* Navy Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-[#FFD166]" />
        <h3 className="text-sm font-semibold tracking-wide">Key Insights</h3>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          {/* Dynamic Primary Observation */}
          <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded-md p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1769E0]">
              Live Observation
            </div>
            <p className="text-sm font-semibold text-[#10233F] mt-1">{primaryObservation}</p>
            <p className="text-xs text-[#18365B] mt-1 leading-relaxed">{changeSummary}</p>
          </div>

          {/* Core Scientific Rules */}
          <ul className="space-y-2 text-xs text-[#172B4D]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1769E0] shrink-0 mt-0.5" />
              <span>
                <strong>Constant Voltage:</strong> When resistance increases, current decreases.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1769E0] shrink-0 mt-0.5" />
              <span>
                <strong>Constant Resistance:</strong> When voltage increases, current increases.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1769E0] shrink-0 mt-0.5" />
              <span>
                <strong>Combined Changes:</strong> Current depends on both voltage and resistance
                according to Ohm&apos;s Law (I = V / R).
              </span>
            </li>
          </ul>
        </div>

        {/* Conclusion Box */}
        <div className="bg-[#EAF8F1] border border-[#BDE8D2] rounded-md p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#126E47]">
            Conclusion
          </div>
          <p className="text-xs font-semibold text-[#10233F] mt-1 leading-relaxed">{conclusion}</p>
        </div>
      </div>
    </section>
  );
}
