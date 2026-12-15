// Refresh the standalone editor explicitly. A normal site build uses the
// checked-in snapshot and never reads the library checkout.
import { execFileSync } from "node:child_process";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const repo = resolve(process.env.DUOGLASS_REPO ?? "../duo-glass");
const destination = "public/duoglass";

execFileSync("npm", ["run", "playground:build"], { cwd: repo, stdio: "inherit" });
for (const file of ["main.js", "main.css", "dark.css"]) {
  await copyFile(join(repo, "playground/out", file), join(destination, file));
}

const license = (name) => readFile(join(repo, "node_modules", name, "LICENSE"), "utf8");
const notices = [
  "React, React DOM and Scheduler",
  await license("react"),
  "Lucide React",
  await license("lucide-react"),
];
await writeFile(join(destination, "THIRD-PARTY-NOTICES.txt"), notices.join("\n\n"));
