// FARKLE — Calm Table Edition (Language + Mode + Player Count + Names + Adaptive AI)

import React, { useEffect, useMemo, useState, useRef } from "react";

// ============================================================
// Theme
// ============================================================

const theme = {
  woodBase: "#5a4634",
  woodDark: "#3e2f23",
  felt: "#5f6f5e",
  diceBase: "#efe8dc",
  diceEdge: "#d8cfc1",
  pip: "#2b2622",
  accent: "#c2a46d",
  text: "#2f2a26",
  textLight: "#f4f1ea"
};

// ============================================================
// Language Pack
// ============================================================

const TEXTS = {
  ENG: {
    chooseLang: "Choose language",
    chooseMode: "Choose game mode",
    hvh: "Human vs Human",
    hvai: "Human vs AI",
    choosePlayers: "Select number of players",
    enterNames: "Enter player names",
    chooseTarget: "Select target score",
    start: "Start Game",
    turn: "Turn",
    roll: "Roll",
    bank: "Bank",
    reroll: "Reroll",
    winner: "Winner",
    hot: "🔥 Hot Dice — all dice scored",
    finalRound: "FINAL ROUND"
  },
  RUS: {
    chooseLang: "Выберите язык",
    chooseMode: "Выберите режим игры",
    hvh: "Игрок vs Игрок",
    hvai: "Игрок vs ИИ",
    choosePlayers: "Выберите количество игроков",
    enterNames: "Введите имена игроков",
    chooseTarget: "Выберите цель игры",
    start: "Начать игру",
    turn: "Ход",
    roll: "Бросок",
    bank: "Забрать",
    reroll: "Перебросить",
    winner: "Победитель",
    hot: "🔥 Горячие кости — все кости сыграли",
    finalRound: "ПОСЛЕДНИЙ РАУНД"
  }
};

// ============================================================
// Dice SVG
// ============================================================

function DiceFace({ value }) {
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
        <circle key={i} cx={p[0]} cy={p[1]} r="7" fill={theme.pip} />
      ))}
    </svg>
  );
}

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

function rollDie() {
  if (DEBUG && DEBUG_FORCED_ROLL && DEBUG_FORCED_ROLL.length) {
    return DEBUG_FORCED_ROLL.shift();
  }

  const r = DEBUG && DEBUG_SEED !== null
    ? seededRandom()
    : Math.random();

  return 1 + Math.floor(r * 6);
}

// original rollDie replaced
function _rollDie_unused() {
  return rollDie();
}

function rollDice(count) {
  return Array.from({ length: count }, rollDie);
}

// ============================================================
// Scoring
// ============================================================

function calculateScore(dice) {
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

// ============================================================
// Monte Carlo AI
// ============================================================

function monteCarloEstimate(diceCount, simulations = 800) {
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

function chooseScoringDiceIndexes(dice) {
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
    if (playerCount && nameInputs.length === 0) {
      setNameInputs(Array.from({ length: playerCount }, (_, i) => `Player ${i+1}`));
    }
  }, [playerCount]);

  function initializePlayers() {
    // Save settings to localStorage
    localStorage.setItem("farkle_settings", JSON.stringify({
      lang,
      mode,
      playerCount,
      names: nameInputs,
      targetScore
    }));
    const list = nameInputs.map((name, i) => ({
      name: name || `Player ${i+1}`,
      total: 0,
      isAI: mode === "HvAI" && i === playerCount - 1
    }));
    setPlayers(list);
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
    if(gameState === "ROLLING") return;
    setGameState("ROLLING");
    if (rolling || actionLock) return;

    // Prevent empty reroll (no dice selected)
    if (!indexes || indexes.length === 0) {
      setTurnLog(prev => [...prev, { type: "warning", value: lang === "RUS" ? "Выберите кости для переброса" : "Select dice to reroll" }]);
      return;
    }
    setActionLock(true);
    setTimeout(()=>setActionLock(false),350);
    if (rollStartAudioRef.current) {
      rollStartAudioRef.current.volume = 0.2;
      rollStartAudioRef.current.currentTime = 0;
      rollStartAudioRef.current.play().catch(() => {});
    }

    if (rollScore === 0) {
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

    const projectedTotal = turnScore + rollScore;

    setTurnLog(prev => [...prev, { type: "roll", value: rollScore, total: projectedTotal }]);

    setGameLog(prev => [...prev, {
      player: activePlayer.name,
      type: "roll",
      value: rollScore,
      total: players[active].total + projectedTotal
    }]);

    // Hot Dice occurs only when ALL dice participate in scoring
    const scoringIndexes = chooseScoringDiceIndexes(dice);
    const isHotDice = rollScore > 0 && scoringIndexes.length === dice.length;

    if (isHotDice) {
      setTurnScore(projectedTotal);
      setHotMessage(true);
      setTurnLog(prev => [...prev, { type: "info", value: "🔥 Hot Dice — roll again" }]);
      setTimeout(() => setHotMessage(false), 1800);

      debugLog("Rolling dice");
      setDice(rollDice(6));
      setSelected([]);
      return;
    }

    const newDice = [...dice];

    indexes.forEach(i => {
      newDice[i] = rollDie();
    });

    setRolling(true);
    debugLog("STATE → ROLLING");
    setTimeout(()=>{
      setTurnScore(projectedTotal);
      setDice(newDice);
      setRolling(false);
      setGameState("DECISION");
      debugLog("STATE → DECISION");
    },320);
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

  if (!lang) {
    return (
      <Centered>
        <div>{TEXTS.ENG.chooseLang}</div>
        <button onClick={() => setLang("ENG")}>English</button>
        <button onClick={() => setLang("RUS")}>Русский</button>
      </Centered>
    );
  }

  if (!mode) {
    return (
      <Centered>
        <div>{t.chooseMode}</div>
        <button onClick={() => setMode("HvH")}>{t.hvh}</button>
        <button onClick={() => setMode("HvAI")}>{t.hvai}</button>
      </Centered>
    );
  }

  if (!playerCount) {
    return (
      <Centered>
        <div>{t.choosePlayers}</div>
        {[2, 3, 4, 5, 6].map((n) => (
          <button key={n} onClick={() => setPlayerCount(n)}>{n}</button>
        ))}
      </Centered>
    );
  }

  if (players.length === 0) {
    return (
      <Centered>
        <div style={{
          background: "#f4efe6",
          padding: "40px 50px",
          borderRadius: "18px 22px 20px 16px",
          boxShadow: "0 15px 40px rgba(0,0,0,0.35), inset 0 0 30px rgba(0,0,0,0.06)",
          backgroundImage: `
            repeating-linear-gradient(
              0deg,
              rgba(0,0,0,0.015),
              rgba(0,0,0,0.015) 1px,
              transparent 1px,
              transparent 6px
            ),
            repeating-linear-gradient(
              90deg,
              rgba(0,0,0,0.01),
              rgba(0,0,0,0.01) 1px,
              transparent 1px,
              transparent 8px
            )`,
          backgroundBlendMode: "multiply",
          backgroundPosition: "0px 0px, 1px 2px",
          color: theme.text,
          minWidth: 320,
          position: "relative"
        }}>

          <div style={{
            fontFamily: "'Brush Script MT', cursive",
            fontSize: 26,
            marginBottom: 20,
            textAlign: "center",
            color: theme.text
          }}>
            {t.enterNames}
          </div>

          {nameInputs.map((name, i) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <input
                value={name}
                onChange={(e) => {
                  const updated = [...nameInputs];
                  updated[i] = e.target.value;
                  setNameInputs(updated);
                }}
                style={{
                  width: "100%",
                  padding: "8px 4px 6px 4px",
                  border: "none",
                  borderBottom: "1px solid #cfc6b8",
                  background: "transparent",
                  fontSize: 14,
                  outline: "none"
                }}
              />
              <div
                style={{
                  height: 1,
                  background: "rgba(0,0,0,0.05)",
                  marginTop: 2
                }}
              />
            </div>
          ))}

          <button
            onClick={initializePlayers}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: 18,
              border: "none",
              background: theme.accent,
              cursor: "pointer",
              fontSize: 14,
              marginTop: 6
            }}
          >
            {t.start}
          </button>
        </div>
      </Centered>
    );
  }

  if (!targetScore) {
    return (
      <Centered>
        <div>{t.chooseTarget}</div>
        {[3000,6000,10000].map(score => (
          <button key={score} onClick={()=>setTargetScore(score)}>
            {score}
          </button>
        ))}
      </Centered>
    );
  }

  // ---------------- GAME UI ----------------

  return (
    <div style={{
      minHeight: "100vh",
      background: `radial-gradient(circle at center, rgba(255,255,255,0.06), rgba(0,0,0,0.45)),
      repeating-linear-gradient(90deg,
        ${theme.woodBase},
        ${theme.woodBase} 40px,
        ${theme.woodDark} 40px,
        ${theme.woodDark} 80px
      )`,
      padding: 40,
      color: theme.textLight
    }}>

      <audio ref={passAudioRef} src="/dice-pass-soft.mp3" preload="auto" />
      <audio ref={rollStartAudioRef} src="/dice-roll-start-soft.mp3" preload="auto" />

      <h1 style={{ textAlign: "center" }}>FARKLE</h1>

      {/* Auto roll toggle */}
      <div style={{textAlign:"center",marginTop:8,marginBottom:6,fontSize:13}}>
        <label style={{cursor:"pointer"}}>
          <input
            type="checkbox"
            checked={autoRoll}
            onChange={(e)=>setAutoRoll(e.target.checked)}
            style={{marginRight:6}}
          />
          {lang === "RUS" ? "Авто бросок костей" : "Auto roll dice"}
        </label>
      </div>

      {DEBUG && (
        <div style={{textAlign:"center",marginTop:6,fontSize:11,opacity:0.7}}>
          DEBUG STATE: {gameState}
        </div>
      )}

      {DEBUG && (
        <div style={{textAlign:"center", marginTop:10}}>
          <button
            onClick={()=>setShowDebugPanel(v=>!v)}
            style={{
              fontSize:11,
              padding:"4px 10px",
              borderRadius:10,
              border:"1px solid rgba(255,255,255,0.25)",
              background:"rgba(0,0,0,0.35)",
              color:theme.textLight,
              cursor:"pointer"
            }}
          >
            Debug Panel
          </button>
        </div>
      )}

      <div style={{textAlign:"center",marginTop:6}}>
        <button
          onClick={()=>setShowRules(true)}
          style={{
            fontSize:12,
            padding:"4px 10px",
            borderRadius:12,
            border:"1px solid rgba(255,255,255,0.25)",
            background:"rgba(0,0,0,0.25)",
            color:theme.textLight,
            cursor:"pointer"
          }}
        >
          {lang === "RUS" ? "Правила" : "Rules"}
        </button>
      </div>

      <div style={{
        textAlign: "center",
        marginTop: 10,
        marginBottom: 20,
        fontSize: 18,
        fontWeight: 500,
        color: theme.accent,
        opacity: 0.9,
        transition: "opacity 0.3s ease"
      }}>
        {finalRound && (
          <div style={{
            fontSize: 14,
            marginBottom: 6,
            color: theme.accent,
            letterSpacing: 1,
            opacity: 0.85
          }}>
            FINAL ROUND
          </div>
        )}
        {t.turn}: {activePlayer?.name}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {players.map((p, i) => (
          <div
            key={i}
            style={{
              padding: "6px 10px",
              borderRadius: 12,
              background: i === active
                ? finalRound
                  ? "rgba(194,164,109,0.35)"
                  : "rgba(194,164,109,0.25)"
                : "rgba(0,0,0,0.15)",
              border: i === active
                ? `1px solid ${theme.accent}`
                : "1px solid rgba(255,255,255,0.08)",
              opacity: i === active ? 1 : 0.6,
              filter: i === active ? "none" : "grayscale(0.2)",
              transition: "all 0.3s ease",
              fontSize: i === active ? 18 : 14,
              fontWeight: i === active ? 500 : 400,
              boxShadow: i === active
                ? finalRound
                  ? `0 0 18px rgba(194,164,109,0.45)`
                  : `0 0 12px rgba(194,164,109,0.25)`
                : "none",
              animation: i === active && finalRound
                ? "finalPulse 2.2s ease-in-out infinite"
                : "none"
            }}
          >
            {p.name}: {p.total}
          </div>
        ))}
      </div>

      {DEBUG && showDebugPanel && (
        <div style={{
          margin:"20px auto",
          padding:14,
          borderRadius:14,
          background:"rgba(0,0,0,0.25)",
          maxWidth:520,
          textAlign:"center",
          fontSize:12
        }}>
          <div style={{marginBottom:8,opacity:0.8}}>Debug Dice</div>
          <div style={{marginTop:8}}>
            <input
              placeholder="Seed"
              onChange={(e)=>setDebugSeed(e.target.value)}
              style={{
                width:80,
                marginRight:6,
                padding:"3px 6px",
                borderRadius:8,
                border:"1px solid rgba(255,255,255,0.25)",
                background:"rgba(0,0,0,0.35)",
                color:"white",
                fontSize:11
              }}
            />
            <button
              onClick={()=>{
                DEBUG_FORCED_ROLL=[1,1,1,5,5,5];
              }}
              style={{
                padding:"3px 6px",
                borderRadius:8,
                border:"1px solid rgba(255,255,255,0.2)",
                background:"rgba(255,255,255,0.08)",
                color:"white",
                fontSize:11
              }}
            >
              Force Hot Dice
            </button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6,justifyContent:"center"}}>
            {[
              {label:"Farkle", dice:[2,3,4,6,2,3]},
              {label:"Triple 1", dice:[1,1,1,2,3,4]},
              {label:"3 Pairs", dice:[2,2,3,3,4,4]},
              {label:"Straight", dice:[1,2,3,4,5,6]},
              {label:"Hot Dice", dice:[1,1,1,5,5,5]},
              {label:"Six Kind", dice:[6,6,6,6,6,6]}
            ].map((c,i)=>(
              <button
                key={i}
                onClick={()=>setDice([...c.dice])}
                style={{
                  padding:"4px 8px",
                  borderRadius:10,
                  border:"1px solid rgba(255,255,255,0.2)",
                  background:"rgba(255,255,255,0.08)",
                  color:theme.textLight,
                  cursor:"pointer"
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode hint */}
      <div style={{textAlign:"center",marginTop:10,marginBottom:6,fontSize:13,opacity:0.8}}>
        {mode === "MANUAL" && (lang === "RUS" ? "Режим ручных костей — введите значения" : "Manual Dice Mode — enter dice values")}
        {(mode === "VIRTUAL_HVH" || mode === "VIRTUAL_AI" || mode === "HvH" || mode === "HvAI") &&
          (lang === "RUS" ? "Нажмите кости чтобы перебросить" : "Click dice to reroll")}
      </div>

      <div
        style={{
          background: `linear-gradient(${theme.felt}, ${theme.felt}), repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 2px, rgba(0,0,0,0.02) 2px, rgba(0,0,0,0.02) 4px)`,
          padding: 30,
          borderRadius: 20,
          margin: "30px 0",
          display: "flex",
          justifyContent: "center",
          gap: 18,
          perspective: "900px",
          transformStyle: "preserve-3d",
          transform: turnTransition
            ? "translateX(40px) scale(0.96) rotate(1deg)"
            : "translateX(0px) scale(1) rotate(0deg)",
          transition: "transform 0.45s ease"
        }}
      >
        {dice.map((d, i) => (
          <div
            key={i}
            onClick={() => {
              if (rolling) return;
              setSelected(prev => prev.includes(i)
              ? prev.filter(x => x !== i)
              : [...prev, i])}
            style={{
              width: 80,
              height: 80,
              borderRadius: 18,
              background: `linear-gradient(145deg, ${theme.diceBase}, ${theme.diceEdge})`,
              boxShadow: rolling
                ? `inset -5px -7px 12px rgba(0,0,0,0.14), inset 5px 5px 10px rgba(255,255,255,0.28), 0 8px 16px rgba(0,0,0,0.30)`
                : `inset -4px -6px 10px rgba(0,0,0,0.12), inset 4px 4px 8px rgba(255,255,255,0.25), 0 4px 8px rgba(0,0,0,0.25)`,

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transform: rolling
                ? `translate(${diceOffsets[i].x}px, ${diceOffsets[i].y}px) rotate(${diceAngles[i]}deg)`
                : `${selected.includes(i) ? "translateY(-6px)" : "translateY(0px)"} rotate(${diceAngles[i]}deg)`,
              animation: rolling ? `diceRoll ${rollDurations[i]}s ease` : "none",
              animationDelay: rolling ? `${i * 0.05}s` : "0s"
            }}>
            <DiceFace value={d} />
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center" }}>
        <div style={{
          marginBottom: 12,
          fontSize: 13,
          opacity: 0.85,
          maxHeight: 120,
          overflowY: "auto",
          paddingRight: 6,
          scrollbarWidth: "thin"
        }}>
          {turnLog.map((entry, idx) => (
            <div key={idx}>
              {entry.type === "roll" && `+${entry.value} (total: ${entry.total})`}
              {entry.type === "farkle" && `Farkle — no points`}
              {entry.type === "warning" && `⚠ ${entry.value}`}
              {entry.type === "bank" && `Banked: ${entry.value}`}
              {entry.type === "info" && entry.value}
            </div>
          ))}
        </div>
        {hotMessage && <div style={{ color: theme.accent }}>{t.hot}</div>}
        {warningSelectedScoringDice && (
          <div style={{
            marginTop:6,
            fontSize:12,
            opacity:0.75,
            color:theme.accent
          }}>
            {lang === "RUS" ? "Эти кости сейчас дают очки" : "These dice currently give points"}
          </div>
        )}
        <div>{t.turn}: {turnScore}</div>
        <div>{t.roll}: {rollScore}</div>
      </div>

      {!winner && !activePlayer?.isAI && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button disabled={rolling || actionLock} onClick={bank}>{t.bank}</button>
          <button disabled={rolling || actionLock || selected.length===0} onClick={() => reroll()} style={{cursor:(rolling||actionLock||selected.length===0)?"not-allowed":"pointer"}}>{t.reroll}</button>
        </div>
      )}

      {/* Global Game Log */}
      <div style={{
        marginTop:40,
        padding:20,
        borderRadius:16,
        background:"rgba(0,0,0,0.15)",
        maxHeight:180,
        overflowY:"auto",
      }}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <div style={{opacity:0.85}}>Game Log</div>
          <button
            onClick={()=>{
              const data = {
                players: players.map(p=>p.name),
                targetScore,
                log: gameLog
              };
              const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "farkle_game_log.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{
              fontSize:11,
              padding:"4px 8px",
              borderRadius:10,
              border:"1px solid rgba(255,255,255,0.2)",
              background:"rgba(255,255,255,0.08)",
              cursor:"pointer"
            }}
          >
            Download
          </button>
        </div>
        {gameLog.map((entry, idx)=> {
          let text = "";
          let icon = "";

          if (entry.type === "roll") {
            icon = "🎲";
            text = `${entry.player} rolled +${entry.value}`;
          }

          if (entry.type === "reroll") {
            icon = "↻";
            text = `${entry.player} rerolled`;
          }

          if (entry.type === "bank") {
            icon = "💰";
            text = `${entry.player} banked ${entry.value} (total ${entry.total})`;
          }

          if (entry.type === "ai_decision") {
            icon = "🤖";
            text = `${entry.player} AI: ${entry.decision} (risk ${(entry.farkleProbability*100).toFixed(0)}%)`;
          }

          if (entry.type === "farkle") {
            icon = "💀";
            text = `${entry.player} Farkle`;
          }

          return (
            <div
              key={idx}
              style={{
                display:"flex",
                alignItems:"center",
                gap:8,
                padding:"4px 6px",
                borderRadius:8,
                background:"rgba(255,255,255,0.04)",
                marginBottom:4
              }}
            >
              <span style={{opacity:0.8}}>{icon}</span>
              <span>{text}</span>
            </div>
          );
        })}
      </div>

      {/* Win statistics */}
      <div style={{
        marginTop:20,
        padding:16,
        borderRadius:14,
        background:"rgba(0,0,0,0.12)",
        fontSize:13
      }}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6,opacity:0.85}}>
          <div>Wins</div>
          <button
            onClick={()=>{
              localStorage.removeItem("farkle_win_stats");
              setWinStats({});
            }}
            style={{
              fontSize:11,
              padding:"4px 8px",
              borderRadius:10,
              border:"1px solid rgba(255,255,255,0.2)",
              background:"rgba(255,255,255,0.08)",
              cursor:"pointer"
            }}
          >
            Reset
          </button>
        </div>

        {Object.entries(winStats)
          .sort((a,b)=>b[1]-a[1])
          .map(([name,count])=> (
            <div key={name}>{name}: {count}</div>
          ))}
      </div>

      {winner && (
        <div style={{ textAlign: "center", marginTop: 30 }}>
          <div style={{ fontSize: 22, marginBottom: 16 }}>
            {t.winner}: {winner.name}
          </div>

          <button
            onClick={() => {
              setGameTransition(true);
              setTimeout(()=>{
                setTurnScore(0);
                setTurnLog([]);
                setGameLog([]);
                setWinner(null);
                setFinalRound(false);
                setFinalStarterIndex(null);
                setActive(0);
                setPlayers(prev => prev.map(p => ({ ...p, total: 0 })));
                setGameTransition(false);
              },400);
            }}
            style={{
              padding: "10px 18px",
              borderRadius: 20,
              background: theme.accent,
              border: "none",
              cursor: "pointer",
              marginRight: 12
            }}
          >
            New Game
          </button>

          <button
            onClick={() => {
              setGameTransition(true);
              setTimeout(()=>{
                setTurnScore(0);
                setTurnLog([]);
                setGameLog([]);
                setWinner(null);
                setFinalRound(false);
                setFinalStarterIndex(null);
                setActive(0);
                setGameTransition(false);
              },400);
            }}
            style={{
              padding: "10px 18px",
              borderRadius: 20,
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              cursor: "pointer"
            }}
          >
            Rematch
          </button>
        </div>
      )}

      {turnTransition && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: theme.textLight,
            fontSize: 20,
            letterSpacing: 1
          }}
        >
          <div style={{fontSize:14,opacity:0.8,marginBottom:8}}>{t.passDice || "Pass the dice"}</div>
          <div>{t.turn}: {players[(active + 1) % players.length]?.name}</div>
        </div>
      )}

    {showRules && (
        <div
          style={{
            position:"fixed",
            inset:0,
            background:"rgba(0,0,0,0.55)",
            backdropFilter:"blur(3px)",
            display:"flex",
            alignItems:"center",
            justifyContent:"center",
            padding:20,
            zIndex:10
          }}
        >
          <div
            style={{
              maxWidth:520,
              background:"#f4efe6",
              color:theme.text,
              padding:"28px 32px",
              borderRadius:18,
              lineHeight:1.5,
              boxShadow:"0 20px 50px rgba(0,0,0,0.4)"
            }}
          >
            <div style={{fontSize:22,marginBottom:12,textAlign:"center"}}>
              {lang === "RUS" ? "Правила Farkle" : "Farkle Rules"}
            </div>

            {lang === "RUS" ? (
              <div style={{fontSize:14}}>
                Бросьте 6 костей. За комбинации начисляются очки.
                <br/><br/>
                • 1 = 100 очков
                <br/>
                • 5 = 50 очков
                <br/>
                • Три одинаковых: 1=1000, 2=200, 3=300, 4=400, 5=500, 6=600
                <br/>
                • 4 одинаковых = очки тройки ×2
                <br/>
                • 5 одинаковых = ×4
                <br/>
                • 6 одинаковых = ×8
                <br/>
                • Стрит 1‑6 = 1500
                <br/>
                • Стрит 1‑5 или 2‑6 = 1000
                <br/>
                • 3 пары = 1500
                <br/>
                • 2 трипла = 2500
                <br/><br/>
                После каждого броска можно забрать очки или перебросить
                оставшиеся кости. Если очков нет — Farkle, ход сгорает.
                <br/><br/>
                Игра продолжается пока кто‑то не достигнет цели.
              </div>
            ) : (
              <div style={{fontSize:14}}>
                Roll six dice. Scoring combinations give points.
                <br/><br/>
                • 1 = 100 points
                <br/>
                • 5 = 50 points
                <br/>
                • Three of a kind: 1=1000, 2=200, 3=300, 4=400, 5=500, 6=600
                <br/>
                • Four of a kind = triple ×2
                <br/>
                • Five of a kind = ×4
                <br/>
                • Six of a kind = ×8
                <br/>
                • Straight 1‑6 = 1500
                <br/>
                • Straight 1‑5 or 2‑6 = 1000
                <br/>
                • Three pairs = 1500
                <br/>
                • Two triples = 2500
                <br/><br/>
                After each roll you may bank the points or reroll the
                remaining dice. If no scoring dice appear — Farkle and
                the turn ends with zero.
              </div>
            )}

            <div style={{textAlign:"center",marginTop:18}}>
              <button
                onClick={()=>setShowRules(false)}
                style={{
                  padding:"8px 16px",
                  borderRadius:14,
                  border:"none",
                  background:theme.accent,
                  cursor:"pointer"
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

    {/* subtle film grain overlay */}
      <div
        style={{
          position:"fixed",
          inset:0,
          pointerEvents:"none",
          opacity:0.06,
          backgroundImage:`repeating-linear-gradient(0deg, rgba(255,255,255,0.02) 0px, rgba(0,0,0,0.02) 2px, transparent 2px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.02) 0px, rgba(255,255,255,0.02) 2px, transparent 2px, transparent 4px)`,
          mixBlendMode:"overlay"
        }}
      />

    {gameTransition && (
        <div
          style={{
            position:"fixed",
            inset:0,
            background:"rgba(0,0,0,0.45)",
            backdropFilter:"blur(2px)",
            transition:"opacity 0.4s ease"
          }}
        />
      )}

    </div>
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

function Centered({ children }) {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      gap: 16,
      background: `linear-gradient(${theme.woodBase}, ${theme.woodDark})`,
      color: theme.textLight
    }}>
      {children}
    </div>
  );
}
