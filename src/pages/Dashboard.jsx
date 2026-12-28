import React from 'react';
import CircuitSimulator from '../components/CircuitSimulator';
import ExperimentControls from '../components/ExperimentControls';
import MeasurementCards from '../components/MeasurementCards';
import ScientificGraph from '../components/ScientificGraph';
import ObservationPanel from '../components/ObservationPanel';
import ComparisonTable from '../components/ComparisonTable';

export default function Dashboard({
  voltage,
  resistance,
  current,
  prevVoltage,
  prevResistance,
  onVoltageChange,
  onResistanceChange,
  onSelectExperimentA,
  onSelectExperimentB,
  onReset,
  onSaveToHistory,
}) {
  return (
    <div className="space-y-5">
      {/* Row 1: Circuit Simulator + Experiment Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <CircuitSimulator voltage={voltage} resistance={resistance} current={current} />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <ExperimentControls
            voltage={voltage}
            resistance={resistance}
            current={current}
            onVoltageChange={onVoltageChange}
            onResistanceChange={onResistanceChange}
            onSelectExperimentA={onSelectExperimentA}
            onSelectExperimentB={onSelectExperimentB}
            onReset={onReset}
            onSaveToHistory={onSaveToHistory}
          />
        </div>
      </div>

      {/* Row 2: Live Measurement Cards */}
      <MeasurementCards voltage={voltage} resistance={resistance} current={current} />

      {/* Row 3: Scientific Graph + Key Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <ScientificGraph voltage={voltage} resistance={resistance} />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <ObservationPanel
            voltage={voltage}
            resistance={resistance}
            prevVoltage={prevVoltage}
            prevResistance={prevResistance}
          />
        </div>
      </div>

      {/* Row 4: Experiment Comparison Table + CSV Report Download */}
      <ComparisonTable
        voltage={voltage}
        resistance={resistance}
        onSelectExperimentA={onSelectExperimentA}
        onSelectExperimentB={onSelectExperimentB}
      />
    </div>
  );
}
