import DiceFace from "./DiceFace";
import { theme } from "../theme/theme";

export default function GameBoard({ game, actions, debugProps }) {
      const {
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
  } = game;
    const {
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
  } = actions;
    const { DEBUG, DEBUG_FORCED_ROLL, setDebugSeed } = debugProps;
    const isFirstRoll = turnLog.length === 0;
    const canReroll = isFirstRoll || selected.length > 0;
  
  return (
    <div
      style={{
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
      }}
    >
      <h1 style={{ textAlign: "center" }}>FARKLE</h1>

      <div style={{ textAlign: "center", marginTop: 8, marginBottom: 6, fontSize: 13 }}>
        <label style={{ cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={autoRoll}
            onChange={(e) => setAutoRoll(e.target.checked)}
            style={{ marginRight: 6 }}
          />
          {lang === "RUS" ? "Авто бросок костей" : "Auto roll dice"}
        </label>
      </div>

      <div style={{ textAlign: "center", marginTop: 6 }}>
        <button
          onClick={() => setShowRules(true)}
          style={{
            fontSize: 12,
            padding: "4px 10px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.25)",
            background: "rgba(0,0,0,0.25)",
            color: theme.textLight,
            cursor: "pointer"
          }}
        >
          {lang === "RUS" ? "Правила" : "Rules"}
        </button>
      </div>

      <div
        style={{
          textAlign: "center",
          marginTop: 10,
          marginBottom: 20,
          fontSize: 18,
          fontWeight: 500,
          color: theme.accent,
          opacity: 0.9,
          transition: "opacity 0.3s ease"
        }}
      >
        {finalRound && (
          <div
            style={{
              fontSize: 14,
              marginBottom: 6,
              color: theme.accent,
              letterSpacing: 1,
              opacity: 0.85
            }}
          >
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
              background:
                i === active
                  ? finalRound
                    ? "rgba(194,164,109,0.35)"
                    : "rgba(194,164,109,0.25)"
                  : "rgba(0,0,0,0.15)",
              border:
                i === active
                  ? `1px solid ${theme.accent}`
                  : "1px solid rgba(255,255,255,0.08)",
              opacity: i === active ? 1 : 0.6,
              filter: i === active ? "none" : "grayscale(0.2)",
              transition: "all 0.3s ease",
              fontSize: i === active ? 18 : 14,
              fontWeight: i === active ? 500 : 400
            }}
          >
            {p.name}: {p.total}
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 10, marginBottom: 6, fontSize: 13, opacity: 0.8 }}>
        {mode === "MANUAL" &&
          (lang === "RUS" ? "Режим ручных костей — введите значения" : "Manual Dice Mode — enter dice values")}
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
              setSelected((prev) =>
                prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
              );
            }}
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
            }}
          >
            <DiceFace value={d} />
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center" }}>
        <div
          style={{
            marginBottom: 12,
            fontSize: 13,
            opacity: 0.85,
            maxHeight: 120,
            overflowY: "auto",
            paddingRight: 6,
            scrollbarWidth: "thin"
          }}
        >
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
          <div
            style={{
              marginTop: 6,
              fontSize: 12,
              opacity: 0.75,
              color: theme.accent
            }}
          >
            {lang === "RUS" ? "Эти кости сейчас дают очки" : "These dice currently give points"}
          </div>
        )}

        <div>{t.turn}: {turnScore}</div>
        <div>{t.roll}: {rollScore}</div>
      </div>

      {!winner && !activePlayer?.isAI && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button disabled={rolling || actionLock} onClick={bank}>
            {t.bank}
          </button>
          <button
            disabled={rolling || actionLock || !canReroll}
            onClick={() => reroll()}
            style={{
             cursor: rolling || actionLock || !canReroll ? "not-allowed" : "pointer"
            }}
          >
            {t.reroll}
          </button>
        </div>
      )}
              {/* Global Game Log */}
      <div
        style={{
          marginTop: 40,
          padding: 20,
          borderRadius: 16,
          background: "rgba(0,0,0,0.15)",
          maxHeight: 180,
          overflowY: "auto"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ opacity: 0.85 }}>Game Log</div>
          <button
            onClick={() => {
              const data = {
                players: players.map((p) => p.name),
                targetScore,
                log: gameLog
              };
              const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: "application/json"
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "farkle_game_log.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{
              fontSize: 11,
              padding: "4px 8px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.08)",
              cursor: "pointer"
            }}
          >
            Download
          </button>
        </div>

        {gameLog.map((entry, idx) => {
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
            text = `${entry.player} AI: ${entry.decision} (risk ${(entry.farkleProbability * 100).toFixed(0)}%)`;
          }

          if (entry.type === "farkle") {
            icon = "💀";
            text = `${entry.player} Farkle`;
          }

          return (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "4px 6px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.04)",
                marginBottom: 4
              }}
            >
              <span style={{ opacity: 0.8 }}>{icon}</span>
              <span>{text}</span>
            </div>
          );
        })}
      </div>
            {/* Win statistics */}
      <div
        style={{
          marginTop: 20,
          padding: 16,
          borderRadius: 14,
          background: "rgba(0,0,0,0.12)",
          fontSize: 13
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 6,
            opacity: 0.85
          }}
        >
          <div>Wins</div>
          <button
            onClick={() => {
              localStorage.removeItem("farkle_win_stats");
              setWinStats({});
            }}
            style={{
              fontSize: 11,
              padding: "4px 8px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.08)",
              cursor: "pointer"
            }}
          >
            Reset
          </button>
        </div>

        {Object.entries(winStats)
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => (
            <div key={name}>
              {name}: {count}
            </div>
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
              setTimeout(() => {
                setTurnScore(0);
                setTurnLog([]);
                setGameLog([]);
                setWinner(null);
                setFinalRound(false);
                setFinalStarterIndex(null);
                setActive(0);
                setPlayers((prev) => prev.map((p) => ({ ...p, total: 0 })));
                setGameTransition(false);
              }, 400);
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
              setTimeout(() => {
                setTurnScore(0);
                setTurnLog([]);
                setGameLog([]);
                setWinner(null);
                setFinalRound(false);
                setFinalStarterIndex(null);
                setActive(0);
                setGameTransition(false);
              }, 400);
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
    </div>
  );
}