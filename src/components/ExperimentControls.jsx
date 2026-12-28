import React, { useState, useRef, useEffect } from 'react';
import { Sliders, RotateCcw, BookmarkPlus, Check } from 'lucide-react';
import {
  VOLTAGE_MIN,
  VOLTAGE_MAX,
  RESISTANCE_MIN,
  RESISTANCE_MAX,
  formatTwoDecimals,
  getActivePreset,
} from '../utils/calculations';

export default function ExperimentControls({
  voltage,
  resistance,
  current,
  onVoltageChange,
  onResistanceChange,
  onSelectExperimentA,
  onSelectExperimentB,
  onReset,
  onSaveToHistory,
}) {
  const [savedNotice, setSavedNotice] = useState(false);
  const saveTimerRef = useRef(null);
  const activePreset = getActivePreset(voltage, resistance);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleSave = () => {
    onSaveToHistory();
    setSavedNotice(true);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      {/* Navy Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
        <Sliders className="w-4 h-4 text-[#69A7FF]" />
        <h3 className="text-sm font-semibold tracking-wide">Experiment Controls</h3>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4 select-none">
        <div className="space-y-4">
          {/* CONTROL 1: VOLTAGE */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="voltage-slider" className="text-sm font-semibold text-[#172B4D]">
                Voltage (V)
              </label>
              <span className="inline-flex items-center justify-center min-w-[64px] px-2.5 py-1 rounded border border-[#DCE3ED] bg-[#F5F7FA] text-sm font-bold text-[#1769E0]">
                {voltage} V
              </span>
            </div>
            <input
              id="voltage-slider"
              type="range"
              min={VOLTAGE_MIN}
              max={VOLTAGE_MAX}
              step={1}
              value={voltage}
              onChange={(e) => onVoltageChange(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="flex justify-between text-[11px] font-medium text-[#66758A] mt-1">
              <span>{VOLTAGE_MIN} V</span>
              <span>{VOLTAGE_MAX} V</span>
            </div>
          </div>

          {/* CONTROL 2: RESISTANCE */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="resistance-slider" className="text-sm font-semibold text-[#172B4D]">
                Resistance (Ω)
              </label>
              <span className="inline-flex items-center justify-center min-w-[64px] px-2.5 py-1 rounded border border-[#DCE3ED] bg-[#F5F7FA] text-sm font-bold text-[#7654D6]">
                {resistance} Ω
              </span>
            </div>
            <input
              id="resistance-slider"
              type="range"
              min={RESISTANCE_MIN}
              max={RESISTANCE_MAX}
              step={1}
              value={resistance}
              onChange={(e) => onResistanceChange(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="flex justify-between text-[11px] font-medium text-[#66758A] mt-1">
              <span>{RESISTANCE_MIN} Ω</span>
              <span>{RESISTANCE_MAX} Ω</span>
            </div>
          </div>

          {/* Formula Display Box */}
          <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded-md px-3.5 py-2.5 text-center">
            <div className="text-xs font-semibold text-[#18365B]">
              Formula: <span className="font-bold">I = V / R</span>
            </div>
            <div className="text-sm font-bold text-[#10233F] mt-0.5">
              I = {voltage} V / {resistance} Ω ={' '}
              <span className="text-[#19A66A]">{formatTwoDecimals(current)} A</span>
            </div>
          </div>
        </div>

        {/* Preset & Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onSelectExperimentA}
            className={`w-full px-3.5 py-2.5 rounded-md text-sm font-semibold border transition-colors ${
              activePreset === 'A'
                ? 'bg-[#1769E0] text-white border-[#1769E0] shadow-sm'
                : 'bg-[#F5F7FA] text-[#10233F] border-[#DCE3ED] hover:bg-[#EAF3FF] hover:border-[#1769E0]'
            }`}
          >
            <div>Experiment A</div>
            <div
              className={`text-xs font-normal mt-0.5 ${
                activePreset === 'A' ? 'text-[#DCEBFF]' : 'text-[#66758A]'
              }`}
            >
              6 V, 2 Ω → 3.00 A
            </div>
          </button>

          <button
            type="button"
            onClick={onSelectExperimentB}
            className={`w-full px-3.5 py-2.5 rounded-md text-sm font-semibold border transition-colors ${
              activePreset === 'B'
                ? 'bg-[#1769E0] text-white border-[#1769E0] shadow-sm'
                : 'bg-[#F5F7FA] text-[#10233F] border-[#DCE3ED] hover:bg-[#EAF3FF] hover:border-[#1769E0]'
            }`}
          >
            <div>Experiment B</div>
            <div
              className={`text-xs font-normal mt-0.5 ${
                activePreset === 'B' ? 'text-[#DCEBFF]' : 'text-[#66758A]'
              }`}
            >
              6 V, 6 Ω → 1.00 A
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-white border border-[#DCE3ED] text-[#172B4D] hover:bg-[#F5F7FA] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                savedNotice
                  ? 'bg-[#EAF8F1] border-[#19A66A] text-[#148554]'
                  : 'bg-[#18365B] border-[#18365B] text-white hover:bg-[#10233F]'
              }`}
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Run</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
