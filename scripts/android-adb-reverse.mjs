/**
 * Runs `adb reverse tcp:3000 tcp:3000` using adb from the Android SDK.
 * Does not require adb on PATH (reads android/local.properties or defaults).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");

function unescapeGradleSdkDir(s) {
  let r = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && i + 1 < s.length) {
      const n = s[i + 1];
      if (n === ":") {
        r += ":";
        i++;
        continue;
      }
      if (n === "\\") {
        r += "\\";
        i++;
        continue;
      }
    }
    r += s[i];
  }
  return r;
}

function getSdkDir() {
  if (process.env.ANDROID_HOME) return process.env.ANDROID_HOME;
  if (process.env.ANDROID_SDK_ROOT) return process.env.ANDROID_SDK_ROOT;

  const lp = join(projectRoot, "android", "local.properties");
  if (existsSync(lp)) {
    const text = readFileSync(lp, "utf8");
    const m = text.match(/^\s*sdk\.dir\s*=\s*(.+?)\s*$/m);
    if (m) return unescapeGradleSdkDir(m[1].trim());
  }

  const winDefault = join(
    process.env.LOCALAPPDATA || "",
    "Android",
    "Sdk",
  );
  if (existsSync(winDefault)) return winDefault;

  return null;
}

const sdk = getSdkDir();
const adb =
  process.platform === "win32"
    ? join(sdk ?? "", "platform-tools", "adb.exe")
    : join(sdk ?? "", "platform-tools", "adb");

if (!sdk || !existsSync(adb)) {
  console.error(
    "Could not find adb. Set ANDROID_HOME to your Android SDK path, or ensure android/local.properties has sdk.dir (open the project in Android Studio once).",
  );
  process.exit(1);
}

const result = spawnSync(adb, ["reverse", "tcp:3000", "tcp:3000"], {
  stdio: "inherit",
  shell: false,
});

process.exit(result.status ?? 1);
