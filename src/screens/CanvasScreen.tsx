import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type {
  CanvasData,
  DrawingStroke,
  EditableElement,
  OverlayStroke,
  RecognitionHint,
} from "../types";
import {
  createDrawingState,
  drawingReducer,
  STROKE_COLORS,
  STROKE_WIDTHS,
} from "../stores/drawing-store";
import { elementsFromResult } from "../stores/edit-store";
import { getApiKey, getModel, getCanvas, saveCanvas } from "../lib/storage";
import { strokesToPngBase64 } from "../lib/canvas-image";
import { recognizeChemicalDrawing } from "../lib/recognize";
import { exportSvgToPng } from "../lib/export-png";
import { DrawingCanvas } from "../components/DrawingCanvas";
import { EditableResultCanvas } from "../components/EditableResultCanvas";
import { useTheme } from "../theme";

const HINTS: { value: RecognitionHint; label: string }[] = [
  { value: "none", label: "자동" },
  { value: "orbital", label: "오비탈" },
  { value: "hybrid", label: "혼성" },
  { value: "structure", label: "구조식" },
];

interface CanvasScreenProps {
  canvasId: string;
  onMissingApiKey: () => void;
}

export function CanvasScreen({ canvasId, onMissingApiKey }: CanvasScreenProps) {
  const { colors } = useTheme();
  // 캔버스 데이터는 마운트 시 1회 로드 (App에서 key=canvasId로 리마운트)
  const initialCanvas = useMemo<CanvasData | null>(
    () => getCanvas(canvasId),
    [canvasId]
  );
  const [drawState, drawDispatch] = useReducer(
    drawingReducer,
    initialCanvas?.strokes ?? [],
    createDrawingState
  );
  const [hint, setHint] = useState<RecognitionHint>("none");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canvas, setCanvas] = useState<CanvasData | null>(initialCanvas);
  // AI 변환마다 증가 — 결과 캔버스 리마운트용
  const [resultVersion, setResultVersion] = useState(0);
  const resultSvgRef = useRef<SVGSVGElement | null>(null);

  // ── 자동 저장 (디바운스) — 데이터 손실 방지 ──
  const canvasRef = useRef(canvas);
  canvasRef.current = canvas;
  useEffect(() => {
    if (!canvas) return;
    const timer = setTimeout(() => {
      saveCanvas({ ...canvas, updatedAt: Date.now() });
    }, 1200);
    return () => clearTimeout(timer);
  }, [canvas]);

  useEffect(() => {
    const flush = () => {
      const c = canvasRef.current;
      if (c) saveCanvas({ ...c, updatedAt: Date.now() });
    };
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      flush(); // 화면 이탈 시에도 저장
    };
  }, []);

  // 스트로크 변경을 캔버스 데이터에 반영
  useEffect(() => {
    setCanvas((c) => (c ? { ...c, strokes: drawState.strokes } : c));
  }, [drawState.strokes]);

  const handleStrokeComplete = useCallback(
    (stroke: DrawingStroke) => drawDispatch({ type: "ADD_STROKE", stroke }),
    []
  );

  const handleEditChange = useCallback(
    (elements: EditableElement[], overlayStrokes: OverlayStroke[]) => {
      setCanvas((c) =>
        c ? { ...c, editedElements: elements, overlayStrokes } : c
      );
    },
    []
  );

  const handleRecognize = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      onMissingApiKey();
      return;
    }
    if (drawState.strokes.length === 0) {
      setError("먼저 캔버스에 그림을 그려주세요.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const imageBase64 = strokesToPngBase64(drawState.strokes);
      const result = await recognizeChemicalDrawing(
        apiKey,
        getModel(),
        imageBase64,
        hint
      );
      if (result.elements.length === 0) {
        setError("도형을 인식하지 못했습니다. 더 명확하게 그려보거나 힌트를 선택해보세요.");
        return;
      }
      setCanvas((c) =>
        c
          ? {
              ...c,
              result,
              editedElements: elementsFromResult(result),
              overlayStrokes: [],
            }
          : c
      );
      setResultVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsLoading(false);
    }
  }, [drawState.strokes, hint, onMissingApiKey]);

  const handleShare = useCallback(async () => {
    const svg = resultSvgRef.current;
    if (!svg || !canvas) return;
    try {
      await exportSvgToPng(svg, `${canvas.title || "chemsketch"}.png`, colors.canvas);
    } catch (e) {
      setError(e instanceof Error ? e.message : "이미지 내보내기에 실패했습니다.");
    }
  }, [canvas, colors.canvas]);

  if (!canvas) {
    return (
      <div className="screen">
        <p className="empty-text">캔버스를 찾을 수 없습니다. 홈에서 다시 선택해주세요.</p>
      </div>
    );
  }

  return (
    <div className="screen">
      <h1 className="screen-title">{canvas.title}</h1>

      {/* ── 손그림 캔버스 ── */}
      <DrawingCanvas
        strokes={drawState.strokes}
        strokeColor={drawState.selectedColor}
        strokeWidth={drawState.selectedWidth}
        onStrokeComplete={handleStrokeComplete}
      />

      {/* ── 도구 팔레트 ── */}
      <div className="tool-row">
        {STROKE_COLORS.map((c) => (
          <button
            key={c}
            className={`color-dot ${drawState.selectedColor === c ? "color-dot-active" : ""}`}
            style={{ backgroundColor: c }}
            onClick={() => drawDispatch({ type: "SET_COLOR", color: c })}
            aria-label={`펜 색상 ${c}`}
          />
        ))}
        <div className="divider" />
        {STROKE_WIDTHS.map((w) => (
          <button
            key={w}
            className={`width-btn ${drawState.selectedWidth === w ? "width-btn-active" : ""}`}
            onClick={() => drawDispatch({ type: "SET_WIDTH", width: w })}
            aria-label={`펜 굵기 ${w}`}
          >
            <span className="width-line" style={{ height: w }} />
          </button>
        ))}
      </div>

      <div className="tool-row">
        <button
          className="chip"
          disabled={drawState.historyIndex === 0}
          onClick={() => drawDispatch({ type: "UNDO" })}
        >
          ↩ 실행취소
        </button>
        <button
          className="chip"
          disabled={drawState.historyIndex >= drawState.history.length - 1}
          onClick={() => drawDispatch({ type: "REDO" })}
        >
          ↪ 다시실행
        </button>
        <button
          className="chip chip-danger"
          disabled={drawState.strokes.length === 0}
          onClick={() => {
            if (confirm("캔버스를 모두 지울까요?")) drawDispatch({ type: "CLEAR" });
          }}
        >
          🧹 전체 지우기
        </button>
      </div>

      {/* ── AI 변환 ── */}
      <div className="tool-row">
        {HINTS.map((h) => (
          <button
            key={h.value}
            className={`chip ${hint === h.value ? "chip-active" : ""}`}
            onClick={() => setHint(h.value)}
          >
            {h.label}
          </button>
        ))}
      </div>
      <button
        className="btn-primary"
        disabled={isLoading || drawState.strokes.length === 0}
        onClick={handleRecognize}
      >
        {isLoading ? "🔄 AI가 분석하는 중…" : "✨ AI 변환"}
      </button>

      {error && (
        <div className="error-box">
          <span>{error}</span>
          <button className="chip" onClick={handleRecognize}>
            다시 시도
          </button>
        </div>
      )}

      {/* ── 변환 결과 ── */}
      {canvas.result && canvas.editedElements && (
        <section className="result-section">
          <h2 className="section-title">변환 결과</h2>
          {canvas.result.description && (
            <p className="result-desc">
              {canvas.result.description}
              {canvas.result.confidence > 0 &&
                ` (신뢰도 ${Math.round(canvas.result.confidence * 100)}%)`}
            </p>
          )}
          <EditableResultCanvas
            key={`${canvasId}-${resultVersion}`}
            initialElements={canvas.editedElements}
            initialOverlayStrokes={canvas.overlayStrokes}
            onChange={handleEditChange}
            onShare={handleShare}
            svgRef={resultSvgRef}
          />
        </section>
      )}
    </div>
  );
}
