import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveTrustedExecutable } from "./resolve-trusted-executable.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const changelogPath = path.join(repoRoot, "CHANGELOG.md");
const packageJsonPath = path.join(repoRoot, "package.json");
const repoUrl = "https://github.com/thomasasen/autodarts-xconfig";
const compareUrlPrefix = `${repoUrl}/compare/`;
const versionHeadingPattern = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/gm;
const linkReferencePattern =
  /^\[([^\]]+)\]:\s+(https:\/\/github\.com\/thomasasen\/autodarts-xconfig\/\S+)$/gm;
const placeholderPattern = /^_Noch keine Änderungen erfasst\._$/m;
const semanticReleaseFloor = "2.0.81";
const taggedReleaseFloor = "2.9.2";
const firstTaggedReleaseBase = "3feb60bd269741fd1414b3b2bca7f68e8c6f2137";

export function compareSemver(left, right) {
  const leftParts = String(left || "")
    .split(".")
    .map(Number);
  const rightParts = String(right || "")
    .split(".")
    .map(Number);

  for (let index = 0; index < 3; index += 1) {
    const leftPart = Number.isFinite(leftParts[index]) ? leftParts[index] : 0;
    const rightPart = Number.isFinite(rightParts[index]) ? rightParts[index] : 0;
    if (leftPart !== rightPart) {
      return leftPart - rightPart;
    }
  }

  return 0;
}

export function parseChangelogSections(text) {
  const normalizedText = String(text || "").replaceAll("\r\n", "\n");
  const matches = Array.from(normalizedText.matchAll(versionHeadingPattern));

  return matches.map((match, index) => {
    const nextMatch = matches[index + 1];
    const heading = match[0];
    const name = match[1];
    const date = match[2] || null;
    const start = (match.index ?? 0) + heading.length;
    const end = nextMatch ? nextMatch.index : normalizedText.length;
    const body = normalizedText.slice(start, end).trim();

    return {
      name,
      date,
      body,
    };
  });
}

export function isChangelogRelevantFile(filePath) {
  const normalizedPath = String(filePath || "").replaceAll("\\", "/");
  if (!normalizedPath) {
    return false;
  }

  if (normalizedPath === "CHANGELOG.md") {
    return false;
  }

  return (
    normalizedPath === "package.json" ||
    normalizedPath.startsWith("src/") ||
    normalizedPath.startsWith("loader/") ||
    normalizedPath.startsWith("scripts/")
  );
}

function parseLinkReferences(text) {
  const references = new Map();
  const normalizedText = String(text || "").replaceAll("\r\n", "\n");
  const matches = normalizedText.matchAll(linkReferencePattern);

  for (const match of matches) {
    references.set(match[1], match[2]);
  }

  return references;
}

function parseCompareLink(link) {
  const normalizedLink = String(link || "").trim();
  if (!normalizedLink.startsWith(compareUrlPrefix)) {
    return null;
  }

  const compareTarget = normalizedLink.slice(compareUrlPrefix.length);
  const parts = compareTarget.split("...");
  if (parts.length !== 2) {
    return null;
  }

  const [base, head] = parts.map((part) => String(part || "").trim());
  if (!base || !head) {
    return null;
  }

  return {
    base,
    head,
  };
}

function isSectionSubheadingLine(line) {
  return /^###\s+/.test(line);
}

function isIndentedTechnikLine(line) {
  return /^\s+Technik:\s+\S/.test(line);
}

function isIndentedNonTechnikContentLine(line) {
  return /^\s{2,}\S/.test(line) && !isIndentedTechnikLine(line);
}

function isStartedUserImpactLine(line) {
  return /^- Nutzerwirkung:\s+\S/.test(line);
}

function validateSectionEntryLine(sectionName, line, currentEntryState, errors) {
  if (!line.trim()) {
    return currentEntryState;
  }

  if (isSectionSubheadingLine(line)) {
    return null;
  }

  if (isIndentedNonTechnikContentLine(line)) {
    if (!currentEntryState) {
      errors.push(
        `Abschnitt ${sectionName}: Eingerückter Fließtext muss zu einem Nutzerwirkung-/Technik-Eintrag gehören.`
      );
    }
    return currentEntryState;
  }

  if (line.startsWith("- ") && !isStartedUserImpactLine(line)) {
    errors.push(`Abschnitt ${sectionName}: Listenpunkte müssen mit "Nutzerwirkung:" beginnen.`);
  }

  if (/^Technik:\s+\S/.test(line)) {
    errors.push(
      `Abschnitt ${sectionName}: "Technik:" muss eingerückt direkt unter "Nutzerwirkung:" stehen.`
    );
  }

  if (isStartedUserImpactLine(line)) {
    if (currentEntryState === "user") {
      errors.push(
        `Abschnitt ${sectionName}: Ein "Nutzerwirkung:"-Eintrag wurde begonnen, aber der zugehörige "Technik:"-Teil fehlt noch.`
      );
    }
    return "user";
  }

  if (!isIndentedTechnikLine(line)) {
    return currentEntryState;
  }

  if (currentEntryState !== "user") {
    errors.push(
      `Abschnitt ${sectionName}: "Technik:" darf nur direkt auf einen "Nutzerwirkung:"-Eintrag folgen.`
    );
    return currentEntryState;
  }

  return "tech";
}

function validateSectionEntries(section) {
  const errors = [];
  const lines = section.body.split("\n");
  let entryCount = 0;
  let currentEntryState = null;

  for (const line of lines) {
    if (isStartedUserImpactLine(line)) {
      entryCount += 1;
    }

    currentEntryState = validateSectionEntryLine(section.name, line, currentEntryState, errors);
  }

  if (currentEntryState === "user") {
    errors.push(
      `Abschnitt ${section.name}: Jeder Eintrag mit "Nutzerwirkung:" braucht direkt danach einen eingerückten "Technik:"-Teil.`
    );
  }

  if (entryCount === 0 && section.body && !placeholderPattern.test(section.body)) {
    errors.push(`Abschnitt ${section.name}: Freigegebene Versionen brauchen mindestens einen Eintrag.`);
  }

  return errors;
}

function validateRecentCompareLinks(sections, linkReferences) {
  const errors = [];
  const relevantSections = sections.filter(
    (section) => compareSemver(section.name, semanticReleaseFloor) >= 0
  );

  relevantSections.forEach((section, index) => {
    const link = linkReferences.get(section.name) || "";
    const compareLink = parseCompareLink(link);
    if (!compareLink) {
      errors.push(
        `Abschnitt ${section.name}: Link-Referenzen müssen auf eine GitHub-Compare-Range im Format "${compareUrlPrefix}<base>...<head>" zeigen.`
      );
      return;
    }

    if (compareLink.base === compareLink.head) {
      errors.push(
        `Abschnitt ${section.name}: Compare-Range muss zwei unterschiedliche Endpunkte haben.`
      );
      return;
    }

    if (compareLink.head === "HEAD" && index !== 0) {
      errors.push(
        `Abschnitt ${section.name}: Nur die oberste lokale Release-Sektion darf vorübergehend auf HEAD zeigen.`
      );
    }

    if (compareSemver(section.name, taggedReleaseFloor) < 0) {
      return;
    }

    if (compareLink.head !== `v${section.name}`) {
      errors.push(
        `Abschnitt ${section.name}: Getaggte Releases müssen auf v${section.name} enden.`
      );
    }

    if (section.name === taggedReleaseFloor) {
      if (compareLink.base !== firstTaggedReleaseBase) {
        errors.push(
          `Abschnitt ${section.name}: Der erste Tag-Vergleich muss beim 2.9.1-Release-Commit ${firstTaggedReleaseBase} beginnen.`
        );
      }
      return;
    }

    const previousSection = relevantSections[index + 1] || null;
    if (!previousSection || compareLink.base !== `v${previousSection.name}`) {
      errors.push(
        `Abschnitt ${section.name}: Der Vergleich muss beim vorherigen Release-Tag v${previousSection?.name || "<missing>"} beginnen.`
      );
    }
  });

  return errors;
}

export function validateChangelogDocument({
  text,
  packageVersion,
  headPackageVersion = null,
  changedFiles = [],
}) {
  const errors = [];
  const normalizedText = String(text || "").replaceAll("\r\n", "\n");

  if (!normalizedText.trim()) {
    return ["CHANGELOG.md ist leer."];
  }

  const sections = parseChangelogSections(normalizedText);
  if (!sections.length) {
    return ["CHANGELOG.md enthält keine gültigen Abschnittsüberschriften."];
  }

  const topRelease = sections[0] || null;
  if (topRelease && topRelease.name !== packageVersion) {
    errors.push(
      `Die oberste freigegebene Version (${topRelease.name}) stimmt nicht mit package.json (${packageVersion}) überein.`
    );
  }

  if (headPackageVersion && headPackageVersion !== packageVersion) {
    const bumpedVersionExists = sections.some((section) => section.name === packageVersion);
    if (!bumpedVersionExists) {
      errors.push(
        `package.json wurde von ${headPackageVersion} auf ${packageVersion} geändert, aber eine passende Release-Sektion fehlt.`
      );
    }
  }

  for (let index = 0; index < sections.length - 1; index += 1) {
    const currentVersion = sections[index].name;
    const nextVersion = sections[index + 1].name;
    if (compareSemver(currentVersion, nextVersion) <= 0) {
      errors.push(
        `Die Versionsreihenfolge ist nicht absteigend: ${currentVersion} steht vor ${nextVersion}.`
      );
    }
  }

  sections.forEach((section) => {
    if (!section.date) {
      errors.push(`Abschnitt ${section.name}: Freigegebene Versionen brauchen ein ISO-Datum.`);
    }
    errors.push(...validateSectionEntries(section));
  });

  const linkReferences = parseLinkReferences(normalizedText);
  for (const section of sections) {
    if (!linkReferences.has(section.name)) {
      errors.push(`Es fehlt die Link-Referenz "[${section.name}]".`);
      continue;
    }

    const link = linkReferences.get(section.name) || "";
    if (!link.startsWith(repoUrl)) {
      errors.push(`Die Link-Referenz "[${section.name}]" zeigt nicht auf ${repoUrl}.`);
    }
  }

  errors.push(...validateRecentCompareLinks(sections, linkReferences));

  const changelogWasChanged = changedFiles.some(
    (filePath) => String(filePath || "").replaceAll("\\", "/") === "CHANGELOG.md"
  );
  const packageVersionWasChanged = Boolean(
    headPackageVersion && headPackageVersion !== packageVersion
  );
  if (packageVersionWasChanged && !changelogWasChanged) {
    errors.push(
      `package.json wurde von ${headPackageVersion} auf ${packageVersion} geändert, aber CHANGELOG.md wurde nicht mitgeändert.`
    );
  }

  return errors;
}

function readPackageVersion(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8")).version;
}

function runGit(gitExecutable, args) {
  return execFileSync(gitExecutable, args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function getHeadPackageVersion(gitExecutable) {
  try {
    const packageText = runGit(gitExecutable, ["show", "HEAD:package.json"]);
    return JSON.parse(packageText).version || null;
  } catch {
    return null;
  }
}

function getChangedFiles(gitExecutable) {
  const changedFiles = new Set();

  try {
    const tracked = runGit(gitExecutable, ["diff", "--name-only", "HEAD"]);
    tracked
      .split(/\r?\n/)
      .map((filePath) => filePath.trim())
      .filter(Boolean)
      .forEach((filePath) => changedFiles.add(filePath));
  } catch {
    // Fall back to no tracked diff data.
  }

  try {
    const untracked = runGit(gitExecutable, ["ls-files", "--others", "--exclude-standard"]);
    untracked
      .split(/\r?\n/)
      .map((filePath) => filePath.trim())
      .filter(Boolean)
      .forEach((filePath) => changedFiles.add(filePath));
  } catch {
    // Fall back to tracked changes only.
  }

  return Array.from(changedFiles).sort((left, right) => left.localeCompare(right));
}

export function runChangelogConsistencyCheck() {
  if (!existsSync(changelogPath)) {
    throw new Error("CHANGELOG.md fehlt im Repository-Root.");
  }

  const changelogText = readFileSync(changelogPath, "utf8");
  const packageVersion = readPackageVersion(packageJsonPath);
  const gitExecutable = resolveTrustedExecutable("git");
  const headPackageVersion = getHeadPackageVersion(gitExecutable);
  const changedFiles = getChangedFiles(gitExecutable);
  const errors = validateChangelogDocument({
    text: changelogText,
    packageVersion,
    headPackageVersion,
    changedFiles,
  });

  if (errors.length) {
    throw new Error(errors.join("\n"));
  }

  return {
    packageVersion,
    headPackageVersion,
    changedFiles,
  };
}

function isCliEntry() {
  return process.argv[1] && path.resolve(process.argv[1]) === __filename;
}

if (isCliEntry()) {
  try {
    const result = runChangelogConsistencyCheck();
    const changedFileCount = result.changedFiles.length;
    console.log(
      `Changelog check passed: package=${result.packageVersion}, head=${
        result.headPackageVersion || "n/a"
      }, localChangedFiles=${changedFileCount}.`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Changelog consistency check failed:");
    console.error(message);
    process.exit(1);
  }
}
