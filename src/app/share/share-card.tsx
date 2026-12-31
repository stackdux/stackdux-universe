const labels = {
  universe: "GitHub Universe",
  evolution: "Universe Evolution",
  collision: "Galaxy Collision",
};

export function renderShareCard(
  mode: keyof typeof labels,
  names: string[],
  background: string,
) {
  const pair = mode === "collision";
  const longest = Math.max(...names.map((name) => name.length));
  // Keep wide letters and the @ inside the dark half of the artwork.
  const size = Math.min(
    pair ? 76 : 96,
    565 / (1 + Math.min(19, longest) * 0.88),
  );

  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundImage: `url(data:image/jpeg;base64,${background})`,
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingLeft: 76,
        paddingTop: 38,
        color: "#f6f7ff",
        fontWeight: 700,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: 22,
          letterSpacing: 3,
          color: "#b5bdff",
          marginBottom: 24,
        }}
      >
        <div
          style={{
            backgroundColor: "#a7afff",
            width: 44,
            height: 3,
            marginRight: 16,
          }}
        />
        {labels[mode].toUpperCase()}
      </div>
      {names.map((name, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column" }}>
          {i === 1 && <div style={{ fontSize: 42, color: "#b5bdff" }}>×</div>}
          <div
            style={{
              fontSize: size,
              lineHeight: 1.1,
              letterSpacing: -size * 0.045,
              width: 565,
              wordBreak: "break-all",
            }}
          >
            {`@${name}`}
          </div>
        </div>
      ))}
      {!pair && (
        <div style={{ fontSize: 27, color: "#c0c7de", marginTop: 24 }}>
          {mode === "evolution"
            ? "Travel through coding history."
            : "Explore public repositories in 3D."}
        </div>
      )}
    </div>
  );
}
