import { useCallback, useRef, useState } from "react";
import type { DrawingStroke, Point } from "../types";
import { quadraticPath } from "../lib/smoothing";
import { uid } from "../lib/utils";
import { useTheme } from "../theme";

interface DrawingCanvasProps {
  strokes: DrawingStroke[];
  strokeColor: string;
  strokeWidth: number;
  onStrokeComplete: (stroke: DrawingStroke) => void;
}

/** 손그림 캔버스 — 포인터 이벤트를 0~400 좌표계 SVG 경로로 변환 */
export function DrawingCanvas({
  strokes,
  strokeColor,
  strokeWidth,
  onStrokeComplete,
}: DrawingCanvasProps) {
  const { colors } = useTheme();
  const svgRef = useRef<SVGSVGElement>(null);
  const [currentPoints, setCurrentPoints] = useState<Point[] | null>(null);
  const drawingPointerId = useRef<number | null>(null);

  const toCanvasPoint = useCallback((e: React.PointerEvent): Point => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 400,
      y: ((e.clientY - rect.top) / rect.height) * 400,
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (drawingPointerId.current !== null) return; // 첫 포인터만 사용
      drawingPointerId.current = e.pointerId;
      try {
        svgRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // 일부 환경에서 capture 실패 가능 — 드로잉은 계속 진행
      }
      setCurrentPoints([toCanvasPoint(e)]);
    },
    [toCanvasPoint]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerId !== drawingPointerId.current) return;
      const p = toCanvasPoint(e);
      setCurrentPoints((prev) => (prev ? [...prev, p] : prev));
    },
    [toCanvasPoint]
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerId !== drawingPointerId.current) return;
      drawingPointerId.current = null;
      setCurrentPoints((points) => {
        if (points && points.length > 1) {
          onStrokeComplete({
            id: uid(),
            points,
            color: strokeColor,
            width: strokeWidth,
          });
        }
        return null;
      });
    },
    [onStrokeComplete, strokeColor, strokeWidth]
  );

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 400 400"
      className="drawing-canvas"
      style={{ backgroundColor: colors.canvas, touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {strokes.map((stroke) => (
        <path
          key={stroke.id}
          d={quadraticPath(stroke.points)}
          stroke={stroke.color}
          strokeWidth={stroke.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {currentPoints && currentPoints.length > 1 && (
        <path
          d={quadraticPath(currentPoints)}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
