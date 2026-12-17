const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const FFishModule = require("ffish-es6").default;

test("Chess.com resignation marker is not retained as a SAN move", async () => {
  const FFishJSLibrary = await FFishModule({
    wasmBinary: fs.readFileSync(require.resolve("ffish-es6/ffish.wasm")),
  });
  FFishJSLibrary.loadVariantConfig("[trapdoor:chess]\nshrinkPly = 24");

  const window = {
    fairyground: {},
    alert(message) {
      throw new Error(message);
    },
  };
  const context = { window, console };
  const featureSource = fs.readFileSync(
    path.join(__dirname, "..", "src", "js", "SavedGamesParsingFeature.js"),
    "utf8",
  );
  vm.runInNewContext(featureSource, context);

  const PGN = `[Site "https://www.chess.com/variants/game/115992148"]
[Variant "Trap Door"]
[FEN "********/*1Q4*/*6*/*2K3*/*6*/*6*/*5k*/******** b - - 0 51"]
[Result "1-0"]
[Termination "Resigned"]

51... R {[%clk 0:01:31.955] [%ts 397575]} 1-0`;
  const Parser =
    window.fairyground.SavedGamesParsingFeature.ChessComPortableGameNotation;
  const game = new Parser(PGN, FFishJSLibrary).GameList[0];

  assert.ok(game);
  assert.equal(game.Variant, "trapdoor");
  assert.equal(game.Result, "1-0");
  assert.equal(game.Termination, "Resigned");
  assert.equal(game.UCIMoves.join(" ").trim(), "");
  assert.doesNotMatch(game.PGNString, /(?:^|\s)R(?:\s|$)/);
  assert.match(game.PGNString, /\[%clk 0:01:31\.955\]/);
});
