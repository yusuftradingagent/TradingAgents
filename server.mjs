import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";

let running = false;
function runSignal() {
  if (running) return false;
  running = true;
  const child = spawn("node", ["signal.mjs"], { shell: false });
  child.stdout.on("data", d => process.stdout.write(d));
  child.stderr.on("data", d => process.stderr.write(d));
  child.on("close", () => { running = false; });
  return true;
}

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  res.setHeader("Content-Type", "application/json");
  if (url.pathname === "/") return res.end(JSON.stringify({ ok: true, running }));
  if (url.pathname === "/signal") {
    if (existsSync("signal.json")) return res.end(readFileSync("signal.json", "utf8"));
    return res.end(JSON.stringify({ symbol: "NAS100", signal: "HOLD", confidence: 0, trade: false, reason: "no signal yet" }));
  }
  if (url.pathname === "/run" && req.method === "POST") {
    if (url.searchParams.get("secret") !== process.env.RUN_SECRET) { res.statusCode = 401; return res.end(JSON.stringify({ error: "bad secret" })); }
    return res.end(JSON.stringify({ started: runSignal(), running }));
  }
  res.statusCode = 404; res.end(JSON.stringify({ error: "not found" }));
}).listen(process.env.PORT || 3000, () => console.log("listening", process.env.PORT || 3000));