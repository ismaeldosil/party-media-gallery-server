import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ZodError, z } from 'zod';
import {
  createRequestMock,
  createResponseMock,
  createNextMock,
  createLoggerMock,
} from '../../fixtures/mocks.js';

// Mock logger
vi.mock('../../../src/utils/logger.js', () => ({
  logger: createLoggerMock(),
}));

import { AppError, errorHandler } from '../../../src/middleware/errorHandler.js';

describe('Error Handler Middleware', () => {
  let mockReq: ReturnType<typeof createRequestMock>;
  let mockRes: ReturnType<typeof createResponseMock>;
  let mockNext: ReturnType<typeof createNextMock>;

  beforeEach(() => {
    mockReq = createRequestMock();
    mockRes = createResponseMock();
    mockNext = createNextMock();
    vi.clearAllMocks();
  });

  describe('AppError', () => {
    it('should create error with default status code 500', () => {
      const error = new AppError('Something went wrong');

      expect(error.message).toBe('Something went wrong');
      expect(error.statusCode).toBe(500);
      expect(error.errors).toBeUndefined();
    });

    it('should create error with custom status code', () => {
      const error = new AppError('Not found', 404);

      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
    });

    it('should create error with validation errors', () => {
      const errors = [{ path: 'email', message: 'Invalid email' }];
      const error = new AppError('Validation failed', 400, errors);

      expect(error.errors).toEqual(errors);
    });

    it('should be instance of Error', () => {
      const error = new AppError('Test');

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('errorHandler', () => {
    it('should handle AppError with correct status code', () => {
      const error = new AppError('Custom error', 403);

      errorHandler(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        message: 'Custom error',
      });
    });

    it('should handle AppError with validation errors', () => {
      const errors = [{ path: 'username', message: 'Required' }];
      const error = new AppError('Validation failed', 400, errors);

      errorHandler(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        message: 'Validation failed',
        errors,
      });
    });

    it('should handle ZodError and format validation errors', () => {
      const schema = z.object({
        email: z.string().email(),
        age: z.number().min(18),
      });

      let zodError: ZodError;
      try {
        schema.parse({ email: 'invalid', age: 10 });
      } catch (e) {
        zodError = e as ZodError;
      }

      errorHandler(zodError!, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Validation error',
          errors: expect.arrayContaining([
            expect.objectContaining({ path: 'email' }),
            expect.objectContaining({ path: 'age' }),
          ]),
        })
      );
    });

    it('should handle generic Error with 500 status', () => {
      const error = new Error('Unexpected error');

      errorHandler(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error',
      });
    });

    it('should handle error without message', () => {
      const error = new Error();

      errorHandler(error, mockReq as any, mockRes as any, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
        })
      );
    });
  });
});
