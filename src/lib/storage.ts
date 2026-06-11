import type { CanvasData } from "../types";
import { uid } from "./utils";

const CANVAS_LIST_KEY = "chemsketch_canvases";
const CANVAS_PREFIX = "chemsketch_canvas_";

interface CanvasMeta {
  id: string;
  title: string;
  strokeCount: number;
  hasResult: boolean;
  createdAt: number;
  updatedAt: number;
}

export function listCanvases(): CanvasMeta[] {
  try {
    const json = localStorage.getItem(CANVAS_LIST_KEY);
    const list: CanvasMeta[] = json ? JSON.parse(json) : [];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (e) {
    console.error("Failed to list canvases:", e);
    return [];
  }
}

export function getCanvas(id: string): CanvasData | null {
  try {
    const json = localStorage.getItem(CANVAS_PREFIX + id);
    return json ? JSON.parse(json) : null;
  } catch (e) {
    console.error("Failed to get canvas:", e);
    return null;
  }
}

export function saveCanvas(canvas: CanvasData): void {
  try {
    localStorage.setItem(CANVAS_PREFIX + canvas.id, JSON.stringify(canvas));
    const list = listCanvases();
    const meta: CanvasMeta = {
      id: canvas.id,
      title: canvas.title,
      strokeCount: canvas.strokes.length,
      hasResult: canvas.result !== null,
      createdAt: canvas.createdAt,
      updatedAt: canvas.updatedAt,
    };
    const idx = list.findIndex((c) => c.id === canvas.id);
    if (idx >= 0) list[idx] = meta;
    else list.push(meta);
    localStorage.setItem(CANVAS_LIST_KEY, JSON.stringify(list));
  } catch (e) {
    console.error("Failed to save canvas:", e);
  }
}

export function deleteCanvas(id: string): void {
  try {
    localStorage.removeItem(CANVAS_PREFIX + id);
    const list = listCanvases().filter((c) => c.id !== id);
    localStorage.setItem(CANVAS_LIST_KEY, JSON.stringify(list));
  } catch (e) {
    console.error("Failed to delete canvas:", e);
  }
}

export function createNewCanvas(title: string): CanvasData {
  const now = Date.now();
  return {
    id: uid(),
    title,
    strokes: [],
    result: null,
    editedElements: null,
    overlayStrokes: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function clearAllData(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("chemsketch_")) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

// ── 설정 ──────────────────────────────────────────────

const API_KEY_KEY = "chemsketch_api_key";
const MODEL_KEY = "chemsketch_model";

export function getApiKey(): string {
  return localStorage.getItem(API_KEY_KEY) ?? "";
}

export function setApiKey(key: string): void {
  if (key) localStorage.setItem(API_KEY_KEY, key);
  else localStorage.removeItem(API_KEY_KEY);
}

export function getModel(): string {
  return localStorage.getItem(MODEL_KEY) ?? "claude-opus-4-8";
}

export function setModel(model: string): void {
  localStorage.setItem(MODEL_KEY, model);
}
