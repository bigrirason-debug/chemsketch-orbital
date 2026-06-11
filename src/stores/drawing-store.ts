import type { DrawingStroke } from "../types";

export interface DrawingState {
  strokes: DrawingStroke[];
  history: DrawingStroke[][];
  historyIndex: number;
  selectedColor: string;
  selectedWidth: number;
}

export type DrawingAction =
  | { type: "ADD_STROKE"; stroke: DrawingStroke }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "CLEAR" }
  | { type: "SET_COLOR"; color: string }
  | { type: "SET_WIDTH"; width: number };

export function drawingReducer(
  state: DrawingState,
  action: DrawingAction
): DrawingState {
  switch (action.type) {
    case "ADD_STROKE": {
      const newStrokes = [...state.strokes, action.stroke];
      return {
        ...state,
        strokes: newStrokes,
        history: [...state.history.slice(0, state.historyIndex + 1), newStrokes],
        historyIndex: state.historyIndex + 1,
      };
    }
    case "UNDO":
      if (state.historyIndex > 0) {
        return {
          ...state,
          strokes: state.history[state.historyIndex - 1],
          historyIndex: state.historyIndex - 1,
        };
      }
      return state;
    case "REDO":
      if (state.historyIndex < state.history.length - 1) {
        return {
          ...state,
          strokes: state.history[state.historyIndex + 1],
          historyIndex: state.historyIndex + 1,
        };
      }
      return state;
    case "CLEAR":
      return { ...state, strokes: [], history: [[]], historyIndex: 0 };
    case "SET_COLOR":
      return { ...state, selectedColor: action.color };
    case "SET_WIDTH":
      return { ...state, selectedWidth: action.width };
    default:
      return state;
  }
}

export function createDrawingState(strokes: DrawingStroke[]): DrawingState {
  return {
    strokes,
    history: [strokes],
    historyIndex: 0,
    selectedColor: "#2D2F45",
    selectedWidth: 2.5,
  };
}

export const STROKE_COLORS = [
  "#2D2F45",
  "#4F8EF7",
  "#F76F4F",
  "#A259FF",
  "#4FD1A5",
  "#F59E0B",
];

export const STROKE_WIDTHS = [1.5, 2.5, 4, 7];
