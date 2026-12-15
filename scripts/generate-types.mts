import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

function refFromUrl(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  try {
    const label = new URL(value).hostname.split('.')[0] ?? '';
    return /^[a-z0-9-]+$/i.test(label) ? label : null;
  } catch {
    return null;
  }
}

const ref =
  process.env.SUPABASE_PROJECT_REF?.trim() || refFromUrl(process.env.SUPABASE_URL) || null;

if (!ref) {
  throw new Error('Set SUPABASE_PROJECT_REF or SUPABASE_URL in .env before generating types.');
}

const output = resolve('src/types/database.ts');
await mkdir(dirname(output), { recursive: true });

const genArgs = ['gen', 'types', `--remote=${ref}`, '--schema', 'public'];
const npmCli = process.env.npm_execpath;

const stdout = await new Promise<Buffer>((resolvePromise, reject) => {
  const child = npmCli
    ? spawn(process.execPath, [npmCli, 'exec', '--yes', '--', 'supabase', ...genArgs])
    : spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['--yes', 'supabase', ...genArgs], {
        shell: process.platform === 'win32',
      });
  const chunks: Buffer[] = [];

  child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer) => process.stderr.write(chunk));
  child.on('error', reject);
  child.on('close', (code) => {
    if (code !== 0) {
      reject(new Error(`supabase gen types exited with code ${code ?? 'unknown'}`));
      return;
    }
    resolvePromise(Buffer.concat(chunks));
  });
});

const types = stdout.toString('utf8').replace(/^\uFEFF/, '');
await writeFile(output, types, 'utf8');

console.log(`Wrote ${relative(process.cwd(), output)} using Supabase project ${ref}.`);
