const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const siblingRoot = path.resolve(root, "..");
const ffishSource =
  process.env.FFISH_ES6_DIR ||
  path.join(siblingRoot, "Fairy-Stockfish-Trap-Door", "tests", "js");
const engineSource =
  process.env.FAIRY_STOCKFISH_WASM_DIR ||
  path.join(
    siblingRoot,
    "fairy-stockfish-trap-door.wasm",
    "src",
    "emscripten",
    "public",
  );

function assertFiles(directory, files, label) {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    throw new Error(`${label} build directory does not exist: ${directory}`);
  }
  for (const file of files) {
    const filePath = path.join(directory, file);
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      throw new Error(`${label} build is missing ${filePath}`);
    }
  }
}

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (entry.name === "node_modules") {
      continue;
    }
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, destinationPath);
    } else {
      throw new Error(`Unsupported build output entry: ${sourcePath}`);
    }
  }
}

assertFiles(
  ffishSource,
  ["package.json", "index.js", "ffish.js", "ffish.wasm"],
  "ffish-es6",
);
assertFiles(
  engineSource,
  ["package.json", "stockfish.js", "stockfish.wasm", "stockfish.worker.js"],
  "Fairy-Stockfish WASM",
);

copyDirectory(ffishSource, path.join(root, "node_modules", "ffish-es6"));
copyDirectory(
  engineSource,
  path.join(root, "node_modules", "fairy-stockfish-nnue.wasm"),
);

const buildScript =
  process.platform === "win32" ? "debug-buildwithcmd" : "debug-build";
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const result = spawnSync(npmCommand, ["run", buildScript], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (result.error) {
  throw result.error;
}
process.exitCode = result.status === null ? 1 : result.status;
