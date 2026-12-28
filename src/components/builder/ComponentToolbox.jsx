import React from 'react';
import { Package, Cable, Plus } from 'lucide-react';
import { COMPONENT_DEFS } from '../../utils/circuitSolver';

const TOOLBOX_ORDER = ['battery', 'resistor', 'ammeter', 'voltmeter', 'switch'];

function MiniSymbol({ type }) {
  switch (type) {
    case 'battery':
      return (
        <svg viewBox="0 0 48 32" className="w-10 h-7 shrink-0">
          <line x1="4" y1="16" x2="18" y2="16" stroke="#10233F" strokeWidth="2.2" />
          <line x1="18" y1="6" x2="18" y2="26" stroke="#1769E0" strokeWidth="2.6" />
          <line x1="25" y1="10" x2="25" y2="22" stroke="#10233F" strokeWidth="3.6" />
          <line x1="25" y1="16" x2="44" y2="16" stroke="#10233F" strokeWidth="2.2" />
          <text x="11" y="12" fontSize="9" fontWeight="700" fill="#1769E0" textAnchor="middle">
            +
          </text>
        </svg>
      );
    case 'resistor':
      return (
        <svg viewBox="0 0 48 32" className="w-10 h-7 shrink-0">
          <polyline
            points="4,16 11,16 14,9 19,23 24,9 29,23 34,9 37,16 44,16"
            fill="none"
            stroke="#1769E0"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'ammeter':
      return (
        <svg viewBox="0 0 48 32" className="w-10 h-7 shrink-0">
          <line x1="4" y1="16" x2="13" y2="16" stroke="#10233F" strokeWidth="2.2" />
          <circle cx="24" cy="16" r="10.5" fill="#FFFFFF" stroke="#19A66A" strokeWidth="2.2" />
          <text x="24" y="20" fontSize="11" fontWeight="700" fill="#10233F" textAnchor="middle">
            A
          </text>
          <line x1="35" y1="16" x2="44" y2="16" stroke="#10233F" strokeWidth="2.2" />
        </svg>
      );
    case 'voltmeter':
      return (
        <svg viewBox="0 0 48 32" className="w-10 h-7 shrink-0">
          <line x1="4" y1="16" x2="13" y2="16" stroke="#10233F" strokeWidth="2.2" />
          <circle cx="24" cy="16" r="10.5" fill="#FFFFFF" stroke="#1769E0" strokeWidth="2.2" />
          <text x="24" y="20" fontSize="11" fontWeight="700" fill="#10233F" textAnchor="middle">
            V
          </text>
          <line x1="35" y1="16" x2="44" y2="16" stroke="#10233F" strokeWidth="2.2" />
        </svg>
      );
    case 'switch':
      return (
        <svg viewBox="0 0 48 32" className="w-10 h-7 shrink-0">
          <line x1="4" y1="18" x2="15" y2="18" stroke="#10233F" strokeWidth="2.2" />
          <circle cx="16" cy="18" r="2.2" fill="#10233F" />
          <line x1="17" y1="17" x2="31" y2="9" stroke="#1769E0" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="18" r="2.2" fill="#10233F" />
          <line x1="33" y1="18" x2="44" y2="18" stroke="#10233F" strokeWidth="2.2" />
        </svg>
      );
    default:
      return null;
  }
}

export default function ComponentToolbox({ toolMode, onToggleWireMode, onAddComponent }) {
  const handleDragStart = (e, type) => {
    e.dataTransfer.setData('application/x-virtuallab-component', type);
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      <div className="bg-[#10233F] text-white px-3.5 py-2.5 flex items-center gap-2">
        <Package className="w-4 h-4 text-[#69A7FF]" />
        <h3 className="text-sm font-semibold tracking-wide">Component Toolbox</h3>
      </div>

      <div className="p-3 space-y-2 flex-1">
        <p className="text-[11px] text-[#66758A] leading-snug mb-2">
          Drag components onto the circuit canvas, or tap <strong>+</strong> on mobile/touch.
        </p>

        {/* Draggable Electrical Components */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
          {TOOLBOX_ORDER.map((type) => {
            const def = COMPONENT_DEFS[type];
            return (
              <div
                key={type}
                draggable
                onDragStart={(e) => handleDragStart(e, type)}
                onClick={() => onAddComponent(type)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onAddComponent(type);
                  }
                }}
                title={`Drag or click to add ${def.label}`}
                className="group flex items-center justify-between gap-2 p-2.5 rounded-md border border-[#DCE3ED] bg-[#F9FBFD] hover:bg-[#EAF3FF] hover:border-[#1769E0] cursor-grab active:cursor-grabbing transition-colors select-none"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-white border border-[#E2E8F0] rounded px-1 py-0.5 shrink-0">
                    <MiniSymbol type={type} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#10233F] truncate">{def.label}</div>
                    <div className="text-[10px] text-[#66758A] leading-tight line-clamp-1">
                      {def.description}
                    </div>
                  </div>
                </div>
                <span className="w-6 h-6 rounded bg-white border border-[#DCE3ED] group-hover:border-[#1769E0] group-hover:text-[#1769E0] text-[#66758A] flex items-center justify-center shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>
            );
          })}
        </div>

        {/* Connecting Wires Tool */}
        <div className="pt-2 border-t border-[#E6ECF5]">
          <button
            type="button"
            draggable
            onDragStart={(e) => handleDragStart(e, 'wire')}
            onClick={onToggleWireMode}
            className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-md border text-left transition-colors ${
              toolMode === 'wire'
                ? 'bg-[#1769E0] text-white border-[#1769E0] shadow-sm'
                : 'bg-[#F5F7FA] text-[#10233F] border-[#DCE3ED] hover:bg-[#EAF3FF] hover:border-[#1769E0]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-7 rounded flex items-center justify-center border ${
                  toolMode === 'wire'
                    ? 'bg-[#145BC4] border-[#5E9DF2] text-white'
                    : 'bg-white border-[#DCE3ED] text-[#1769E0]'
                }`}
              >
                <Cable className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold">Connecting Wires</div>
                <div
                  className={`text-[10px] ${
                    toolMode === 'wire' ? 'text-[#DCEBFF]' : 'text-[#66758A]'
                  }`}
                >
                  {toolMode === 'wire' ? 'Wire Mode Active — Tap 2 terminals' : 'Click or drag to wire terminals'}
                </div>
              </div>
            </div>
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                toolMode === 'wire' ? 'bg-white text-[#1769E0]' : 'bg-white text-[#66758A] border border-[#DCE3ED]'
              }`}
            >
              {toolMode === 'wire' ? 'ON' : 'USE'}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
