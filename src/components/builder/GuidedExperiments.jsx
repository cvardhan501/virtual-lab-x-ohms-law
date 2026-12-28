import React from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Wrench,
  RotateCcw,
  Award,
  PlusCircle,
  Play,
  Pause,
  Sliders,
  Clock,
} from 'lucide-react';
import {
  GUIDED_EXPERIMENTS,
  getExperimentChecklist,
  evaluateExperimentCircuit,
} from '../../utils/experimentEvaluator';
import { formatElapsedTime } from '../../utils/guidedState';
import { formatTwoDecimals } from '../../utils/calculations';
import ReferenceCircuitDiagram from './ReferenceCircuitDiagram';

const STATUS_BADGE = {
  not_started: {
    label: 'Not Started',
    classes: 'bg-[#F5F7FA] text-[#66758A] border-[#DCE3ED]',
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-[#EAF3FF] text-[#1769E0] border-[#BFD7F8]',
  },
  paused: {
    label: 'Paused',
    classes: 'bg-[#FFF8E6] text-[#7D5A00] border-[#F2DC9B]',
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#EAF8F1] text-[#126E47] border-[#BDE8D2]',
  },
};

export default function GuidedExperiments({
  components,
  wires,
  solver,
  guidedState,
  lastEvaluation,
  onSelectExperiment,
  onStartExperiment,
  onPauseExperiment,
  onResumeExperiment,
  onResetExperiment,
  onCheckCircuit,
  onCaptureExp3Setting,
  onClearExp3Settings,
  onReturnToBuilder,
  onResetGuidedProgress,
}) {
  const activeExpId = guidedState.activeExperimentId || 'exp1';
  const activeIdx = GUIDED_EXPERIMENTS.findIndex((e) => e.id === activeExpId);
  const activeExp = GUIDED_EXPERIMENTS[activeIdx] || GUIDED_EXPERIMENTS[0];
  const prevExp = activeIdx > 0 ? GUIDED_EXPERIMENTS[activeIdx - 1] : null;
  const nextExp =
    activeIdx >= 0 && activeIdx + 1 < GUIDED_EXPERIMENTS.length
      ? GUIDED_EXPERIMENTS[activeIdx + 1]
      : null;

  const expProgress = guidedState.experiments?.[activeExpId] || {};
  const expStatus = expProgress.status || (expProgress.completed ? 'completed' : 'not_started');
  const statusInfo = STATUS_BADGE[expStatus] || STATUS_BADGE.not_started;
  const exp3Readings = guidedState.exp3Readings || [];

  const checklist = getExperimentChecklist(activeExpId, components, wires, {
    solver,
    exp3Readings,
  });

  const completedCount = GUIDED_EXPERIMENTS.filter(
    (e) => guidedState.experiments?.[e.id]?.completed
  ).length;
  const totalScore = Math.round(
    GUIDED_EXPERIMENTS.reduce(
      (sum, e) => sum + (guidedState.experiments?.[e.id]?.bestScore || 0),
      0
    ) / GUIDED_EXPERIMENTS.length
  );

  // Determine if current live circuit is valid for Experiment 3 capture via actual evaluation
  const canCaptureExp3 =
    expStatus !== 'paused' && evaluateExperimentCircuit('exp1', components, wires).passed;

  const currentEval =
    lastEvaluation && lastEvaluation.experimentId === activeExpId ? lastEvaluation : null;

  const canStart = expStatus === 'not_started';
  const canPause = expStatus === 'in_progress';
  const canResume = expStatus === 'paused';
  const canResetExp =
    expStatus !== 'not_started' ||
    (expProgress.attempts || 0) > 0 ||
    (expProgress.elapsedSeconds || 0) > 0 ||
    (activeExpId === 'exp3' && exp3Readings.length > 0);
  const canCheck = expStatus !== 'paused';
  const canNext = Boolean(nextExp && expProgress.completed);

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
      {/* Navy Header with Overall Guided Score */}
      <div className="bg-[#10233F] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">
            Guided Practical Experiments &amp; Circuit Evaluation
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#18365B] border border-[#2C5282] text-[#EAF3FF] font-semibold">
            <Award className="w-3.5 h-3.5 text-[#FFD166]" />
            <span>
              {completedCount} / {GUIDED_EXPERIMENTS.length} Completed • Overall Score: {totalScore}%
            </span>
          </span>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={onResetGuidedProgress}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#18365B] hover:bg-[#234C80] text-[#C8D8EE] hover:text-white text-[11px] transition-colors"
              title="Reset all saved guided experiment progress"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All Progress</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* 1. Experiment Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {GUIDED_EXPERIMENTS.map((exp) => {
            const isSelected = exp.id === activeExpId;
            const prog = guidedState.experiments?.[exp.id];
            const st = prog?.status || (prog?.completed ? 'completed' : 'not_started');
            const badge = STATUS_BADGE[st] || STATUS_BADGE.not_started;

            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => onSelectExperiment(exp.id)}
                className={`p-3 rounded-md border text-left transition-colors ${
                  isSelected
                    ? 'bg-[#EAF3FF] border-[#1769E0] ring-1 ring-[#1769E0]'
                    : 'bg-[#F9FBFD] border-[#DCE3ED] hover:bg-[#F1F6FD]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#10233F]">{exp.shortTitle}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${badge.classes}`}
                  >
                    {prog?.completed ? `${prog.bestScore || 100}%` : badge.label}
                  </span>
                </div>
                <p className="text-[11px] text-[#66758A] mt-1 line-clamp-2">{exp.objective}</p>
              </button>
            );
          })}
        </div>

        {/* 2. Instructions + Dynamic Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Experiment Instructions */}
          <div className="lg:col-span-5 bg-[#F5F7FA] border border-[#DCE3ED] rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#10233F]">{activeExp.title}</h4>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${statusInfo.classes}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="text-xs text-[#18365B] leading-relaxed">{activeExp.objective}</p>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#172B4D] pt-1">
              {activeExp.instructions.map((inst) => (
                <li key={inst} className="leading-snug">
                  {inst}
                </li>
              ))}
            </ol>
          </div>

          {/* Right: Dynamic Auto-Verified Checklist */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3 border border-[#DCE3ED] rounded-md p-3.5 bg-white">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#18365B]">
                  Automatic Circuit Verification Checklist
                </span>
                <span className="text-xs font-bold text-[#1769E0]">
                  {checklist.completedCount} / {checklist.totalCount} Verified ({checklist.progressPercent}%)
                </span>
              </div>

              <div className="w-full h-2 bg-[#E6ECF5] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#19A66A] transition-all duration-300"
                  style={{ width: `${checklist.progressPercent}%` }}
                />
              </div>

              <div className="space-y-1.5 pt-1">
                {checklist.steps.map((step, idx) => {
                  const isCompleted = step.status === 'completed';
                  const isIncorrect = step.status === 'incorrect';
                  return (
                    <div
                      key={step.id}
                      aria-label={`${step.label}: ${step.status}`}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded border text-xs ${
                        isCompleted
                          ? 'bg-[#EAF8F1] border-[#BDE8D2] text-[#125B3B]'
                          : isIncorrect
                            ? 'bg-[#FDF0F0] border-[#F2C6C6] text-[#8F2828]'
                            : 'bg-[#F9FBFD] border-[#E6ECF5] text-[#172B4D]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-[#19A66A] shrink-0 mt-0.5" />
                        ) : isIncorrect ? (
                          <AlertTriangle className="w-4 h-4 text-[#D64545] shrink-0 mt-0.5" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border-2 border-[#B8C4D4] shrink-0 mt-0.5" />
                        )}
                        <span>
                          <strong>Step {idx + 1}:</strong> {step.label}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          isCompleted
                            ? 'bg-white text-[#126E47] border border-[#BDE8D2]'
                            : isIncorrect
                              ? 'bg-white text-[#B83232] border border-[#F2C6C6]'
                              : 'bg-white text-[#66758A] border border-[#DCE3ED]'
                        }`}
                      >
                        {isCompleted ? 'Completed' : isIncorrect ? 'Incorrect' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Experiment 3 Trial Capture Controls */}
            {activeExpId === 'exp3' && (
              <div className="bg-[#EAF3FF] border border-[#C6D8F2] rounded-md p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#10233F]">
                    Experiment 3 Trial Readings (Same Voltage, Two Resistances)
                  </span>
                  {exp3Readings.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearExp3Settings}
                      className="text-[11px] font-semibold text-[#B83232] hover:underline"
                    >
                      Clear Trials
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[0, 1].map((idx) => {
                    const reading = exp3Readings[idx];
                    return (
                      <div
                        key={idx}
                        className="bg-white border border-[#C6D8F2] rounded px-2.5 py-2 flex items-center justify-between"
                      >
                        <span className="font-semibold text-[#18365B]">Setting {idx + 1}:</span>
                        {reading ? (
                          <span className="font-bold text-[#10233F]">
                            {reading.voltage} V, {reading.resistance} Ω →{' '}
                            <span className="text-[#19A66A]">
                              {formatTwoDecimals(reading.current)} A
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#8A98AC]">Not recorded</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canCaptureExp3}
                    onClick={() => onCaptureExp3Setting(0)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      canCaptureExp3
                        ? 'bg-[#18365B] hover:bg-[#10233F] text-white'
                        : 'bg-[#DCE3ED] text-[#66758A] cursor-not-allowed'
                    }`}
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Capture Setting 1</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canCaptureExp3 || exp3Readings.length === 0}
                    onClick={() => onCaptureExp3Setting(1)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                      canCaptureExp3 && exp3Readings.length > 0
                        ? 'bg-[#18365B] hover:bg-[#10233F] text-white'
                        : 'bg-[#DCE3ED] text-[#66758A] cursor-not-allowed'
                    }`}
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Capture Setting 2</span>
                  </button>
                  {!canCaptureExp3 && (
                    <span className="text-[11px] text-[#66758A]">
                      {expStatus === 'paused'
                        ? 'Resume experiment to capture readings.'
                        : 'Build a valid closed series loop to capture readings.'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. Dedicated Experiment Controls Panel */}
        <div className="border border-[#DCE3ED] rounded-lg bg-[#F9FBFD] overflow-hidden">
          <div className="bg-[#18365B] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-[#69A7FF]" />
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Experiment Controls — {activeExp.shortTitle}
              </h4>
            </div>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded border ${statusInfo.classes}`}
            >
              Status: {statusInfo.label}
            </span>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Experiment Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="bg-white border border-[#DCE3ED] rounded px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-[#66758A]">Status</div>
                <div className="font-bold text-[#10233F] mt-0.5">{statusInfo.label}</div>
              </div>
              <div className="bg-white border border-[#DCE3ED] rounded px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-[#66758A]">Attempts</div>
                <div className="font-bold text-[#10233F] mt-0.5">{expProgress.attempts || 0}</div>
              </div>
              <div className="bg-white border border-[#DCE3ED] rounded px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-[#66758A]">Best Score</div>
                <div className="font-bold text-[#19A66A] mt-0.5">{expProgress.bestScore || 0}%</div>
              </div>
              <div className="bg-white border border-[#DCE3ED] rounded px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                  Current / Checklist
                </div>
                <div className="font-bold text-[#1769E0] mt-0.5">
                  {expProgress.currentScore || 0}% • {checklist.progressPercent}%
                </div>
              </div>
              <div className="bg-white border border-[#DCE3ED] rounded px-3 py-2 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-semibold uppercase text-[#66758A] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Elapsed Time</span>
                </div>
                <div className="font-bold text-[#10233F] mt-0.5 font-mono">
                  {formatElapsedTime(expProgress.elapsedSeconds || 0)}
                </div>
              </div>
            </div>

            {/* Experiment Control Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={() => onStartExperiment(activeExpId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors ${
                    canStart
                      ? 'bg-[#19A66A] hover:bg-[#158E5A] text-white shadow-sm'
                      : 'bg-[#E6ECF5] text-[#8A98AC] cursor-not-allowed'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Experiment</span>
                </button>

                <button
                  type="button"
                  disabled={!canPause}
                  onClick={() => onPauseExperiment(activeExpId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                    canPause
                      ? 'bg-[#FFF8E6] border-[#E6B84C] text-[#7D5A00] hover:bg-[#FDF0CC]'
                      : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
                  }`}
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause Experiment</span>
                </button>

                <button
                  type="button"
                  disabled={!canResume}
                  onClick={() => onResumeExperiment(activeExpId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                    canResume
                      ? 'bg-[#1769E0] border-[#1769E0] text-white hover:bg-[#145BC4]'
                      : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume Experiment</span>
                </button>

                <button
                  type="button"
                  disabled={!canResetExp}
                  onClick={() => onResetExperiment(activeExpId)}
                  title="Reset this experiment's attempts, timer, and score without clearing the circuit"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                    canResetExp
                      ? 'bg-white border-[#DCE3ED] text-[#172B4D] hover:bg-[#F1F5FA]'
                      : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Experiment</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!prevExp}
                  onClick={() => prevExp && onSelectExperiment(prevExp.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                    prevExp
                      ? 'bg-white border-[#DCE3ED] text-[#10233F] hover:bg-[#EAF3FF]'
                      : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous Experiment</span>
                </button>

                <button
                  type="button"
                  disabled={!canCheck}
                  onClick={onCheckCircuit}
                  title={
                    canCheck
                      ? 'Evaluate actual Circuit Builder canvas against this experiment'
                      : 'Resume Experiment before checking your circuit'
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                    canCheck
                      ? 'bg-[#1769E0] hover:bg-[#145BC4] text-white shadow-sm'
                      : 'bg-[#DCE3ED] text-[#66758A] cursor-not-allowed'
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Check My Circuit</span>
                </button>

                <button
                  type="button"
                  disabled={!canNext}
                  onClick={() => nextExp && onSelectExperiment(nextExp.id)}
                  title={
                    nextExp
                      ? expProgress.completed
                        ? `Go to ${nextExp.shortTitle}`
                        : 'Complete the current experiment to unlock Next Experiment'
                      : 'Final experiment'
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
                    canNext
                      ? 'bg-[#19A66A] border-[#19A66A] text-white hover:bg-[#158E5A]'
                      : 'bg-[#F5F7FA] border-[#DCE3ED] text-[#99A5B8] cursor-not-allowed'
                  }`}
                >
                  <span>Next Experiment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {expStatus === 'paused' && (
              <div className="text-xs text-[#7D5A00] bg-[#FFF8E6] border border-[#F2DC9B] rounded px-3 py-2">
                Experiment is currently paused. Your circuit on the canvas is preserved—click{' '}
                <strong>Resume Experiment</strong> to continue timing and evaluation.
              </div>
            )}
          </div>
        </div>

        {/* 4. Detailed Circuit Evaluation Result & Reference Diagram */}
        {currentEval && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-lg border p-4 space-y-4 ${
              currentEval.passed
                ? 'bg-[#EAF8F1] border-[#19A66A]'
                : currentEval.needsSecondSetting
                  ? 'bg-[#FFF8E6] border-[#E6B84C]'
                  : 'bg-[#FDF0F0] border-[#D64545]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {currentEval.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-[#19A66A] shrink-0 mt-0.5" />
                ) : currentEval.needsSecondSetting ? (
                  <AlertTriangle className="w-5 h-5 text-[#B58105] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#B83232] shrink-0 mt-0.5" />
                )}
                <div>
                  <h4
                    className={`text-base font-bold ${
                      currentEval.passed
                        ? 'text-[#125B3B]'
                        : currentEval.needsSecondSetting
                          ? 'text-[#7D5A00]'
                          : 'text-[#8F2828]'
                    }`}
                  >
                    {currentEval.headline}
                  </h4>
                  <p className="text-xs text-[#172B4D] mt-1 leading-relaxed">
                    {currentEval.explanation}
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded text-xs font-bold ${
                  currentEval.passed
                    ? 'bg-[#19A66A] text-white'
                    : currentEval.needsSecondSetting
                      ? 'bg-[#B58105] text-white'
                      : 'bg-[#B83232] text-white'
                }`}
              >
                Score: {currentEval.score}%
              </span>
            </div>

            {currentEval.passed && currentEval.measurements && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="bg-white border border-[#BDE8D2] rounded p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                      Source Voltage
                    </div>
                    <div className="text-base font-bold text-[#1769E0]">
                      {formatTwoDecimals(currentEval.measurements.voltage)} V
                    </div>
                  </div>
                  <div className="bg-white border border-[#BDE8D2] rounded p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                      Resistance
                    </div>
                    <div className="text-base font-bold text-[#7654D6]">
                      {formatTwoDecimals(currentEval.measurements.resistance)} Ω
                    </div>
                  </div>
                  <div className="bg-white border border-[#BDE8D2] rounded p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                      Series Current
                    </div>
                    <div className="text-base font-bold text-[#19A66A]">
                      {formatTwoDecimals(currentEval.measurements.current)} A
                    </div>
                  </div>
                  {currentEval.measurements.voltmeterReading !== null &&
                  currentEval.measurements.voltmeterReading !== undefined ? (
                    <div className="bg-white border border-[#BDE8D2] rounded p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                        Voltmeter Drop
                      </div>
                      <div className="text-base font-bold text-[#1769E0]">
                        {formatTwoDecimals(currentEval.measurements.voltmeterReading)} V
                      </div>
                    </div>
                  ) : currentEval.measurements.settingLow ? (
                    <div className="bg-white border border-[#BDE8D2] rounded p-2.5">
                      <div className="text-[10px] font-semibold uppercase text-[#66758A]">
                        Comparison
                      </div>
                      <div className="text-xs font-bold text-[#10233F] mt-0.5">
                        {currentEval.measurements.settingLow.resistance} Ω (
                        {formatTwoDecimals(currentEval.measurements.settingLow.current)} A) →{' '}
                        {currentEval.measurements.settingHigh.resistance} Ω (
                        {formatTwoDecimals(currentEval.measurements.settingHigh.current)} A)
                      </div>
                    </div>
                  ) : null}
                </div>

                {nextExp && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSelectExperiment(nextExp.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold bg-[#1769E0] hover:bg-[#145BC4] text-white transition-colors"
                    >
                      <span>Proceed to {nextExp.shortTitle}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {!currentEval.passed && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7 space-y-2.5">
                  {currentEval.issues.map((issue, idx) => (
                    <div
                      key={`${issue.componentLabel}-${idx}`}
                      className="bg-white border border-[#E5B8B8] rounded-md p-3 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#8F2828]">
                          {issue.componentLabel}: {issue.problem}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FDF0F0] text-[#8F2828] border border-[#F2C6C6]">
                          {issue.terminalInfo}
                        </span>
                      </div>
                      <p className="text-[#172B4D]">
                        <strong>Why it is incorrect:</strong> {issue.reason}
                      </p>
                      <p className="text-[#125B3B] bg-[#EAF8F1] border border-[#BDE8D2] rounded px-2.5 py-1.5">
                        <strong>Expected connection:</strong> {issue.expectedConnection}
                      </p>
                    </div>
                  ))}

                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onReturnToBuilder}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold bg-[#10233F] hover:bg-[#18365B] text-white transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Return to Builder &amp; Fix Circuit</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <ReferenceCircuitDiagram experimentId={activeExpId} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
