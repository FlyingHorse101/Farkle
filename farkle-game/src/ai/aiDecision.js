import { rollDie } from "../game/dice";
import { calculateScore } from "../game/scoring";

export function monteCarloEstimate(diceCount, simulations = 800) {

  let totalGain = 0;
  let farkles = 0;

  for (let i = 0; i < simulations; i++) {

    const roll = Array.from({ length: diceCount }, () =>
      rollDie()
    );

    const score = calculateScore(roll);

    if (score === 0) farkles++;
    else totalGain += score;

  }

  return {
    expectedGain: totalGain / simulations,
    farkleProbability: farkles / simulations
  };

}