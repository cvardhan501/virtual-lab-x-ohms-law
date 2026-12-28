import React from 'react';

/**
 * Clean textbook SVG reference diagrams shown in detailed feedback when a learner's
 * guided experiment circuit has wiring or meter-placement errors.
 * Note: Educational guide only — learners may place components anywhere on the canvas.
 */
export default function ReferenceCircuitDiagram({ experimentId }) {
  const showVoltmeter = experimentId === 'exp2';
  const caption =
    experimentId === 'exp2'
      ? 'Reference: Ammeter in series + Voltmeter in parallel across Resistor'
      : experimentId === 'exp3'
        ? 'Reference: Series circuit with adjustable Resistor and series Ammeter'
        : 'Reference: Basic closed series loop with Battery, series Ammeter, and Resistor';

  return (
    <div className="bg-white border border-[#DCE3ED] rounded-md p-3">
      <div className="text-[11px] font-bold uppercase tracking-wider text-[#18365B] mb-2">
        Correct Circuit Reference Diagram
      </div>

      <svg
        viewBox="0 0 380 205"
        className="w-full max-w-[360px] h-auto mx-auto bg-[#F9FBFD] rounded border border-[#E6ECF5]"
        role="img"
        aria-label={caption}
      >
        {/* Main series loop */}
        <line x1="65" y1="42" x2="142" y2="42" stroke="#10233F" strokeWidth="2.5" />
        <line x1="186" y1="42" x2="242" y2="42" stroke="#10233F" strokeWidth="2.5" />
        <line x1="242" y1="42" x2="242" y2="72" stroke="#10233F" strokeWidth="2.5" />
        <line x1="242" y1="138" x2="242" y2="168" stroke="#10233F" strokeWidth="2.5" />
        <line x1="242" y1="168" x2="65" y2="168" stroke="#10233F" strokeWidth="2.5" />
        <line x1="65" y1="42" x2="65" y2="88" stroke="#10233F" strokeWidth="2.5" />
        <line x1="65" y1="122" x2="65" y2="168" stroke="#10233F" strokeWidth="2.5" />

        {/* Conventional Current Direction Arrows */}
        <polygon points="106,37 115,42 106,47" fill="#19A66A" />
        <text x="108" y="30" fontSize="9.5" fontWeight="700" fill="#19A66A" textAnchor="middle">
          I →
        </text>
        <polygon points="158,163 149,168 158,173" fill="#19A66A" />
        <text x="154" y="185" fontSize="9.5" fontWeight="700" fill="#19A66A" textAnchor="middle">
          ← I
        </text>

        {/* Battery */}
        <line x1="48" y1="88" x2="82" y2="88" stroke="#1769E0" strokeWidth="3" />
        <line x1="56" y1="99" x2="74" y2="99" stroke="#10233F" strokeWidth="4" />
        <line x1="48" y1="111" x2="82" y2="111" stroke="#1769E0" strokeWidth="3" />
        <line x1="56" y1="122" x2="74" y2="122" stroke="#10233F" strokeWidth="4" />
        <text x="38" y="88" fontSize="13" fontWeight="700" fill="#1769E0" textAnchor="middle">+</text>
        <text x="38" y="128" fontSize="14" fontWeight="700" fill="#10233F" textAnchor="middle">−</text>
        <text x="36" y="109" fontSize="9.5" fontWeight="600" fill="#172B4D" textAnchor="end">DC</text>

        {/* Ammeter in series */}
        <circle cx="164" cy="42" r="18" fill="#FFFFFF" stroke="#19A66A" strokeWidth="2.5" />
        <text x="164" y="47" fontSize="14" fontWeight="700" fill="#10233F" textAnchor="middle">A</text>
        <text x="164" y="72" fontSize="9.5" fontWeight="600" fill="#126E47" textAnchor="middle">
          Ammeter (Series)
        </text>

        {/* Resistor */}
        <polyline
          points="242,72 242,79 252,85 232,95 252,105 232,115 252,125 242,131 242,138"
          fill="none"
          stroke="#1769E0"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <text x="218" y="108" fontSize="10" fontWeight="700" fill="#7654D6" textAnchor="end">
          R1
        </text>

        {/* Parallel Voltmeter for Exp 2 */}
        {showVoltmeter && (
          <g>
            <circle cx="242" cy="58" r="3.5" fill="#10233F" />
            <circle cx="242" cy="152" r="3.5" fill="#10233F" />
            <polyline points="242,58 326,58 326,86" fill="none" stroke="#10233F" strokeWidth="2.2" />
            <polyline points="326,124 326,152 242,152" fill="none" stroke="#10233F" strokeWidth="2.2" />
            <circle cx="326" cy="105" r="18" fill="#FFFFFF" stroke="#1769E0" strokeWidth="2.5" />
            <text x="326" y="110" fontSize="14" fontWeight="700" fill="#10233F" textAnchor="middle">
              V
            </text>
            <rect x="288" y="128" width="76" height="16" rx="3" fill="#FFFFFF" />
            <text x="326" y="139" fontSize="9" fontWeight="600" fill="#1769E0" textAnchor="middle">
              Voltmeter (Parallel)
            </text>
          </g>
        )}
      </svg>

      <p className="text-[11px] text-[#66758A] text-center mt-2">{caption}</p>
    </div>
  );
}
