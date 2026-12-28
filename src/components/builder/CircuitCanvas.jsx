import React, { useRef, useState } from 'react';
import { RotateCw, Trash2, Power, Cable } from 'lucide-react';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GRID_SIZE,
  clampToCanvas,
  getComponentTerminals,
} from '../../utils/circuitSolver';
import { formatTwoDecimals } from '../../utils/calculations';

const SNAP_DISTANCE = 26;

/**
 * Convert pointer client coordinates to SVG viewBox coordinates.
 */
function clientToSvg(svgEl, clientX, clientY) {
  const rect = svgEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

/**
 * Build a clean orthogonal path between two terminal points.
 */
function buildWirePath(x1, y1, x2, y2, reverse = false) {
  const sx = reverse ? x2 : x1;
  const sy = reverse ? y2 : y1;
  const ex = reverse ? x1 : x2;
  const ey = reverse ? y1 : y2;

  if (Math.abs(sx - ex) < 2 || Math.abs(sy - ey) < 2) {
    return `M ${sx} ${sy} L ${ex} ${ey}`;
  }
  const midX = Math.round((sx + ex) / 2 / GRID_SIZE) * GRID_SIZE;
  return `M ${sx} ${sy} L ${midX} ${sy} L ${midX} ${ey} L ${ex} ${ey}`;
}

export default function CircuitCanvas({
  components,
  wires,
  solver,
  isSimulating,
  toolMode,
  selectedItem,
  onSelectItem,
  onDropComponent,
  onMoveComponent,
  onRotateComponent,
  onToggleSwitch,
  onDeleteComponent,
  onAddWire,
  onDeleteWire,
  onActivateWireMode,
}) {
  const svgRef = useRef(null);
  const bgRectRef = useRef(null);
  const [draggingComp, setDraggingComp] = useState(null);
  const [pendingTerminal, setPendingTerminal] = useState(null);
  const [wirePointer, setWirePointer] = useState(null);
  const [hoveredSnapTerminal, setHoveredSnapTerminal] = useState(null);

  // Compute all terminals on canvas for fast lookup & snapping
  const allTerminals = components.flatMap((comp) => getComponentTerminals(comp));
  const terminalMap = new Map(allTerminals.map((t) => [t.id, t]));

  const findNearestSnapTerminal = (pt, excludeTerminalId = null) => {
    let best = null;
    let bestDist = SNAP_DISTANCE;
    for (const term of allTerminals) {
      if (term.id === excludeTerminalId) continue;
      if (excludeTerminalId && term.componentId === excludeTerminalId.split(':')[0]) continue;
      const dist = Math.hypot(term.x - pt.x, term.y - pt.y);
      if (dist <= bestDist) {
        best = term;
        bestDist = dist;
      }
    }
    return best;
  };

  // HTML5 Drag & Drop from ComponentToolbox
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const type =
      e.dataTransfer.getData('application/x-virtuallab-component') ||
      e.dataTransfer.getData('text/plain');
    if (!type) return;
    if (type === 'wire') {
      onActivateWireMode();
      return;
    }
    if (!svgRef.current) return;
    const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
    const snapped = clampToCanvas(pt.x, pt.y);
    onDropComponent(type, snapped.x, snapped.y);
  };

  // Pointer down on component body (drag to reposition, or click to select / toggle switch)
  const handleComponentPointerDown = (e, comp) => {
    if (toolMode === 'wire') return;
    e.stopPropagation();
    if (!svgRef.current) return;

    const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
    setDraggingComp({
      id: comp.id,
      offsetX: comp.x - pt.x,
      offsetY: comp.y - pt.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    });
    onSelectItem({ kind: 'component', id: comp.id });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  // Pointer down on terminal (start or complete wire)
  const handleTerminalPointerDown = (e, term) => {
    e.stopPropagation();
    if (!svgRef.current) return;

    if (pendingTerminal) {
      if (
        pendingTerminal.id !== term.id &&
        pendingTerminal.componentId !== term.componentId
      ) {
        onAddWire(pendingTerminal.id, term.id);
      }
      setPendingTerminal(null);
      setWirePointer(null);
      setHoveredSnapTerminal(null);
      return;
    }

    const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
    setPendingTerminal({ ...term, dragStarted: true, startX: pt.x, startY: pt.y });
    setWirePointer({ x: term.x, y: term.y });
    setHoveredSnapTerminal(null);
  };

  const handleSvgPointerMove = (e) => {
    if (!svgRef.current) return;
    const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);

    if (draggingComp) {
      const dist = Math.hypot(
        e.clientX - draggingComp.startClientX,
        e.clientY - draggingComp.startClientY
      );
      const next = clampToCanvas(pt.x + draggingComp.offsetX, pt.y + draggingComp.offsetY);
      if (dist > 4 || draggingComp.moved) {
        if (!draggingComp.moved) {
          setDraggingComp((prev) => (prev ? { ...prev, moved: true } : null));
        }
        onMoveComponent(draggingComp.id, next.x, next.y);
      }
      return;
    }

    if (pendingTerminal) {
      const snap = findNearestSnapTerminal(pt, pendingTerminal.id);
      setHoveredSnapTerminal(snap);
      setWirePointer(snap ? { x: snap.x, y: snap.y } : pt);
    }
  };

  const handleSvgPointerUp = (e) => {
    if (draggingComp) {
      const comp = components.find((c) => c.id === draggingComp.id);
      if (!draggingComp.moved && comp && comp.type === 'switch') {
        onToggleSwitch(comp.id);
      }
      setDraggingComp(null);
      return;
    }

    if (pendingTerminal && svgRef.current) {
      const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
      const dragDist = Math.hypot(pt.x - pendingTerminal.x, pt.y - pendingTerminal.y);
      // If user dragged from terminal to another terminal, finish immediately
      if (dragDist > 14) {
        const snap = findNearestSnapTerminal(pt, pendingTerminal.id);
        if (snap) {
          onAddWire(pendingTerminal.id, snap.id);
        }
        setPendingTerminal(null);
        setWirePointer(null);
        setHoveredSnapTerminal(null);
      }
      // Otherwise keep pendingTerminal active for two-click / two-tap wiring!
    }
  };

  const handleCanvasBackgroundClick = (e) => {
    if (pendingTerminal) {
      setPendingTerminal(null);
      setWirePointer(null);
      setHoveredSnapTerminal(null);
      return;
    }
    if (e.target === svgRef.current || e.target === bgRectRef.current) {
      onSelectItem(null);
    }
  };

  const selectedComp =
    selectedItem?.kind === 'component'
      ? components.find((c) => c.id === selectedItem.id)
      : null;
  const selectedWire =
    selectedItem?.kind === 'wire' ? wires.find((w) => w.id === selectedItem.id) : null;

  // Decorative flow speed based on calculated current
  const flowDuration =
    solver.circuitCurrent && solver.circuitCurrent > 0
      ? Math.max(0.45, Math.min(2.6, 2.0 / Math.sqrt(solver.circuitCurrent)))
      : 1.5;

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden flex flex-col">
      {/* Navy Canvas Header */}
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cable className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Interactive Circuit Canvas</h3>
        </div>

        {/* Quick Actions Toolbar for Selected Item */}
        <div className="flex items-center gap-1.5">
          {selectedComp && (
            <>
              {selectedComp.type === 'switch' && (
                <button
                  type="button"
                  onClick={() => onToggleSwitch(selectedComp.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#18365B] hover:bg-[#234C80] text-white border border-[#305C94]"
                >
                  <Power className="w-3 h-3" />
                  <span>{selectedComp.closed ? 'Turn OFF' : 'Turn ON'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onRotateComponent(selectedComp.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#18365B] hover:bg-[#234C80] text-white border border-[#305C94]"
                title="Rotate selected component 90°"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteComponent(selectedComp.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#8F2828] hover:bg-[#A83232] text-white"
                title="Delete selected component"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            </>
          )}
          {selectedWire && (
            <button
              type="button"
              onClick={() => onDeleteWire(selectedWire.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#8F2828] hover:bg-[#A83232] text-white"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete Wire</span>
            </button>
          )}
          {!selectedComp && !selectedWire && (
            <span className="text-[11px] text-[#C8D8EE]">
              {pendingTerminal
                ? 'Now click/tap a second terminal to connect wire'
                : 'Drag components • Click terminals to wire'}
            </span>
          )}
        </div>
      </div>

      {/* SVG Workspace */}
      <div
        className="relative bg-[#F9FBFD] p-2 sm:p-3 flex-1 flex flex-col justify-center"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          onClick={handleCanvasBackgroundClick}
          style={{ touchAction: 'none' }}
          className="w-full h-auto max-h-[520px] bg-white rounded-md border border-[#DCE3ED] select-none cursor-default"
          role="img"
          aria-label="Interactive drag-and-drop electrical circuit workspace"
        >
          <defs>
            <pattern id="builderGrid" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
              <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" stroke="#EEF2F8" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Engineering Grid */}
          <rect ref={bgRectRef} x="0" y="0" width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="url(#builderGrid)" />

          {/* Empty Canvas Prompt */}
          {components.length === 0 && (
            <g>
              <text
                x={CANVAS_WIDTH / 2}
                y={CANVAS_HEIGHT / 2 - 10}
                textAnchor="middle"
                fontSize="15"
                fontWeight="600"
                fill="#66758A"
              >
                Canvas is empty — drag components from the Toolbox or load Preset A / B
              </text>
              <text
                x={CANVAS_WIDTH / 2}
                y={CANVAS_HEIGHT / 2 + 14}
                textAnchor="middle"
                fontSize="12"
                fill="#8A98AC"
              >
                Tip: Connect Battery (+) → Switch → Ammeter → Resistor → Battery (−), with Voltmeter across Resistor
              </text>
            </g>
          )}

          {/* WIRES LAYER */}
          {wires.map((wire) => {
            const fromT = terminalMap.get(wire.from);
            const toT = terminalMap.get(wire.to);
            if (!fromT || !toT) return null;

            const isSelected = selectedItem?.kind === 'wire' && selectedItem.id === wire.id;
            const isFlowing =
              isSimulating && solver.isCompleteLoop && solver.activeWireIds.has(wire.id);
            const forward = solver.wireFlowDirections.get(wire.id) ?? true;
            const d = buildWirePath(fromT.x, fromT.y, toT.x, toT.y, false);

            return (
              <g
                key={wire.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectItem({ kind: 'wire', id: wire.id });
                }}
                className="cursor-pointer"
              >
                {/* Wide invisible hit target for easy touch/click selection */}
                <path d={d} fill="none" stroke="transparent" strokeWidth="14" />

                {/* Selection halo */}
                {isSelected && (
                  <path d={d} fill="none" stroke="#93C0FF" strokeWidth="8" strokeLinecap="round" />
                )}

                {/* Main dark navy wire */}
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? '#1769E0' : '#10233F'}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* Animated conventional current flow when closed loop & simulation active */}
                {isFlowing && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#19A66A"
                    strokeWidth="2.6"
                    strokeDasharray="6 14"
                    strokeLinecap="round"
                    className={forward ? 'circuit-flow-animate' : 'circuit-flow-animate-reverse'}
                    style={{ '--flow-duration': `${flowDuration.toFixed(2)}s` }}
                  />
                )}
              </g>
            );
          })}

          {/* IN-PROGRESS WIRE PREVIEW */}
          {pendingTerminal && wirePointer && (
            <path
              d={buildWirePath(pendingTerminal.x, pendingTerminal.y, wirePointer.x, wirePointer.y)}
              fill="none"
              stroke="#1769E0"
              strokeWidth="2.5"
              strokeDasharray="5 5"
              pointerEvents="none"
            />
          )}

          {/* COMPONENTS LAYER */}
          {components.map((comp) => {
            const isSelected = selectedItem?.kind === 'component' && selectedItem.id === comp.id;
            const terms = getComponentTerminals(comp);
            const label = solver.componentLabels?.get(comp.id) || '';

            const resReading =
              comp.type === 'resistor'
                ? solver.resistorReadings?.find((r) => r.id === comp.id)
                : null;
            const ammReading =
              comp.type === 'ammeter'
                ? solver.ammeterReadings?.find((a) => a.id === comp.id)
                : null;
            const voltReading =
              comp.type === 'voltmeter'
                ? solver.voltmeterReadings?.find((v) => v.id === comp.id)
                : null;

            const ammeterText =
              isSimulating && ammReading?.isConnected && ammReading.current !== null
                ? `${formatTwoDecimals(ammReading.current)} A`
                : '---';

            const voltmeterText =
              isSimulating && voltReading?.isConnected && voltReading.voltage !== null
                ? `${formatTwoDecimals(voltReading.voltage)} V`
                : '---';

            return (
              <g key={comp.id}>
                {/* Component Body (rotates around comp.x, comp.y) */}
                <g
                  transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation || 0})`}
                  onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (toolMode !== 'wire') {
                      onSelectItem({ kind: 'component', id: comp.id });
                    }
                  }}
                  className={toolMode === 'wire' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}
                >
                  {/* Selection Outline */}
                  {isSelected && (
                    <rect
                      x="-54"
                      y="-34"
                      width="108"
                      height="68"
                      rx="8"
                      fill="#EAF3FF"
                      fillOpacity="0.45"
                      stroke="#1769E0"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Hit area */}
                  <rect x="-52" y="-30" width="104" height="60" fill="transparent" />

                  {/* COMPONENT SYMBOLS */}
                  {comp.type === 'battery' && (
                    <g>
                      <line x1="-60" y1="0" x2="-12" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <line x1="12" y1="0" x2="60" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      {/* Long thin (+) plate */}
                      <line x1="-12" y1="-22" x2="-12" y2="22" stroke="#1769E0" strokeWidth="3.6" strokeLinecap="round" />
                      {/* Short thick (-) plate */}
                      <line x1="-2" y1="-13" x2="-2" y2="13" stroke="#10233F" strokeWidth="5.2" strokeLinecap="round" />
                      {/* Second cell pair */}
                      <line x1="7" y1="-22" x2="7" y2="22" stroke="#1769E0" strokeWidth="3.6" strokeLinecap="round" />
                      <line x1="15" y1="-13" x2="15" y2="13" stroke="#10233F" strokeWidth="5.2" strokeLinecap="round" />
                      {/* + / - markers */}
                      <text x="-28" y="-12" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1769E0">
                        +
                      </text>
                      <text x="30" y="-12" textAnchor="middle" fontSize="15" fontWeight="700" fill="#10233F">
                        −
                      </text>
                    </g>
                  )}

                  {comp.type === 'resistor' && (
                    <g>
                      <line x1="-60" y1="0" x2="-36" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <line x1="36" y1="0" x2="60" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <rect x="-36" y="-15" width="72" height="30" fill="#FFFFFF" fillOpacity="0.9" rx="4" />
                      <polyline
                        points="-36,0 -30,0 -24,-13 -14,13 -4,-13 6,13 16,-13 26,13 31,0 36,0"
                        fill="none"
                        stroke="#1769E0"
                        strokeWidth="3.4"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {comp.type === 'ammeter' && (
                    <g>
                      <line x1="-60" y1="0" x2="-24" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <line x1="24" y1="0" x2="60" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#19A66A" strokeWidth="3" />
                    </g>
                  )}

                  {comp.type === 'voltmeter' && (
                    <g>
                      <line x1="-60" y1="0" x2="-24" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <line x1="24" y1="0" x2="60" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#1769E0" strokeWidth="3" />
                    </g>
                  )}

                  {comp.type === 'switch' && (
                    <g>
                      <line x1="-60" y1="0" x2="-22" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <line x1="22" y1="0" x2="60" y2="0" stroke="#10233F" strokeWidth="3.2" />
                      <circle cx="-22" cy="0" r="4" fill="#10233F" />
                      <circle cx="22" cy="0" r="4" fill="#10233F" />
                      <line
                        x1="-20"
                        y1="0"
                        x2={comp.closed ? '20' : '14'}
                        y2={comp.closed ? '0' : '-20'}
                        stroke={comp.closed ? '#19A66A' : '#D64545'}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                      />
                    </g>
                  )}
                </g>

                {/* Upright Labels & Live Badges (Never upside down even when rotated!) */}
                {comp.type === 'battery' && (
                  <g pointerEvents="none">
                    <rect
                      x={comp.x - 32}
                      y={comp.y + (comp.rotation % 180 === 0 ? 22 : -11)}
                      width="64"
                      height="20"
                      rx="4"
                      fill="#EAF3FF"
                      stroke="#BFD7F8"
                    />
                    <text
                      x={comp.x}
                      y={comp.y + (comp.rotation % 180 === 0 ? 36 : 3)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#1769E0"
                    >
                      {comp.voltage} V
                    </text>
                  </g>
                )}

                {comp.type === 'resistor' && (
                  <g pointerEvents="none">
                    <rect
                      x={comp.x - 36}
                      y={comp.y + (comp.rotation % 180 === 0 ? 18 : -11)}
                      width="72"
                      height="20"
                      rx="4"
                      fill="#F5F2FD"
                      stroke="#D4C7F7"
                    />
                    <text
                      x={comp.x}
                      y={comp.y + (comp.rotation % 180 === 0 ? 32 : 3)}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#7654D6"
                    >
                      {label}: {comp.resistance} Ω
                    </text>
                    {isSimulating && resReading?.isConnected && resReading.voltageDrop !== null && (
                      <>
                        <rect
                          x={comp.x - 45}
                          y={comp.y + (comp.rotation % 180 === 0 ? 40 : 12)}
                          width="90"
                          height="16"
                          rx="3"
                          fill="#FFFFFF"
                          stroke="#DCE3ED"
                        />
                        <text
                          x={comp.x}
                          y={comp.y + (comp.rotation % 180 === 0 ? 51 : 23)}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="600"
                          fill="#172B4D"
                        >
                          {formatTwoDecimals(resReading.voltageDrop)}V | {formatTwoDecimals(resReading.current)}A
                        </text>
                      </>
                    )}
                  </g>
                )}

                {comp.type === 'ammeter' && (
                  <g pointerEvents="none">
                    <text
                      x={comp.x}
                      y={comp.y + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill="#10233F"
                    >
                      {label || 'A'}
                    </text>
                    <rect
                      x={comp.x - 34}
                      y={comp.y + 27}
                      width="68"
                      height="19"
                      rx="4"
                      fill="#EAF8F1"
                      stroke="#B5E6CE"
                    />
                    <text
                      x={comp.x}
                      y={comp.y + 40}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#19A66A"
                    >
                      {ammeterText}
                    </text>
                  </g>
                )}

                {comp.type === 'voltmeter' && (
                  <g pointerEvents="none">
                    <text
                      x={comp.x}
                      y={comp.y + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill="#10233F"
                    >
                      {label || 'V'}
                    </text>
                    <rect
                      x={comp.x - 34}
                      y={comp.y + 27}
                      width="68"
                      height="19"
                      rx="4"
                      fill="#EAF3FF"
                      stroke="#BFD7F8"
                    />
                    <text
                      x={comp.x}
                      y={comp.y + 40}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#1769E0"
                    >
                      {voltmeterText}
                    </text>
                  </g>
                )}

                {comp.type === 'switch' && (
                  <g pointerEvents="none">
                    <rect
                      x={comp.x - 24}
                      y={comp.y + 18}
                      width="48"
                      height="18"
                      rx="4"
                      fill={comp.closed ? '#EAF8F1' : '#FDF0F0'}
                      stroke={comp.closed ? '#B5E6CE' : '#F2C6C6'}
                    />
                    <text
                      x={comp.x}
                      y={comp.y + 31}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={comp.closed ? '#148554' : '#B83232'}
                    >
                      {comp.closed ? 'ON' : 'OFF'}
                    </text>
                  </g>
                )}

                {/* TERMINALS (Interactive Connection Nodes) */}
                {terms.map((term) => {
                  const isPendingSource = pendingTerminal?.id === term.id;
                  const isSnapTarget = hoveredSnapTerminal?.id === term.id;
                  const isValidTarget =
                    pendingTerminal &&
                    pendingTerminal.id !== term.id &&
                    pendingTerminal.componentId !== term.componentId;

                  return (
                    <g
                      key={term.id}
                      onPointerDown={(e) => handleTerminalPointerDown(e, term)}
                      onClick={(e) => e.stopPropagation()}
                      className="cursor-crosshair"
                    >
                      {/* Invisible larger touch/snap zone */}
                      <circle cx={term.x} cy={term.y} r="15" fill="transparent" />

                      {/* Connection-point highlight ring */}
                      {(toolMode === 'wire' || isValidTarget || isPendingSource || isSnapTarget) && (
                        <circle
                          cx={term.x}
                          cy={term.y}
                          r={isSnapTarget ? 12 : 10}
                          fill={isSnapTarget ? '#19A66A' : '#1769E0'}
                          fillOpacity={isSnapTarget ? 0.25 : 0.14}
                          stroke={isSnapTarget ? '#19A66A' : '#1769E0'}
                          strokeWidth="1.5"
                          strokeDasharray={isSnapTarget ? 'none' : '3 2'}
                        />
                      )}

                      {/* Terminal dot */}
                      <circle
                        cx={term.x}
                        cy={term.y}
                        r={isSnapTarget || isPendingSource ? 6 : 4.8}
                        fill={
                          isPendingSource
                            ? '#1769E0'
                            : isSnapTarget
                              ? '#19A66A'
                              : '#FFFFFF'
                        }
                        stroke={isSnapTarget ? '#19A66A' : '#10233F'}
                        strokeWidth="2.2"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66758A] px-1">
          <span>Snap grid: 20px • Click or drag between any two terminals to wire</span>
          <span>
            {components.length} components • {wires.length} wires
          </span>
        </div>
      </div>
    </section>
  );
}
