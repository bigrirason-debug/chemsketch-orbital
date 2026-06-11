import type {
  EditableElement,
  OverlayStroke,
  Point,
  RecognitionResult,
} from "../types";
import { uid, clamp } from "../lib/utils";

export const MAX_OVERLAY_STROKES = 50;

export interface EditState {
  elements: EditableElement[];
  selectedId: string | null;
  isEditMode: boolean;
  overlayStrokes: OverlayStroke[];
  isOverlayMode: boolean;
  overlayColor: string;
  overlayWidth: number;
  currentOverlayStroke: Point[] | null;
}

export type EditAction =
  | { type: "LOAD_RESULT"; result: RecognitionResult }
  | { type: "SELECT"; id: string | null }
  | { type: "MOVE"; id: string; dx: number; dy: number }
  | { type: "SCALE"; id: string; scaleDelta: number }
  | { type: "DELETE_SELECTED" }
  | { type: "TOGGLE_EDIT_MODE" }
  | { type: "TOGGLE_OVERLAY_MODE" }
  | { type: "SET_OVERLAY_COLOR"; color: string }
  | { type: "SET_OVERLAY_WIDTH"; width: number }
  | { type: "START_OVERLAY_STROKE"; point: Point }
  | { type: "CONTINUE_OVERLAY_STROKE"; point: Point }
  | { type: "END_OVERLAY_STROKE" }
  | { type: "CLEAR_OVERLAY" };

/** 인식 결과의 bond 인덱스를 원자 id로 해석해 편집 가능한 요소 목록을 만든다. */
export function elementsFromResult(result: RecognitionResult): EditableElement[] {
  const editables: EditableElement[] = result.elements.map((el) => ({
    id: uid(),
    element: el,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  }));
  const atomIds = editables
    .filter((e) => e.element.kind === "atom")
    .map((e) => e.id);
  return editables
    .map((e) => {
      if (e.element.kind !== "bond") return e;
      const fromId = atomIds[e.element.fromAtomIndex];
      const toId = atomIds[e.element.toAtomIndex];
      if (!fromId || !toId) return null;
      return { ...e, fromId, toId };
    })
    .filter((e): e is EditableElement => e !== null);
}

export function editReducer(state: EditState, action: EditAction): EditState {
  switch (action.type) {
    case "LOAD_RESULT":
      return {
        ...state,
        elements: elementsFromResult(action.result),
        selectedId: null,
        overlayStrokes: [],
        currentOverlayStroke: null,
      };
    case "SELECT":
      return { ...state, selectedId: action.id };
    case "MOVE":
      return {
        ...state,
        elements: state.elements.map((e) =>
          e.id === action.id
            ? { ...e, offsetX: e.offsetX + action.dx, offsetY: e.offsetY + action.dy }
            : e
        ),
      };
    case "SCALE":
      return {
        ...state,
        elements: state.elements.map((e) =>
          e.id === action.id
            ? { ...e, scale: clamp(e.scale * action.scaleDelta, 0.3, 4) }
            : e
        ),
      };
    case "DELETE_SELECTED": {
      if (!state.selectedId) return state;
      const deleted = state.selectedId;
      return {
        ...state,
        elements: state.elements.filter(
          (e) => e.id !== deleted && e.fromId !== deleted && e.toId !== deleted
        ),
        selectedId: null,
      };
    }
    case "TOGGLE_EDIT_MODE":
      return {
        ...state,
        isEditMode: !state.isEditMode,
        isOverlayMode: false,
        selectedId: null,
      };
    case "TOGGLE_OVERLAY_MODE":
      return {
        ...state,
        isOverlayMode: !state.isOverlayMode,
        isEditMode: false,
        selectedId: null,
      };
    case "SET_OVERLAY_COLOR":
      return { ...state, overlayColor: action.color };
    case "SET_OVERLAY_WIDTH":
      return { ...state, overlayWidth: action.width };
    case "START_OVERLAY_STROKE":
      return { ...state, currentOverlayStroke: [action.point] };
    case "CONTINUE_OVERLAY_STROKE":
      if (!state.currentOverlayStroke) return state;
      return {
        ...state,
        currentOverlayStroke: [...state.currentOverlayStroke, action.point],
      };
    case "END_OVERLAY_STROKE": {
      if (!state.currentOverlayStroke || state.currentOverlayStroke.length < 2) {
        return { ...state, currentOverlayStroke: null };
      }
      const newStroke: OverlayStroke = {
        id: uid(),
        points: state.currentOverlayStroke,
        color: state.overlayColor,
        width: state.overlayWidth,
      };
      // 메모리 누수 방지 — 오래된 스트로크부터 제거
      const strokes = [...state.overlayStrokes, newStroke].slice(
        -MAX_OVERLAY_STROKES
      );
      return { ...state, overlayStrokes: strokes, currentOverlayStroke: null };
    }
    case "CLEAR_OVERLAY":
      return { ...state, overlayStrokes: [], currentOverlayStroke: null };
    default:
      return state;
  }
}

export function createEditState(
  elements: EditableElement[],
  overlayStrokes: OverlayStroke[]
): EditState {
  return {
    elements,
    selectedId: null,
    isEditMode: false,
    overlayStrokes,
    isOverlayMode: false,
    overlayColor: "#F76F4F",
    overlayWidth: 2.5,
    currentOverlayStroke: null,
  };
}
