import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const APP_JSON = 'app.json';
const PACKAGE_JSON = 'package.json';
const PACKAGE_LOCK = 'package-lock.json';
const SEMVER = /^\d+\.\d+\.\d+$/;

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

const nextPatch = (version) => {
  const [major, minor, patch] = version.split('.').map(Number);
  return `${major}.${minor}.${patch + 1}`;
};

const appConfig = readJson(APP_JSON);
const pkg = readJson(PACKAGE_JSON);
const lock = existsSync(PACKAGE_LOCK) ? readJson(PACKAGE_LOCK) : null;
const current = appConfig.expo.version;
const requested = process.argv[2];

const lockVersions = lock
  ? [lock.version, lock.packages?.['']?.version].filter((version) => version !== undefined)
  : [];

if (typeof current !== 'string' || !SEMVER.test(current)) {
  console.error(`app.json version "${current}" is not a plain x.y.z version.`);
  process.exit(1);
}

if (requested === '--check') {
  const matches = pkg.version === current && lockVersions.every((version) => version === current);
  if (matches) {
    console.log(`Version ${current} in app.json, package.json and package-lock.json.`);
    process.exit(0);
  }
  const found = [...new Set([pkg.version, ...lockVersions])].join(', ');
  console.error(
    `Versions differ: app.json ${current}, others ${found}. ` +
      `Run "npm run bump -- ${current}" to align them.`
  );
  process.exit(1);
}

const next = requested ?? nextPatch(current);

if (!SEMVER.test(next)) {
  console.error(`"${next}" is not a plain x.y.z version.`);
  process.exit(1);
}

const alreadyAligned =
  next === current &&
  pkg.version === current &&
  lockVersions.every((version) => version === current);

if (alreadyAligned) {
  console.log(`Version is already ${current}.`);
  process.exit(0);
}

appConfig.expo.version = next;
pkg.version = next;
if (lock) {
  lock.version = next;
  if (lock.packages?.['']) {
    lock.packages[''].version = next;
  }
}

writeJson(APP_JSON, appConfig);
writeJson(PACKAGE_JSON, pkg);
if (lock) {
  writeJson(PACKAGE_LOCK, lock);
}

if (next === current) {
  console.log(`package.json and package-lock.json now match app.json at ${current}.`);
} else {
  console.log(`Version ${current} -> ${next} in all three files.`);
  console.log(`Build a new APK. Updates published now reach only version ${next}.`);
}
