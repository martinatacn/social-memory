import { join } from 'node:path';
import { homedir } from 'node:os';

export interface AppPaths {
  dataDir: string;
  configDir: string;
  cacheDir: string;
  dbPath: string;
  logPath: string;
}

function resolveHome(segment: string): string {
  return join(homedir(), segment);
}

export function getPaths(): AppPaths {
  let dataDir: string;
  let configDir: string;
  let cacheDir: string;

  switch (process.platform) {
    case 'darwin':
      dataDir = resolveHome('Library/Application Support/birthday-assistant');
      configDir = resolveHome('Library/Preferences/birthday-assistant');
      cacheDir = resolveHome('Library/Caches/birthday-assistant');
      break;
    case 'win32': {
      const appData = process.env['APPDATA'] ?? resolveHome('AppData/Roaming');
      const localAppData = process.env['LOCALAPPDATA'] ?? resolveHome('AppData/Local');
      dataDir = join(appData, 'birthday-assistant');
      configDir = join(appData, 'birthday-assistant');
      cacheDir = join(localAppData, 'birthday-assistant', 'Cache');
      break;
    }
    default:
      // XDG Base Directory Specification
      dataDir = process.env['XDG_DATA_HOME']
        ? join(process.env['XDG_DATA_HOME'], 'birthday-assistant')
        : resolveHome('.local/share/birthday-assistant');
      configDir = process.env['XDG_CONFIG_HOME']
        ? join(process.env['XDG_CONFIG_HOME'], 'birthday-assistant')
        : resolveHome('.config/birthday-assistant');
      cacheDir = process.env['XDG_CACHE_HOME']
        ? join(process.env['XDG_CACHE_HOME'], 'birthday-assistant')
        : resolveHome('.cache/birthday-assistant');
  }

  return {
    dataDir,
    configDir,
    cacheDir,
    dbPath: join(dataDir, 'db.sqlite'),
    logPath: join(dataDir, 'birthday-assistant.log'),
  };
}
