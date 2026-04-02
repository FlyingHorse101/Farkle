import { theme } from "../theme/theme";

function Centered({ children }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16,
        background: `linear-gradient(${theme.woodBase}, ${theme.woodDark})`,
        color: theme.textLight
      }}
    >
      {children}
    </div>
  );
}

export default function SetupScreen({
  lang,
  setLang,
  mode,
  setMode,
  playerCount,
  setPlayerCount,
  players,
  nameInputs,
  setNameInputs,
  initializePlayers,
  targetScore,
  setTargetScore,
  t,
  TEXTS
}) {
  const sanitizeName = (value) => value.slice(0, 20);

  const isValidName = (value) => {
    const trimmed = (value || "").trim();
    return trimmed.length >= 1 && trimmed.length <= 20;
  };

  const areAllNamesValid =
  mode === "HvAI"
    ? isValidName(nameInputs[0])
    : playerCount &&
      nameInputs.length === playerCount &&
      nameInputs.every(isValidName);

  // LANGUAGE
  if (!lang) {
    return (
      <Centered>
        <div>{TEXTS.ENG.chooseLang}</div>
        <button onClick={() => setLang("ENG")}>English</button>
        <button onClick={() => setLang("RUS")}>Русский</button>
      </Centered>
    );
  }

  // MODE
  if (!mode) {
    return (
      <Centered>
        <div>{t.chooseMode}</div>

        <button onClick={() => setMode("HvH")}>
          {t.hvh}
        </button>

        <button
          onClick={() => {
            setMode("HvAI");
            setPlayerCount(2);
            setNameInputs(["", "AI"]);
          }}
        >
          {t.hvai}
        </button>
      </Centered>
    );
  }

  // PLAYER COUNT (ONLY HvH)
  if (!playerCount && mode === "HvH") {
    return (
      <Centered>
        <div>{t.choosePlayers}</div>
        {[2, 3, 4, 5, 6].map((n) => (
          <button key={n} onClick={() => setPlayerCount(n)}>
            {n}
          </button>
        ))}
      </Centered>
    );
  }

  // NAME INPUT
  if (players.length === 0) {
    return (
      <Centered>
        <div
          style={{
            background: "#f4efe6",
            padding: "40px 50px",
            borderRadius: "18px 22px 20px 16px",
            boxShadow:
              "0 15px 40px rgba(0,0,0,0.35), inset 0 0 30px rgba(0,0,0,0.06)",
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
          }}
        >
          <div
            style={{
              fontFamily: "'Brush Script MT', cursive",
              fontSize: 26,
              marginBottom: 20,
              textAlign: "center",
              color: theme.text
            }}
          >
            {mode === "HvAI" ? t.enterSingleName : t.enterNames}
          </div>

          {mode === "HvAI" ? (
            <div style={{ marginBottom: 16 }}>
              <input
                autoFocus
                className="farkle-name-input"
                placeholder={t.namePlaceholder}
                value={nameInputs[0] || ""}
                onChange={(e) => {
                  const value = sanitizeName(e.target.value);
                  setNameInputs([value, "AI"]);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && isValidName(nameInputs[0])) {
                    initializePlayers();
                  }
                }}
                autoComplete="off"
                spellCheck={false}
                maxLength={20}
                style={{
                  width: "100%",
                  padding: "8px 4px 6px 4px",
                  border: "none",
                  borderBottom: "1px solid #cfc6b8",
                  background: "transparent",
                  fontSize: 14,
                  outline: "none",
                  color: theme.text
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
          ) : (
            nameInputs.map((name, i) => (
              <div key={i} style={{ marginBottom: 16 }}>
                <input
                  className="farkle-name-input"
                  placeholder={`${t.namePlaceholder} ${i + 1}`}
                  value={name}
                  onChange={(e) => {
                    const updated = [...nameInputs];
                    updated[i] = sanitizeName(e.target.value);
                    setNameInputs(updated);
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={20}
                  style={{
                    width: "100%",
                    padding: "8px 4px 6px 4px",
                    border: "none",
                    borderBottom: "1px solid #cfc6b8",
                    background: "transparent",
                    fontSize: 14,
                    outline: "none",
                    color: theme.text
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
            ))
          )}

          {mode === "HvH" && (
            <button
              className={`farkle-start-btn ${areAllNamesValid ? "active" : ""}`}
              onClick={initializePlayers}
              disabled={!areAllNamesValid}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: 18,
                border: "none",
                fontSize: 14,
                marginTop: 6
            }}
            >
              {t.start}
            </button>
          )}
        </div>
      </Centered>
    );
  }

  // TARGET SCORE
  if (!targetScore) {
    return (
      <Centered>
        <div>{t.chooseTarget}</div>
        {[3000, 6000, 10000].map((score) => (
          <button key={score} onClick={() => setTargetScore(score)}>
            {score}
          </button>
        ))}
      </Centered>
    );
  }

  return null;
}