import { useState } from "react";
import { useTheme, type ThemeMode } from "../theme";
import {
  clearAllData,
  getApiKey,
  getModel,
  setApiKey,
  setModel,
} from "../lib/storage";
import { MODELS } from "../lib/recognize";

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "시스템" },
  { value: "light", label: "라이트" },
  { value: "dark", label: "다크" },
];

export function SettingsScreen() {
  const { mode, setMode } = useTheme();
  const [apiKey, setApiKeyState] = useState(getApiKey);
  const [model, setModelState] = useState(getModel);
  const [saved, setSaved] = useState(false);

  const handleSaveKey = () => {
    setApiKey(apiKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="screen">
      <h1 className="screen-title">⚙️ 설정</h1>

      <h2 className="section-title">화면 모드</h2>
      <div className="tool-row">
        {THEME_OPTIONS.map((o) => (
          <button
            key={o.value}
            className={`chip ${mode === o.value ? "chip-active" : ""}`}
            onClick={() => setMode(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <h2 className="section-title">AI 변환 설정</h2>
      <label className="field-label" htmlFor="api-key">
        Anthropic API 키
      </label>
      <input
        id="api-key"
        className="modal-input"
        type="password"
        value={apiKey}
        onChange={(e) => setApiKeyState(e.target.value)}
        placeholder="sk-ant-..."
        autoComplete="off"
      />
      <p className="field-help">
        AI 변환 기능에 필요합니다.{" "}
        <a href="https://console.anthropic.com/" target="_blank" rel="noreferrer">
          console.anthropic.com
        </a>
        에서 발급받을 수 있어요. 키는 이 기기 브라우저에만 저장되고 Anthropic
        서버로만 전송됩니다.
      </p>

      <label className="field-label" htmlFor="model-select">
        AI 모델
      </label>
      <select
        id="model-select"
        className="modal-input"
        value={model}
        onChange={(e) => setModelState(e.target.value)}
      >
        {MODELS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>

      <button
        className="btn-primary"
        onClick={() => {
          handleSaveKey();
          setModel(model);
        }}
      >
        {saved ? "✅ 저장됨" : "저장"}
      </button>

      <h2 className="section-title">데이터</h2>
      <button
        className="chip chip-danger"
        onClick={() => {
          if (confirm("모든 캔버스와 설정을 삭제할까요? 되돌릴 수 없습니다.")) {
            clearAllData();
            location.reload();
          }
        }}
      >
        🗑 전체 데이터 삭제
      </button>

      <h2 className="section-title">정보</h2>
      <p className="field-help">
        ChemSketch Orbital v1.1.0 (Web) — 손글씨 화학 도형을 AI로 인식해 깔끔한
        그림으로 변환하는 앱입니다. 모든 데이터는 이 기기에만 저장됩니다.
      </p>
    </div>
  );
}
