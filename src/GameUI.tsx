import { createRoot } from "react-dom/client";

export type Mode = "menu" | "active" | "paused" | "dead" | "won";
export interface DisplayState {
  mode: Mode;
  hp: number;
  ammo: number;
  wave: number;
  remaining: number;
  reloading: boolean;
  notice: string;
  hit: boolean;
  hurt: number;
  score: number;
  accuracy: number;
  best: number;
  error: string;
  disabled: boolean;
}

function Hud({ state: s }: { state: DisplayState }) {
  return (
    <div id="hud">
      <header>
        <b>
          LS<span> //</span>
        </b>
        <i /> WAVE <strong id="wave">{s.wave} / 5</strong>
        <i />
        <span id="left">{s.remaining} HOSTILES</span>
      </header>
      <div id="notice">{s.notice}</div>
      <div id="reticle">+</div>
      <div id="hit" style={{ opacity: Number(s.hit) }}>
        ×
      </div>
      <footer>
        <div>
          <small>HEALTH</small>
          <strong id="hp">{s.hp}</strong>
          <div className="track">
            <div id="hpbar" style={{ width: s.hp + "%" }} />
          </div>
        </div>
        <div className="weapon">
          <small>SERVICE PISTOL</small>
          <strong id="ammo">{String(s.ammo).padStart(2, "0")}</strong>{" "}
          <em>/ ∞</em>
          <small id="reload">
            {s.reloading ? "RELOADING" : s.ammo === 0 ? "[ R ] RELOAD" : ""}
          </small>
        </div>
      </footer>
    </div>
  );
}
const controls = [
  ["W A S D", "Move"],
  ["Mouse", "Look"],
  ["LMB", "Fire"],
  ["Space", "Jump"],
  ["Shift", "Sprint"],
  ["R", "Reload"],
  ["Esc", "Pause"],
];
function Menu({ state: s, play }: { state: DisplayState; play: () => void }) {
  const ended = s.mode === "dead" || s.mode === "won",
    paused = s.mode === "paused";
  const title =
    s.mode === "menu"
      ? ["LAST", "SHIFT"]
      : paused
        ? ["SHIFT", "PAUSED"]
        : s.mode === "won"
          ? ["YARD", "SECURE"]
          : ["SHIFT", "OVER"];
  return (
    <main id="menu">
      <div className="mast">
        <span className="brand">▰▰</span> FREIGHT DIVISION <i /> DEPOT 07
      </div>
      <section>
        <p className="eyebrow">
          {paused
            ? "OPERATIONS ON HOLD"
            : ended
              ? "SHIFT REPORT   /   DEPOT 07"
              : "NIGHT OPERATIONS   /   SURVIVAL"}
        </p>
        <h1>
          {title[0]}
          <br />
          <span>{title[1]}</span>
        </h1>
        <p id="brief">
          {paused ? (
            "The yard is on hold. Resume when you’re ready."
          ) : s.mode === "won" ? (
            "All five waves cleared. The depot is yours."
          ) : ended ? (
            "The drones overran the yard on wave " + s.wave + "."
          ) : (
            <>
              Hostile drones are breaching the freight yard.
              <br />
              Hold the depot for five waves.
            </>
          )}
        </p>
        {ended && (
          <div id="stats">
            SCORE {s.score} / ACCURACY {s.accuracy}% / BEST {s.best}
          </div>
        )}
        <button id="play" disabled={s.disabled} onClick={play}>
          {paused ? "RESUME" : ended ? "RESTART" : "PLAY"} <b>→</b>
        </button>
        <p id="error" role="status">
          {s.error}
        </p>
      </section>
      <div className="controls">
        {controls.map(([key, action]) => (
          <span key={key}>
            <kbd>{key}</kbd> {action}
          </span>
        ))}
      </div>
    </main>
  );
}
export function createGameUI(element: HTMLElement, play: () => void) {
  const root = createRoot(element);
  let previous: DisplayState | undefined;
  return (state: DisplayState) => {
    if (
      previous &&
      (Object.keys(state) as (keyof DisplayState)[]).every(
        (key) => previous![key] === state[key],
      )
    )
      return;
    previous = state;
    root.render(
      <>
        <div id="shade" />
        <div id="hurt" style={{ opacity: state.hurt }} />
        {state.mode === "active" ? (
          <Hud state={state} />
        ) : (
          <Menu state={state} play={play} />
        )}
      </>,
    );
  };
}
