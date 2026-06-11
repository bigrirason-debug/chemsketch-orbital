import { useState } from "react";
import { ThemeProvider } from "./theme";
import { HomeScreen } from "./screens/HomeScreen";
import { CanvasScreen } from "./screens/CanvasScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { SettingsScreen } from "./screens/SettingsScreen";

type Tab = "home" | "canvas" | "library" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "홈", icon: "🏠" },
  { id: "canvas", label: "캔버스", icon: "✏️" },
  { id: "library", label: "라이브러리", icon: "📚" },
  { id: "settings", label: "설정", icon: "⚙️" },
];

function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [canvasId, setCanvasId] = useState<string | null>(null);

  const openCanvas = (id: string) => {
    setCanvasId(id);
    setTab("canvas");
  };

  return (
    <ThemeProvider>
      <div className="app">
        <main className="app-main">
          {tab === "home" && <HomeScreen onOpenCanvas={openCanvas} />}
          {tab === "canvas" &&
            (canvasId ? (
              <CanvasScreen
                key={canvasId}
                canvasId={canvasId}
                onMissingApiKey={() => setTab("settings")}
              />
            ) : (
              <div className="screen">
                <div className="empty-state">
                  <p className="empty-emoji">✏️</p>
                  <p className="empty-text">
                    홈 화면에서 캔버스를 선택하거나
                    <br />새 캔버스를 만들어주세요.
                  </p>
                  <button className="btn-primary" onClick={() => setTab("home")}>
                    홈으로
                  </button>
                </div>
              </div>
            ))}
          {tab === "library" && <LibraryScreen />}
          {tab === "settings" && <SettingsScreen />}
        </main>

        <nav className="tabbar">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? "tab-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <span className="tab-icon">{t.icon}</span>
              <span className="tab-label">{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </ThemeProvider>
  );
}

export default App;
