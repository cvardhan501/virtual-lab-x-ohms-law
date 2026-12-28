import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Play, Square, RotateCcw, Trash2, BookmarkPlus, Check } from 'lucide-react';
import ComponentToolbox from '../components/builder/ComponentToolbox';
import CircuitCanvas from '../components/builder/CircuitCanvas';
import PropertiesPanel from '../components/builder/PropertiesPanel';
import GuidedExperiments from '../components/builder/GuidedExperiments';
import {
  COMPONENT_DEFS,
  clampToCanvas,
  createBuilderPreset,
  createSeriesPreset,
  createParallelPreset,
  solveCircuit,
} from '../utils/circuitSolver';
import {
  createClearedCircuitState,
  createInitialCircuitState,
  loadCircuitState,
} from '../utils/circuitStorage';
import { evaluateExperimentCircuit } from '../utils/experimentEvaluator';
import { formatTwoDecimals } from '../utils/calculations';

const DEFAULT_SLOTS = [
  { x: 140, y: 240, rotation: 90 },
  { x: 280, y: 120, rotation: 0 },
  { x: 440, y: 120, rotation: 0 },
  { x: 540, y: 240, rotation: 90 },
  { x: 660, y: 240, rotation: 90 },
  { x: 340, y: 360, rotation: 0 },
];

export default function CircuitBuilder({
  onRecordHistory,
  circuitState: controlledCircuitState,
  onUpdateCircuitState,
  guidedState,
  onSelectGuidedExperiment,
  onStartGuidedExperiment,
  onPauseGuidedExperiment,
  onResumeGuidedExperiment,
  onResetGuidedExperiment,
  onRecordGuidedEvaluation,
  onUpdateExp3Readings,
  onResetGuidedProgress,
}) {
  const [localCircuitState, setLocalCircuitState] = useState(loadCircuitState);
  const circuitState = controlledCircuitState ?? localCircuitState;
  const updateCircuitState = onUpdateCircuitState ?? setLocalCircuitState;

  const { components, wires, isSimulating, activePreset } = circuitState;

  const [toolMode, setToolMode] = useState('select'); // 'select' | 'wire'
  const [selectedItem, setSelectedItem] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const saveTimerRef = useRef(null);
  const workspaceRef = useRef(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const solver = useMemo(() => solveCircuit(components, wires), [components, wires]);

  const makeId = (prefix) =>
    `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const setIsSimulating = useCallback(
    (nextVal) => {
      updateCircuitState((prev) => ({
        ...prev,
        isSimulating: typeof nextVal === 'function' ? nextVal(prev.isSimulating) : Boolean(nextVal),
      }));
    },
    [updateCircuitState]
  );

  const handleDropComponent = useCallback(
    (type, x, y) => {
      const def = COMPONENT_DEFS[type];
      if (!def) return;
      const pos = clampToCanvas(x, y);
      const newComp = {
        id: makeId(type.slice(0, 3)),
        type,
        x: pos.x,
        y: pos.y,
        rotation: type === 'battery' || type === 'resistor' || type === 'voltmeter' ? 90 : 0,
        ...def.defaultProps,
      };
      updateCircuitState((prev) => ({
        ...prev,
        initialized: true,
        cleared: false,
        components: [...prev.components, newComp],
        isSimulating: prev.cleared ? true : prev.isSimulating,
        activePreset: null,
      }));
      setSelectedItem({ kind: 'component', id: newComp.id });
      setToolMode('select');
    },
    [updateCircuitState]
  );

  const handleAddComponentFromToolbox = useCallback(
    (type) => {
      const slot = DEFAULT_SLOTS[components.length % DEFAULT_SLOTS.length];
      const offset = Math.floor(components.length / DEFAULT_SLOTS.length) * 20;
      handleDropComponent(type, slot.x + offset, slot.y + offset);
    },
    [components.length, handleDropComponent]
  );

  const handleMoveComponent = useCallback(
    (id, x, y) => {
      updateCircuitState((prev) => ({
        ...prev,
        components: prev.components.map((c) => (c.id === id ? { ...c, x, y } : c)),
      }));
    },
    [updateCircuitState]
  );

  const handleRotateComponent = useCallback(
    (id) => {
      updateCircuitState((prev) => ({
        ...prev,
        components: prev.components.map((c) =>
          c.id === id ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 } : c
        ),
      }));
    },
    [updateCircuitState]
  );

  const handleToggleSwitch = useCallback(
    (id) => {
      updateCircuitState((prev) => ({
        ...prev,
        components: prev.components.map((c) => (c.id === id ? { ...c, closed: !c.closed } : c)),
      }));
    },
    [updateCircuitState]
  );

  const handleUpdateComponentProps = useCallback(
    (id, updates) => {
      updateCircuitState((prev) => ({
        ...prev,
        components: prev.components.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        activePreset: null,
      }));
    },
    [updateCircuitState]
  );

  const handleDeleteComponent = useCallback(
    (id) => {
      updateCircuitState((prev) => {
        const nextComponents = prev.components.filter((c) => c.id !== id);
        const nextWires = prev.wires.filter(
          (w) => !w.from.startsWith(`${id}:`) && !w.to.startsWith(`${id}:`)
        );
        const empty = nextComponents.length === 0 && nextWires.length === 0;
        return {
          ...prev,
          initialized: true,
          cleared: empty,
          components: nextComponents,
          wires: nextWires,
          isSimulating: empty ? false : prev.isSimulating,
          activePreset: null,
        };
      });
      setSelectedItem(null);
    },
    [updateCircuitState]
  );

  const handleAddWire = useCallback(
    (from, to) => {
      updateCircuitState((prev) => {
        const duplicate = prev.wires.some(
          (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from)
        );
        if (duplicate) return prev;
        return {
          ...prev,
          initialized: true,
          cleared: false,
          wires: [...prev.wires, { id: makeId('w'), from, to }],
          activePreset: null,
        };
      });
    },
    [updateCircuitState]
  );

  const handleDeleteWire = useCallback(
    (id) => {
      updateCircuitState((prev) => ({
        ...prev,
        wires: prev.wires.filter((w) => w.id !== id),
        activePreset: null,
      }));
      setSelectedItem(null);
    },
    [updateCircuitState]
  );

  const loadPresetAndLog = (presetKey) => {
    let preset;
    if (presetKey === 'series') {
      preset = createSeriesPreset();
    } else if (presetKey === 'parallel') {
      preset = createParallelPreset();
    } else {
      preset = createBuilderPreset(presetKey);
    }

    updateCircuitState({
      initialized: true,
      cleared: false,
      components: preset.components,
      wires: preset.wires,
      isSimulating: true,
      activePreset: presetKey,
    });
    setSelectedItem(null);
    setToolMode('select');
    setLastEvaluation(null);

    if (onRecordHistory) {
      const solved = solveCircuit(preset.components, preset.wires);
      const labelMap = {
        A: 'Circuit Builder Preset A',
        B: 'Circuit Builder Preset B',
        series: 'Series Circuit Experiment',
        parallel: 'Parallel Circuit Experiment',
      };
      if (solved.voltage !== null && solved.equivalentResistance !== null) {
        onRecordHistory(
          labelMap[presetKey],
          solved.voltage,
          Number(solved.equivalentResistance.toFixed(2))
        );
      }
    }
  };

  const handleResetCircuit = () => {
    updateCircuitState(createInitialCircuitState());
    setSelectedItem(null);
    setToolMode('select');
    setLastEvaluation(null);
  };

  const handleClearCanvas = () => {
    updateCircuitState(createClearedCircuitState());
    setSelectedItem(null);
    setToolMode('select');
    setLastEvaluation(null);
  };

  const handleSaveRun = () => {
    if (
      !isSimulating ||
      !solver.isCompleteLoop ||
      solver.voltage === null ||
      solver.equivalentResistance === null
    ) {
      return;
    }
    if (onRecordHistory) {
      const label =
        activePreset === 'series'
          ? 'Series Circuit Experiment'
          : activePreset === 'parallel'
            ? 'Parallel Circuit Experiment'
            : activePreset
              ? `Circuit Builder Preset ${activePreset}`
              : `Custom ${solver.topology === 'series' ? 'Series' : solver.topology === 'parallel' ? 'Parallel' : 'DC'} Circuit`;
      onRecordHistory(label, solver.voltage, Number(solver.equivalentResistance.toFixed(2)));
      setSavedNotice(true);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setSavedNotice(false), 1800);
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItem) {
        e.preventDefault();
        if (selectedItem.kind === 'component') handleDeleteComponent(selectedItem.id);
        if (selectedItem.kind === 'wire') handleDeleteWire(selectedItem.id);
      } else if ((e.key === 'r' || e.key === 'R') && selectedItem?.kind === 'component') {
        e.preventDefault();
        handleRotateComponent(selectedItem.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, handleDeleteComponent, handleDeleteWire, handleRotateComponent]);

  const canSave = isSimulating && solver.isCompleteLoop && solver.circuitCurrent !== null;

  const activeGuidedExpId = guidedState?.activeExperimentId || 'exp1';
  const activeGuidedStatus = guidedState?.experiments?.[activeGuidedExpId]?.status;

  const handleCheckGuidedCircuit = () => {
    if (activeGuidedStatus === 'paused') return;
    const exp3Readings = guidedState?.exp3Readings || [];
    const evaluation = evaluateExperimentCircuit(activeGuidedExpId, components, wires, {
      exp3Readings,
    });
    setLastEvaluation(evaluation);
    if (evaluation.passed) {
      setIsSimulating(true);
      if (
        activeGuidedExpId === 'exp3' &&
        exp3Readings.length === 1 &&
        evaluation.measurements
      ) {
        onUpdateExp3Readings?.((prev) => [
          prev[0],
          {
            voltage: evaluation.measurements.voltage,
            resistance: evaluation.measurements.resistance,
            current: evaluation.measurements.current,
          },
        ]);
      }
    }
    onRecordGuidedEvaluation?.(activeGuidedExpId, evaluation);
  };

  const handleCaptureExp3Setting = (slotIndex) => {
    if (activeGuidedStatus === 'paused') return;
    const valid = evaluateExperimentCircuit('exp1', components, wires).passed;
    if (!valid || solver.ammeterReading === null) return;
    const rVal = solver.resistorReadings[0]?.resistance;
    if (!rVal) return;
    if (activeGuidedStatus === 'not_started') {
      onStartGuidedExperiment?.('exp3');
    }
    const entry = {
      voltage: solver.voltage,
      resistance: rVal,
      current: solver.ammeterReading,
    };
    onUpdateExp3Readings?.((prev) => {
      const next = [...prev];
      next[slotIndex] = entry;
      return next.slice(0, 2);
    });
    setLastEvaluation(null);
  };

  const handleClearExp3Settings = () => {
    onUpdateExp3Readings?.([]);
    setLastEvaluation(null);
  };

  const handleReturnToBuilder = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectExperiment = (expId) => {
    onSelectGuidedExperiment?.(expId);
    setLastEvaluation(null);
  };

  const handleStartExperiment = (expId) => {
    onStartGuidedExperiment?.(expId);
    if (components.length > 0 && !isSimulating) {
      setIsSimulating(true);
    }
  };

  const handlePauseExperiment = (expId) => {
    onPauseGuidedExperiment?.(expId);
  };

  const handleResumeExperiment = (expId) => {
    onResumeGuidedExperiment?.(expId);
    if (components.length > 0 && !isSimulating) {
      setIsSimulating(true);
    }
  };

  const handleResetExperiment = (expId) => {
    onResetGuidedExperiment?.(expId);
    setLastEvaluation(null);
  };

  const handleResetGuided = () => {
    onResetGuidedProgress?.();
    setLastEvaluation(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Simulation Controls + Single / Series / Parallel Presets */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSimulating(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                isSimulating
                  ? 'bg-[#19A66A] text-white shadow-sm'
                  : 'bg-[#1769E0] hover:bg-[#145BC4] text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Simulation</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSimulating(false)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
                !isSimulating
                  ? 'bg-[#10233F] text-white border-[#10233F]'
                  : 'bg-white text-[#172B4D] border-[#DCE3ED] hover:bg-[#F5F7FA]'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Simulation</span>
            </button>

            <button
              type="button"
              onClick={handleResetCircuit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-white border border-[#DCE3ED] text-[#172B4D] hover:bg-[#F5F7FA] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleClearCanvas}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-white border border-[#E5B8B8] text-[#B83232] hover:bg-[#FDF0F0] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Circuit</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSaveRun}
            title={
              canSave
                ? 'Save this valid circuit run to Experiment History'
                : 'Run a valid closed circuit to save'
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
              savedNotice
                ? 'bg-[#EAF8F1] border-[#19A66A] text-[#148554]'
                : canSave
                  ? 'bg-[#18365B] border-[#18365B] text-white hover:bg-[#10233F]'
                  : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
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

        {/* Experiment Presets Row */}
        <div className="pt-2.5 border-t border-[#E6ECF5] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66758A] mr-1">
            Load Experiment:
          </span>

          <button
            type="button"
            onClick={() => loadPresetAndLog('A')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
              activePreset === 'A'
                ? 'bg-[#1769E0] text-white border-[#1769E0]'
                : 'bg-[#EAF3FF] text-[#10233F] border-[#BFD7F8] hover:bg-[#DCEBFF]'
            }`}
          >
            Preset A: 12V, 6Ω = 2A
          </button>

          <button
            type="button"
            onClick={() => loadPresetAndLog('B')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
              activePreset === 'B'
                ? 'bg-[#1769E0] text-white border-[#1769E0]'
                : 'bg-[#EAF3FF] text-[#10233F] border-[#BFD7F8] hover:bg-[#DCEBFF]'
            }`}
          >
            Preset B: 12V, 12Ω = 1A
          </button>

          <button
            type="button"
            onClick={() => loadPresetAndLog('series')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
              activePreset === 'series'
                ? 'bg-[#1769E0] text-white border-[#1769E0]'
                : 'bg-[#F5F2FD] text-[#49328E] border-[#D4C7F7] hover:bg-[#EAE3FC]'
            }`}
          >
            Series Lab: 12V, 4Ω + 8Ω (1A)
          </button>

          <button
            type="button"
            onClick={() => loadPresetAndLog('parallel')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
              activePreset === 'parallel'
                ? 'bg-[#1769E0] text-white border-[#1769E0]'
                : 'bg-[#EAF8F1] text-[#126E47] border-[#BDE8D2] hover:bg-[#D8F3E5]'
            }`}
          >
            Parallel Lab: 12V, 6Ω || 12Ω (3A)
          </button>
        </div>
      </section>

      {/* 1. Circuit Builder & Component Toolbox */}
      <div ref={workspaceRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-1 xl:col-span-3 order-2 xl:order-1">
          <ComponentToolbox
            toolMode={toolMode}
            onToggleWireMode={() => setToolMode((m) => (m === 'wire' ? 'select' : 'wire'))}
            onAddComponent={handleAddComponentFromToolbox}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-6 order-1 xl:order-2">
          <CircuitCanvas
            components={components}
            wires={wires}
            solver={solver}
            isSimulating={isSimulating}
            toolMode={toolMode}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
            onDropComponent={handleDropComponent}
            onMoveComponent={handleMoveComponent}
            onRotateComponent={handleRotateComponent}
            onToggleSwitch={handleToggleSwitch}
            onDeleteComponent={handleDeleteComponent}
            onAddWire={handleAddWire}
            onDeleteWire={handleDeleteWire}
            onActivateWireMode={() => setToolMode('wire')}
          />
        </div>

        <div className="md:col-span-1 xl:col-span-3 order-3">
          <PropertiesPanel
            selectedItem={selectedItem}
            components={components}
            wires={wires}
            solver={solver}
            isSimulating={isSimulating}
            onUpdateComponentProps={handleUpdateComponentProps}
            onRotateComponent={handleRotateComponent}
            onDeleteComponent={handleDeleteComponent}
            onToggleSwitch={handleToggleSwitch}
            onDeleteWire={handleDeleteWire}
          />
        </div>
      </div>

      {/* 2. Live Circuit Measurements */}
      <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#10233F] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-wide">
            Component-Level Live Measurements
          </h3>
          <span className="text-xs text-[#C8D8EE]">
            {isSimulating && solver.isCompleteLoop && solver.equivalentResistance !== null
              ? `V_source = ${solver.voltage} V • R_eq = ${formatTwoDecimals(solver.equivalentResistance)} Ω • I_total = ${formatTwoDecimals(solver.circuitCurrent)} A`
              : 'Complete a valid circuit and run Simulation to view component readings'}
          </span>
        </div>

        <div className="p-4 overflow-x-auto">
          {solver.resistorReadings.length > 0 ? (
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#DCE3ED] text-left font-semibold uppercase tracking-wider text-[#66758A]">
                  <th className="py-2.5 px-3">Component</th>
                  <th className="py-2.5 px-3">Resistance</th>
                  <th className="py-2.5 px-3">Voltage Drop (V)</th>
                  <th className="py-2.5 px-3">Current (I)</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECF5]">
                {solver.resistorReadings.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F9FBFD]">
                    <td className="py-2.5 px-3 font-bold text-[#10233F]">{r.label}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#7654D6]">{r.resistance} Ω</td>
                    <td className="py-2.5 px-3 font-bold text-[#1769E0]">
                      {isSimulating && r.isConnected ? `${formatTwoDecimals(r.voltageDrop)} V` : '---'}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#19A66A]">
                      {isSimulating && r.isConnected ? `${formatTwoDecimals(r.current)} A` : '---'}
                    </td>
                    <td className="py-2.5 px-3">
                      {!isSimulating ? (
                        <span className="text-[#66758A]">Simulation stopped</span>
                      ) : r.isConnected ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#EAF8F1] text-[#126E47] font-semibold">
                          Active in loop
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#FFF8E6] text-[#7D5A00] font-semibold">
                          Disconnected
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-[#66758A]">No resistors placed on the canvas yet.</p>
          )}
        </div>
      </section>

      {/* 3. Guided Practical Experiments & Circuit Evaluation */}
      {guidedState && (
        <GuidedExperiments
          components={components}
          wires={wires}
          solver={solver}
          guidedState={guidedState}
          lastEvaluation={lastEvaluation}
          onSelectExperiment={handleSelectExperiment}
          onStartExperiment={handleStartExperiment}
          onPauseExperiment={handlePauseExperiment}
          onResumeExperiment={handleResumeExperiment}
          onResetExperiment={handleResetExperiment}
          onCheckCircuit={handleCheckGuidedCircuit}
          onCaptureExp3Setting={handleCaptureExp3Setting}
          onClearExp3Settings={handleClearExp3Settings}
          onReturnToBuilder={handleReturnToBuilder}
          onResetGuidedProgress={handleResetGuided}
        />
      )}
    </div>
  );
}
