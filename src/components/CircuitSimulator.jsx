import React, { useState } from 'react';
import { Zap, Play, Pause } from 'lucide-react';
import { formatTwoDecimals } from '../utils/calculations';

export default function CircuitSimulator({ voltage, resistance, current }) {
  const [isRunning, setIsRunning] = useState(true);

  // Decorative animation speed scaled from calculated current (strictly visual)
  const flowDurationSeconds = Math.max(0.45, Math.min(2.8, 2.2 / Math.sqrt(Math.max(current, 0.1))));

  // Resistor stroke intensity scales subtly with resistance
  const resistorStrokeColor = resistance >= 50 ? '#124EB0' : '#1769E0';

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      {/* Navy Card Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Circuit Simulator</h3>
        </div>
        <button
          type="button"
          onClick={() => setIsRunning((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded bg-[#18365B] hover:bg-[#1E4472] text-[#EAF3FF] border border-[#2C5282] transition-colors"
          title={isRunning ? 'Pause decorative current indicator' : 'Resume decorative current indicator'}
        >
          {isRunning ? (
            <>
              <Pause className="w-3 h-3" />
              <span>Flow Active</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              <span>Flow Paused</span>
            </>
          )}
        </button>
      </div>

      {/* SVG Circuit Canvas */}
      <div className="p-4 flex-1 flex flex-col justify-between bg-white">
        <div className="w-full flex items-center justify-center">
          <svg
            viewBox="0 0 540 300"
            className="w-full max-w-[540px] h-auto select-none"
            role="img"
            aria-label={`Electrical circuit diagram showing ${formatTwoDecimals(voltage)} volt battery, ammeter in series reading ${formatTwoDecimals(current)} amperes, ${formatTwoDecimals(resistance)} ohm resistor, and voltmeter connected in parallel across the resistor.`}
          >
            {/* Subtle engineering grid background */}
            <defs>
              <pattern id="circuitGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#F1F4F9"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect x="8" y="8" width="524" height="284" rx="6" fill="url(#circuitGrid)" stroke="#E6ECF5" />

            {/* MAIN SERIES LOOP WIRES (Dark Navy #10233F) */}
            {/* Top wire: Battery (+) -> Ammeter -> Resistor top */}
            <line x1="92" y1="56" x2="178" y2="56" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="226" y1="56" x2="312" y2="56" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />

            {/* Left vertical branch: Battery top & bottom leads */}
            <line x1="92" y1="56" x2="92" y2="128" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="92" y1="184" x2="92" y2="246" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />

            {/* Right resistor branch: Top corner -> Resistor -> Bottom corner */}
            <line x1="312" y1="56" x2="312" y2="108" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="312" y1="202" x2="312" y2="246" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />

            {/* Bottom return wire: Resistor bottom -> Battery (-) */}
            <line x1="312" y1="246" x2="92" y2="246" stroke="#10233F" strokeWidth="3.2" strokeLinecap="round" />

            {/* DECORATIVE CURRENT-FLOW INDICATOR (Along main series loop only) */}
            {isRunning && (
              <path
                d="M 92 124 L 92 56 L 176 56 M 228 56 L 312 56 L 312 106 M 312 204 L 312 246 L 92 246 L 92 188"
                fill="none"
                stroke="#19A66A"
                strokeWidth="2.5"
                strokeDasharray="6 14"
                strokeLinecap="round"
                className="circuit-flow-animate"
                style={{ '--flow-duration': `${flowDurationSeconds.toFixed(2)}s` }}
              />
            )}

            {/* Conventional Current Direction Arrows */}
            <polygon points="145,50 156,56 145,62" fill="#19A66A" />
            <polygon points="205,240 194,246 205,252" fill="#19A66A" />
            <text x="148" y="42" textAnchor="middle" fontSize="11" fontWeight="600" fill="#19A66A">
              I = {formatTwoDecimals(current)} A →
            </text>

            {/* PARALLEL VOLTMETER BRANCH (Connected across the Resistor) */}
            {/* Junction nodes on resistor branch */}
            <circle cx="312" cy="84" r="4.5" fill="#10233F" />
            <circle cx="312" cy="226" r="4.5" fill="#10233F" />

            {/* Parallel connecting leads */}
            <polyline
              points="312,84 430,84 430,127"
              fill="none"
              stroke="#10233F"
              strokeWidth="2.6"
              strokeDasharray="none"
            />
            <polyline
              points="430,175 430,226 312,226"
              fill="none"
              stroke="#10233F"
              strokeWidth="2.6"
            />

            {/* VOLTMETER (Parallel across resistor) */}
            <g>
              <circle
                cx="430"
                cy="151"
                r="24"
                fill="#FFFFFF"
                stroke="#1769E0"
                strokeWidth="3"
              />
              <text
                x="430"
                y="158"
                textAnchor="middle"
                fontSize="19"
                fontWeight="700"
                fill="#10233F"
              >
                V
              </text>
              <rect
                x="396"
                y="180"
                width="68"
                height="28"
                rx="3"
                fill="#FFFFFF"
                fillOpacity="0.96"
              />
              <text
                x="430"
                y="192"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#66758A"
              >
                Voltmeter
              </text>
              <text
                x="430"
                y="204"
                textAnchor="middle"
                fontSize="10"
                fontWeight="500"
                fill="#66758A"
              >
                (Parallel)
              </text>
              {/* Live Voltage Readout Pill */}
              <rect
                x="390"
                y="96"
                width="80"
                height="22"
                rx="4"
                fill="#EAF3FF"
                stroke="#BFD7F8"
              />
              <text
                x="430"
                y="111"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#1769E0"
              >
                {formatTwoDecimals(voltage)} V
              </text>
            </g>

            {/* AMMETER (In series on top wire) */}
            <g>
              <circle
                cx="202"
                cy="56"
                r="24"
                fill="#FFFFFF"
                stroke="#19A66A"
                strokeWidth="3"
              />
              <text
                x="202"
                y="63"
                textAnchor="middle"
                fontSize="19"
                fontWeight="700"
                fill="#10233F"
              >
                A
              </text>
              {/* Live Current Readout Pill */}
              <rect
                x="162"
                y="88"
                width="80"
                height="22"
                rx="4"
                fill="#EAF8F1"
                stroke="#B5E6CE"
              />
              <text
                x="202"
                y="103"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#19A66A"
              >
                {formatTwoDecimals(current)} A
              </text>
              <text
                x="202"
                y="124"
                textAnchor="middle"
                fontSize="10"
                fontWeight="500"
                fill="#66758A"
              >
                Ammeter (Series)
              </text>
            </g>

            {/* CONVENTIONAL BATTERY (DC Source) */}
            <g>
              {/* Positive long plate */}
              <line x1="66" y1="128" x2="118" y2="128" stroke="#10233F" strokeWidth="3.5" strokeLinecap="round" />
              {/* Negative short thick plate */}
              <line x1="78" y1="142" x2="106" y2="142" stroke="#10233F" strokeWidth="5.5" strokeLinecap="round" />
              {/* Second cell pair for conventional multi-cell battery look */}
              <line x1="66" y1="162" x2="118" y2="162" stroke="#10233F" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="78" y1="176" x2="106" y2="176" stroke="#10233F" strokeWidth="5.5" strokeLinecap="round" />

              {/* Positive and Negative terminal symbols */}
              <text x="53" y="124" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1769E0">
                +
              </text>
              <text x="53" y="191" textAnchor="middle" fontSize="20" fontWeight="700" fill="#10233F">
                −
              </text>

              {/* Battery Label & Live Voltage */}
              <text x="50" y="152" textAnchor="end" fontSize="11" fontWeight="600" fill="#172B4D">
                Battery
              </text>
              <text x="50" y="167" textAnchor="end" fontSize="11" fontWeight="700" fill="#1769E0">
                {voltage} V
              </text>
            </g>

            {/* BLUE RESISTOR (Zigzag IEEE/ANSI standard symbol) */}
            <g>
              {/* White backing so grid doesn't distract behind zigzag */}
              <rect x="294" y="108" width="36" height="94" fill="#FFFFFF" fillOpacity="0.85" rx="4" />
              <polyline
                points="312,108 312,116 325,123 299,136 325,149 299,162 325,175 299,188 312,195 312,202"
                fill="none"
                stroke={resistorStrokeColor}
                strokeWidth="3.6"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* Resistance Value Label near Resistor */}
              <rect
                x="234"
                y="142"
                width="62"
                height="24"
                rx="4"
                fill="#F3F0FC"
                stroke="#D4C7F7"
              />
              <text
                x="265"
                y="158"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#7654D6"
              >
                {resistance} Ω
              </text>
              <text
                x="265"
                y="136"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#172B4D"
              >
                Resistor (R)
              </text>
            </g>
          </svg>
        </div>

        {/* Ideal Resistor Simulation Note */}
        <div className="mt-2 pt-2.5 border-t border-[#E6ECF5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#66758A]">
          <span>Virtual circuit – ideal resistor simulation.</span>
          <span>Ammeter in series • Voltmeter in parallel across R</span>
        </div>
      </div>
    </section>
  );
}
