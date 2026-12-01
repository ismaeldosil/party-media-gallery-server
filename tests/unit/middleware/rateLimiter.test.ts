import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

// Mock the apiResponse module
vi.mock('../../../src/utils/apiResponse.js', () => ({
  sendError: vi.fn((res, message, options) => {
    res.status(options?.statusCode || 500).json({ success: false, message });
    return res;
  }),
}));

import { rateLimiter } from '../../../src/middleware/rateLimiter.js';

describe('Rate Limiter Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();

    mockReq = {
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' } as any,
    };

    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      setHeader: vi.fn().mockReturnThis(),
    };

    mockNext = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should allow first request', () => {
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should set rate limit headers on subsequent requests', () => {
    mockReq.ip = '192.168.1.1';

    // First request initializes
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    // Second request sets headers
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', expect.any(String));
    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', expect.any(String));
    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Reset', expect.any(String));
  });

  it('should track request count per IP', () => {
    mockReq.ip = '10.0.0.1';

    // First request
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledTimes(1);

    // Second request
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledTimes(2);
  });

  it('should use socket.remoteAddress when ip is undefined', () => {
    mockReq.ip = undefined;
    mockReq.socket = { remoteAddress: '192.168.0.1' } as any;

    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle unknown IP', () => {
    mockReq.ip = undefined;
    mockReq.socket = {} as any;

    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should reset after window expires', () => {
    mockReq.ip = '172.16.0.1';

    // First request
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledTimes(1);

    // Advance time past the window
    vi.advanceTimersByTime(61000); // 61 seconds

    // Request after reset
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledTimes(2);
  });

  it('should block requests over limit', async () => {
    mockReq.ip = '10.0.0.2';

    // Make 100 requests
    for (let i = 0; i < 100; i++) {
      rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    }

    expect(mockNext).toHaveBeenCalledTimes(100);

    // 101st request should be blocked
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(429);
    expect(mockRes.setHeader).toHaveBeenCalledWith('Retry-After', expect.any(String));
    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '0');
  });

  it('should decrement remaining count on subsequent requests', () => {
    mockReq.ip = '10.0.0.3';

    // First request initializes
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);

    // Second request (count = 2, remaining = 98)
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '98');

    // Third request (count = 3, remaining = 97)
    rateLimiter(mockReq as Request, mockRes as Response, mockNext);
    expect(mockRes.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '97');
  });
});
