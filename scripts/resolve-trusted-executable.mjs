import { accessSync, constants, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envKeys = { git: "XCONFIG_GIT_EXE", ffmpeg: "XCONFIG_FFMPEG_EXE" };

function isWithin(directory, file) {
  const relative = path.relative(directory, file);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

/** Validate an installed executable's canonical path and, for defaults, its trusted roots. */
export function verifyInstalledExecutable(candidate, name, trustedRoots = null) {
  if (!path.isAbsolute(candidate)) return null;
  if (process.platform === "win32" && !/^[a-z]:\\/i.test(candidate)) return null;
  try {
    const resolved = realpathSync(candidate);
    const expected = process.platform === "win32" ? `${name}.exe` : name;
    if (path.basename(resolved).toLowerCase() !== expected || isWithin(realpathSync(repositoryRoot), resolved)) return null;
    // Check the *resolved* executable against fixed lexical roots, not a root
    // whose own symlink could redirect the containment check to an unsafe place.
    if (trustedRoots && !trustedRoots.some((directory) => isWithin(directory, resolved))) return null;
    if (!statSync(resolved).isFile()) return null;
    accessSync(resolved, constants.X_OK);
    return resolved;
  } catch {
    return null;
  }
}

function installedCandidates(name) {
  // Fixed OS installation roots, never environment-provided ProgramFiles,
  // LOCALAPPDATA, PATH, or CWD. Other install locations require explicit opt-in.
  if (process.platform === "win32") {
    return [String.raw`C:\Program Files`, String.raw`C:\Program Files (x86)`].map((directory) => {
      const root = path.join(directory, name === "git" ? "Git" : "ffmpeg");
      return { file: path.join(root, name === "git" ? "cmd" : "bin", `${name}.exe`), roots: [root] };
    });
  }
  const candidates = [
    { file: `/usr/bin/${name}`, roots: ["/usr/bin"] },
    { file: `/usr/local/bin/${name}`, roots: ["/usr/local/bin"] },
  ];
  if (process.platform === "darwin") {
    candidates[1].roots.push(`/usr/local/Cellar/${name}`);
    candidates.push({ file: `/opt/homebrew/bin/${name}`, roots: ["/opt/homebrew/bin", `/opt/homebrew/Cellar/${name}`] });
  }
  return candidates;
}

/** Resolve only installed tool locations or an operator-provided absolute path, never PATH/CWD. */
export function resolveTrustedExecutable(name, env = process.env) {
  const envKey = Object.hasOwn(envKeys, name) ? envKeys[name] : null;
  if (!envKey) throw new Error("Unsupported executable name");
  if (env[envKey]) {
    // This is the operator's explicit trust decision, not signature or file
    // ownership verification. Use only a verified installed binary.
    const resolved = verifyInstalledExecutable(env[envKey], name);
    if (resolved) return resolved;
    throw new Error(`${envKey} must identify a trusted absolute executable outside the repository`);
  }
  for (const { file, roots } of installedCandidates(name)) {
    const resolved = verifyInstalledExecutable(file, name, roots);
    if (resolved) return resolved;
  }
  throw new Error(`Trusted ${name} executable not found; configure ${envKey} with its verified installed absolute path`);
}
