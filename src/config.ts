import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Shared local config file (`~/.config/suppr/.env`, or `$XDG_CONFIG_HOME/suppr/.env`).
 *
 * Read by both `suppr-mcp` and `suppr-skills` so a user saves `SUPPR_API_KEY`
 * once per machine and keeps it across sessions, clients, and package updates.
 */
export function getConfigFilePath(): string {
  const baseDir = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), '.config');
  return join(baseDir, 'suppr', '.env');
}

/**
 * Read a setting from `process.env` first, falling back to `~/.config/suppr/.env`.
 *
 * Evaluated lazily on each call so a key written after the MCP server started
 * takes effect immediately without restarting the client.
 */
export function setting(name: string): string | undefined {
  const envVal = process.env[name]?.trim();
  if (envVal) {
    return envVal;
  }

  let text: string;
  try {
    text = readFileSync(getConfigFilePath(), 'utf8');
  } catch {
    return undefined;
  }

  let found: string | undefined;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIdx).trim().replace(/^export\s+/, '');
    if (key === name) {
      found = trimmed
        .slice(eqIdx + 1)
        .trim()
        .replace(/^["']+|["']+$/g, '');
    }
  }
  return found || undefined;
}
