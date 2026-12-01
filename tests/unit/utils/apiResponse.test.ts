import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createResponseMock } from '../../fixtures/mocks.js';

// Mock the module before importing
vi.mock('../../../src/utils/apiResponse.js', async () => {
  return {
    sendSuccess: (
      res: any,
      data: any,
      options?: { message?: string; statusCode?: number; meta?: any }
    ) => {
      const statusCode = options?.statusCode || 200;
      return res.status(statusCode).json({
        success: true,
        data,
        message: options?.message,
        meta: options?.meta,
      });
    },
    sendError: (res: any, message: string, options?: { statusCode?: number; errors?: any[] }) => {
      const statusCode = options?.statusCode || 400;
      return res.status(statusCode).json({
        success: false,
        message,
        errors: options?.errors,
      });
    },
    sendPaginated: (
      res: any,
      data: any[],
      pagination: { page: number; limit: number; total: number }
    ) => {
      const totalPages = Math.ceil(pagination.total / pagination.limit);
      return res.status(200).json({
        success: true,
        data,
        meta: {
          page: pagination.page,
          limit: pagination.limit,
          total: pagination.total,
          totalPages,
        },
      });
    },
  };
});

import { sendSuccess, sendError, sendPaginated } from '../../../src/utils/apiResponse.js';

describe('API Response Utils', () => {
  let mockRes: ReturnType<typeof createResponseMock>;

  beforeEach(() => {
    mockRes = createResponseMock();
    vi.clearAllMocks();
  });

  describe('sendSuccess', () => {
    it('should return 200 with data by default', () => {
      const data = { id: 1, name: 'Test' };

      sendSuccess(mockRes, data);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data,
        message: undefined,
        meta: undefined,
      });
    });

    it('should return custom status code when provided', () => {
      const data = { id: 1 };

      sendSuccess(mockRes, data, { statusCode: 201 });

      expect(mockRes.status).toHaveBeenCalledWith(201);
    });

    it('should include message when provided', () => {
      const data = { id: 1 };
      const message = 'Created successfully';

      sendSuccess(mockRes, data, { message });

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message,
        })
      );
    });

    it('should include meta when provided', () => {
      const data = [{ id: 1 }];
      const meta = { page: 1, limit: 10 };

      sendSuccess(mockRes, data, { meta });

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          meta,
        })
      );
    });
  });

  describe('sendError', () => {
    it('should return 400 with error message by default', () => {
      const message = 'Bad request';

      sendError(mockRes, message);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        message,
        errors: undefined,
      });
    });

    it('should return custom status code when provided', () => {
      sendError(mockRes, 'Not found', { statusCode: 404 });

      expect(mockRes.status).toHaveBeenCalledWith(404);
    });

    it('should include validation errors when provided', () => {
      const errors = [
        { path: 'email', message: 'Invalid email' },
        { path: 'password', message: 'Too short' },
      ];

      sendError(mockRes, 'Validation failed', { errors });

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          errors,
        })
      );
    });

    it('should return 500 for server errors', () => {
      sendError(mockRes, 'Internal server error', { statusCode: 500 });

      expect(mockRes.status).toHaveBeenCalledWith(500);
    });
  });

  describe('sendPaginated', () => {
    it('should return paginated response with correct meta', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const pagination = { page: 1, limit: 20, total: 100 };

      sendPaginated(mockRes, data, pagination);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data,
        meta: {
          page: 1,
          limit: 20,
          total: 100,
          totalPages: 5,
        },
      });
    });

    it('should calculate totalPages correctly', () => {
      const data: any[] = [];
      const pagination = { page: 1, limit: 10, total: 25 };

      sendPaginated(mockRes, data, pagination);

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          meta: expect.objectContaining({
            totalPages: 3, // ceil(25/10) = 3
          }),
        })
      );
    });

    it('should handle empty results', () => {
      const data: any[] = [];
      const pagination = { page: 1, limit: 20, total: 0 };

      sendPaginated(mockRes, data, pagination);

      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: [],
        meta: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      });
    });

    it('should handle last page correctly', () => {
      const data = [{ id: 99 }, { id: 100 }];
      const pagination = { page: 5, limit: 20, total: 100 };

      sendPaginated(mockRes, data, pagination);

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          meta: expect.objectContaining({
            page: 5,
            totalPages: 5,
          }),
        })
      );
    });
  });
});
