import { useId } from "react";
export function Thumbnail({
  data,
}: {
  data: {
    starSeed: number;
    planets: { radius: number; color: string; orbit: number; angle: number }[];
  };
}) {
  const id = useId();
  return (
    <svg className="thumbnail" viewBox="0 0 320 132" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#fff" />
          <stop stopColor="#fff8cd" offset=".19" />
          <stop stopColor="#ffac52" offset=".25" />
          <stop stopColor="#ff7a34" stopOpacity=".45" offset=".38" />
          <stop stopColor="#ffaf43" stopOpacity="0" offset="1" />
        </radialGradient>
        <radialGradient id={id + "shade"} cx=".24" cy=".25" r=".76">
          <stop stopColor="white" stopOpacity=".7" />
          <stop stopOpacity="0" offset=".48" />
          <stop stopColor="#030623" stopOpacity=".94" offset="1" />
        </radialGradient>
      </defs>
      <g transform={`translate(160 66) rotate(${-15 + (data.starSeed % 26)})`}>
        {[
          ...new Set(data.planets.map((p) => Math.floor((p.orbit - 4) / 4))),
        ].map((lane) => (
          <ellipse
            key={lane}
            rx={(5.5 + lane * 4.15) * 9}
            ry={(5.5 + lane * 4.15) * 3.04}
            stroke="#9eb4ea"
            strokeOpacity=".28"
            fill="none"
          />
        ))}
        <circle r="52" fill={`url(#${id})`} />
        {data.planets.map((p, i) => (
          <g
            key={i}
            transform={`translate(${(Math.cos(p.angle) * 9 * p.orbit).toFixed(2)} ${(Math.sin(p.angle) * 3.04 * p.orbit).toFixed(2)})`}
          >
            <circle r={p.radius * 6.5} fill={p.color} />
            <circle r={p.radius * 6.5} fill={`url(#${id}shade)`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
