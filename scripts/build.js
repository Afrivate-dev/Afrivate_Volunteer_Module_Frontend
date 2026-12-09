/**
 * Production build that refuses to inline Vercel system environment variables.
 * Create React App replaces process.env.REACT_APP_* at build time. Vercel also
 * injects VERCEL_* (repo, project id, commit author). Those must not reach the
 * client bundle, so they are removed before react-scripts starts.
 */
const { spawn } = require("child_process");

const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (
    key === "VERCEL" ||
    key.startsWith("VERCEL_") ||
    key.startsWith("REACT_APP_VERCEL")
  ) {
    delete env[key];
  }
}

const child = spawn("npx", ["react-scripts", "build"], {
  stdio: "inherit",
  env,
  shell: true,
});

child.on("exit", (code) => {
  process.exit(code == null ? 1 : code);
});
