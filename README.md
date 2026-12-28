# VIRTUAL LAB X — Interactive Virtual Science Laboratory

**An Interactive Virtual Science Laboratory for Exploring Ohm's Law**

Developed by **C Vishnu Vardhan**

---

## 1. Project Title

**VIRTUAL LAB X — Ohm's Law Interactive Simulator**

---

## 2. Problem Statement

> *"A teacher wants students to explore an experiment without equipment. Build a small simulation for one safe scientific concept. Decide which input learners can change. Demonstrate two settings and explain what a learner should notice."*

Physical electrical laboratories require DC power supplies, resistors, breadboards, ammeters, and voltmeters—equipment that is not always available to every student at home or in resource-constrained classrooms. **Virtual Lab X** solves this by providing an accurate, safe, browser-based virtual DC circuit lab.

---

## 3. Project Objective

- Enable students to experiment freely with **Voltage (V)** and **Resistance (Ω)** without physical hardware.
- Visualize how changing circuit parameters affects **Electric Current (I)** in real time.
- Reinforce conceptual understanding with an accurate schematic diagram (series ammeter, parallel voltmeter), dynamic `I vs R` scientific curve, comparative presets, automated observations, and an interactive quiz.

---

## 4. Scientific Concept

**Ohm's Law** describes the fundamental relationship between voltage, electric current, and electrical resistance in an ohmic conductor:

- **Voltage (V):** Electrical potential difference between two points, measured in **Volts (V)**.
- **Resistance (R):** Opposition to the flow of electric charge, measured in **Ohms (Ω)**.
- **Current (I):** Rate of flow of electric charge through the circuit, measured in **Amperes (A)**.

At constant temperature in an ideal ohmic resistor, current is directly proportional to voltage and inversely proportional to resistance.

---

## 5. Mathematical Formula

$$V = I \times R$$

Derived forms used across the simulator:

$$I = \frac{V}{R} \qquad \text{and} \qquad R = \frac{V}{I}$$

*(Resistance is bounded between `1 Ω` and `100 Ω` to ensure resistance never becomes zero.)*

---

## 6. Features

- **Interactive SVG Circuit Simulator:**
  - Conventional DC battery with `+` and `−` terminals.
  - Ammeter (`A`) connected accurately **in series** on the main loop.
  - Voltmeter (`V`) connected accurately **in parallel** across the resistor.
  - Color-coded blue resistor (`R`) with live numeric readout.
  - Subtle decorative current-flow indicator (with Flow Active / Paused toggle) whose visual pace reflects calculated current.
- **Drag-and-Drop Virtual Circuit Builder (Single, Series & Parallel):**
  - Interactive component toolbox with **DC Battery**, **Multiple Resistors**, **Multiple Ammeters**, **Multiple Voltmeters**, **Switch**, and **Connecting Wires** (drag-and-drop on desktop + tap-to-place and pointer drag on touch/mobile).
  - 20px snap grid, 90° component rotation, magnetic terminal-to-terminal wiring, wire/component deletion, and live **Properties Panel**.
  - **Modified Nodal Analysis (MNA)** DC solver supporting **series**, **parallel**, and **mixed series-parallel** resistor networks, computing equivalent resistance ($R_{eq}$), individual resistor voltage drops and branch currents, and per-meter readings.
  - Detects **open switches**, **short circuits**, **disconnected wires/components**, and **invalid voltmeter/ammeter placements** without fabricating readings for incomplete circuits.
  - Separate guided experiments and presets for **Single Resistor (`A: 12V, 6Ω = 2A`, `B: 12V, 12Ω = 1A`)**, **Series Lab (`12V, 4Ω + 8Ω → 1A`)**, and **Parallel Lab (`12V, 6Ω || 12Ω → 3A`)**, plus a Series vs Parallel comparison table.
- **Experiment Controls:**
  - Voltage slider (`1 V` to `12 V`, step `1 V`, default `6 V`).
  - Resistance slider (`1 Ω` to `100 Ω`, step `1 Ω`, default `2 Ω`).
  - Instant presets for **Experiment A**, **Experiment B**, **Reset**, and **Save Run**.
- **Live Measurement Cards:** Real-time Voltage (`V`), Resistance (`Ω`), and Current (`A`) formatted to two decimal places.
- **Experiment Comparison Table & CSV Report:** Side-by-side comparison of Experiment A and Experiment B with one-click **Download Experiment Report** CSV export.
- **Dynamic Scientific Graph (Recharts):** Plots **Current (A) vs Resistance (Ω)** from `1 Ω` to `100 Ω` for the active voltage, highlighting the operating point with an informative tooltip.
- **Key Insights Panel:** Adapts dynamically to voltage/resistance changes and summarizes the governing inverse relationship.
- **Knowledge Hub & Interactive Quiz:** Structured theory cards, formula triangle SVG, proportionality diagrams, and a 3-question interactive quiz with instant feedback and scoring.
- **Experiment History (`localStorage`):** Persists user experiment runs locally with **Export History to CSV** and **Clear History** actions.
- **About Page:** Documents the educational mission and scientific model assumptions.

---

## 7. Technologies Used

- **React.js (18)** — Component-based UI and React Hooks state management
- **Vite** — Fast development server and production bundler
- **Tailwind CSS** — Responsive utility-first academic styling
- **Recharts** — Interactive scientific data visualization
- **Lucide React** — Clean vector icons
- **Browser `localStorage` & Blob CSV Export** — Zero-backend persistence and reporting

---

## 8. Project Structure

```text
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── README.md
├── sample_data.csv
└── src/
    ├── components/
    │   ├── builder/
    │   │   ├── CircuitCanvas.jsx
    │   │   ├── ComponentToolbox.jsx
    │   │   └── PropertiesPanel.jsx
    │   ├── CircuitSimulator.jsx
    │   ├── ComparisonTable.jsx
    │   ├── ExperimentControls.jsx
    │   ├── Header.jsx
    │   ├── MeasurementCards.jsx
    │   ├── ObservationPanel.jsx
    │   ├── Quiz.jsx
    │   ├── ScientificGraph.jsx
    │   └── Sidebar.jsx
    ├── pages/
    │   ├── About.jsx
    │   ├── CircuitBuilder.jsx
    │   ├── Dashboard.jsx
    │   ├── History.jsx
    │   └── KnowledgeHub.jsx
    ├── utils/
    │   ├── calculations.js
    │   ├── circuitSolver.js
    │   └── exportCSV.js
    ├── App.jsx
    ├── index.css
    └── main.jsx
```

---

## 9. Installation Instructions

1. Ensure **Node.js (v18+)** and **npm** are installed.
2. Clone or download this project directory.
3. Install dependencies:

```bash
npm install
```

---

## 10. Running Locally

Start the Vite development server:

```bash
npm run dev
```

Build for production (also ready for Vercel deployment):

```bash
npm run build
npm run preview
```

---

## 11. Sample Experiments

| Experiment | Voltage (V) | Resistance (Ω) | Current (A) | Formula Check |
| :--- | :---: | :---: | :---: | :--- |
| **Experiment A** | `6 V` | `2 Ω` | `3.00 A` | `6 / 2 = 3.00 A` |
| **Experiment B** | `6 V` | `6 Ω` | `1.00 A` | `6 / 6 = 1.00 A` |

See [`sample_data.csv`](./sample_data.csv) for the downloadable sample dataset.

---

## 12. Expected Observations

- **Comparing Experiment A and Experiment B (Constant Voltage = 6 V):**
  - Increasing resistance from `2 Ω` to `6 Ω` (a 3× increase) reduces electric current from `3.00 A` to `1.00 A` (one-third of the original current).
  - **Key takeaway:** At constant voltage, electric current is **inversely proportional** to resistance (`I ∝ 1/R`).
- **Varying Voltage at Constant Resistance:**
  - Increasing voltage increases current linearly (`I ∝ V`).

---

## 13. Educational Outcomes

After using Virtual Lab X, students will be able to:

1. State and apply Ohm's Law (`V = I × R`) to compute unknown circuit values.
2. Distinguish between **series** ammeter placement and **parallel** voltmeter placement.
3. Interpret inverse hyperbolic `Current vs Resistance` curves.
4. Predict how changing either voltage or resistance impacts current flow.

---

## 14. Limitations

- Models an **ideal ohmic resistor** whose resistance does not drift with temperature or self-heating.
- Assumes zero internal resistance in the battery, connecting wires, and ammeter, and infinite resistance in the voltmeter.
- Restricted to single-loop DC steady-state behavior (`1 V – 12 V`, `1 Ω – 100 Ω`).

---

## 15. Future Improvements

- Multi-resistor series and parallel combination circuits.
- Non-ohmic component simulation (e.g., filament lamp or diode I-V characteristics).
- Power dissipation calculation (`P = V × I = I²R`) and thermal safety indicators.
- Teacher-customizable problem sets and shareable experiment presets.
