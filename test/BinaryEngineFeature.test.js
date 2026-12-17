const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("engine clears thinking state after its final bestmove", () => {
  const document = {
    getElementById(id) {
      return { checked: id == "analysis" };
    },
  };
  const window = { fairyground: {}, location: { port: "" } };
  const context = {
    document,
    window,
    console: { log() {}, error: console.error, warn: console.warn },
  };
  const featureSource = fs.readFileSync(
    path.join(__dirname, "..", "src", "js", "BinaryEngineFeature.js"),
    "utf8",
  );
  vm.runInNewContext(featureSource, context);

  const feature = window.fairyground.BinaryEngineFeature;
  const engine = Object.create(feature.Engine.prototype);
  Object.assign(engine, {
    Color: "ANALYSIS",
    ID: "test",
    IsAnalysisEngine: true,
    IsLoaded: true,
    IsUsing: true,
    IsThinking: true,
    IsPondering: true,
    MoveRightCount: 2,
    Protocol: "UCI",
    Ponder: false,
  });
  feature.analysis_engine = engine;

  engine.ParseEngineOutput("bestmove e2e4");
  assert.equal(engine.MoveRightCount, 1);
  assert.equal(engine.IsThinking, true);

  engine.ParseEngineOutput("bestmove e7e5");
  assert.equal(engine.MoveRightCount, 0);
  assert.equal(engine.IsThinking, false);
  assert.equal(engine.IsPondering, false);
});

test("engine stops a non-ponder search when its position changes", () => {
  const document = {
    getElementById(id) {
      return { checked: id == "analysis" };
    },
  };
  const window = { fairyground: {}, location: { port: "" } };
  vm.runInNewContext(
    fs.readFileSync(
      path.join(__dirname, "..", "src", "js", "BinaryEngineFeature.js"),
      "utf8",
    ),
    { document, window, console },
  );

  const engine = Object.create(
    window.fairyground.BinaryEngineFeature.Engine.prototype,
  );
  const messages = [];
  Object.assign(engine, {
    IsThinking: true,
    IsPondering: false,
    Ponder: true,
    PonderMiss: false,
    PostMessage(message) {
      messages.push(message);
    },
  });

  engine.StopThinking(false, true);

  assert.deepEqual(messages, ["stop"]);
  assert.equal(engine.IsThinking, false);
  assert.equal(engine.IsPondering, false);

  messages.length = 0;
  Object.assign(engine, { IsThinking: true, IsPondering: true });
  engine.StopThinking(false, true);

  assert.deepEqual(messages, []);
  assert.equal(engine.IsThinking, true);
  assert.equal(engine.IsPondering, true);
});
