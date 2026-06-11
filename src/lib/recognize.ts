import Anthropic from "@anthropic-ai/sdk";
import type {
  RecognitionHint,
  RecognitionResult,
  RecognizedElement,
} from "../types";

export const MODELS = [
  { id: "claude-opus-4-8", label: "Claude Opus 4.8 (기본 · 가장 정확)" },
  { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6 (빠름 · 균형)" },
  { id: "claude-haiku-4-5", label: "Claude Haiku 4.5 (가장 빠름 · 저렴)" },
];

const HINT_TEXT: Record<RecognitionHint, string> = {
  none: "",
  orbital:
    "This is an atomic orbital diagram (s, p, d orbitals with electron density clouds).",
  hybrid:
    "This is a hybridization orbital diagram (sp, sp2, sp3, sp3d, sp3d2 energy level boxes).",
  structure: "This is a molecular structure diagram (atoms, bonds, rings).",
};

function buildPrompt(hint: RecognitionHint): string {
  return `You are a chemistry expert. Analyze this hand-drawn chemistry diagram and convert it to structured data.

${HINT_TEXT[hint]}

The canvas coordinate space is 400x400. Place each element at the position it was drawn.
For "bond" elements, fromAtomIndex and toAtomIndex refer to the order of "atom" elements in your elements array (0-based, counting atoms only).

Return the result as JSON with this structure:
- type: "orbital" | "hybrid" | "structure" | "mixed" | "unknown"
- confidence: 0 to 1
- description: brief description in Korean
- elements: array of recognized elements (orbital / hybrid / atom / bond / ring)`;
}

// 구조화된 출력 스키마 — LLM 응답 포맷 불일치를 원천 차단
const RECOGNITION_SCHEMA = {
  type: "object",
  properties: {
    type: {
      type: "string",
      enum: ["orbital", "hybrid", "structure", "mixed", "unknown"],
    },
    confidence: { type: "number" },
    description: { type: "string" },
    elements: {
      type: "array",
      items: {
        anyOf: [
          {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["orbital"] },
              orbitalType: {
                type: "string",
                enum: ["s", "px", "py", "pz", "dxy", "dxz", "dyz", "dz2", "dx2y2"],
              },
              x: { type: "number" },
              y: { type: "number" },
            },
            required: ["kind", "orbitalType", "x", "y"],
            additionalProperties: false,
          },
          {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["hybrid"] },
              hybridType: {
                type: "string",
                enum: ["sp", "sp2", "sp3", "sp3d", "sp3d2"],
              },
              x: { type: "number" },
              y: { type: "number" },
            },
            required: ["kind", "hybridType", "x", "y"],
            additionalProperties: false,
          },
          {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["atom"] },
              symbol: {
                type: "string",
                enum: ["C", "H", "N", "O", "S", "P", "Cl", "Br", "I", "F"],
              },
              x: { type: "number" },
              y: { type: "number" },
            },
            required: ["kind", "symbol", "x", "y"],
            additionalProperties: false,
          },
          {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["bond"] },
              fromAtomIndex: { type: "integer" },
              toAtomIndex: { type: "integer" },
              bondType: { type: "string", enum: ["single", "double", "triple"] },
            },
            required: ["kind", "fromAtomIndex", "toAtomIndex", "bondType"],
            additionalProperties: false,
          },
          {
            type: "object",
            properties: {
              kind: { type: "string", enum: ["ring"] },
              ringType: { type: "string", enum: ["benzene", "cyclohexane"] },
              x: { type: "number" },
              y: { type: "number" },
            },
            required: ["kind", "ringType", "x", "y"],
            additionalProperties: false,
          },
        ],
      },
    },
  },
  required: ["type", "confidence", "description", "elements"],
  additionalProperties: false,
} as const;

/** 마크다운 코드 블록 제거 + 부분 JSON 복구 */
function parseRecognitionJson(content: string): unknown {
  const jsonStr = content
    .replace(/^```json\n?/, "")
    .replace(/\n?```$/, "")
    .trim();
  try {
    return JSON.parse(jsonStr);
  } catch {
    const match = jsonStr.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("응답에서 JSON을 찾을 수 없습니다.");
    return JSON.parse(match[0]);
  }
}

const VALID_KINDS = new Set(["orbital", "hybrid", "atom", "bond", "ring"]);

/** 스키마 검증 — 알 수 없는 요소는 버리고 유효한 것만 남긴다. */
function validateResult(raw: unknown): RecognitionResult {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("응답 스키마가 올바르지 않습니다.");
  }
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.elements)) {
    throw new Error("응답에 elements 배열이 없습니다.");
  }
  const elements = (r.elements as RecognizedElement[]).filter(
    (el) => el && typeof el === "object" && VALID_KINDS.has(el.kind)
  );
  const type =
    typeof r.type === "string" &&
    ["orbital", "hybrid", "structure", "mixed", "unknown"].includes(r.type)
      ? (r.type as RecognitionResult["type"])
      : "unknown";
  return {
    type,
    confidence: typeof r.confidence === "number" ? r.confidence : 0.5,
    description: typeof r.description === "string" ? r.description : "",
    elements,
  };
}

export async function recognizeChemicalDrawing(
  apiKey: string,
  model: string,
  imageBase64: string,
  hint: RecognitionHint
): Promise<RecognitionResult> {
  if (!apiKey) {
    throw new Error("API 키가 설정되지 않았습니다. 설정 탭에서 입력해주세요.");
  }

  const client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
    timeout: 60_000, // 요청 시간 초과 처리
    maxRetries: 1,
  });

  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model,
      max_tokens: 8000,
      thinking: { type: "adaptive" },
      output_config: {
        format: { type: "json_schema", schema: RECOGNITION_SCHEMA },
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/png",
                data: imageBase64,
              },
            },
            { type: "text", text: buildPrompt(hint) },
          ],
        },
      ],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIConnectionTimeoutError) {
      throw new Error("요청 시간 초과. 네트워크를 확인하고 다시 시도해주세요.");
    }
    if (e instanceof Anthropic.AuthenticationError) {
      throw new Error("API 키가 올바르지 않습니다. 설정에서 다시 확인해주세요.");
    }
    if (e instanceof Anthropic.RateLimitError) {
      throw new Error("요청 한도 초과. 잠시 후 다시 시도해주세요.");
    }
    if (e instanceof Anthropic.APIConnectionError) {
      throw new Error("네트워크 연결에 실패했습니다. 인터넷 연결을 확인해주세요.");
    }
    if (e instanceof Anthropic.APIError) {
      throw new Error(`API 오류 (${e.status}): ${e.message}`);
    }
    throw e;
  }

  if (response.stop_reason === "refusal") {
    throw new Error("AI가 이 이미지의 분석을 거부했습니다.");
  }

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || typeof textBlock.text !== "string") {
    throw new Error("AI 응답이 비어 있습니다. 다시 시도해주세요.");
  }

  return validateResult(parseRecognitionJson(textBlock.text));
}
