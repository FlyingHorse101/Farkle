// FARKLE — Calm Table Edition (Language + Mode + Player Count + Names + Adaptive AI)

import React, { useEffect, useMemo, useState, useRef } from "react";

import DiceFace from "./components/DiceFace";

import { rollDie, rollDice } from "./game/dice";
import { calculateScore, chooseScoringDiceIndexes } from "./game/scoring";

import { monteCarloEstimate } from "./ai/aiDecision";

import { theme } from "./theme/theme";

import { TEXTS } from "./i18n/texts";

import SetupScreen from "./components/SetupScreen";

import GameBoard from "./components/GameBoard";

import RulesModal from "./components/RulesModal";

// ============================================================
// Debug / Test Mode
// ============================================================

const DEBUG = false;

// deterministic RNG seed
let DEBUG_SEED = null;
let _seedState = 1;

function setDebugSeed(s) {
  DEBUG_SEED = Number(s);
  _seedState = DEBUG_SEED || 1;
}

function seededRandom() {
  _seedState = (_seedState * 16807) % 2147483647;
  return (_seedState - 1) / 2147483646;
}

// Optional forced dice for deterministic testing
let DEBUG_FORCED_ROLL = null;

function debugLog(...args){
  if(DEBUG) console.log("[FARKLE DEBUG]", ...args);
}

// ============================================================
// Dice utilities
// ============================================================

// (debug utilities defined above)

// ============================================================
// Dice utilities
// ============================================================

// original rollDie replaced
function _rollDie_unused() {
  return rollDie();
}

// ============================================================
// App
// ============================================================

export default function App() {
  // --- Load saved settings from localStorage ---
  const savedSettings = JSON.parse(localStorage.getItem("farkle_settings") || "null");
  const [lang, setLang] = useState(savedSettings?.lang || null);
  const [mode, setMode] = useState(savedSettings?.mode || null);
  const [playerCount, setPlayerCount] = useState(savedSettings?.playerCount || null);
  const [nameInputs, setNameInputs] = useState(savedSettings?.names || []);
  const [targetScore, setTargetScore] = useState(savedSettings?.targetScore || null);
  const [players, setPlayers] = useState([]);
  const [active, setActive] = useState(0);
  const [dice, setDice] = useState([1, 2, 3, 4, 5, 6]);
  const [selected, setSelected] = useState([]);
  const [turnScore, setTurnScore] = useState(0);
  const [turnLog, setTurnLog] = useState([]);
  const [gameLog, setGameLog] = useState([]);
  const [winner, setWinner] = useState(null);
  const [gameState, setGameState] = useState("TURN_START");
  const [winStats, setWinStats] = useState(()=>{
    try {
      return JSON.parse(localStorage.getItem("farkle_win_stats")) || {};
    } catch {
      return {};
    }
  });
  const [finalRound, setFinalRound] = useState(false);
  const [finalStarterIndex, setFinalStarterIndex] = useState(null);
  const [hotMessage, setHotMessage] = useState(false);
  const [turnTransition, setTurnTransition] = useState(false);
  const [gameTransition, setGameTransition] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [autoRoll, setAutoRoll] = useState(false);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [actionLock, setActionLock] = useState(false);
  const passAudioRef = useRef(null);
  const rollStartAudioRef = useRef(null);

  const t = TEXTS[lang] || {};
  const activePlayer = players[active];
  const rollScore = useMemo(() => calculateScore(dice), [dice]);

  // random resting angle for each dice so they don't look perfectly aligned
  const diceAngles = useMemo(() => dice.map(() => (Math.random() * 20 - 10)), [dice]);
  const rollPower = useMemo(() => 0.8 + Math.random()*0.6, [dice]);
  const diceOffsets = useMemo(
    () => dice.map(() => ({
      x: (Math.random() * 8 - 4) * rollPower,
      y: (Math.random() * 6 - 3) * rollPower
    })),
    [dice, rollPower]
  );

  // slightly different roll duration per die for more natural animation
  const rollDurations = useMemo(
    () => dice.map(() => 0.32 + Math.random()*0.25),
    [dice]
  );

  // Soft warning if player selects dice that currently give points
  const warningSelectedScoringDice = selected.some(i => calculateScore([dice[i]]) > 0);

 useEffect(() => {
  if (mode === "HvH" && playerCount && nameInputs.length === 0) {
    setNameInputs(Array.from({ length: playerCount }, () => ""));
  }
}, [playerCount]);

useEffect(() => {
  if (mode === "HvAI" && playerCount !== 2) {
    setPlayerCount(2);
  }
}, [mode, playerCount]);

  function initializePlayers() {
  const actualPlayerCount = mode === "HvAI" ? 2 : playerCount;

  const normalizeName = (value, fallback) => {
    const trimmed = (value || "").trim();
    if (trimmed.length < 1 || trimmed.length > 20) {
      return fallback;
    }
    return trimmed;
  };

  const list = Array.from({ length: actualPlayerCount }, (_, i) => ({
    name:
      mode === "HvAI"
        ? (i === 0
            ? normalizeName(nameInputs[0], lang === "RUS" ? "Игрок" : "Player")
            : "AI")
        : normalizeName(
            nameInputs[i],
            `${lang === "RUS" ? "Игрок" : "Player"} ${i + 1}`
          ),
    total: 0,
    isAI: mode === "HvAI" && i === actualPlayerCount - 1
  }));

  setPlayers(list);

  localStorage.setItem(
    "farkle_settings",
    JSON.stringify({
      lang,
      mode,
      playerCount: actualPlayerCount,
      names: list.map((p) => p.name),
      targetScore
    })
  );
}

  function nextTurn() {
    setGameState("NEXT_PLAYER");
    const shouldAutoRoll = autoRoll && (mode !== "MANUAL");
    if (passAudioRef.current) {
      passAudioRef.current.volume = 0.25;
      passAudioRef.current.currentTime = 0;
      passAudioRef.current.play().catch(()=>{});
    }
    setTurnTransition(true);

    setTimeout(() => {
      setTurnScore(0);
      setSelected([]);
      setTurnLog([]);
      setActive((a) => (a + 1) % players.length);
      setGameState("TURN_START");
      if (shouldAutoRoll) {
        setDice(rollDice(6));
      }
      setTurnTransition(false);
    }, 450);
  }

  function bank() {
    if (gameState !== "DECISION") return;
    setGameState("BANKING");
    if (rolling || actionLock) return;
    setActionLock(true);
    setTimeout(()=>setActionLock(false),350);
    const gain = turnScore + rollScore;

    setGameLog(prev => [...prev, {
      player: activePlayer.name,
      type: "bank",
      value: gain,
      total: players[active].total + gain
    }]);

    const updated = [...players];
    updated[active].total += gain;
    setPlayers(updated);

    if (!finalRound && updated[active].total >= targetScore) {
      setFinalRound(true);
      setFinalStarterIndex(active);
      nextTurn();
      return;
    }

    // End game only after final round completes and turn returns to starter
    if (finalRound && active === finalStarterIndex) {
      const sorted = [...updated].sort((a, b) => b.total - a.total);
      const w = sorted[0];
      setWinner(w);
      setGameState("GAME_END");

      setWinStats(prev => {
        const next = { ...prev, [w.name]: (prev[w.name] || 0) + 1 };
        localStorage.setItem("farkle_win_stats", JSON.stringify(next));
        return next;
      });

      return;
    }

    setTurnLog(prev => [...prev, { type: "bank", value: gain }]);
    nextTurn();
  }

  function reroll(indexes = selected) {
  if (gameState === "ROLLING") return;
  if (rolling || actionLock) return;

  const isFirstRoll = turnLog.length === 0;

  if (!isFirstRoll && (!indexes || indexes.length === 0)) {
    setTurnLog(prev => [...prev, {
      type: "warning",
      value: lang === "RUS"
        ? "Выберите кости для переброса"
        : "Select dice to reroll"
    }]);
    return;
  }

  setGameState("ROLLING");
  setActionLock(true);
  setTimeout(() => setActionLock(false), 350);

  if (rollStartAudioRef.current) {
    rollStartAudioRef.current.volume = 0.2;
    rollStartAudioRef.current.currentTime = 0;
    rollStartAudioRef.current.play().catch(() => {});
  }

  const newDice = [...dice];

  newDice.forEach((_, i) => {
    if (!indexes.includes(i)) {
      newDice[i] = rollDie();
    }
  });

  const newRollScore = calculateScore(newDice);

  if (newRollScore === 0) {
    setGameLog(prev => [...prev, {
      player: activePlayer.name,
      type: "farkle",
      value: 0,
      total: players[active].total
    }]);

    setTurnLog(prev => [...prev, { type: "farkle", value: 0 }]);
    nextTurn();
    return;
  }

  const projectedTotal = turnScore + newRollScore;

  const scoringIndexes = chooseScoringDiceIndexes(newDice);
  const isHotDice = scoringIndexes.length === newDice.length;

  if (isHotDice) {
    setTurnScore(projectedTotal);
    setHotMessage(true);

    setTurnLog(prev => [...prev, {
      type: "info",
      value: "🔥 Hot Dice — roll again"
    }]);

    setTimeout(() => setHotMessage(false), 1800);

    setDice(rollDice(6));
    setSelected([]);
    setGameState("DECISION");
    return;
  }

  setTurnLog(prev => [...prev, {
    type: "roll",
    value: newRollScore,
    total: projectedTotal
  }]);

  setGameLog(prev => [...prev, {
    player: activePlayer.name,
    type: "roll",
    value: newRollScore,
    total: players[active].total + projectedTotal
  }]);

  setRolling(true);

  setTimeout(() => {
    setTurnScore(projectedTotal);
    setDice(newDice);
    setRolling(false);
    setGameState("DECISION");
  }, 320);

  setSelected([]);
}

  function aiMove() {
    const scoreToWin = targetScore - activePlayer.total;

    const opponentBest = Math.max(
      ...players.filter((_, i) => i !== active).map(p => p.total)
    );

    const scoreGap = opponentBest - activePlayer.total;

    const keepIndexes = chooseScoringDiceIndexes(dice);
    setSelected(keepIndexes);

    const remainingDice = Math.max(6 - keepIndexes.length, 1);

    const farkleProbability = {
      6: 0.02,
      5: 0.05,
      4: 0.08,
      3: 0.17,
      2: 0.33,
      1: 0.67
    }[remainingDice] || 0.1;

    let decision;

    // Log AI context for decision analysis
    const aiContext = {
      player: activePlayer.name,
      type: "ai_decision",
      rollScore,
      remainingDice,
      scoreToWin,
      scoreGap,
      farkleProbability
    };

    if (scoreToWin <= 600) {
      decision = rollScore > 150 || farkleProbability > 0.3 ? "bank" : "reroll";
    } else if (finalRound) {
      decision = rollScore > 300 && farkleProbability > 0.2 ? "bank" : "reroll";
    } else if (scoreGap > 800) {
      decision = rollScore > 500 && farkleProbability > 0.4 ? "bank" : "reroll";
    } else if (scoreGap < -500) {
      decision = rollScore > 200 || farkleProbability > 0.25 ? "bank" : "reroll";
    } else {
      decision = rollScore > 400 && farkleProbability > 0.2 ? "bank" : "reroll";
    }

    setTimeout(() => {
      if (decision === "bank") {
        bank();
      } else {
        const rerollIndexes = dice
          .map((_, index) => index)
          .filter(index => !keepIndexes.includes(index));

        setGameLog(prev => [...prev, {
        player: activePlayer.name,
        type: "reroll"
      }]);

        reroll(rerollIndexes.length ? rerollIndexes : [0,1,2,3,4,5]);
      }
    }, 650);
  }

  useEffect(() => {
    if (activePlayer?.isAI && !winner && gameState === "DECISION") {
      const timer = setTimeout(aiMove, 900);
      return () => clearTimeout(timer);
    }
  }, [active, rollScore]);

  // ---------------- SCREENS ----------------

 const setupScreen = (
  <SetupScreen
    lang={lang}
    setLang={setLang}
    mode={mode}
    setMode={setMode}
    playerCount={playerCount}
    setPlayerCount={setPlayerCount}
    players={players}
    nameInputs={nameInputs}
    setNameInputs={setNameInputs}
    initializePlayers={initializePlayers}
    targetScore={targetScore}
    setTargetScore={setTargetScore}
    t={t}
    TEXTS={TEXTS}
  />
);
if (!targetScore || players.length === 0 || !playerCount || !mode || !lang) {
  return setupScreen;
}
  // ---------------- GAME UI ----------------

const game = {
  lang,
  mode,
  autoRoll,
  gameState,
  finalRound,
  t,
  activePlayer,
  players,
  active,
  showDebugPanel,
  showRules,
  turnTransition,
  dice,
  rolling,
  selected,
  diceOffsets,
  diceAngles,
  rollDurations,
  warningSelectedScoringDice,
  turnLog,
  hotMessage,
  turnScore,
  rollScore,
  winner,
  actionLock,
  gameLog,
  targetScore,
  winStats,
  gameTransition
};

const actions = {
  setAutoRoll,
  setShowDebugPanel,
  setShowRules,
  setSelected,
  bank,
  reroll,
  setTurnScore,
  setWinStats,
  setGameLog,
  setTurnLog,
  setWinner,
  setFinalRound,
  setFinalStarterIndex,
  setActive,
  setPlayers,
  setGameTransition,
  setDice
};

const debugProps = {
  DEBUG,
  DEBUG_FORCED_ROLL,
  setDebugSeed
};

  return (
  <>
    <GameBoard
  game={game}
  actions={actions}
  debugProps={debugProps}
/>

    <RulesModal
      showRules={showRules}
      setShowRules={setShowRules}
      lang={lang}
    />
  </>
);
}

// Inject subtle pulse animation
const animationStyles = `
  @keyframes diceRoll {
    0% { transform: rotate(0deg) translateY(0px) scale(1); }
    25% { transform: rotate(90deg) translateY(-8px) scale(0.97); }
    50% { transform: rotate(180deg) translateY(-4px) scale(1.03); }
    75% { transform: rotate(270deg) translateY(-6px) scale(0.99); }
    100% { transform: rotate(360deg) translateY(0px) scale(1); }
  }

  @keyframes finalPulse {
    0% { box-shadow: 0 0 14px rgba(194,164,109,0.35); }
    50% { box-shadow: 0 0 22px rgba(194,164,109,0.55); }
    100% { box-shadow: 0 0 14px rgba(194,164,109,0.35); }
  }
`;

let styleEl = document.getElementById("farkle-animations");
if (!styleEl) {
  styleEl = document.createElement("style");
  styleEl.id = "farkle-animations";
  document.head.appendChild(styleEl);
}

if (!styleEl.innerHTML.includes("diceRoll")) {
  try {
    styleEl.appendChild(document.createTextNode(animationStyles));
  } catch (e) {}
}
