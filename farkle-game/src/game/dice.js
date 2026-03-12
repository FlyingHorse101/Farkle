export function rollDie() {
  return 1 + Math.floor(Math.random() * 6);
}

export function rollDice(count) {
  return Array.from({ length: count }, rollDie);
}