/**
 * Lumina Home Automated Semantic Version Bumper
 *
 * Strictly enforces the 3-tier versioning policy on every change:
 *   - major   (X.0.0 / 1.x.x): Appearance overhauls or multiple new features
 *   - feature (x.Y.0 / x.1.x): New features or app improvements
 *   - fix     (x.y.Z / x.x.1): Minor changes or bug fixes
 *
 * Usage:
 *   npm run release:major   -- --title "Release title" --highlight "..." --detail "..."
 *   npm run release:feature -- --title "Release title" --highlight "..." --detail "..."
 *   npm run release:fix     -- --title "Release title" --highlight "..." --detail "..."
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const VALID_TYPES = ['major', 'feature', 'fix'];

function printUsage() {
  console.log(`
Lumina Home Version Bumper

Usage:
  node scripts/bump-version.cjs <major|feature|fix> --title "<Title>" [options]

Options:
  --title, -t <text>       Release title (or pass as 2nd positional argument)
  --highlight, -h <text>   Add a highlight bullet (repeatable)
  --detail, -d <text>      Add a detailed note bullet (repeatable)
  --date <text>            Override release date (defaults to "Month YYYY")
  --dry-run                Preview the bump without writing files

Examples:
  npm run release:fix -- --title "Fix calendar scroll jitter" --highlight "Smoother month scrolling"
  npm run release:feature -- --title "Add grocery voice entry" --highlight "Dictate items to Kitchen"
  npm run release:major -- --title "Lumina Home v5 Visual Overhaul" --highlight "New dashboard theme"
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help')) {
    return { help: true };
  }

  const changeType = (args[0] || '').toLowerCase();
  if (!VALID_TYPES.includes(changeType)) {
    throw new Error(`Invalid change type "${args[0]}". Expected one of: ${VALID_TYPES.join(', ')}.`);
  }

  let title = '';
  let releaseDate = '';
  let dryRun = false;
  const highlights = [];
  const details = [];
  const positional = [];

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--title' || arg === '-t') {
      title = args[++i] || '';
    } else if (arg === '--highlight' || arg === '-h') {
      const val = args[++i];
      if (val) highlights.push(val);
    } else if (arg === '--detail' || arg === '-d') {
      const val = args[++i];
      if (val) details.push(val);
    } else if (arg === '--date') {
      releaseDate = args[++i] || '';
    } else if (!arg.startsWith('-')) {
      positional.push(arg);
    }
  }

  if (!title && positional.length > 0) {
    title = positional.join(' ');
  }

  if (!title.trim()) {
    const defaultTitles = {
      major: 'Major Visual & Feature Update',
      feature: 'Feature & App Improvement Update',
      fix: 'Minor Polish & Bug Fix Update',
    };
    title = defaultTitles[changeType];
  }

  if (!releaseDate) {
    releaseDate = new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  return {
    help: false,
    changeType,
    title: title.trim(),
    releaseDate: releaseDate.trim(),
    highlights: highlights.length > 0 ? highlights : [title.trim()],
    details: details.length > 0 ? details : [`${title.trim()}.`],
    dryRun,
  };
}

function incrementSemver(currentVersion, changeType) {
  const clean = currentVersion.replace(/^v/i, '').trim();
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(`Current version "${currentVersion}" is not valid X.Y.Z semver.`);
  }
  let major = parseInt(match[1], 10);
  let minor = parseInt(match[2], 10);
  let patch = parseInt(match[3], 10);

  if (changeType === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (changeType === 'feature') {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }

  return `${major}.${minor}.${patch}`;
}

function escapeSingleQuoted(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ');
}

function formatReleaseEntry({ version, releaseDate, changeType, title, highlights, details }) {
  const highlightsBlock = highlights
    .map((h) => `      '${escapeSingleQuoted(h)}',`)
    .join('\n');
  const detailsBlock = details
    .map((d) => `      '${escapeSingleQuoted(d)}',`)
    .join('\n');

  return [
    `  {`,
    `    version: 'v${version}',`,
    `    releaseDate: '${escapeSingleQuoted(releaseDate)}',`,
    `    changeType: '${changeType}',`,
    `    title: '${escapeSingleQuoted(title)}',`,
    `    isCurrent: true,`,
    `    highlights: [`,
    highlightsBlock,
    `    ],`,
    `    details: [`,
    detailsBlock,
    `    ],`,
    `  },`,
  ].join('\n');
}

function run() {
  const parsed = parseArgs(process.argv);
  if (parsed.help) {
    printUsage();
    process.exit(0);
  }

  const rootDir = path.resolve(__dirname, '..');
  const versionTsPath = path.join(rootDir, 'src', 'constants', 'version.ts');
  const pkgPath = path.join(rootDir, 'package.json');

  if (!fs.existsSync(versionTsPath)) {
    throw new Error(`Missing ${versionTsPath}`);
  }

  const versionTs = fs.readFileSync(versionTsPath, 'utf-8');
  const currentMatch = versionTs.match(/export const APP_VERSION\s*=\s*['"]([^'"]+)['"];/);
  if (!currentMatch) {
    throw new Error('Could not locate APP_VERSION in src/constants/version.ts');
  }

  const previousVersion = currentMatch[1];
  const nextVersion = incrementSemver(previousVersion, parsed.changeType);

  console.log(
    `[Version Bumper] ${parsed.changeType.toUpperCase()}: v${previousVersion} -> v${nextVersion} ("${parsed.title}")`
  );

  if (parsed.dryRun) {
    console.log('[Version Bumper] Dry run enabled — no files were modified.');
    console.log(
      formatReleaseEntry({
        version: nextVersion,
        releaseDate: parsed.releaseDate,
        changeType: parsed.changeType,
        title: parsed.title,
        highlights: parsed.highlights,
        details: parsed.details,
      })
    );
    return;
  }

  // 1. Update APP_VERSION, clear old isCurrent flags, and prepend new release note
  let updatedTs = versionTs.replace(
    /export const APP_VERSION\s*=\s*['"][^'"]+['"];/,
    `export const APP_VERSION = '${nextVersion}';`
  );

  updatedTs = updatedTs.replace(/isCurrent:\s*true,/g, 'isCurrent: false,');

  const releaseNotesAnchor = 'export const RELEASE_NOTES: ReleaseNote[] = [\n';
  if (!updatedTs.includes(releaseNotesAnchor)) {
    throw new Error('Could not locate RELEASE_NOTES array anchor in src/constants/version.ts');
  }

  const entryBlock = formatReleaseEntry({
    version: nextVersion,
    releaseDate: parsed.releaseDate,
    changeType: parsed.changeType,
    title: parsed.title,
    highlights: parsed.highlights,
    details: parsed.details,
  });

  updatedTs = updatedTs.replace(releaseNotesAnchor, `${releaseNotesAnchor}${entryBlock}\n`);
  fs.writeFileSync(versionTsPath, updatedTs, 'utf-8');

  // 2. Sync package.json version preserving formatting
  const pkgRaw = fs.readFileSync(pkgPath, 'utf-8');
  const updatedPkg = pkgRaw.replace(
    /("version"\s*:\s*")[^"]+(")/,
    `$1${nextVersion}$2`
  );
  fs.writeFileSync(pkgPath, updatedPkg, 'utf-8');

  // 3. Regenerate version.json artifacts and verify strict sync
  const generatorPath = path.join(__dirname, 'generate-version.cjs');
  execFileSync(process.execPath, [generatorPath], { stdio: 'inherit' });

  console.log(`[Version Bumper] ✅ Bumped Lumina Home to v${nextVersion} (${parsed.changeType}) and synced all artifacts.`);
}

try {
  run();
} catch (err) {
  console.error(`[Version Bumper] ❌ ${err.message}`);
  process.exit(1);
}
