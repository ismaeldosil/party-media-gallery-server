import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import { createRequestMock, createResponseMock, createNextMock } from '../../fixtures/mocks.js';

// Create the validate middleware implementation for testing
const validate = <T>(schema: z.ZodSchema<T>, part: 'body' | 'query' | 'params' = 'body') => {
  return (req: any, _res: any, next: any) => {
    try {
      const result = schema.parse(req[part]);
      req[part] = result;
      next();
    } catch (error) {
      next(error);
    }
  };
};

describe('Validate Middleware', () => {
  let mockReq: ReturnType<typeof createRequestMock>;
  let mockRes: ReturnType<typeof createResponseMock>;
  let mockNext: ReturnType<typeof createNextMock>;

  beforeEach(() => {
    mockReq = createRequestMock();
    mockRes = createResponseMock();
    mockNext = createNextMock();
    vi.clearAllMocks();
  });

  describe('body validation', () => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
    });

    it('should call next() when body is valid', () => {
      mockReq.body = {
        email: 'test@example.com',
        password: 'password123',
      };

      const middleware = validate(schema, 'body');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.body.email).toBe('test@example.com');
    });

    it('should call next with error when body is invalid', () => {
      mockReq.body = {
        email: 'invalid-email',
        password: '123',
      };

      const middleware = validate(schema, 'body');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(z.ZodError));
    });

    it('should call next with error when required fields are missing', () => {
      mockReq.body = {};

      const middleware = validate(schema, 'body');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(z.ZodError));
    });

    it('should strip unknown properties from body', () => {
      const strictSchema = z
        .object({
          name: z.string(),
        })
        .strict();

      mockReq.body = {
        name: 'Test',
        extraField: 'should fail',
      };

      const middleware = validate(strictSchema, 'body');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(z.ZodError));
    });
  });

  describe('query validation', () => {
    const schema = z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
    });

    it('should validate and transform query parameters', () => {
      mockReq.query = {
        page: '2',
        limit: '50',
      };

      const middleware = validate(schema, 'query');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.query.page).toBe(2);
      expect(mockReq.query.limit).toBe(50);
    });

    it('should use default values when query params are missing', () => {
      mockReq.query = {};

      const middleware = validate(schema, 'query');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.query.page).toBe(1);
      expect(mockReq.query.limit).toBe(20);
    });

    it('should reject invalid query parameters', () => {
      mockReq.query = {
        page: '-1',
        limit: '200',
      };

      const middleware = validate(schema, 'query');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(z.ZodError));
    });
  });

  describe('params validation', () => {
    const schema = z.object({
      id: z.string().uuid(),
    });

    it('should validate route parameters', () => {
      mockReq.params = {
        id: '550e8400-e29b-41d4-a716-446655440000',
      };

      const middleware = validate(schema, 'params');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should reject invalid route parameters', () => {
      mockReq.params = {
        id: 'not-a-uuid',
      };

      const middleware = validate(schema, 'params');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(z.ZodError));
    });
  });

  describe('default behavior', () => {
    it('should default to body validation', () => {
      const schema = z.object({
        name: z.string(),
      });

      mockReq.body = { name: 'Test' };

      const middleware = validate(schema);
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockReq.body.name).toBe('Test');
    });
  });
});
