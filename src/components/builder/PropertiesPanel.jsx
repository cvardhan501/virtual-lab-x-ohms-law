import React from 'react';
import {
  SlidersHorizontal,
  RotateCw,
  Trash2,
  Power,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { COMPONENT_DEFS } from '../../utils/circuitSolver';
import { formatTwoDecimals } from '../../utils/calculations';

const TOPOLOGY_LABELS = {
  single: 'Single Resistor',
  series: 'Series Circuit',
  parallel: 'Parallel Circuit',
  mixed: 'Series-Parallel',
  none: 'Incomplete',
};

export default function PropertiesPanel({
  selectedItem,
  components,
  wires,
  solver,
  isSimulating,
  onUpdateComponentProps,
  onRotateComponent,
  onDeleteComponent,
  onToggleSwitch,
  onDeleteWire,
}) {
  const selectedComp =
    selectedItem?.kind === 'component'
      ? components.find((c) => c.id === selectedItem.id)
      : null;

  const selectedWire =
    selectedItem?.kind === 'wire' ? wires.find((w) => w.id === selectedItem.id) : null;

  const selectedLabel = selectedComp ? solver.componentLabels?.get(selectedComp.id) : null;

  const selectedResReading =
    selectedComp?.type === 'resistor'
      ? solver.resistorReadings?.find((r) => r.id === selectedComp.id)
      : null;
  const selectedAmmReading =
    selectedComp?.type === 'ammeter'
      ? solver.ammeterReadings?.find((a) => a.id === selectedComp.id)
      : null;
  const selectedVoltReading =
    selectedComp?.type === 'voltmeter'
      ? solver.voltmeterReadings?.find((v) => v.id === selectedComp.id)
      : null;

  const isHealthy = isSimulating && solver.status === 'valid';
  const isError =
    solver.status === 'short_circuit' ||
    solver.status === 'series_voltmeter' ||
    solver.status === 'invalid_ammeter';

  const statusTone = !isSimulating
    ? 'bg-[#F5F7FA] border-[#DCE3ED] text-[#172B4D]'
    : isHealthy
      ? 'bg-[#EAF8F1] border-[#BDE8D2] text-[#126E47]'
      : isError
        ? 'bg-[#FDF0F0] border-[#F2C6C6] text-[#8F2828]'
        : 'bg-[#FFF8E6] border-[#F2DC9B] text-[#7D5A00]';

  const reqDisplay =
    isSimulating && solver.isCompleteLoop && solver.equivalentResistance !== null
      ? `${formatTwoDecimals(solver.equivalentResistance)} Ω`
      : '---';

  const iTotalDisplay =
    isSimulating && solver.isCompleteLoop && solver.circuitCurrent !== null
      ? `${formatTwoDecimals(solver.circuitCurrent)} A`
      : '---';

  return (
    <aside className="space-y-4">
      {/* Selected Component / Wire Properties Card */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#10233F] text-white px-3.5 py-2.5 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Properties Panel</h3>
        </div>

        <div className="p-3.5">
          {selectedComp ? (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E6ECF5]">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#1769E0]">
                    Selected {selectedLabel || 'Component'}
                  </div>
                  <div className="text-sm font-bold text-[#10233F]">
                    {COMPONENT_DEFS[selectedComp.type]?.label}
                  </div>
                  <div className="text-[11px] text-[#66758A]">
                    Rotation: {selectedComp.rotation || 0}°
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRotateComponent(selectedComp.id)}
                    className="p-1.5 rounded border border-[#DCE3ED] hover:bg-[#EAF3FF] hover:border-[#1769E0] text-[#10233F]"
                    title="Rotate 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteComponent(selectedComp.id)}
                    className="p-1.5 rounded border border-[#F2C6C6] hover:bg-[#FDF0F0] text-[#B83232]"
                    title="Delete component"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Battery Voltage Editor */}
              {selectedComp.type === 'battery' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="builder-voltage" className="text-xs font-semibold text-[#172B4D]">
                      Battery Voltage (V)
                    </label>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#EAF3FF] text-[#1769E0] border border-[#BFD7F8]">
                      {selectedComp.voltage} V
                    </span>
                  </div>
                  <input
                    id="builder-voltage"
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={Math.min(24, Math.max(0, Number(selectedComp.voltage) || 0))}
                    onChange={(e) =>
                      onUpdateComponentProps(selectedComp.id, { voltage: Number(e.target.value) })
                    }
                    className="lab-slider w-full"
                  />
                  <div className="flex justify-between text-[10px] text-[#66758A] mt-1">
                    <span>0 V</span>
                    <span>12 V</span>
                    <span>24 V</span>
                  </div>
                </div>
              )}

              {/* Resistor Resistance Editor + Live Drop/Current */}
              {selectedComp.type === 'resistor' && (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="builder-resistance" className="text-xs font-semibold text-[#172B4D]">
                        Resistance ({selectedLabel})
                      </label>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F5F2FD] text-[#7654D6] border border-[#D4C7F7]">
                        {selectedComp.resistance} Ω
                      </span>
                    </div>
                    <input
                      id="builder-resistance"
                      type="range"
                      min={1}
                      max={100}
                      step={1}
                      value={Math.min(100, Math.max(1, Number(selectedComp.resistance) || 1))}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, {
                          resistance: Number(e.target.value),
                        })
                      }
                      className="lab-slider w-full"
                    />
                    <div className="flex justify-between text-[10px] text-[#66758A] mt-1">
                      <span>1 Ω</span>
                      <span>50 Ω</span>
                      <span>100 Ω</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded p-2">
                      <div className="text-[10px] text-[#18365B] font-semibold">Voltage Drop</div>
                      <div className="font-bold text-[#1769E0]">
                        {isSimulating && selectedResReading?.isConnected
                          ? `${formatTwoDecimals(selectedResReading.voltageDrop)} V`
                          : '---'}
                      </div>
                    </div>
                    <div className="bg-[#EAF8F1] border border-[#BDE8D2] rounded p-2">
                      <div className="text-[10px] text-[#126E47] font-semibold">Branch Current</div>
                      <div className="font-bold text-[#19A66A]">
                        {isSimulating && selectedResReading?.isConnected
                          ? `${formatTwoDecimals(selectedResReading.current)} A`
                          : '---'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Switch Toggle */}
              {selectedComp.type === 'switch' && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#172B4D]">Switch State</div>
                  <button
                    type="button"
                    onClick={() => onToggleSwitch(selectedComp.id)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                      selectedComp.closed
                        ? 'bg-[#EAF8F1] border-[#19A66A] text-[#126E47]'
                        : 'bg-[#FDF0F0] border-[#D64545] text-[#8F2828]'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{selectedComp.closed ? 'ON (Closed Loop)' : 'OFF (Open Circuit)'}</span>
                  </button>
                </div>
              )}

              {/* Instrument Hints */}
              {selectedComp.type === 'ammeter' && (
                <div className="text-xs text-[#172B4D] bg-[#EAF8F1] border border-[#BDE8D2] rounded p-2.5">
                  Connect <strong>{selectedLabel}</strong> <strong>in series</strong> with a branch
                  or main loop. Reading:{' '}
                  <strong>
                    {isSimulating && selectedAmmReading?.isConnected
                      ? `${formatTwoDecimals(selectedAmmReading.current)} A`
                      : '---'}
                  </strong>
                </div>
              )}

              {selectedComp.type === 'voltmeter' && (
                <div className="text-xs text-[#172B4D] bg-[#EAF3FF] border border-[#C6D8F2] rounded p-2.5">
                  Connect <strong>{selectedLabel}</strong> <strong>in parallel</strong> across any
                  Resistor or branch. Reading:{' '}
                  <strong>
                    {isSimulating && selectedVoltReading?.isConnected
                      ? `${formatTwoDecimals(selectedVoltReading.voltage)} V`
                      : '---'}
                  </strong>
                </div>
              )}
            </div>
          ) : selectedWire ? (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#1769E0]">
                  Selected Wire
                </div>
                <div className="text-xs text-[#66758A] mt-1">
                  Connects <code>{selectedWire.from}</code> ↔ <code>{selectedWire.to}</code>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteWire(selectedWire.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-[#FDF0F0] border border-[#F2C6C6] text-[#B83232] hover:bg-[#FBE2E2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected Wire</span>
              </button>
            </div>
          ) : (
            <div className="text-xs text-[#66758A] py-1.5 leading-relaxed">
              Click any component or wire on the canvas to rotate, delete, or edit its voltage,
              resistance, or switch state.
            </div>
          )}
        </div>
      </section>

      {/* Live Electrical Diagnostics & Measurements */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#10233F] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-wide">Live Circuit Measurements</h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#18365B] text-[#DCEBFF]">
            {isSimulating ? TOPOLOGY_LABELS[solver.topology] || 'Incomplete' : 'Stopped'}
          </span>
        </div>

        <div className="p-3.5 space-y-3">
          {/* Status Banner */}
          <div className={`border rounded-md p-2.5 text-xs ${statusTone}`}>
            <div className="flex items-center gap-1.5 font-bold">
              {!isSimulating ? (
                <Info className="w-4 h-4 shrink-0 text-[#66758A]" />
              ) : isHealthy ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#19A66A]" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{isSimulating ? solver.statusTitle : 'Simulation Stopped'}</span>
            </div>
            <p className="mt-1 leading-relaxed">
              {isSimulating
                ? solver.statusMessage
                : 'Click "Start Simulation" to evaluate circuit laws and display live readings.'}
            </p>
            {isSimulating && solver.warnings?.length > 1 && (
              <ul className="mt-1.5 list-disc list-inside space-y-0.5 text-[11px]">
                {solver.warnings.slice(1).map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Total / Equivalent Circuit Readouts */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#F5F2FD] border border-[#DDD4F7] rounded p-2">
              <div className="text-[10px] font-semibold uppercase text-[#49328E]">
                Equivalent R<sub>eq</sub>
              </div>
              <div className="text-base font-bold text-[#7654D6] mt-0.5">{reqDisplay}</div>
            </div>
            <div className="bg-[#EAF8F1] border border-[#BDE8D2] rounded p-2">
              <div className="text-[10px] font-semibold uppercase text-[#126E47]">
                Total Current I
              </div>
              <div className="text-base font-bold text-[#19A66A] mt-0.5">{iTotalDisplay}</div>
            </div>
          </div>

          {/* Individual Resistor Breakdown */}
          {solver.resistorReadings?.length > 0 && (
            <div className="border border-[#E6ECF5] rounded-md overflow-hidden">
              <div className="bg-[#F5F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#10233F] border-b border-[#E6ECF5]">
                Resistors (V = I × R)
              </div>
              <div className="divide-y divide-[#EEF2F8] text-[11px]">
                {solver.resistorReadings.map((r) => (
                  <div key={r.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="font-bold text-[#7654D6]">
                      {r.label} ({r.resistance} Ω)
                    </span>
                    {isSimulating && r.isConnected ? (
                      <span className="font-semibold text-[#172B4D]">
                        <span className="text-[#1769E0]">{formatTwoDecimals(r.voltageDrop)} V</span>
                        {' • '}
                        <span className="text-[#19A66A]">{formatTwoDecimals(r.current)} A</span>
                      </span>
                    ) : (
                      <span className="text-[#8A98AC] font-medium">Disconnected (---)</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Individual Meters Breakdown */}
          {(solver.ammeterReadings?.length > 0 || solver.voltmeterReadings?.length > 0) && (
            <div className="border border-[#E6ECF5] rounded-md overflow-hidden">
              <div className="bg-[#F5F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#10233F] border-b border-[#E6ECF5]">
                Meters
              </div>
              <div className="divide-y divide-[#EEF2F8] text-[11px]">
                {solver.ammeterReadings?.map((a) => (
                  <div key={a.id} className="px-2.5 py-1.5 flex items-center justify-between">
                    <span className="font-semibold text-[#126E47]">{a.label} (Ammeter)</span>
                    <span className="font-bold text-[#19A66A]">
                      {isSimulating && a.isConnected && a.current !== null
                        ? `${formatTwoDecimals(a.current)} A`
                        : '---'}
                    </span>
                  </div>
                ))}
                {solver.voltmeterReadings?.map((v) => (
                  <div key={v.id} className="px-2.5 py-1.5 flex items-center justify-between">
                    <span className="font-semibold text-[#18365B]">{v.label} (Voltmeter)</span>
                    <span className="font-bold text-[#1769E0]">
                      {isSimulating && v.isConnected && v.voltage !== null
                        ? `${formatTwoDecimals(v.voltage)} V`
                        : '---'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </aside>
  );
}
