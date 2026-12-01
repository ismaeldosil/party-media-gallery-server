/**
 * PGSRV-0003 — the server reads its .env file.
 *
 * `dotenv` was a dependency that nothing loaded, so `npm run dev` ignored `.env` and stopped
 * with "Invalid environment variables". `src/config/env.ts` now loads the file in the working
 * directory before it validates the environment. Variables already set win over the file.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ENV_FILE_ORIGIN = 'https://from-env-file.example';
const ENV_FILE_PORT = '4321';
const PROCESS_PORT = '5555';

describe('PGSRV-0003 environment loading', () => {
  const originalEnvironment = { ...process.env };
  let workingDirectory: string;

  beforeEach(() => {
    workingDirectory = mkdtempSync(join(tmpdir(), 'pgsrv-env-'));
    writeFileSync(
      join(workingDirectory, '.env'),
      `CORS_ORIGIN=${ENV_FILE_ORIGIN}\nPORT=${ENV_FILE_PORT}\n`
    );
    // dotenv resolves `.env` against process.cwd(); vitest workers cannot chdir.
    vi.spyOn(process, 'cwd').mockReturnValue(workingDirectory);
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnvironment };
    rmSync(workingDirectory, { recursive: true, force: true });
  });

  it('reads variables from the .env file in the working directory', async () => {
    delete process.env['CORS_ORIGIN'];
    delete process.env['PORT'];

    const { env } = await import('../../../src/config/env.js');

    expect(env.CORS_ORIGIN).toBe(ENV_FILE_ORIGIN);
    expect(env.PORT).toBe(Number(ENV_FILE_PORT));
  });

  it('keeps a variable that is already set in the environment', async () => {
    delete process.env['CORS_ORIGIN'];
    process.env['PORT'] = PROCESS_PORT;

    const { env } = await import('../../../src/config/env.js');

    expect(env.PORT).toBe(Number(PROCESS_PORT));
    expect(env.CORS_ORIGIN).toBe(ENV_FILE_ORIGIN);
  });
});
