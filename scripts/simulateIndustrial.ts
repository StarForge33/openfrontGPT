/** Reproducible full engine matches; no browser timers or resource cheats. */
import {
  Difficulty,
  GameMapSize,
  GameMapType,
  GameMode,
  GameType,
  UnitType,
} from "@openfront/engine-api/game/GameTypes";
import { GameConfig, GameStartInfo } from "@openfront/engine-api/Schemas";
import { loadTerrainMap } from "@openfront/engine-lib/game/TerrainMapLoader";
import { PseudoRandom } from "@openfront/engine-lib/PseudoRandom";
import { simpleHash } from "@openfront/engine-lib/Util";
import { EngineConfig } from "@openfront/engine/configuration/EngineConfig";
import { Executor } from "@openfront/engine/execution/ExecutionManager";
import { createGame } from "@openfront/engine/game/GameImpl";
import { createNationsForGame } from "@openfront/engine/game/NationCreation";
import { GameRunner } from "@openfront/engine/GameRunner";
import { loadMapFiles } from "@openfront/shared/GameMapLoader";
import fs from "node:fs";
import path from "node:path";
import { NodeGameMapLoader } from "../tests/perf/fullgame/NodeGameMapLoader";

const report = [];
for (const difficulty of ([
  Difficulty.Easy,
  Difficulty.Medium,
  Difficulty.Hard,
] as Difficulty[]).filter(d => !process.argv[2] || d === process.argv[2])) {
  const config: GameConfig = {
    economy: { version: "industrial-v1" },
    difficulty,
    gameMap: GameMapType.World,
    gameMapSize: GameMapSize.Normal,
    gameMode: GameMode.FFA,
    gameType: GameType.Private,
    nations: "default",
    bots: 0,
    randomSpawn: false,
    infiniteGold: false,
    infiniteTroops: false,
    instantBuild: false,
    donateGold: false,
    donateTroops: false,
  };
  const start: GameStartInfo = {
    gameID: "asim2026",
    lobbyCreatedAt: 0,
    config,
    players: [],
  };
  const terrain = await loadTerrainMap(
    await loadMapFiles(
      new NodeGameMapLoader(path.resolve("resources/maps")),
      config.gameMap,
      config.gameMapSize,
    ),
  );
  const nations = createNationsForGame(
    start,
    terrain.nations,
    terrain.additionalNations,
    0,
    new PseudoRandom(simpleHash(start.gameID)),
  );
  const game = createGame(
    [],
    nations,
    terrain.gameMap,
    terrain.miniGameMap,
    new EngineConfig(config, false),
    terrain.teamGameSpawnAreas,
  );
  let error: string | undefined;
  const runner = new GameRunner(
    game,
    new Executor(game, start.gameID, undefined),
    (update) => {
      if ("errMsg" in update) error = update.errMsg;
    },
  );
  runner.init();
  const began = performance.now();
  let factoryPeak = 0,
    shipPeak = 0,
    railwayPeak = 0;
  for (let turn = 0; turn < 36_000 && game.getWinner() === null; turn++) {
    runner.addTurn({ turnNumber: turn, intents: [] });
    runner.executeNextTick();
    if (error) throw new Error(`${difficulty}: ${error}`);
    if (turn % 600 === 0) {
      factoryPeak = Math.max(factoryPeak, game.unitCount(UnitType.Factory));
      shipPeak = Math.max(shipPeak, game.unitCount(UnitType.TradeShip));
      railwayPeak = Math.max(railwayPeak, game.unitCount(UnitType.Train));
      console.log(
        JSON.stringify({
          difficulty,
          minute: Math.round(turn / 600),
          alive: game.players().length,
          factories: factoryPeak,
          ships: shipPeak,
        }),
      );
    }
  }
  const winner = game.getWinner();
  const result = {
    difficulty,
    seed: start.gameID,
    map: "World normal",
    nations: "default",
    ticks: game.ticks(),
    simulatedMinutes: game.ticks() / 600,
    finished: winner !== null,
    winner: typeof winner === "string" ? winner : winner?.name(),
    factoryPeak,
    shipPeak,
    railwayPeak,
    wallSeconds: (performance.now() - began) / 1000,
    goldEarned: game
      .allPlayers()
      .map((p) => ({ name: p.name(), gold: String(p.goldEarned()) })),
  };
  report.push(result);
  fs.mkdirSync("artifacts", { recursive: true });
  fs.writeFileSync(
    process.argv[2] ? `artifacts/full-match-${difficulty}.json` : "artifacts/full-matches-normal.json",
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(result));
}
