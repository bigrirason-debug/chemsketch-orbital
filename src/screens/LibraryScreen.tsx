import { useTheme } from "../theme";
import {
  Atom,
  DOrbital,
  HybridDiagram,
  OrbitalDefs,
  POrbital,
  Ring,
  SOrbital,
} from "../components/OrbitalShapes";
import type { ReactNode } from "react";

function Preview({ label, children }: { label: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <div className="lib-item">
      <svg viewBox="-50 -50 100 100" className="lib-svg" style={{ backgroundColor: colors.canvas }}>
        <OrbitalDefs colors={colors} />
        {children}
      </svg>
      <span className="lib-label">{label}</span>
    </div>
  );
}

export function LibraryScreen() {
  const { colors } = useTheme();
  return (
    <div className="screen">
      <h1 className="screen-title">📚 오비탈 라이브러리</h1>
      <p className="screen-sub">AI가 인식할 수 있는 도형 모음 — 그릴 때 참고하세요</p>

      <h2 className="section-title">원자 오비탈</h2>
      <div className="lib-grid">
        <Preview label="s">
          <SOrbital colors={colors} />
        </Preview>
        <Preview label="pₓ">
          <POrbital variant="px" colors={colors} />
        </Preview>
        <Preview label="p_y">
          <POrbital variant="py" colors={colors} />
        </Preview>
        <Preview label="p_z">
          <POrbital variant="pz" colors={colors} />
        </Preview>
        <Preview label="d_xy">
          <DOrbital variant="dxy" colors={colors} />
        </Preview>
        <Preview label="d_xz">
          <DOrbital variant="dxz" colors={colors} />
        </Preview>
        <Preview label="d_yz">
          <DOrbital variant="dyz" colors={colors} />
        </Preview>
        <Preview label="d_z²">
          <DOrbital variant="dz2" colors={colors} />
        </Preview>
        <Preview label="d_x²−y²">
          <DOrbital variant="dx2y2" colors={colors} />
        </Preview>
      </div>

      <h2 className="section-title">혼성 오비탈</h2>
      <div className="lib-grid">
        <Preview label="sp">
          <HybridDiagram variant="sp" colors={colors} />
        </Preview>
        <Preview label="sp²">
          <HybridDiagram variant="sp2" colors={colors} />
        </Preview>
        <Preview label="sp³">
          <HybridDiagram variant="sp3" colors={colors} />
        </Preview>
        <Preview label="sp³d">
          <HybridDiagram variant="sp3d" colors={colors} />
        </Preview>
        <Preview label="sp³d²">
          <HybridDiagram variant="sp3d2" colors={colors} />
        </Preview>
      </div>

      <h2 className="section-title">구조식 요소</h2>
      <div className="lib-grid">
        <Preview label="벤젠 고리">
          <Ring variant="benzene" colors={colors} />
        </Preview>
        <Preview label="사이클로헥세인">
          <Ring variant="cyclohexane" colors={colors} />
        </Preview>
        <Preview label="원자 (C)">
          <Atom symbol="C" />
        </Preview>
        <Preview label="원자 (O)">
          <Atom symbol="O" />
        </Preview>
      </div>

      <p className="screen-sub">
        지원 원자: C · H · N · O · S · P · F · Cl · Br · I — 결합은 단일/이중/삼중을
        인식합니다.
      </p>
    </div>
  );
}
