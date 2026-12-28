import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  Trash2,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Circle,
  BookOpen,
  GitBranch,
} from 'lucide-react';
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
  const [guideTab, setGuideTab] = useState('series'); // 'single' | 'series' | 'parallel'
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
      setGuideTab('series');
    } else if (presetKey === 'parallel') {
      preset = createParallelPreset();
      setGuideTab('parallel');
    } else {
      preset = createBuilderPreset(presetKey);
      setGuideTab('single');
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
    setGuideTab('single');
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

  const handleCheckGuidedCircuit = () => {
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
    if (!solver.isCompleteLoop || solver.ammeterReading === null) return;
    const rVal = solver.resistorReadings[0]?.resistance;
    if (!rVal) return;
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

  const handleResetGuided = () => {
    onResetGuidedProgress?.();
    setLastEvaluation(null);
  };

  // Guided Experiment content per mode (observations computed dynamically from live solver)
  const guidedConfig = useMemo(() => {
    const activeRes = solver.resistorReadings.filter((r) => r.isConnected);
    const hasLiveSolution =
      isSimulating &&
      solver.isCompleteLoop &&
      solver.voltage !== null &&
      solver.equivalentResistance !== null &&
      solver.circuitCurrent !== null;

    if (guideTab === 'series') {
      let observation =
        'In a series circuit, resistances sum together (Req = R₁ + R₂ + ...). The exact same current flows through every resistor while total voltage divides across them.';
      if (hasLiveSolution && solver.topology === 'series' && activeRes.length >= 2) {
        const rSumExpr = activeRes.map((r) => `${r.resistance} Ω`).join(' + ');
        const vSumExpr = activeRes.map((r) => `${formatTwoDecimals(r.voltageDrop)} V`).join(' + ');
        observation = `In this series circuit, total resistance adds up (Req = ${rSumExpr} = ${formatTwoDecimals(solver.equivalentResistance)} Ω). Every resistor carries the same ${formatTwoDecimals(solver.circuitCurrent)} A current, while the ${solver.voltage} V supply divides proportionally (${vSumExpr} = ${formatTwoDecimals(solver.voltage)} V).`;
      }
      return {
        title: 'Guided Experiment: Series Circuit (V = V₁ + V₂, I = Constant)',
        steps: [
          {
            label: 'Place 1 DC Battery and 2 or more Resistors (R1, R2) onto the canvas',
            done: solver.checklist.hasBattery && solver.checklist.hasMultipleResistors,
          },
          {
            label: 'Connect Battery (+) → Switch → Ammeter → R1 → R2 → Battery (−) in one single loop',
            done:
              solver.isCompleteLoop &&
              solver.topology === 'series' &&
              solver.checklist.ammeterInSeries,
          },
          {
            label: 'Connect Voltmeters (V1, V2) in parallel across each Resistor to observe voltage drops',
            done: solver.topology === 'series' && solver.checklist.voltmeterInParallel,
          },
          {
            label: 'Verify Switch is ON and Simulation is running',
            done: isSimulating && solver.isCompleteLoop && solver.topology === 'series',
          },
        ],
        observation,
      };
    }

    if (guideTab === 'parallel') {
      let observation =
        'In a parallel circuit, every branch receives the full source voltage. Branch currents split inversely with resistance (I_k = V / R_k) and sum to total current, making Req smaller than any individual branch.';
      if (hasLiveSolution && solver.topology === 'parallel' && activeRes.length >= 2) {
        const iParts = activeRes
          .map((r) => `${r.label}: ${formatTwoDecimals(r.current)} A`)
          .join(', ');
        observation = `In this parallel circuit, each branch receives the full ${formatTwoDecimals(solver.voltage)} V supply. Branch currents split inversely with resistance (${iParts}) and sum to I_total = ${formatTwoDecimals(solver.circuitCurrent)} A, giving Req = ${formatTwoDecimals(solver.equivalentResistance)} Ω.`;
      }
      return {
        title: 'Guided Experiment: Parallel Circuit (V = Constant, I_total = I₁ + I₂)',
        steps: [
          {
            label: 'Place 1 DC Battery and 2 or more Resistors (R1, R2) in separate branches',
            done: solver.checklist.hasBattery && solver.checklist.hasMultipleResistors,
          },
          {
            label: 'Wire both Resistors across the same positive and negative supply rails',
            done: solver.isCompleteLoop && solver.topology === 'parallel',
          },
          {
            label: 'Place Ammeters in the main trunk and/or individual branches and Voltmeter across rails',
            done:
              solver.topology === 'parallel' &&
              solver.checklist.ammeterInSeries &&
              solver.checklist.voltmeterInParallel,
          },
          {
            label: 'Verify Switch is ON and Simulation is running',
            done: isSimulating && solver.isCompleteLoop && solver.topology === 'parallel',
          },
        ],
        observation,
      };
    }

    let observation =
      'At constant voltage, current is inversely proportional to resistance (I = V / R). Doubling resistance cuts current in half.';
    if (hasLiveSolution && activeRes.length >= 1) {
      observation = `Live circuit check: ${solver.voltage} V across Req = ${formatTwoDecimals(solver.equivalentResistance)} Ω produces ${formatTwoDecimals(solver.circuitCurrent)} A. Try doubling resistance (e.g., Preset A 6 Ω → Preset B 12 Ω at 12 V) to verify current halves from 2.00 A to 1.00 A.`;
    }
    return {
      title: "Guided Experiment: Single-Resistor Ohm's Law",
      steps: [
        {
          label: 'Place a DC Battery and a Resistor onto the canvas',
          done: solver.checklist.hasBattery && solver.checklist.hasResistor,
        },
        {
          label: 'Add an Ammeter in series and a Voltmeter in parallel across the Resistor',
          done: solver.checklist.ammeterInSeries && solver.checklist.voltmeterInParallel,
        },
        {
          label: 'Close the Switch (ON) and start the simulation',
          done: isSimulating && solver.isCompleteLoop && solver.checklist.switchClosed,
        },
        {
          label: 'Compare Preset A (12 V, 6 Ω → 2.00 A) and Preset B (12 V, 12 Ω → 1.00 A)',
          done: activePreset === 'A' || activePreset === 'B',
        },
      ],
      observation,
    };
  }, [guideTab, solver, isSimulating, activePreset]);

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

      {/* Main 3-Panel Engineering Workspace (3 columns on xl >=1280px; stacked cleanly on tablet/1024px) */}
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

      {/* Live Multi-Resistor Component Measurements Table */}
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

      {/* Guided Practical Experiments & Automatic Circuit Evaluation */}
      {guidedState && (
        <GuidedExperiments
          components={components}
          wires={wires}
          solver={solver}
          guidedState={guidedState}
          lastEvaluation={lastEvaluation}
          onSelectExperiment={handleSelectExperiment}
          onCheckCircuit={handleCheckGuidedCircuit}
          onCaptureExp3Setting={handleCaptureExp3Setting}
          onClearExp3Settings={handleClearExp3Settings}
          onReturnToBuilder={handleReturnToBuilder}
          onResetGuidedProgress={handleResetGuided}
        />
      )}

      {/* Educational Mode: Guided Experiments + Series vs Parallel Comparison Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Guided Experiments (Single / Series / Parallel) */}
        <section className="lg:col-span-7 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
          <div className="bg-[#10233F] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#69A7FF]" />
              <h3 className="text-sm font-semibold tracking-wide">Educational Guided Mode</h3>
            </div>
            <div className="flex items-center gap-1">
              {[
                { id: 'single', label: 'Single' },
                { id: 'series', label: 'Series' },
                { id: 'parallel', label: 'Parallel' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGuideTab(tab.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    guideTab === tab.id
                      ? 'bg-[#1769E0] text-white'
                      : 'bg-[#18365B] text-[#C8D8EE] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#10233F]">{guidedConfig.title}</h4>
            <div className="space-y-2">
              {guidedConfig.steps.map((step, idx) => (
                <div
                  key={step.label}
                  className={`flex items-start gap-2.5 px-3 py-2 rounded-md border text-xs ${
                    step.done
                      ? 'bg-[#EAF8F1] border-[#BDE8D2] text-[#125B3B]'
                      : 'bg-[#F9FBFD] border-[#E6ECF5] text-[#172B4D]'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#19A66A] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#9AA8BC] shrink-0 mt-0.5" />
                  )}
                  <span>
                    <strong>Step {idx + 1}:</strong> {step.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded-md p-3 text-xs text-[#18365B] leading-relaxed">
              <strong className="text-[#10233F]">Key Observation:</strong> {guidedConfig.observation}
            </div>
          </div>
        </section>

        {/* Series vs Parallel Comparison Table */}
        <section className="lg:col-span-5 bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#69A7FF]" />
            <h3 className="text-sm font-semibold tracking-wide">Series vs Parallel Comparison</h3>
          </div>
          <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#DCE3ED] text-left text-[11px] font-semibold uppercase text-[#66758A]">
                    <th className="py-2 px-2">Property</th>
                    <th className="py-2 px-2">Series</th>
                    <th className="py-2 px-2">Parallel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF5] text-[#172B4D]">
                  <tr>
                    <td className="py-2 px-2 font-semibold text-[#10233F]">Current (I)</td>
                    <td className="py-2 px-2">Same everywhere (I = I₁ = I₂)</td>
                    <td className="py-2 px-2">Splits across branches (I = I₁ + I₂)</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 font-semibold text-[#10233F]">Voltage (V)</td>
                    <td className="py-2 px-2">Divides across loads (V = V₁ + V₂)</td>
                    <td className="py-2 px-2">Same across branches (V = V₁ = V₂)</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 font-semibold text-[#10233F]">Equivalent R</td>
                    <td className="py-2 px-2 font-semibold text-[#7654D6]">R_eq = R₁ + R₂</td>
                    <td className="py-2 px-2 font-semibold text-[#7654D6]">1/R_eq = 1/R₁ + 1/R₂</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 font-semibold text-[#10233F]">Lab Example</td>
                    <td className="py-2 px-2">12 V, 4 Ω + 8 Ω → 1.00 A</td>
                    <td className="py-2 px-2">12 V, 6 Ω || 12 Ω → 3.00 A</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-[#F5F7FA] border border-[#DCE3ED] rounded p-2.5 text-[11px] text-[#66758A]">
              Try loading <strong>Series Lab</strong> and <strong>Parallel Lab</strong> above, or
              edit resistor values in the Properties Panel to observe real-time KVL &amp; KCL updates.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
