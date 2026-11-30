import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
if (process.argv.length !== 2) {
  process.stderr.write("Usage: node scripts/check-rtl.mjs\n");
  process.exitCode = 2;
} else {
  // Refuse before rebuilding dist while another browser/server owns our port.
  const probe = createServer();
  try {
    await new Promise((resolve, reject) => {
      probe.once("error", reject);
      probe.listen(4173, "127.0.0.1", () => probe.close(resolve));
    });
  } catch {
    process.stderr.write(
      "Port 4173 is busy. The RTL check did not rebuild dist.\n",
    );
    process.exitCode = 1;
  }

  if (!process.exitCode) {
    const normal = { ...process.env };
    delete normal.EXPO_PUBLIC_RTL_PREVIEW;
    const preview = { ...normal, EXPO_PUBLIC_RTL_PREVIEW: "1" };
    const expo = fileURLToPath(
      new URL("../node_modules/expo/bin/cli", import.meta.url),
    );
    const playwright = fileURLToPath(
      new URL("../node_modules/@playwright/test/cli.js", import.meta.url),
    );
    function run(entry, args, env) {
      return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [entry, ...args], {
          cwd: root,
          env,
          stdio: "inherit",
          windowsHide: true,
        });
        child.once("error", reject);
        child.once("close", (code, signal) =>
          code === 0
            ? resolve()
            : reject(new Error(`${entry} failed (${signal ?? code}).`)),
        );
      });
    }
    try {
      await run(expo, ["export", "--platform", "web"], preview);
      await run(
        fileURLToPath(new URL("./build-offline.mjs", import.meta.url)),
        [],
        preview,
      );
      await run(
        playwright,
        ["test", "--config", "playwright.rtl.config.ts"],
        preview,
      );
    } catch (error) {
      process.stderr.write(
        `${error instanceof Error ? error.message : "RTL check failed."}\n`,
      );
      process.exitCode = 1;
    } finally {
      // Even a failed layout assertion must leave the normal app export ready.
      try {
        await run(expo, ["export", "--platform", "web"], normal);
        await run(
          fileURLToPath(new URL("./build-offline.mjs", import.meta.url)),
          [],
          normal,
        );
      } catch (error) {
        process.stderr.write(
          `Normal export restoration failed: ${error instanceof Error ? error.message : "unknown error"}\n`,
        );
        process.exitCode = 1;
      }
    }
  }
}
