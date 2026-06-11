// 공통 타입 정의 — 좌표계는 모두 0~400 정규화 공간을 사용한다.

export interface Point {
  x: number;
  y: number;
}

export interface DrawingStroke {
  id: string;
  points: Point[];
  color: string;
  width: number;
}

export type OrbitalType =
  | "s" | "px" | "py" | "pz"
  | "dxy" | "dxz" | "dyz" | "dz2" | "dx2y2";

export type HybridType = "sp" | "sp2" | "sp3" | "sp3d" | "sp3d2";

export type AtomSymbol =
  | "C" | "H" | "N" | "O" | "S" | "P" | "Cl" | "Br" | "I" | "F";

export type BondType = "single" | "double" | "triple";

export type RingType = "benzene" | "cyclohexane";

export type RecognizedElement =
  | { kind: "orbital"; orbitalType: OrbitalType; x: number; y: number }
  | { kind: "hybrid"; hybridType: HybridType; x: number; y: number }
  | { kind: "atom"; symbol: AtomSymbol; x: number; y: number }
  | { kind: "bond"; fromAtomIndex: number; toAtomIndex: number; bondType: BondType }
  | { kind: "ring"; ringType: RingType; x: number; y: number };

export interface RecognitionResult {
  type: "orbital" | "hybrid" | "structure" | "mixed" | "unknown";
  confidence: number;
  description: string;
  elements: RecognizedElement[];
}

export interface EditableElement {
  id: string;
  element: RecognizedElement;
  offsetX: number;
  offsetY: number;
  scale: number;
  // bond일 때만 사용 — 원자 인덱스를 id로 해석해 둔 값 (삭제에 안전)
  fromId?: string;
  toId?: string;
}

export interface OverlayStroke {
  id: string;
  points: Point[];
  color: string;
  width: number;
}

export interface CanvasData {
  id: string;
  title: string;
  strokes: DrawingStroke[];
  result: RecognitionResult | null;
  editedElements: EditableElement[] | null;
  overlayStrokes: OverlayStroke[];
  createdAt: number;
  updatedAt: number;
}

export type RecognitionHint = "none" | "orbital" | "hybrid" | "structure";
