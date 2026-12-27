import { spawn } from "node:child_process";
import { writeFileSync, appendFileSync, existsSync } from "node:fs";

const prompt = "Analyze QQQ Nasdaq-100 ETF for today's US session, next 6 hours. Use current price, recent price history, technicals and news if available. End with exactly one line: SIGNAL: BUY or SELL or HOLD, CONFIDENCE: 0.00 to 1.00, REASON: max 20 words.";

const child = spawn("node", ["dist/cli/main.js", "-p", prompt], { shell: false });
let out = "";
child.stdout.on("data", d => { process.stdout.write(d); out += d; });
child.stderr.on("data", d => { process.stderr.write(d); out += d; });
child.on("close", code => {
  const m = out.match(/SIGNAL:\s*(BUY|SELL|HOLD),\s*CONFIDENCE:\s*([0-9.]+),\s*REASON:\s*(.+)/i);
  const rec = {
    symbol: "NAS100",
    proxy: "QQQ",
    signal: m ? m[1].toUpperCase() : "HOLD",
    confidence: m ? parseFloat(m[2]) : 0,
    reason: m ? m[3].trim() : "parse failed",
    time: new Date().toISOString(),
    trade: !!(m && m[1].toUpperCase() !== "HOLD" && parseFloat(m[2]) >= 0.75),
    slPoints: 50,
    tpPoints: 100,
    riskUsd: 5,
    volumeLots: 0.01
  };
  writeFileSync("signal.json", JSON.stringify(rec, null, 2));
  if (!existsSync("signals.csv")) appendFileSync("signals.csv", "time,symbol,signal,confidence,trade,reason\n");
  appendFileSync("signals.csv", `${rec.time},${rec.symbol},${rec.signal},${rec.confidence},${rec.trade},"${rec.reason.replaceAll('"','""')}"\n`);
  console.log("\nSaved signal.json:", rec);
});