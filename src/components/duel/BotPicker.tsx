"use client";
/** Elegir el nivel de la compu y arrancar. Se usa en todos los juegos 1 contra 1. */
export type BotLevel = "facil" | "normal" | "dificil";
export function BotPicker({ level, setLevel, onStart }: { level: BotLevel; setLevel: (l: BotLevel) => void; onStart: () => void }) {
  return (
    <div className="m11-bot">
      <div className="seg" role="radiogroup" aria-label="Nivel de la compu">
        {([["facil", "Fácil"], ["normal", "Normal"], ["dificil", "Difícil"]] as [BotLevel, string][]).map(([k, t]) => (
          <button key={k} type="button" role="radio" aria-checked={level === k} className={level === k ? "on" : ""} onClick={() => setLevel(k)}>{t}</button>
        ))}
      </div>
      <button className="btn" onClick={onStart}>Jugar contra la compu</button>
    </div>
  );
}
