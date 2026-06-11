import {
  memo,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  type RefObject,
} from "react";
import type { Colors } from "../theme";
import { useTheme } from "../theme";
import type { EditableElement, OverlayStroke, Point } from "../types";
import {
  createEditState,
  editReducer,
} from "../stores/edit-store";
import { STROKE_COLORS, STROKE_WIDTHS } from "../stores/drawing-store";
import { catmullRomPath } from "../lib/smoothing";
import { BondLines, OrbitalDefs, renderShape } from "./OrbitalShapes";

interface EditableResultCanvasProps {
  initialElements: EditableElement[];
  initialOverlayStrokes: OverlayStroke[];
  onChange: (elements: EditableElement[], overlayStrokes: OverlayStroke[]) => void;
  onShare: () => void;
  svgRef: RefObject<SVGSVGElement | null>;
}

function nodeCenter(e: EditableElement): Point | null {
  if (e.element.kind === "bond") return null;
  return { x: e.element.x + e.offsetX, y: e.element.y + e.offsetY };
}

/** 위치 도형 렌더러 — 메모이제이션으로 선택 반응 지연 방지 */
const RenderNode = memo(
  function RenderNodeInner({
    editable,
    isSelected,
    isEditMode,
    colors,
  }: {
    editable: EditableElement;
    isSelected: boolean;
    isEditMode: boolean;
    colors: Colors;
  }) {
    const c = nodeCenter(editable);
    if (!c) return null;
    return (
      <g transform={`translate(${c.x} ${c.y}) scale(${editable.scale})`}>
        {renderShape(editable.element, colors)}
        {isEditMode && isSelected && (
          <circle
            r={42}
            fill="none"
            stroke={colors.primary}
            strokeWidth={2 / editable.scale}
            strokeDasharray="6 4"
            opacity={0.85}
          />
        )}
      </g>
    );
  },
  (prev, next) =>
    prev.editable === next.editable &&
    prev.isSelected === next.isSelected &&
    prev.isEditMode === next.isEditMode &&
    prev.colors === next.colors
);

const RenderBond = memo(function RenderBondInner({
  editable,
  x1,
  y1,
  x2,
  y2,
  isSelected,
  isEditMode,
  colors,
}: {
  editable: EditableElement;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isSelected: boolean;
  isEditMode: boolean;
  colors: Colors;
}) {
  if (editable.element.kind !== "bond") return null;
  return (
    <g>
      <BondLines
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        bondType={editable.element.bondType}
        colors={colors}
        width={2.5 * editable.scale}
      />
      {isEditMode && isSelected && (
        <circle
          cx={(x1 + x2) / 2}
          cy={(y1 + y2) / 2}
          r={14}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2}
          strokeDasharray="6 4"
          opacity={0.85}
        />
      )}
    </g>
  );
});

export function EditableResultCanvas({
  initialElements,
  initialOverlayStrokes,
  onChange,
  onShare,
  svgRef,
}: EditableResultCanvasProps) {
  const { colors } = useTheme();
  const [state, dispatch] = useReducer(
    editReducer,
    undefined,
    () => createEditState(initialElements, initialOverlayStrokes)
  );

  // 변경사항을 부모로 전달 (자동 저장용)
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    onChangeRef.current(state.elements, state.overlayStrokes);
  }, [state.elements, state.overlayStrokes]);

  const pointersRef = useRef(new Map<number, Point>());
  const dragLastRef = useRef<Point | null>(null);
  const pinchLastDistRef = useRef<number | null>(null);

  const toCanvasPoint = useCallback(
    (e: React.PointerEvent): Point => {
      const rect = svgRef.current!.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 400,
        y: ((e.clientY - rect.top) / rect.height) * 400,
      };
    },
    [svgRef]
  );

  // bond 끝점 계산용 — 원자 id → 중심 좌표
  const atomCenter = useCallback(
    (id: string | undefined): Point | null => {
      if (!id) return null;
      const atom = state.elements.find((e) => e.id === id);
      return atom ? nodeCenter(atom) : null;
    },
    [state.elements]
  );

  const hitTest = useCallback(
    (p: Point): string | null => {
      // 1순위: 위치 도형 (원자·오비탈·혼성·고리) — 위에 그려진 것(배열 뒤쪽)부터
      for (let i = state.elements.length - 1; i >= 0; i--) {
        const el = state.elements[i];
        if (el.element.kind === "bond") continue;
        const c = nodeCenter(el)!;
        const radius = 40 * el.scale;
        if (Math.hypot(p.x - c.x, p.y - c.y) < radius) return el.id;
      }
      // 2순위: 결합 — 끝점이 원자와 겹치므로 원자보다 후순위
      for (let i = state.elements.length - 1; i >= 0; i--) {
        const el = state.elements[i];
        if (el.element.kind !== "bond") continue;
        const from = atomCenter(el.fromId);
        const to = atomCenter(el.toId);
        if (!from || !to) continue;
        if (distToSegment(p, from, to) < 12) return el.id;
      }
      return null;
    },
    [state.elements, atomCenter]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      try {
        svgRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // 일부 환경에서 capture 실패 가능 — 편집은 계속 진행
      }
      const p = toCanvasPoint(e);
      pointersRef.current.set(e.pointerId, p);

      if (state.isOverlayMode) {
        if (pointersRef.current.size === 1) {
          dispatch({ type: "START_OVERLAY_STROKE", point: p });
        }
        return;
      }
      if (!state.isEditMode) return;

      if (pointersRef.current.size === 2) {
        // 핀치 시작 — 누적 거리 기준 초기화 (반응 부자연스러움 방지)
        const pts = [...pointersRef.current.values()];
        pinchLastDistRef.current = Math.hypot(
          pts[0].x - pts[1].x,
          pts[0].y - pts[1].y
        );
        dragLastRef.current = null;
        return;
      }

      const hit = hitTest(p);
      dispatch({ type: "SELECT", id: hit });
      dragLastRef.current = hit ? p : null;
    },
    [state.isOverlayMode, state.isEditMode, toCanvasPoint, hitTest, svgRef]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      const p = toCanvasPoint(e);
      pointersRef.current.set(e.pointerId, p);

      if (state.isOverlayMode) {
        if (state.currentOverlayStroke) {
          dispatch({ type: "CONTINUE_OVERLAY_STROKE", point: p });
        }
        return;
      }
      if (!state.isEditMode || !state.selectedId) return;

      if (pointersRef.current.size >= 2) {
        const pts = [...pointersRef.current.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchLastDistRef.current && pinchLastDistRef.current > 0) {
          const delta = dist / pinchLastDistRef.current;
          dispatch({ type: "SCALE", id: state.selectedId, scaleDelta: delta });
        }
        pinchLastDistRef.current = dist;
        return;
      }

      if (dragLastRef.current) {
        const dx = p.x - dragLastRef.current.x;
        const dy = p.y - dragLastRef.current.y;
        dragLastRef.current = p;
        dispatch({ type: "MOVE", id: state.selectedId, dx, dy });
      }
    },
    [state.isOverlayMode, state.isEditMode, state.selectedId, state.currentOverlayStroke, toCanvasPoint]
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (state.isOverlayMode) {
        dispatch({ type: "END_OVERLAY_STROKE" });
      }
      if (pointersRef.current.size < 2) pinchLastDistRef.current = null;
      if (pointersRef.current.size === 0) dragLastRef.current = null;
    },
    [state.isOverlayMode]
  );

  const scaleSelected = useCallback(
    (factor: number) => {
      if (state.selectedId) {
        dispatch({ type: "SCALE", id: state.selectedId, scaleDelta: factor });
      }
    },
    [state.selectedId]
  );

  const bonds = state.elements.filter((e) => e.element.kind === "bond");
  const nodes = state.elements.filter((e) => e.element.kind !== "bond");

  return (
    <div className="result-canvas-wrap">
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="result-canvas"
        style={{ backgroundColor: colors.canvas, touchAction: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <OrbitalDefs colors={colors} />
        {/* 결합을 먼저 그려서 원자가 위에 오도록 */}
        {bonds.map((e) => {
          const from = atomCenter(e.fromId);
          const to = atomCenter(e.toId);
          if (!from || !to) return null;
          return (
            <RenderBond
              key={e.id}
              editable={e}
              x1={from.x + e.offsetX}
              y1={from.y + e.offsetY}
              x2={to.x + e.offsetX}
              y2={to.y + e.offsetY}
              isSelected={state.selectedId === e.id}
              isEditMode={state.isEditMode}
              colors={colors}
            />
          );
        })}
        {nodes.map((e) => (
          <RenderNode
            key={e.id}
            editable={e}
            isSelected={state.selectedId === e.id}
            isEditMode={state.isEditMode}
            colors={colors}
          />
        ))}
        {/* 주석 오버레이 */}
        {state.overlayStrokes.map((s) => (
          <path
            key={s.id}
            d={catmullRomPath(s.points)}
            stroke={s.color}
            strokeWidth={s.width}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {state.currentOverlayStroke && state.currentOverlayStroke.length > 1 && (
          <path
            d={catmullRomPath(state.currentOverlayStroke)}
            stroke={state.overlayColor}
            strokeWidth={state.overlayWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>

      {/* 플로팅 액션 버튼 */}
      <div className="float-bar">
        <button
          className={`chip ${state.isEditMode ? "chip-active" : ""}`}
          onClick={() => dispatch({ type: "TOGGLE_EDIT_MODE" })}
        >
          {state.isEditMode ? "✅ 완료" : "✏️ 편집"}
        </button>
        <button
          className={`chip ${state.isOverlayMode ? "chip-overlay" : ""}`}
          onClick={() => dispatch({ type: "TOGGLE_OVERLAY_MODE" })}
        >
          {state.isOverlayMode ? "🖊 주석 중" : "🖊 주석"}
        </button>
        {state.isEditMode && state.selectedId && (
          <>
            <button className="chip" onClick={() => scaleSelected(1 / 1.15)}>
              −
            </button>
            <button className="chip" onClick={() => scaleSelected(1.15)}>
              ＋
            </button>
            <button
              className="chip chip-danger"
              onClick={() => dispatch({ type: "DELETE_SELECTED" })}
            >
              🗑 삭제
            </button>
          </>
        )}
        {state.isOverlayMode && state.overlayStrokes.length > 0 && (
          <button
            className="chip"
            onClick={() => dispatch({ type: "CLEAR_OVERLAY" })}
          >
            ↩ 주석 지우기
          </button>
        )}
        {!state.isEditMode && !state.isOverlayMode && (
          <button className="chip chip-share" onClick={onShare}>
            ⬆️ 공유
          </button>
        )}
      </div>

      {/* 주석 색상·굵기 바 */}
      {state.isOverlayMode && (
        <div className="overlay-bar">
          {STROKE_COLORS.map((c) => (
            <button
              key={c}
              className={`color-dot ${state.overlayColor === c ? "color-dot-active" : ""}`}
              style={{ backgroundColor: c }}
              onClick={() => dispatch({ type: "SET_OVERLAY_COLOR", color: c })}
              aria-label={`주석 색상 ${c}`}
            />
          ))}
          <div className="divider" />
          {STROKE_WIDTHS.map((w) => (
            <button
              key={w}
              className={`width-btn ${state.overlayWidth === w ? "width-btn-active" : ""}`}
              onClick={() => dispatch({ type: "SET_OVERLAY_WIDTH", width: w })}
              aria-label={`주석 굵기 ${w}`}
            >
              <span className="width-line" style={{ height: w }} />
            </button>
          ))}
        </div>
      )}

      {state.isEditMode && (
        <p className="hint-text">
          도형을 탭해 선택 → 드래그로 이동 · 두 손가락(또는 ＋/−)으로 크기 조절
        </p>
      )}
    </div>
  );
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
