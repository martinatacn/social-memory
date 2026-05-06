import pino from 'pino';
import { getPaths } from '../config/paths.js';

const REDACT_PATHS = ['phone', 'body', 'passphrase', '*.phone', '*.body', '*.passphrase'];

export function createLogger(name: string): pino.Logger {
  const base: pino.LoggerOptions = {
    name,
    redact: {
      paths: REDACT_PATHS,
      censor: '[REDACTED]',
    },
  };

  if (process.env['NODE_ENV'] !== 'test') {
    const { logPath } = getPaths();
    return pino(base, pino.destination({ dest: logPath, sync: false, mkdir: true }));
  }

  return pino({ ...base, level: 'silent' });
}
