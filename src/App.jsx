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
import {
  DEFAULT_GUIDED_STATE,
  loadGuidedState,
  saveGuidedState,
  selectGuidedExperiment,
  startExperimentState,
  pauseExperimentState,
  resumeExperimentState,
  resetExperimentState,
  recordExperimentEvaluation,
  tickExperimentTimer,
} from './utils/guidedState';

const HISTORY_STORAGE_KEY = 'virtual_lab_x_experiment_history';
const MAX_HISTORY_ENTRIES = 200;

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
    saveGuidedState(guidedState);
  }, [guidedState]);

  useEffect(() => {
    saveCircuitState(circuitState);
  }, [circuitState]);

  // Run elapsed-time counter only while on Circuit Builder and active experiment is In Progress
  const activeGuidedExpStatus =
    guidedState.experiments?.[guidedState.activeExperimentId]?.status;
  useEffect(() => {
    if (activePage !== 'builder' || activeGuidedExpStatus !== 'in_progress') {
      return undefined;
    }
    const timer = setInterval(() => {
      setGuidedState((prev) => tickExperimentTimer(prev));
    }, 1000);
    return () => clearInterval(timer);
  }, [activePage, activeGuidedExpStatus]);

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
    setGuidedState((prev) => selectGuidedExperiment(prev, expId));
  }, []);

  const handleStartGuidedExperiment = useCallback((expId) => {
    setGuidedState((prev) => startExperimentState(prev, expId));
  }, []);

  const handlePauseGuidedExperiment = useCallback((expId) => {
    setGuidedState((prev) => pauseExperimentState(prev, expId));
  }, []);

  const handleResumeGuidedExperiment = useCallback((expId) => {
    setGuidedState((prev) => resumeExperimentState(prev, expId));
  }, []);

  const handleResetGuidedExperiment = useCallback((expId) => {
    setGuidedState((prev) => resetExperimentState(prev, expId));
  }, []);

  const handleRecordGuidedEvaluation = useCallback(
    (expId, evaluation) => {
      const wasAlreadyCompleted = Boolean(guidedState.experiments?.[expId]?.completed);

      setGuidedState((prev) => recordExperimentEvaluation(prev, expId, evaluation));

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
              onStartGuidedExperiment={handleStartGuidedExperiment}
              onPauseGuidedExperiment={handlePauseGuidedExperiment}
              onResumeGuidedExperiment={handleResumeGuidedExperiment}
              onResetGuidedExperiment={handleResetGuidedExperiment}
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
