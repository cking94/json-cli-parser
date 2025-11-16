#!/usr/bin/env node

import fs from "fs";
import path from "path";
import os from "os";
import { setTimeout } from "timers/promises";
import { randomUUID } from "crypto";

const DEFAULT_WORKERS = 1;
const args = process.argv.slice(2);
const INPUT_DIR = args[0] || "data";
const OUTPUT_DIR = args[1] || "processed";
const LOG_FILE = process.env.LOG_FILE || "process.log";
const numCPUs = os.cpus().length;
const SLEEP_INTERVAL = parseFloat(process.env.SLEEP_INTERVAL || "0.5") * 1000;
const MAX_WORKERS = os.cpus().length;
const WORKERS = Math.min(
  Math.max(1, parseInt(process.env.WORKERS || DEFAULT_WORKERS, 10)),
  MAX_WORKERS
);

console.log(`Using ${WORKERS} worker(s)`);

//Create directories if they dont exist already
fs.mkdirSync(INPUT_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

console.log(`Number of CPU cores: ${numCPUs}`);
console.log(`Using ${WORKERS} worker(s) for processing.`);

function log(...args) {
  const msg = `[${new Date().toISOString()}] ${args.join(" ")}`;
  console.log(msg);
  fs.appendFileSync(LOG_FILE, msg + os.EOL);
}

function validateJSON(data) {
  return data.id && data.timestamp && data.payload;
}

function transformJSON(data) {
  return { id: data.id, timestamp: data.timestamp, payload: data.payload };
}

let activeWorkers = 0;
const processedFiles = new Set();

async function processFile(file) {
  try {
    const content = fs.readFileSync(file, "utf8");
    const data = JSON.parse(content);

    if (validateJSON(data)) {
      const outputFile = path.join(OUTPUT_DIR, path.basename(file));
      fs.writeFileSync(
        outputFile,
        JSON.stringify(transformJSON(data), null, 2)
      );
      log(`Processed: ${file} -> ${outputFile}`);
    } else {
      log(`Validation failed: ${file}`);
    }
  } catch (err) {
    log(`Error processing ${file}: ${err.message}`);
  } finally {
    activeWorkers--;
  }
}

async function watchDirectory() {
  while (true) {
    const files = fs.readdirSync(INPUT_DIR).filter((f) => f.endsWith(".json"));
    for (const file of files) {
      const fullPath = path.join(INPUT_DIR, file);
      if (!processedFiles.has(fullPath)) {
        processedFiles.add(fullPath);
        while (activeWorkers >= WORKERS) {
          await setTimeout(100);
        }
        activeWorkers++;
        processFile(fullPath);
      }
    }
    await setTimeout(SLEEP_INTERVAL);
  }
}

async function generateFiles() {
  while (true) {
    const id = randomUUID().split("-")[0];
    const ts = new Date().toISOString();
    const isValid = Math.random() < 0.7;
    const filename = path.join(
      INPUT_DIR,
      `${isValid ? "valid" : "invalid"}_${id}.json`
    );

    const content = isValid
      ? {
          id,
          timestamp: ts,
          payload: { value: Math.floor(Math.random() * 1000) },
        }
      : { id };

    fs.writeFileSync(filename, JSON.stringify(content, null, 2));
    log(`Generated ${isValid ? "VALID" : "INVALID"} file: ${filename}`);
    await setTimeout(1000);
  }
}

function shutdown() {
  log("Shutting down...");
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

(async () => {
  // Preload existing files
  const existingFiles = fs
    .readdirSync(INPUT_DIR)
    .filter((f) => f.endsWith(".json"));
  for (const file of existingFiles) {
    processedFiles.add(path.join(INPUT_DIR, file));
    while (activeWorkers >= WORKERS) {
      await setTimeout(100);
    }
    activeWorkers++;
    processFile(path.join(INPUT_DIR, file));
  }

  generateFiles();

  watchDirectory();
})();
