import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
} from 'recharts';
import { TrendingDown } from 'lucide-react';
import {
  generateCurrentVsResistanceData,
  calculateCurrent,
  formatTwoDecimals,
} from '../utils/calculations';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className="bg-white border border-[#DCE3ED] rounded-md shadow-md px-3 py-2 text-xs">
      <div className="font-semibold text-[#10233F] mb-1 border-b border-[#E6ECF5] pb-1">
        Operating Point
      </div>
      <div className="space-y-0.5 text-[#172B4D]">
        <div>
          <span className="text-[#66758A]">Resistance:</span>{' '}
          <span className="font-semibold text-[#7654D6]">{point.resistance} Ω</span>
        </div>
        <div>
          <span className="text-[#66758A]">Voltage:</span>{' '}
          <span className="font-semibold text-[#1769E0]">{point.voltage} V</span>
        </div>
        <div>
          <span className="text-[#66758A]">Calculated Current:</span>{' '}
          <span className="font-semibold text-[#19A66A]">{formatTwoDecimals(point.current)} A</span>
        </div>
      </div>
    </div>
  );
}

export default function ScientificGraph({ voltage, resistance }) {
  const data = useMemo(() => generateCurrentVsResistanceData(voltage), [voltage]);
  const selectedCurrent = useMemo(
    () => Number(calculateCurrent(voltage, resistance).toFixed(4)),
    [voltage, resistance]
  );

  // Render clearly visible points at regular intervals and at the exact selected resistance
  const renderDot = (props) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null) return null;

    if (payload.resistance === 1 || payload.resistance % 10 === 0) {
      return (
        <circle
          key={`dot-${payload.resistance}`}
          cx={cx}
          cy={cy}
          r={3.2}
          fill="#1769E0"
          stroke="#FFFFFF"
          strokeWidth={1.2}
        />
      );
    }
    return null;
  };

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      {/* Navy Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Graph: Current vs Resistance</h3>
        </div>
        <span className="text-[11px] font-medium text-[#C8D8EE]">
          V = {voltage} V (1 Ω – 100 Ω)
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="w-full h-[265px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 18, left: 4, bottom: 20 }}>
              <CartesianGrid stroke="#E6ECF5" strokeDasharray="3 3" />
              <XAxis
                dataKey="resistance"
                type="number"
                domain={[1, 100]}
                ticks={[1, 20, 40, 60, 80, 100]}
                tick={{ fontSize: 11, fill: '#66758A' }}
                stroke="#B8C4D4"
                label={{
                  value: 'Resistance (Ω)',
                  position: 'insideBottom',
                  offset: -12,
                  style: { fontSize: 12, fontWeight: 600, fill: '#172B4D' },
                }}
              />
              <YAxis
                dataKey="current"
                domain={[0, voltage]}
                tick={{ fontSize: 11, fill: '#66758A' }}
                stroke="#B8C4D4"
                width={42}
                label={{
                  value: 'Current (A)',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 10,
                  style: { fontSize: 12, fontWeight: 600, fill: '#172B4D', textAnchor: 'middle' },
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="current"
                stroke="#1769E0"
                strokeWidth={2.5}
                dot={renderDot}
                activeDot={{ r: 5, fill: '#1769E0', stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
              />
              <ReferenceDot
                x={resistance}
                y={selectedCurrent}
                r={6.5}
                fill="#19A66A"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 pt-2 border-t border-[#E6ECF5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#66758A]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#1769E0] inline-block" />
              <span>I = {voltage} / R curve</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#19A66A] inline-block" />
              <span>
                Selected: ({resistance} Ω, {formatTwoDecimals(selectedCurrent)} A)
              </span>
            </span>
          </div>
          <span>Inverse hyperbolic curve</span>
        </div>
      </div>
    </section>
  );
}
