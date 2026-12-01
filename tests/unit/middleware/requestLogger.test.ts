import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { EventEmitter } from 'events';

// Mock the logger module - must be hoisted
vi.mock('../../../src/utils/logger.js', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

import { requestLogger } from '../../../src/middleware/requestLogger.js';
import { logger } from '../../../src/utils/logger.js';

const mockLogger = logger as {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
  debug: ReturnType<typeof vi.fn>;
};

describe('Request Logger Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Response & EventEmitter;
  let mockNext: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    mockReq = {
      method: 'GET',
      originalUrl: '/api/v1/test',
    };

    // Create a response that's also an EventEmitter
    const emitter = new EventEmitter();
    mockRes = Object.assign(emitter, {
      statusCode: 200,
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      setHeader: vi.fn().mockReturnThis(),
    }) as any;

    mockNext = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should call next immediately', () => {
    requestLogger(mockReq as Request, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should log successful request on finish', () => {
    requestLogger(mockReq as Request, mockRes, mockNext);

    // Advance time to simulate request duration
    vi.advanceTimersByTime(50);

    // Emit finish event
    mockRes.emit('finish');

    expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining('GET /api/v1/test 200'));
  });

  it('should log warning for 4xx status codes', () => {
    mockRes.statusCode = 400;

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(30);
    mockRes.emit('finish');

    expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('GET /api/v1/test 400'));
  });

  it('should log warning for 5xx status codes', () => {
    mockRes.statusCode = 500;

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(100);
    mockRes.emit('finish');

    expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('500'));
  });

  it('should include duration in log', () => {
    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(150);
    mockRes.emit('finish');

    expect(mockLogger.info).toHaveBeenCalledWith(expect.stringMatching(/\d+ms/));
  });

  it('should log different HTTP methods', () => {
    mockReq.method = 'POST';

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(25);
    mockRes.emit('finish');

    expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining('POST'));
  });

  it('should log the original URL', () => {
    mockReq.originalUrl = '/api/v1/users/123';

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(10);
    mockRes.emit('finish');

    expect(mockLogger.info).toHaveBeenCalledWith(expect.stringContaining('/api/v1/users/123'));
  });

  it('should use info level for successful requests', () => {
    mockRes.statusCode = 201;

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(20);
    mockRes.emit('finish');

    expect(mockLogger.info).toHaveBeenCalled();
    expect(mockLogger.warn).not.toHaveBeenCalled();
  });

  it('should use warn level for 404 status', () => {
    mockRes.statusCode = 404;

    requestLogger(mockReq as Request, mockRes, mockNext);

    vi.advanceTimersByTime(15);
    mockRes.emit('finish');

    expect(mockLogger.warn).toHaveBeenCalled();
    expect(mockLogger.info).not.toHaveBeenCalled();
  });
});
