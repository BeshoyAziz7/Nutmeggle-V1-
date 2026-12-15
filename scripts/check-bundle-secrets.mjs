import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const target = resolve(process.argv[2] ?? '/tmp/nutmeggle-export');

function readEnvFile(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

function parseEnv(text) {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match) {
      env[match[1]] = match[2].replace(/^["']|["']$/g, '').trim();
    }
  }
  return env;
}

const env = {
  ...parseEnv(readEnvFile('.env')),
  ...parseEnv(readEnvFile('.env.local')),
};

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

const files = walk(target);
const haystack = files.map((file) => readFileSync(file).toString('latin1')).join('\n');

const expectations = [
  ['EXPO_PUBLIC_SUPABASE_URL', true],
  ['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', true],
  ['SUPABASE_SERVICE_ROLE_KEY', false],
  ['FOOTBALL_DATA_API_KEY', false],
];

let failed = false;
for (const [name, shouldBePresent] of expectations) {
  const value = env[name];
  if (!value) {
    console.log(`${name}: not set in .env/.env.local, skipped`);
    continue;
  }

  const found = haystack.includes(value.slice(0, Math.min(48, value.length)));
  const ok = found === shouldBePresent;
  failed ||= !ok;

  console.log(
    `${name}: ${found ? 'FOUND' : 'absent'} — ` +
      `${ok ? 'ok' : 'PROBLEM'}, expected ${shouldBePresent ? 'present' : 'absent'}`
  );
}

console.log(`\nScanned ${files.length} file(s) under ${target}.`);
process.exitCode = failed ? 1 : 0;
