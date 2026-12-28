import React from 'react';
import { Zap, Activity, Gauge } from 'lucide-react';
import { formatTwoDecimals } from '../utils/calculations';

export default function MeasurementCards({ voltage, resistance, current }) {
  return (
    <section aria-label="Live Circuit Measurements" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* CARD 1: VOLTAGE (Blue Accent) */}
      <div className="bg-[#EAF3FF] border border-[#C6D8F2] border-l-4 border-l-[#1769E0] rounded-lg p-4 flex items-center gap-3.5 shadow-sm">
        <div className="w-10 h-10 rounded-lg bg-white border border-[#C6D8F2] flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-[#1769E0]" />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-[#18365B]">
            Voltage
          </div>
          <div className="text-2xl font-bold text-[#10233F] leading-tight mt-0.5">
            {formatTwoDecimals(voltage)} V
          </div>
          <div className="text-xs text-[#66758A] mt-0.5">Electric Potential</div>
        </div>
      </div>

      {/* CARD 2: RESISTANCE (Purple Accent) */}
      <div className="bg-[#F5F2FD] border border-[#DDD4F7] border-l-4 border-l-[#7654D6] rounded-lg p-4 flex items-center gap-3.5 shadow-sm">
        <div className="w-10 h-10 rounded-lg bg-white border border-[#DDD4F7] flex items-center justify-center shrink-0">
          <Gauge className="w-5 h-5 text-[#7654D6]" />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-[#49328E]">
            Resistance
          </div>
          <div className="text-2xl font-bold text-[#10233F] leading-tight mt-0.5">
            {formatTwoDecimals(resistance)} Ω
          </div>
          <div className="text-xs text-[#66758A] mt-0.5">Opposition to Current</div>
        </div>
      </div>

      {/* CARD 3: CURRENT (Green Accent) */}
      <div className="bg-[#EAF8F1] border border-[#BDE8D2] border-l-4 border-l-[#19A66A] rounded-lg p-4 flex items-center gap-3.5 shadow-sm">
        <div className="w-10 h-10 rounded-lg bg-white border border-[#BDE8D2] flex items-center justify-center shrink-0">
          <Activity className="w-5 h-5 text-[#19A66A]" />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-[#126E47]">
            Current
          </div>
          <div className="text-2xl font-bold text-[#10233F] leading-tight mt-0.5">
            {formatTwoDecimals(current)} A
          </div>
          <div className="text-xs text-[#66758A] mt-0.5">Flowing Current</div>
        </div>
      </div>
    </section>
  );
}
