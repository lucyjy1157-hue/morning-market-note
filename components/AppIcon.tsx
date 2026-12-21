/** 앱 아이콘: 종이색 바탕에 해 + 노트 줄 (글꼴 없이 도형만) */
export function AppIcon({ size, padded = false, rounded = false }: { size: number; padded?: boolean; rounded?: boolean }) {
  const s = size / 100;
  const inner = padded ? 0.72 : 0.86;
  return (
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: "#2F5D50", borderRadius: rounded ? 22 * s : 0 }}>
      <div style={{ width: size * inner, height: size * inner, display: "flex", flexDirection: "column", justifyContent: "center", gap: 7 * s * inner, background: "#F5EFE3", borderRadius: 14 * s * inner, padding: `0 ${16 * s * inner}px` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 * s * inner }}>
          <div style={{ width: 22 * s * inner, height: 22 * s * inner, borderRadius: 999, background: "#F2C94C" }} />
          <div style={{ flex: 1, height: 6 * s * inner, background: "#22201C", borderRadius: 3 * s }} />
        </div>
        <div style={{ height: 4 * s * inner, background: "#B8AC97", borderRadius: 2 * s }} />
        <div style={{ height: 4 * s * inner, width: "70%", background: "#B8AC97", borderRadius: 2 * s }} />
      </div>
    </div>
  );
}
