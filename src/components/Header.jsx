import React from 'react';
import { FlaskConical, Cpu, ChevronRight, GraduationCap } from 'lucide-react';

const PAGE_BREADCRUMBS = {
  lab: "Ohm's Law",
  builder: 'Circuit Builder',
  knowledge: 'Knowledge Hub',
  history: 'Experiment History',
  about: 'About',
};

export default function Header({ activePage }) {
  const currentCrumb = PAGE_BREADCRUMBS[activePage] || "Ohm's Law";

  return (
    <div className="mb-5">
      {/* Top Academic Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#66758A]">
        <div className="flex items-center gap-1.5 font-medium">
          <span>Interactive Science Laboratory</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#8A98AC]" />
          <span className="text-[#172B4D] font-semibold">{currentCrumb}</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[#66758A]">
          <GraduationCap className="w-3.5 h-3.5 text-[#18365B]" />
          <span>Learn • Experiment • Understand</span>
        </div>
      </div>

      {/* Main Dashboard Header Banner (Shown prominently on Lab view) */}
      {activePage === 'lab' && (
        <div className="bg-[#EAF3FF] border border-[#DCE3ED] rounded-lg px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#1769E0] text-white flex items-center justify-center shrink-0 mt-0.5">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#10233F] tracking-tight">
                Ohm&apos;s Law Simulator
              </h2>
              <p className="text-sm font-medium text-[#18365B] mt-0.5">
                Discover the relationship between Voltage, Resistance and Current.
              </p>
              <p className="text-xs text-[#66758A] mt-1">
                Explore the fundamental relationship between electrical voltage, resistance and
                current through interactive experimentation.
              </p>
            </div>
          </div>

          <div className="shrink-0 self-start md:self-center">
            <div className="bg-white border border-[#C6D8F2] rounded-md px-4 py-2.5 text-center shadow-sm">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#66758A]">
                Governing Law
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#10233F] tracking-wide mt-0.5">
                V = I × R
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Circuit Builder Header Banner */}
      {activePage === 'builder' && (
        <div className="bg-[#EAF3FF] border border-[#DCE3ED] rounded-lg px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#1769E0] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#10233F] tracking-tight">
                Virtual Circuit Builder
              </h2>
              <p className="text-sm font-medium text-[#18365B] mt-0.5">
                Drag, wire, and test real-time Ohm&apos;s Law DC circuits interactively.
              </p>
              <p className="text-xs text-[#66758A] mt-1">
                Place a DC Battery, Switch, Resistor, series Ammeter, and parallel Voltmeter to
                verify V = I × R.
              </p>
            </div>
          </div>

          <div className="shrink-0 self-start md:self-center">
            <div className="bg-white border border-[#C6D8F2] rounded-md px-4 py-2.5 text-center shadow-sm">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#66758A]">
                Circuit Law
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#10233F] tracking-wide mt-0.5">
                I = V / R
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
