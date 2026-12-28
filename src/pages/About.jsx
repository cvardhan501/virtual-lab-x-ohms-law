import React from 'react';
import { Info, GraduationCap, ShieldCheck, Cpu } from 'lucide-react';

export default function About() {
  const projectDetails = [
    { label: 'Project', value: 'Virtual Science Demonstration' },
    { label: 'Concept', value: "Ohm's Law (V = I × R)" },
    { label: 'Developer', value: 'C Vishnu Vardhan' },
    { label: 'Purpose', value: 'Educational simulation' },
  ];

  return (
    <div className="space-y-5">
      {/* Banner */}
      <section className="bg-[#EAF3FF] border border-[#DCE3ED] rounded-lg px-5 py-4 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#1769E0] text-white flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#10233F]">About Virtual Lab X</h2>
          <p className="text-sm text-[#18365B] mt-0.5">
            An Interactive Virtual Science Laboratory built for safe, accessible physics education.
          </p>
        </div>
      </section>

      {/* Main Description + Project Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5">
            <h3 className="text-sm font-semibold tracking-wide">Platform Overview</h3>
          </div>
          <div className="p-5 space-y-3 text-sm text-[#172B4D] leading-relaxed">
            <p>
              Virtual Lab X is an interactive educational simulation platform designed to make
              scientific concepts easier to understand through visual experimentation.
            </p>
            <p>
              This project demonstrates how students can explore fundamental scientific principles
              without requiring physical laboratory equipment.
            </p>
            <p className="text-xs text-[#66758A] pt-2 border-t border-[#E6ECF5]">
              By adjusting circuit voltage and resistance in real time, learners immediately observe
              changes in circuit readings, current-flow behavior, and the inverse Current vs
              Resistance curve.
            </p>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5">
            <h3 className="text-sm font-semibold tracking-wide">Project Information</h3>
          </div>
          <div className="p-5">
            <dl className="divide-y divide-[#E6ECF5] text-sm">
              {projectDetails.map((item) => (
                <div key={item.label} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#66758A] font-medium">{item.label}</dt>
                  <dd className="text-[#10233F] font-semibold text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>

      {/* Educational Value & Scientific Assumptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#69A7FF]" />
            <h3 className="text-sm font-semibold tracking-wide">
              Educational Value of Virtual Experiments
            </h3>
          </div>
          <div className="p-5 space-y-2.5 text-sm text-[#172B4D]">
            <p className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#19A66A] shrink-0 mt-1" />
              <span>
                <strong>Equipment-Free Access:</strong> Students can perform quantitative physics
                experiments anywhere without multimeters, resistors, or DC power supplies.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#19A66A] shrink-0 mt-1" />
              <span>
                <strong>Safe Exploration:</strong> Learners can test low-resistance, high-voltage
                combinations safely without overheating components or blowing fuses.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#19A66A] shrink-0 mt-1" />
              <span>
                <strong>Instant Visualization:</strong> Connecting schematic instruments, numerical
                readouts, and live mathematical plots builds strong conceptual intuition quickly.
              </span>
            </p>
          </div>
        </section>

        <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#69A7FF]" />
            <h3 className="text-sm font-semibold tracking-wide">
              Scientific Model &amp; Assumptions
            </h3>
          </div>
          <div className="p-5 space-y-2.5 text-sm text-[#172B4D]">
            <p>
              This simulation models an <strong>ideal ohmic resistor</strong> under simplified DC
              circuit conditions:
            </p>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-[#66758A]">
              <li>Resistance remains constant regardless of temperature or power dissipation.</li>
              <li>Connecting wires and the DC voltage source have negligible internal resistance.</li>
              <li>The series ammeter has zero internal resistance; the parallel voltmeter has infinite resistance.</li>
              <li>Resistance is bounded to 1 Ω – 100 Ω so division by zero cannot occur.</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
