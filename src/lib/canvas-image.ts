import type { DrawingStroke } from "../types";

/**
 * 스트로크(0~400 좌표계)를 PNG base64로 변환한다.
 * API 타임아웃·토큰 한계를 피하기 위해 400px 이하로 제한.
 */
export function strokesToPngBase64(
  strokes: DrawingStroke[],
  size: number = 400
): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);

  const scale = size / 400;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = Math.max(1, stroke.width * scale);
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * scale, stroke.points[0].y * scale);
    for (let i = 1; i < stroke.points.length; i++) {
      const prev = stroke.points[i - 1];
      const curr = stroke.points[i];
      const mx = ((prev.x + curr.x) / 2) * scale;
      const my = ((prev.y + curr.y) / 2) * scale;
      ctx.quadraticCurveTo(prev.x * scale, prev.y * scale, mx, my);
    }
    ctx.stroke();
  }

  return canvas.toDataURL("image/png").split(",")[1];
}
