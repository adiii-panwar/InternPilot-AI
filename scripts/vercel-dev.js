import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import process from "node:process";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const isWindows = process.platform === "win32";
const command = isWindows ? process.env.ComSpec || "cmd.exe" : "npx";
const args = isWindows ? ["/d", "/s", "/c", "npx vercel dev"] : ["vercel", "dev"];
const vercel = spawn(command, args, {
  env: process.env,
  stdio: "inherit",
});

vercel.on("error", (error) => {
  console.error("Failed to start Vercel development server.", error);
  process.exitCode = 1;
});

vercel.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
