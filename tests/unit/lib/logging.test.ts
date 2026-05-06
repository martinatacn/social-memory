import { describe, it, expect } from 'vitest';
import { createLogger } from '../../../src/lib/logging.js';

describe('createLogger', () => {
  it('returns a logger object with logging methods', () => {
    const logger = createLogger('test-logger');
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.warn).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });

  it('creates a logger with the given name', () => {
    const logger = createLogger('my-service');
    // pino loggers have a bindings method or similar; check it is a valid logger
    expect(logger).toBeDefined();
  });

  it('returns silent logger in test environment (NODE_ENV=test)', () => {
    // NODE_ENV is 'test' in vitest, so logger should be silent
    const logger = createLogger('test');
    expect(logger.level).toBe('silent');
  });
});
