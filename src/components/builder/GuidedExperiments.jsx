import React from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Wrench,
  RotateCcw,
  Award,
  PlusCircle,
} from 'lucide-react';
import {
  GUIDED_EXPERIMENTS,
  getExperimentChecklist,
  evaluateExperimentCircuit,
} from '../../utils/experimentEvaluator';
import { formatTwoDecimals } from '../../utils/calculations';
import ReferenceCircuitDiagram from './ReferenceCircuitDiagram';

export default function GuidedExperiments({
  components,
  wires,
  solver,
  guidedState,
  lastEvaluation,
  onSelectExperiment,
  onCheckCircuit,
  onCaptureExp3Setting,
  onClearExp3Settings,
  onReturnToBuilder,
  onResetGuidedProgress,
}) {
  const activeExpId = guidedState.activeExperimentId || 'exp1';
  const activeExp =
    GUIDED_EXPERIMENTS.find((e) => e.id === activeExpId) || GUIDED_EXPERIMENTS[0];
  const expProgress = guidedState.experiments?.[activeExpId] || {};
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
      (sum, e) => sum + (guidedState.experiments?.[e.id]?.score || 0),
      0
    ) / GUIDED_EXPERIMENTS.length
  );

  // Determine if current live circuit is valid for Experiment 3 capture via actual evaluation
  const canCaptureExp3 = evaluateExperimentCircuit('exp1', components, wires).passed;

  const currentEval =
    lastEvaluation && lastEvaluation.experimentId === activeExpId ? lastEvaluation : null;

  const nextExpIndex = GUIDED_EXPERIMENTS.findIndex((e) => e.id === activeExpId) + 1;
  const nextExp =
    nextExpIndex < GUIDED_EXPERIMENTS.length ? GUIDED_EXPERIMENTS[nextExpIndex] : null;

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
              {completedCount} / {GUIDED_EXPERIMENTS.length} Completed • Score: {totalScore}%
            </span>
          </span>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={onResetGuidedProgress}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#18365B] hover:bg-[#234C80] text-[#C8D8EE] hover:text-white text-[11px] transition-colors"
              title="Reset saved guided experiment progress"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Progress</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* 1. Experiment Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {GUIDED_EXPERIMENTS.map((exp) => {
            const isSelected = exp.id === activeExpId;
            const prog = guidedState.experiments?.[exp.id];
            const isDone = Boolean(prog?.completed);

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
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EAF8F1] text-[#126E47] border border-[#BDE8D2]">
                      <CheckCircle2 className="w-3 h-3" />
                      100%
                    </span>
                  ) : prog?.attempts > 0 ? (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFF8E6] text-[#7D5A00] border border-[#F2DC9B]">
                      In Progress
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white text-[#66758A] border border-[#DCE3ED]">
                      Pending
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#66758A] mt-1 line-clamp-2">{exp.objective}</p>
              </button>
            );
          })}
        </div>

        {/* 2. Instructions + Automatic Non-Fakeable Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Experiment Instructions */}
          <div className="lg:col-span-5 bg-[#F5F7FA] border border-[#DCE3ED] rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#10233F]">{activeExp.title}</h4>
              {expProgress.completed && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#19A66A] text-white">
                  Completed
                </span>
              )}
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

          {/* Right: Dynamic Auto-Verified Checklist + Check My Circuit */}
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

              {/* Progress Bar */}
              <div className="w-full h-2 bg-[#E6ECF5] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#19A66A] transition-all duration-300"
                  style={{
                    width: `${checklist.progressPercent}%`,
                  }}
                />
              </div>

              {/* Read-only Auto-Verified Steps (Completed / Incorrect / Pending) */}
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
                      Build a valid closed series loop to capture readings.
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Prominent Check My Circuit Button */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-[#66758A]">
                {expProgress.attempts > 0
                  ? `Attempts: ${expProgress.attempts} • Best Score: ${expProgress.score || 0}%`
                  : 'Evaluates real components, terminals, and graph topology.'}
              </div>

              <button
                type="button"
                onClick={onCheckCircuit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-bold bg-[#1769E0] hover:bg-[#145BC4] text-white shadow-sm transition-colors"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Check My Circuit</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Detailed Circuit Evaluation Result */}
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
            {/* Evaluation Header */}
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

            {/* Passed: Live Calculated Values + Proceed */}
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

            {/* Incorrect: Detailed Issue Breakdown + Reference Diagram + Return to Builder */}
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
