import { theme } from "../theme/theme";

export default function RulesModal({ showRules, setShowRules, lang }) {
  if (!showRules) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 10
      }}
    >
      <div
        style={{
          maxWidth: 520,
          background: "#f4efe6",
          color: theme.text,
          padding: "28px 32px",
          borderRadius: 18,
          lineHeight: 1.5,
          boxShadow: "0 20px 50px rgba(0,0,0,0.4)"
        }}
      >
        <div style={{ fontSize: 22, marginBottom: 12, textAlign: "center" }}>
          {lang === "RUS" ? "Правила Farkle" : "Farkle Rules"}
        </div>

        {lang === "RUS" ? (
          <div style={{ fontSize: 14 }}>
            Бросьте 6 костей. За комбинации начисляются очки.
            <br /><br />
            • 1 = 100 очков
            <br />
            • 5 = 50 очков
            <br />
            • Три одинаковых: 1=1000, 2=200, 3=300, 4=400, 5=500, 6=600
            <br />
            • 4 одинаковых = очки тройки ×2
            <br />
            • 5 одинаковых = ×4
            <br />
            • 6 одинаковых = ×8
            <br />
            • Стрит 1-6 = 1500
            <br />
            • Стрит 1-5 или 2-6 = 1000
            <br />
            • 3 пары = 1500
            <br />
            • 2 трипла = 2500
            <br /><br />
            После каждого броска можно забрать очки или перебросить оставшиеся
            кости. Если очков нет — Farkle, ход сгорает.
            <br /><br />
            Игра продолжается пока кто-то не достигнет цели.
          </div>
        ) : (
          <div style={{ fontSize: 14 }}>
            Roll six dice. Scoring combinations give points.
            <br /><br />
            • 1 = 100 points
            <br />
            • 5 = 50 points
            <br />
            • Three of a kind: 1=1000, 2=200, 3=300, 4=400, 5=500, 6=600
            <br />
            • Four of a kind = triple ×2
            <br />
            • Five of a kind = ×4
            <br />
            • Six of a kind = ×8
            <br />
            • Straight 1-6 = 1500
            <br />
            • Straight 1-5 or 2-6 = 1000
            <br />
            • Three pairs = 1500
            <br />
            • Two triples = 2500
            <br /><br />
            After each roll you may bank the points or reroll the remaining dice.
            If no scoring dice appear — Farkle and the turn ends with zero.
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 18 }}>
          <button
            onClick={() => setShowRules(false)}
            style={{
              padding: "8px 16px",
              borderRadius: 14,
              border: "none",
              background: theme.accent,
              cursor: "pointer"
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}