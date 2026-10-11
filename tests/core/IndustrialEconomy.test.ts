import {
  Difficulty,
  PlayerInfo,
  PlayerType,
  UnitType,
} from "@openfront/engine-api/game/GameTypes";
import {
  INDUSTRIAL_ECONOMY,
  industrialBuildingCost,
} from "@openfront/engine-lib/configuration/IndustrialEconomy";
import { PlayerExecution } from "@openfront/engine/execution/PlayerExecution";
import { TradeShipExecution } from "@openfront/engine/execution/TradeShipExecution";
import { TrainExecution } from "@openfront/engine/execution/TrainExecution";
import { Game, Player } from "@openfront/engine/game/Game";
import { TrainStation } from "@openfront/engine/game/TrainStation";
import { snapshotGame } from "@openfront/engine/snapshot/GameSnapshot";
import { setup } from "../util/Setup";
import { diffSnapshots, roundTrip } from "../util/Snapshot";
import { executeTicks } from "../util/utils";

async function fixture(difficulty = Difficulty.Medium) {
  const game = await setup(
    "big_plains",
    { economy: { version: "industrial-v1" }, difficulty, instantBuild: true },
    [
      new PlayerInfo("A", PlayerType.Human, "client1", "player1"),
      new PlayerInfo("B", PlayerType.Nation, null, "player2"),
    ],
  );
  const a = game.player("player1"),
    b = game.player("player2");
  for (const [player, x] of [
    [a, 50],
    [b, 150],
  ] as const) {
    for (let dx = 0; dx < 15; dx++)
      for (let dy = 0; dy < 15; dy++) player.conquer(game.ref(x + dx, 50 + dy));
    player.setSpawnTile(game.ref(x, 50));
  }
  return { game, a, b };
}
function factory(game: Game, player: Player, x: number) {
  return player.buildUnit(UnitType.Factory, game.ref(x, 50), {});
}

describe("industrial economy in the actual engine", () => {
  it("pays autonomous production exactly once, without neighbors or deliveries", async () => {
    const { game, a } = await fixture();
    factory(game, a, 50);
    const before = a.gold();
    for (let i = 0; i < 600; i++) a.accrueIndustrialEconomy();
    expect(a.gold() - before).toBe(18_000n);
    expect(a.goldEarned()).toBe(18_000n);
  });
  it("does not pay unfinished or destroyed factories", async () => {
    const { game, a } = await fixture();
    const unit = factory(game, a, 50);
    unit.setUnderConstruction(true);
    const before = a.gold();
    a.accrueIndustrialEconomy();
    expect(a.gold()).toBe(before);
    unit.setUnderConstruction(false);
    unit.delete(false);
    a.accrueIndustrialEconomy();
    expect(a.gold()).toBe(before);
  });
  it("caps mixed train/ship deliveries with one shared budget", async () => {
    const { game, a } = await fixture();
    factory(game, a, 50);
    for (let i = 0; i < 100; i++) a.accrueIndustrialEconomy();
    expect(a.settleTradeGold(100_000n, true)).toBe(1_500n);
    expect(a.settleTradeGold(100_000n, false)).toBe(0n);
  });
  it("measures total production plus completed deliveries over 12 simulated minutes", async () => {
    const totals: bigint[] = [];
    for (const mode of ["autonomous", "domestic", "foreign"]) {
      const { game, a } = await fixture();
      factory(game, a, 50);
      const before = a.gold();
      for (let tick = 1; tick <= 7200; tick++) {
        a.accrueIndustrialEconomy();
        if (mode !== "autonomous" && tick % 100 === 0)
          a.settleTradeGold(100_000n, mode === "domestic");
      }
      totals.push(a.gold() - before);
    }
    expect(totals).toEqual([216_000n, 324_000n, 432_000n]);
    const investment =
      INDUSTRIAL_ECONOMY.factoryCost + INDUSTRIAL_ECONOMY.infrastructureCost;
    expect(totals.map((total) => investment / (Number(total) / 12))).toEqual([
      12, 8, 6,
    ]);
  });
  it("rejects domestic deliveries when a station is destroyed and foreign ones after embargo", async () => {
    const { game, a, b } = await fixture();
    factory(game, a, 50);
    factory(game, b, 150);
    const stationUnit = b.buildUnit(UnitType.City, game.ref(151, 50), {});
    const station = new TrainStation(game, stationUnit);
    const train = {
      owner: () => a,
      tradeStopsVisited: () => 0,
    } as TrainExecution;
    for (let i = 0; i < 100; i++) {
      a.accrueIndustrialEconomy();
      b.accrueIndustrialEconomy();
    }
    const aBefore = a.gold(),
      bBefore = b.gold();
    station.onTrainStop(train);
    expect(a.gold()).toBeGreaterThan(aBefore);
    expect(b.gold()).toBeGreaterThan(bBefore);
    b.addEmbargo(a, false);
    const after = [a.gold(), b.gold()];
    station.onTrainStop(train);
    expect([a.gold(), b.gold()]).toEqual(after);
    b.stopEmbargo(a);
    stationUnit.delete(false);
    station.onTrainStop(train);
    expect([a.gold(), b.gold()]).toEqual(after);
    a.accrueIndustrialEconomy();
    expect(a.gold()).toBe(after[0] + 30n);
  });
  it("moves production with a captured factory", async () => {
    const { game, a, b } = await fixture();
    const unit = factory(game, a, 50);
    b.captureUnit(unit);
    const before = [a.gold(), b.gold()];
    a.accrueIndustrialEconomy();
    b.accrueIndustrialEconomy();
    expect(a.gold()).toBe(before[0]);
    expect(b.gold()).toBe(before[1] + 30n);
  });
  it.each([Difficulty.Easy, Difficulty.Medium, Difficulty.Hard])(
    "uses identical resource rules on %s",
    async (difficulty) => {
      const { game, a, b } = await fixture(difficulty);
      expect(game.config().startingGold(a.info())).toBe(
        game.config().startingGold(b.info()),
      );
      expect(game.config().startManpower(a.info())).toBe(
        game.config().startManpower(b.info()),
      );
      expect(game.config().maxTroops(a)).toBe(game.config().maxTroops(b));
      expect(game.config().troopIncreaseRate(a)).toBe(
        game.config().troopIncreaseRate(b),
      );
      expect(game.config().goldAdditionRate(a)).toBe(
        game.config().goldAdditionRate(b),
      );
    },
  );
  it("charges a growing construction ladder, including upgrades and replacements", async () => {
    const { game, a } = await fixture();
    const cost = () => game.unitInfo(UnitType.Factory).cost(game, a);
    const first = cost();
    const unit = factory(game, a, 50);
    const second = cost();
    unit.delete(false);
    expect(cost()).toBe(second);
    expect(second).toBeGreaterThan(first);
    expect(industrialBuildingCost(144_000, 100)).toBeGreaterThan(
      industrialBuildingCost(144_000, 99),
    );
  });
  it("player execution combines base and factory income once per tick", async () => {
    const { game, a } = await fixture();
    factory(game, a, 50);
    const before = a.gold();
    game.addExecution(new PlayerExecution(a));
    executeTicks(game, 11);
    // One initialization tick, then 10 income ticks.
    expect(a.gold() - before).toBe(550n);
  });
  it("retains production, trade budget and income counters after restoring a game", async () => {
    const { game, a } = await fixture();
    factory(game, a, 50);
    for (let i = 0; i < 100; i++) a.accrueIndustrialEconomy();
    a.settleTradeGold(200n, true);
    const { restored } = await roundTrip(game, "big_plains");
    const copy = restored.player(a.id());
    expect(copy.settleTradeGold(100_000n, false)).toBe(
      a.settleTradeGold(100_000n, false),
    );
    expect(diffSnapshots(snapshotGame(game), snapshotGame(restored))).toEqual(
      [],
    );
  });
  it.each([false, true])(
    "pays a real maritime route once (domestic=%s)",
    async (domestic) => {
      const game = await setup(
        "half_land_half_ocean",
        { economy: { version: "industrial-v1" }, instantBuild: true },
        [
          new PlayerInfo("A", PlayerType.Human, null, "a"),
          new PlayerInfo("B", PlayerType.Human, null, "b"),
        ],
      );
      const a = game.player("a"),
        b = domestic ? a : game.player("b");
      const port = (owner: Player, y: number) => {
        owner.conquer(game.ref(7, y));
        owner.setSpawnTile(game.ref(7, y));
        return owner.buildUnit(UnitType.Port, game.ref(7, y), {});
      };
      const src = port(a, 1),
        dst = port(b, 14);
      for (let i = 0; i < 100; i++) {
        a.accrueIndustrialEconomy();
        if (b !== a) b.accrueIndustrialEconomy();
      }
      const before = a.gold();
      const ship = new TradeShipExecution(a, src, dst);
      const bBefore = b.gold();
      game.addExecution(ship);
      executeTicks(game, 100);
      expect(ship.isActive()).toBe(false);
      expect(a.gold()).toBeGreaterThan(before);
      const received = a.gold();
      executeTicks(game, 20);
      expect(a.gold()).toBe(received);
      if (!domestic) expect(b.gold()).toBeGreaterThan(bBefore);
    },
  );
});
