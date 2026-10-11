import { Difficulty } from "@openfront/engine-api/game/GameTypes";
import { html, LitElement, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { translateText } from "../Utils";

/**
 * Nation troop cap per difficulty, as a percentage of a human player's.
 * Locked to Config.startManpower/maxTroops by a test.
 */
export const DIFFICULTY_TROOP_PERCENT: Record<Difficulty, number> = {
  [Difficulty.Easy]: 50,
  [Difficulty.Medium]: 75,
  [Difficulty.Hard]: 100,
  [Difficulty.Impossible]: 125,
};

@customElement("difficulty-info")
export class DifficultyInfo extends LitElement {
  @property({ type: String }) difficultyKey = "";
  /** Set while the card is unselectable, i.e. the game has no nations at all. */
  @property({ type: Boolean }) disabled = false;

  createRenderRoot() {
    return this;
  }

  render() {
    if (this.disabled) return nothing;
    const descriptions: Record<string, string> = {
      Easy: "Боты реагируют медленно, осторожно атакуют и строят простую экономику.",
      Medium:
        "Боты развивают производство, торговлю и оборону, выбирают выгодные атаки.",
      Hard: "Боты оценивают окупаемость, защищают перевозки флотом и атакуют слабые границы.",
    };
    // Same strip/bubble layout as <cosmetic-info>: the strip spans the card so
    // the bubble (right-aligned under the "?") is capped at the card's width
    // and wraps, instead of running past the modal edge and getting clipped.
    // It also stays outside the card's own button, which may not nest a control.
    return html`<div
      data-difficulty-info
      class="group/difficulty-info pointer-events-none absolute inset-x-2 top-2 z-10 flex justify-end hover:z-20 focus-within:z-20"
      @click=${(event: Event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label=${translateText("difficulty.info_label")}
        class="pointer-events-auto flex h-6 w-6 cursor-help items-center justify-center rounded-full bg-black/55 text-xs font-black text-white/80 ring-1 ring-white/20 opacity-0 transition-opacity duration-200 hover:bg-black/80 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 group-hover/difficulty-card:opacity-100 pointer-coarse:opacity-100"
      >
        ?
      </button>
      <div
        role="tooltip"
        class="pointer-events-none absolute right-0 top-8 hidden w-max max-w-full flex-col gap-1 whitespace-normal rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-left text-xs normal-case tracking-normal text-white/90 shadow-xl group-hover/difficulty-info:flex group-focus-within/difficulty-info:flex"
      >
        <div>${descriptions[this.difficultyKey] ?? descriptions.Medium}</div>
        <div class="text-white/60">
          Ресурсы и предел населения одинаковы для всех.
        </div>
      </div>
    </div>`;
  }
}
