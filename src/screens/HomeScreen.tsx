import { useCallback, useEffect, useState } from "react";
import {
  createNewCanvas,
  deleteCanvas,
  getCanvas,
  listCanvases,
  saveCanvas,
} from "../lib/storage";

interface HomeScreenProps {
  onOpenCanvas: (id: string) => void;
}

interface TitleEditTarget {
  id: string;
  title: string;
}

export function HomeScreen({ onOpenCanvas }: HomeScreenProps) {
  const [canvases, setCanvases] = useState(listCanvases);
  const [editing, setEditing] = useState<TitleEditTarget | null>(null);

  const reload = useCallback(() => setCanvases(listCanvases()), []);
  useEffect(reload, [reload]);

  const handleNew = () => {
    const canvas = createNewCanvas(`새 캔버스 ${canvases.length + 1}`);
    saveCanvas(canvas);
    onOpenCanvas(canvas.id);
  };

  const handleDelete = (id: string, title: string) => {
    if (confirm(`"${title}" 캔버스를 삭제할까요?`)) {
      deleteCanvas(id);
      reload();
    }
  };

  const handleTitleSave = (newTitle: string) => {
    if (!editing) return;
    const canvas = getCanvas(editing.id);
    if (canvas && newTitle.trim()) {
      saveCanvas({ ...canvas, title: newTitle.trim(), updatedAt: Date.now() });
    }
    setEditing(null);
    reload();
  };

  return (
    <div className="screen">
      <h1 className="screen-title">⚛️ ChemSketch Orbital</h1>
      <p className="screen-sub">
        손으로 그린 화학 도형을 AI가 깔끔한 그림으로 바꿔드려요
      </p>

      {canvases.length === 0 ? (
        <div className="empty-state">
          <p className="empty-emoji">🧪</p>
          <p className="empty-text">
            아직 캔버스가 없어요.
            <br />+ 버튼을 눌러 첫 그림을 그려보세요!
          </p>
        </div>
      ) : (
        <ul className="card-list">
          {canvases.map((c) => (
            <li key={c.id} className="card" onClick={() => onOpenCanvas(c.id)}>
              <div className="card-thumb">{c.hasResult ? "✨" : "✏️"}</div>
              <div className="card-info">
                <span className="card-title">{c.title}</span>
                <span className="card-meta">
                  스트로크 {c.strokeCount}개 ·{" "}
                  {new Date(c.updatedAt).toLocaleDateString("ko-KR")}
                  {c.hasResult && " · AI 변환됨"}
                </span>
              </div>
              <button
                className="icon-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditing({ id: c.id, title: c.title });
                }}
                aria-label="이름 수정"
              >
                ✎
              </button>
              <button
                className="icon-btn icon-btn-danger"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(c.id, c.title);
                }}
                aria-label="삭제"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <button className="fab" onClick={handleNew} aria-label="새 캔버스">
        +
      </button>

      {editing && (
        <TitleEditModal
          initialTitle={editing.title}
          onSave={handleTitleSave}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function TitleEditModal({
  initialTitle,
  onSave,
  onCancel,
}: {
  initialTitle: string;
  onSave: (title: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialTitle);
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">캔버스 이름 수정</h2>
        <input
          className="modal-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="캔버스 이름"
          autoFocus
          maxLength={40}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSave(value);
            if (e.key === "Escape") onCancel();
          }}
        />
        <div className="modal-actions">
          <button className="chip" onClick={onCancel}>
            취소
          </button>
          <button className="btn-primary btn-sm" onClick={() => onSave(value)}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
