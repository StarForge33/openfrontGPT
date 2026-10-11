/** Versioned rules shared by the deterministic engine and the browser. */
export const INDUSTRIAL_ECONOMY = {
  version: "industrial-v1" as const,
  baseGoldPerSecond: 250,
  factoryGoldPerSecond: 300,
  portTradeGoldPerSecond: 150,
  tradeBufferSeconds: 30,
  factoryCost: 144_000,
  infrastructureCost: 72_000,
  nuclearCostMultiplier: 4,
  troopGrowthPercent: 60,
};

export type IncomeSource = "base" | "production" | "domestic" | "foreign";
export type EconomyIncome = Record<IncomeSource, bigint>;
export const emptyEconomyIncome = (): EconomyIncome => ({
  base: 0n,
  production: 0n,
  domestic: 0n,
  foreign: 0n,
});

/** One shared budget: combining trains and ships cannot double throughput.
 * Domestic delivery consumes two credits, foreign delivery one. Credits only
 * accrue while infrastructure exists, and expire above a 30-second buffer. */
export function settleIndustrialTrade(
  credits: bigint,
  requested: bigint,
  domestic: boolean,
): { gold: bigint; credits: bigint } {
  const weight = domestic ? 2n : 1n;
  const available = credits / weight;
  const gold =
    requested <= 0n ? 0n : requested < available ? requested : available;
  return { gold, credits: credits - gold * weight };
}

export function industrialBuildingCost(base: number, levels: number): number {
  // Monotonic, uncapped: selling/rebuilding cannot reset the purchase ladder.
  return Math.floor(base * (1 + levels * 0.5 + levels * levels * 0.1));
}
