export function calculateScore(dice) {
  const counts = new Map();
  dice.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1));
  const values = [...dice].sort((a, b) => a - b);
  const set = new Set(dice);

  const triples = [...counts.values()].filter((c) => c === 3).length;
  const pairs = [...counts.values()].filter((c) => c === 2).length;

  if (triples === 2) return 2500;
  if (pairs === 3) return 1500;
  if (values.length === 6 && values.every((v, i) => v === i + 1)) return 1500;
  if ([1, 2, 3, 4, 5].every((x) => set.has(x))) return 1000;
  if ([2, 3, 4, 5, 6].every((x) => set.has(x))) return 1000;

  let score = 0;
  for (const [num, count] of counts.entries()) {
    if (count >= 3) {
      const base = num === 1 ? 1000 : num * 100;
      score += base * 2 ** (count - 3);
    } else {
      if (num === 1) score += count * 100;
      if (num === 5) score += count * 50;
    }
  }

  return score;
}

export function chooseScoringDiceIndexes(dice) {

  const counts = new Map();
  dice.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1));

  const values = [...dice].sort((a, b) => a - b);
  const set = new Set(dice);

  if (values.length === 6 && values.every((v, i) => v === i + 1)) {
    return [0, 1, 2, 3, 4, 5];
  }

  if ([1, 2, 3, 4, 5].every((x) => set.has(x))) {
    return dice
      .map((value, index) => ({ value, index }))
      .filter((d) => d.value >= 1 && d.value <= 5)
      .map((d) => d.index)
      .slice(0, 5);
  }

  if ([2, 3, 4, 5, 6].every((x) => set.has(x))) {
    return dice
      .map((value, index) => ({ value, index }))
      .filter((d) => d.value >= 2 && d.value <= 6)
      .map((d) => d.index)
      .slice(0, 5);
  }

  const pairCounts = [...counts.values()].filter((c) => c === 2).length;

  if (pairCounts === 3) {
    return [0, 1, 2, 3, 4, 5];
  }

  const tripleCounts = [...counts.values()].filter((c) => c === 3).length;

  if (tripleCounts === 2) {
    return [0, 1, 2, 3, 4, 5];
  }

  const keep = [];

  dice.forEach((value, index) => {
    const count = counts.get(value);
    if (count >= 3) keep.push(index);
  });

  dice.forEach((value, index) => {
    if (!keep.includes(index) && (value === 1 || value === 5)) {
      keep.push(index);
    }
  });

  return keep;
}