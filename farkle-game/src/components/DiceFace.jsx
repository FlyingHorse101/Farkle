export default function DiceFace({ value }) {
  const positions = {
    1: [[50, 50]],
    2: [[25, 25], [75, 75]],
    3: [[25, 25], [50, 50], [75, 75]],
    4: [[25, 25], [75, 25], [25, 75], [75, 75]],
    5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
    6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]]
  };

  return (
    <svg viewBox="0 0 100 100" width="70" height="70">
      {positions[value].map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="7" fill="#2b2622" />
      ))}
    </svg>
  );
}