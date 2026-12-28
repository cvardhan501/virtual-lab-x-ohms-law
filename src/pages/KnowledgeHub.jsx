import React from 'react';
import { BookOpen, Zap, Gauge, Activity, GitCompareArrows } from 'lucide-react';
import Quiz from '../components/Quiz';

export default function KnowledgeHub() {
  return (
    <div className="space-y-6">
      {/* Page Intro Banner */}
      <section className="bg-[#EAF3FF] border border-[#DCE3ED] rounded-lg px-5 py-4 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#1769E0] text-white flex items-center justify-center shrink-0 mt-0.5">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#10233F]">Knowledge Hub: Understanding Ohm&apos;s Law</h2>
          <p className="text-sm text-[#18365B] mt-0.5">
            Learn the core physics principles, standard SI units, circuit behavior, and test your
            understanding with the interactive quiz.
          </p>
        </div>
      </section>

      {/* Core Concept + Formula Triangle Illustration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5">
            <h3 className="text-sm font-semibold tracking-wide">What is Ohm&apos;s Law?</h3>
          </div>
          <div className="p-5 space-y-4 text-sm text-[#172B4D] leading-relaxed">
            <p>
              Ohm&apos;s Law describes the relationship between voltage, current and resistance in
              an electrical circuit. Formulated by German physicist Georg Simon Ohm, it states that
              the current flowing through an ideal ohmic conductor is directly proportional to the
              applied voltage across it and inversely proportional to its resistance.
            </p>
            <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded-md p-4 text-center">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#18365B]">
                Fundamental Formula
              </div>
              <div className="text-2xl font-bold text-[#10233F] mt-1">V = I × R</div>
              <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs font-medium text-[#18365B]">
                <span>I = V / R (Current)</span>
                <span>•</span>
                <span>R = V / I (Resistance)</span>
              </div>
            </div>
          </div>
        </section>

        {/* Clean SVG Ohm's Law Formula Triangle */}
        <section className="lg:col-span-5 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#10233F] text-white px-4 py-2.5">
            <h3 className="text-sm font-semibold tracking-wide">Ohm&apos;s Law Formula Triangle</h3>
          </div>
          <div className="p-4 flex-1 flex flex-col items-center justify-center">
            <svg viewBox="0 0 280 210" className="w-full max-w-[260px] h-auto" role="img" aria-label="Ohm's Law Triangle showing V on top and I times R on bottom">
              <polygon
                points="140,18 252,188 28,188"
                fill="#EAF3FF"
                stroke="#10233F"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Horizontal divider */}
              <line x1="78" y1="112" x2="202" y2="112" stroke="#10233F" strokeWidth="2.5" />
              {/* Vertical bottom divider */}
              <line x1="140" y1="112" x2="140" y2="188" stroke="#10233F" strokeWidth="2.5" />

              {/* V */}
              <text x="140" y="84" textAnchor="middle" fontSize="28" fontWeight="700" fill="#1769E0">
                V
              </text>
              <text x="140" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="#18365B">
                Voltage (V)
              </text>

              {/* I */}
              <text x="98" y="156" textAnchor="middle" fontSize="26" fontWeight="700" fill="#19A66A">
                I
              </text>
              <text x="98" y="175" textAnchor="middle" fontSize="10" fontWeight="600" fill="#18365B">
                Current (A)
              </text>

              {/* Multiplication symbol */}
              <text x="140" y="156" textAnchor="middle" fontSize="16" fontWeight="700" fill="#10233F">
                ×
              </text>

              {/* R */}
              <text x="182" y="156" textAnchor="middle" fontSize="26" fontWeight="700" fill="#7654D6">
                R
              </text>
              <text x="182" y="175" textAnchor="middle" fontSize="10" fontWeight="600" fill="#18365B">
                Resistance (Ω)
              </text>
            </svg>
            <p className="text-xs text-[#66758A] text-center mt-2">
              Cover any quantity to read its formula from the remaining two.
            </p>
          </div>
        </section>
      </div>

      {/* Three Quantities Cards: Voltage, Resistance, Current */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-white border border-[#DCE3ED] border-t-4 border-t-[#1769E0] rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-[#1769E0]" />
            <h3 className="text-base font-bold text-[#10233F]">Voltage</h3>
          </div>
          <p className="text-sm text-[#172B4D] leading-relaxed">
            Voltage is the electrical potential difference between two points. It is measured in{' '}
            <strong>volts (V)</strong>.
          </p>
          <div className="mt-3 text-xs font-medium text-[#1769E0] bg-[#EAF3FF] rounded px-2.5 py-1.5">
            Acts as the electrical &ldquo;push&rdquo; driving charge through the circuit.
          </div>
        </article>

        <article className="bg-white border border-[#DCE3ED] border-t-4 border-t-[#7654D6] rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Gauge className="w-4 h-4 text-[#7654D6]" />
            <h3 className="text-base font-bold text-[#10233F]">Resistance</h3>
          </div>
          <p className="text-sm text-[#172B4D] leading-relaxed">
            Resistance is the opposition to the flow of electric current. It is measured in{' '}
            <strong>ohms (Ω)</strong>.
          </p>
          <div className="mt-3 text-xs font-medium text-[#7654D6] bg-[#F5F2FD] rounded px-2.5 py-1.5">
            Higher resistance restricts electron flow for a fixed voltage.
          </div>
        </article>

        <article className="bg-white border border-[#DCE3ED] border-t-4 border-t-[#19A66A] rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-[#19A66A]" />
            <h3 className="text-base font-bold text-[#10233F]">Current</h3>
          </div>
          <p className="text-sm text-[#172B4D] leading-relaxed">
            Current is the rate of flow of electric charge. It is measured in{' '}
            <strong>amperes (A)</strong>.
          </p>
          <div className="mt-3 text-xs font-medium text-[#126E47] bg-[#EAF8F1] rounded px-2.5 py-1.5">
            1 Ampere equals 1 Coulomb of charge passing a point per second.
          </div>
        </article>
      </div>

      {/* Scientific Relationship & Visual Diagrams */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
          <GitCompareArrows className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Scientific Relationship</h3>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Direct proportionality diagram */}
          <div className="bg-[#F5F7FA] border border-[#DCE3ED] rounded-md p-4">
            <h4 className="text-sm font-bold text-[#10233F]">
              1. Constant Resistance (I ∝ V)
            </h4>
            <p className="text-xs text-[#172B4D] mt-1 mb-3">
              At constant resistance, current increases with voltage. Doubling the voltage doubles
              the current.
            </p>
            <svg viewBox="0 0 260 120" className="w-full h-auto bg-white rounded border border-[#E6ECF5]" role="img" aria-label="Direct linear relationship between Voltage and Current">
              <line x1="35" y1="15" x2="35" y2="95" stroke="#10233F" strokeWidth="2" />
              <line x1="35" y1="95" x2="240" y2="95" stroke="#10233F" strokeWidth="2" />
              <line x1="35" y1="95" x2="220" y2="22" stroke="#1769E0" strokeWidth="3" />
              <text x="138" y="112" textAnchor="middle" fontSize="10" fontWeight="600" fill="#66758A">
                Voltage (V) →
              </text>
              <text x="20" y="55" textAnchor="middle" fontSize="10" fontWeight="600" fill="#66758A" transform="rotate(-90 20 55)">
                Current (A)
              </text>
              <text x="64" y="34" fontSize="10" fontWeight="700" fill="#1769E0">
                Linear (Direct)
              </text>
            </svg>
          </div>

          {/* Inverse proportionality diagram */}
          <div className="bg-[#F5F7FA] border border-[#DCE3ED] rounded-md p-4">
            <h4 className="text-sm font-bold text-[#10233F]">
              2. Constant Voltage (I ∝ 1/R)
            </h4>
            <p className="text-xs text-[#172B4D] mt-1 mb-3">
              At constant voltage, current decreases when resistance increases. For example, at 6 V:
              2 Ω gives 3.00 A, while 6 Ω gives 1.00 A.
            </p>
            <svg viewBox="0 0 260 120" className="w-full h-auto bg-white rounded border border-[#E6ECF5]" role="img" aria-label="Inverse relationship between Resistance and Current">
              <line x1="35" y1="15" x2="35" y2="95" stroke="#10233F" strokeWidth="2" />
              <line x1="35" y1="95" x2="240" y2="95" stroke="#10233F" strokeWidth="2" />
              <path
                d="M 48 20 Q 75 76 225 89"
                fill="none"
                stroke="#19A66A"
                strokeWidth="3"
              />
              <text x="138" y="112" textAnchor="middle" fontSize="10" fontWeight="600" fill="#66758A">
                Resistance (Ω) →
              </text>
              <text x="20" y="55" textAnchor="middle" fontSize="10" fontWeight="600" fill="#66758A" transform="rotate(-90 20 55)">
                Current (A)
              </text>
              <text x="135" y="48" fontSize="10" fontWeight="700" fill="#19A66A">
                Hyperbolic (Inverse)
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* Interactive Quiz */}
      <Quiz />
    </div>
  );
}
