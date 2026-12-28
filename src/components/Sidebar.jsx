import React, { useState } from 'react';
import { Atom, FlaskConical, Cpu, BookOpen, History, Info, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'lab', label: "Ohm's Law Lab", icon: FlaskConical },
  { id: 'builder', label: 'Circuit Builder', icon: Cpu },
  { id: 'knowledge', label: 'Knowledge Hub', icon: BookOpen },
  { id: 'history', label: 'Experiment History', icon: History },
  { id: 'about', label: 'About', icon: Info },
];

export default function Sidebar({ activePage, onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Compact Header Bar */}
      <header className="lg:hidden flex items-center justify-between bg-[#10233F] text-white px-4 py-3 border-b border-[#18365B] sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-[#18365B] flex items-center justify-center border border-[#274B7A]">
            <Atom className="w-5 h-5 text-[#EAF3FF]" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide leading-tight">VIRTUAL LAB X</div>
            <div className="text-[11px] text-[#B8C7DC]">Explore. Experiment. Understand.</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-md bg-[#18365B] hover:bg-[#1E4472] text-white transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#10233F] text-white px-4 pb-4 pt-2 border-b border-[#18365B] sticky top-[57px] z-20 shadow-md">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-left transition-colors ${
                    isActive
                      ? 'bg-[#1769E0] text-white'
                      : 'text-[#C8D4E6] hover:bg-[#18365B] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="mt-4 pt-3 border-t border-[#1E3B63] text-xs text-[#9FB2CC]">
            <div>A Student Project</div>
            <div className="font-medium text-[#DCE6F5]">by C Vishnu Vardhan</div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar (~230px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[230px] lg:shrink-0 bg-[#10233F] text-white min-h-screen sticky top-0 h-screen justify-between select-none">
        <div>
          {/* Brand Logo */}
          <div className="px-5 pt-6 pb-5 border-b border-[#18365B]">
            <div className="flex flex-col items-center text-center">
              <div className="w-11 h-11 rounded-lg bg-[#18365B] border border-[#284C7A] flex items-center justify-center mb-3">
                <Atom className="w-6 h-6 text-[#EAF3FF]" />
              </div>
              <h1 className="text-base font-bold tracking-wider text-white">VIRTUAL LAB X</h1>
              <p className="text-[11px] text-[#B5C4D8] mt-1">Explore. Experiment. Understand.</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-5 flex flex-col gap-1.5" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium text-left transition-colors ${
                    isActive
                      ? 'bg-[#1769E0] text-white shadow-sm'
                      : 'text-[#C8D4E6] hover:bg-[#18365B] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Credit */}
        <div className="px-5 py-4 border-t border-[#18365B] text-xs text-[#9FB2CC]">
          <div>A Student Project</div>
          <div className="font-semibold text-[#E2EBF8] mt-0.5">by C Vishnu Vardhan</div>
        </div>
      </aside>
    </>
  );
}
