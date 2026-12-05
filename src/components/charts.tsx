export function HorizontalBars({ label, items }: { label: string; items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  const row = 36;
  const height = Math.max(row, items.length * row);
  if (items.length === 0) {
    return <p className="text-sm text-muted">Nothing to chart yet.</p>;
  }
  return (
    <figure className="text-ink">
      <svg role="img" aria-label={label} viewBox={`0 0 640 ${height}`} className="h-auto w-full">
        {items.map((item, index) => {
          const width = item.value === 0 ? 0 : Math.max(8, (item.value / max) * 340);
          return (
            <g key={item.label} transform={`translate(0 ${index * row})`}>
              <text x="0" y="24" fill="currentColor" fontSize="13">
                {item.label}
              </text>
              <rect x="160" y="8" width={width} height="16" rx="8" fill="var(--pine)" />
              <text x={168 + width} y="21" fill="currentColor" fontSize="13">
                {item.value}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{items.map((item) => `${item.label}: ${item.value}`).join(", ")}</figcaption>
    </figure>
  );
}
