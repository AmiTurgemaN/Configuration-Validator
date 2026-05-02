#!/usr/bin/env node
// start.js — Cross-platform Docker start script
// Usage: node start.js [up|down|restart] [--build]
//
// Reads ENABLE_LOCAL_MODELS from .env to decide whether to include Ollama services.

const { execSync } = require("child_process");
const { readFileSync, existsSync } = require("fs");
const { resolve } = require("path");

const projectDir = __dirname;
process.chdir(projectDir);

const args = process.argv.slice(2);
const action = ["up", "down", "restart"].includes(args[0]) ? args[0] : "up";
const extraArgs = args.slice(1).join(" ");

// Read ENABLE_LOCAL_MODELS from .env
let enableLocalModels = "true";
const envPath = resolve(projectDir, ".env");
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, "utf-8");
  const match = envContent.match(/^ENABLE_LOCAL_MODELS=(.+)$/m);
  if (match) enableLocalModels = match[1].trim();
}

let composeFiles = "-f docker-compose.yml";
if (enableLocalModels === "true") {
  composeFiles += " -f docker-compose.local-models.yml";
  console.log("[start] Local models enabled — starting app + Ollama");
} else {
  console.log("[start] Local models disabled — starting app only (OpenAI)");
}

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

switch (action) {
  case "up":
    run(`docker compose ${composeFiles} up -d ${extraArgs}`);
    break;
  case "down":
    run(`docker compose ${composeFiles} down ${extraArgs}`);
    break;
  case "restart":
    run(`docker compose ${composeFiles} down`);
    run(`docker compose ${composeFiles} up -d ${extraArgs}`);
    break;
}
