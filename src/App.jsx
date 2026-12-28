import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import CircuitBuilder from './pages/CircuitBuilder';
import KnowledgeHub from './pages/KnowledgeHub';
import History from './pages/History';
import About from './pages/About';
import {
  VOLTAGE_DEFAULT,
  RESISTANCE_DEFAULT,
  EXPERIMENT_PRESETS,
  calculateCurrent,
  getActivePreset,
} from './utils/calculations';
import { loadCircuitState, saveCircuitState } from './utils/circuitStorage';

const HISTORY_STORAGE_KEY = 'virtual_lab_x_experiment_history';
const GUIDED_STORAGE_KEY = 'virtual_lab_x_guided_progress_v1';
const MAX_HISTORY_ENTRIES = 200;

const DEFAULT_GUIDED_STATE = {
  activeExperimentId: 'exp1',
  experiments: {
    exp1: { completed: false, score: 0, attempts: 0, completedAt: null },
    exp2: { completed: false, score: 0, attempts: 0, completedAt: null },
    exp3: { completed: false, score: 0, attempts: 0, completedAt: null },
  },
  exp3Readings: [],
};

function loadGuidedState() {
  try {
    const raw = localStorage.getItem(GUIDED_STORAGE_KEY);
    if (!raw) return DEFAULT_GUIDED_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_GUIDED_STATE;
    return {
      activeExperimentId: ['exp1', 'exp2', 'exp3'].includes(parsed.activeExperimentId)
        ? parsed.activeExperimentId
        : 'exp1',
      experiments: {
        exp1: { ...DEFAULT_GUIDED_STATE.experiments.exp1, ...(parsed.experiments?.exp1 || {}) },
        exp2: { ...DEFAULT_GUIDED_STATE.experiments.exp2, ...(parsed.experiments?.exp2 || {}) },
        exp3: { ...DEFAULT_GUIDED_STATE.experiments.exp3, ...(parsed.experiments?.exp3 || {}) },
      },
      exp3Readings: Array.isArray(parsed.exp3Readings)
        ? parsed.exp3Readings.filter(
            (r) =>
              r &&
              Number.isFinite(Number(r.voltage)) &&
              Number.isFinite(Number(r.resistance)) &&
              Number.isFinite(Number(r.current))
          )
        : [],
    };
  } catch {
    return DEFAULT_GUIDED_STATE;
  }
}

function loadStoredHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e) =>
          e &&
          typeof e === 'object' &&
          typeof e.name === 'string' &&
          Number.isFinite(Number(e.voltage)) &&
          Number.isFinite(Number(e.resistance)) &&
          Number.isFinite(Number(e.current))
      )
      .slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState('lab');
  const [voltage, setVoltage] = useState(VOLTAGE_DEFAULT);
  const [resistance, setResistance] = useState(RESISTANCE_DEFAULT);
  const [prevVoltage, setPrevVoltage] = useState(null);
  const [prevResistance, setPrevResistance] = useState(null);
  const [history, setHistory] = useState(loadStoredHistory);
  const [guidedState, setGuidedState] = useState(loadGuidedState);
  const [circuitState, setCircuitState] = useState(loadCircuitState);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(GUIDED_STORAGE_KEY, JSON.stringify(guidedState));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [guidedState]);

  useEffect(() => {
    saveCircuitState(circuitState);
  }, [circuitState]);

  const current = calculateCurrent(voltage, resistance);

  const recordHistoryEntry = useCallback((name, v, r) => {
    const safeV = Number(v);
    const safeR = Number(r);
    if (!Number.isFinite(safeV) || !Number.isFinite(safeR) || safeR <= 0) return;
    const calculatedI = safeV / safeR;
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(name || 'Experiment'),
      voltage: safeV,
      resistance: safeR,
      current: Number(calculatedI.toFixed(2)),
      timestamp: new Date().toLocaleString(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES));
  }, []);

  const handleVoltageChange = (newVoltage) => {
    setPrevVoltage(voltage);
    setPrevResistance(resistance);
    setVoltage(newVoltage);
  };

  const handleResistanceChange = (newResistance) => {
    setPrevVoltage(voltage);
    setPrevResistance(resistance);
    setResistance(newResistance);
  };

  const handleSelectExperimentA = () => {
    setPrevVoltage(voltage);
    setPrevResistance(resistance);
    setVoltage(EXPERIMENT_PRESETS.A.voltage);
    setResistance(EXPERIMENT_PRESETS.A.resistance);
    recordHistoryEntry(
      EXPERIMENT_PRESETS.A.name,
      EXPERIMENT_PRESETS.A.voltage,
      EXPERIMENT_PRESETS.A.resistance
    );
  };

  const handleSelectExperimentB = () => {
    setPrevVoltage(voltage);
    setPrevResistance(resistance);
    setVoltage(EXPERIMENT_PRESETS.B.voltage);
    setResistance(EXPERIMENT_PRESETS.B.resistance);
    recordHistoryEntry(
      EXPERIMENT_PRESETS.B.name,
      EXPERIMENT_PRESETS.B.voltage,
      EXPERIMENT_PRESETS.B.resistance
    );
  };

  const handleReset = () => {
    setVoltage(VOLTAGE_DEFAULT);
    setResistance(RESISTANCE_DEFAULT);
    setPrevVoltage(null);
    setPrevResistance(null);
  };

  const handleSaveToHistory = () => {
    const preset = getActivePreset(voltage, resistance);
    const name = preset ? `Experiment ${preset}` : 'Custom Experiment';
    recordHistoryEntry(name, voltage, resistance);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleSelectGuidedExperiment = useCallback((expId) => {
    setGuidedState((prev) => ({
      ...prev,
      activeExperimentId: expId,
    }));
  }, []);

  const handleRecordGuidedEvaluation = useCallback(
    (expId, evaluation) => {
      const wasAlreadyCompleted = Boolean(guidedState.experiments?.[expId]?.completed);

      setGuidedState((prev) => {
        const existing = prev.experiments[expId] || {
          completed: false,
          score: 0,
          attempts: 0,
          completedAt: null,
        };
        const isNowCompleted = existing.completed || evaluation.passed;
        return {
          ...prev,
          experiments: {
            ...prev.experiments,
            [expId]: {
              completed: isNowCompleted,
              score: Math.max(existing.score || 0, evaluation.score || 0),
              attempts: (existing.attempts || 0) + 1,
              completedAt:
                existing.completedAt || (evaluation.passed ? new Date().toLocaleString() : null),
            },
          },
        };
      });

      // Log unique completion milestone to Experiment History (never duplicated)
      if (!wasAlreadyCompleted && evaluation.passed && evaluation.measurements) {
        const expNumber = expId === 'exp1' ? 1 : expId === 'exp2' ? 2 : 3;
        recordHistoryEntry(
          `Guided Experiment ${expNumber} Passed`,
          evaluation.measurements.voltage,
          evaluation.measurements.resistance
        );
      }
    },
    [guidedState.experiments, recordHistoryEntry]
  );

  const handleUpdateExp3Readings = useCallback((updater) => {
    setGuidedState((prev) => ({
      ...prev,
      exp3Readings: typeof updater === 'function' ? updater(prev.exp3Readings) : updater,
    }));
  }, []);

  const handleResetGuidedProgress = useCallback(() => {
    setGuidedState(DEFAULT_GUIDED_STATE);
  }, []);

  const handleUpdateCircuitState = useCallback((updater) => {
    setCircuitState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveCircuitState(next);
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D] flex flex-col lg:flex-row">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">
        <div className="max-w-[1220px] mx-auto">
          <Header activePage={activePage} />

          {activePage === 'lab' && (
            <Dashboard
              voltage={voltage}
              resistance={resistance}
              current={current}
              prevVoltage={prevVoltage}
              prevResistance={prevResistance}
              onVoltageChange={handleVoltageChange}
              onResistanceChange={handleResistanceChange}
              onSelectExperimentA={handleSelectExperimentA}
              onSelectExperimentB={handleSelectExperimentB}
              onReset={handleReset}
              onSaveToHistory={handleSaveToHistory}
            />
          )}

          {activePage === 'builder' && (
            <CircuitBuilder
              onRecordHistory={recordHistoryEntry}
              circuitState={circuitState}
              onUpdateCircuitState={handleUpdateCircuitState}
              guidedState={guidedState}
              onSelectGuidedExperiment={handleSelectGuidedExperiment}
              onRecordGuidedEvaluation={handleRecordGuidedEvaluation}
              onUpdateExp3Readings={handleUpdateExp3Readings}
              onResetGuidedProgress={handleResetGuidedProgress}
            />
          )}

          {activePage === 'knowledge' && <KnowledgeHub />}

          {activePage === 'history' && (
            <History
              history={history}
              onClearHistory={handleClearHistory}
              onGoToLab={() => setActivePage('lab')}
            />
          )}

          {activePage === 'about' && <About />}
        </div>
      </main>
    </div>
  );
}
