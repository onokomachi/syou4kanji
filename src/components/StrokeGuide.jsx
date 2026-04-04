export default function StrokeGuide({ kanjiData, size = 300 }) {
  if (!kanjiData) return null;

  const scale = size / 100;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute top-0 left-0 pointer-events-none">
      {kanjiData.strokes.map((stroke, idx) => {
        if (stroke.points.length < 2) return null;
        const d = stroke.points.map((p, i) =>
          `${i === 0 ? 'M' : 'L'}${p.x * scale} ${p.y * scale}`
        ).join(' ');
        return (
          <path
            key={idx}
            d={d}
            stroke="rgba(180, 180, 180, 0.4)"
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );
      })}
    </svg>
  );
}
