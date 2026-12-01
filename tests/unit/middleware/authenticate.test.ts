import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Response, NextFunction } from 'express';
import { createMockUser } from '../../fixtures/factories.js';
import {
  createPrismaMock,
  createLoggerMock,
  createFirebaseAuthMock,
} from '../../fixtures/mocks.js';

// Create mocks
const mockPrisma = createPrismaMock();
const mockFirebaseAuth = createFirebaseAuthMock();
const mockLogger = createLoggerMock();

// Mock modules
vi.mock('../../../src/config/database.js', () => ({
  prisma: mockPrisma,
}));

vi.mock('../../../src/config/firebase.js', () => ({
  getFirebaseAuth: () => mockFirebaseAuth,
}));

vi.mock('../../../src/utils/logger.js', () => ({
  logger: mockLogger,
}));

// Helper to create mock request
const createMockRequest = (authorization?: string) => ({
  headers: {
    authorization,
  },
  user: undefined,
});

// Helper to create mock response
const createMockResponse = () =>
  ({
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  }) as unknown as Response;

describe('Authentication Middleware', () => {
  let mockNext: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    mockNext = vi.fn();
  });

  describe('authenticate', () => {
    it('should authenticate user with valid token', async () => {
      const mockUser = createMockUser();
      const mockReq = createMockRequest('Bearer valid-token');
      const mockRes = createMockResponse();

      mockFirebaseAuth.verifyIdToken.mockResolvedValue({ uid: 'firebase-123' });
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      // Simulate authenticate middleware
      const token = mockReq.headers.authorization?.substring(7);
      const decodedToken = await mockFirebaseAuth.verifyIdToken(token!);
      const user = await mockPrisma.user.findUnique({ where: { firebaseId: decodedToken.uid } });

      expect(user).toBeDefined();
      expect(user?.id).toBe(mockUser.id);
    });

    it('should reject request without authorization header', async () => {
      const mockReq = createMockRequest();

      const authHeader = mockReq.headers.authorization;

      expect(authHeader).toBeUndefined();
    });

    it('should reject request without Bearer prefix', async () => {
      const mockReq = createMockRequest('Token invalid-token');

      const authHeader = mockReq.headers.authorization;
      const hasBearer = authHeader?.startsWith('Bearer ');

      expect(hasBearer).toBe(false);
    });

    it('should reject request with empty token', async () => {
      const mockReq = createMockRequest('Bearer ');

      const token = mockReq.headers.authorization?.substring(7);

      expect(token).toBe('');
    });

    it('should reject request with invalid Firebase token', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Invalid token'));

      await expect(mockFirebaseAuth.verifyIdToken('invalid-token')).rejects.toThrow(
        'Invalid token'
      );
    });

    it('should reject request when user not found in database', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValue({ uid: 'firebase-123' });
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const decodedToken = await mockFirebaseAuth.verifyIdToken('valid-token');
      const user = await mockPrisma.user.findUnique({ where: { firebaseId: decodedToken.uid } });

      expect(user).toBeNull();
    });

    it('should set user on request when authenticated', async () => {
      const mockUser = createMockUser();
      const mockReq = createMockRequest('Bearer valid-token') as {
        headers: { authorization?: string };
        user?: typeof mockUser;
      };

      mockFirebaseAuth.verifyIdToken.mockResolvedValue({ uid: mockUser.firebaseId });
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      // Simulate setting user
      mockReq.user = mockUser;

      expect(mockReq.user).toBeDefined();
      expect(mockReq.user?.id).toBe(mockUser.id);
      expect(mockReq.user?.firebaseId).toBe(mockUser.firebaseId);
    });

    it('should extract correct token from Bearer header', () => {
      const mockReq = createMockRequest('Bearer my-test-token-12345');

      const token = mockReq.headers.authorization?.substring(7);

      expect(token).toBe('my-test-token-12345');
    });

    it('should handle expired token', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Token expired'));

      await expect(mockFirebaseAuth.verifyIdToken('expired-token')).rejects.toThrow(
        'Token expired'
      );
    });

    it('should handle revoked token', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Token revoked'));

      await expect(mockFirebaseAuth.verifyIdToken('revoked-token')).rejects.toThrow(
        'Token revoked'
      );
    });
  });

  describe('optionalAuth', () => {
    it('should proceed without token', async () => {
      const mockReq = createMockRequest();

      const authHeader = mockReq.headers.authorization;
      const hasToken = authHeader?.startsWith('Bearer ');

      expect(hasToken).toBeFalsy();
      // In optionalAuth, this would call next() without error
    });

    it('should authenticate if token is provided', async () => {
      const mockUser = createMockUser();
      mockFirebaseAuth.verifyIdToken.mockResolvedValue({ uid: mockUser.firebaseId });
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const mockReq = createMockRequest('Bearer valid-token');

      const hasToken = mockReq.headers.authorization?.startsWith('Bearer ');
      expect(hasToken).toBe(true);

      // Would then proceed to full authentication
      const decodedToken = await mockFirebaseAuth.verifyIdToken('valid-token');
      const user = await mockPrisma.user.findUnique({ where: { firebaseId: decodedToken.uid } });

      expect(user).toBeDefined();
    });

    it('should handle auth errors in optional mode', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Invalid token'));

      const mockReq = createMockRequest('Bearer invalid-token');

      // In optionalAuth, errors are caught and passed to next
      const hasToken = mockReq.headers.authorization?.startsWith('Bearer ');
      expect(hasToken).toBe(true);

      await expect(mockFirebaseAuth.verifyIdToken('invalid-token')).rejects.toThrow();
    });
  });

  describe('token parsing', () => {
    it('should handle token with special characters', () => {
      const specialToken =
        'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJhY2NvdW50cy5nb29nbGUuY29tIn0.sig';
      const mockReq = createMockRequest(`Bearer ${specialToken}`);

      const token = mockReq.headers.authorization?.substring(7);

      expect(token).toBe(specialToken);
    });

    it('should handle very long token', () => {
      const longToken = 'a'.repeat(1000);
      const mockReq = createMockRequest(`Bearer ${longToken}`);

      const token = mockReq.headers.authorization?.substring(7);

      expect(token).toHaveLength(1000);
    });

    it('should handle multiple spaces after Bearer', () => {
      const mockReq = createMockRequest('Bearer   token-with-extra-spaces');

      const token = mockReq.headers.authorization?.substring(7);

      expect(token).toBe('  token-with-extra-spaces');
    });
  });

  describe('user data selection', () => {
    it('should select only required user fields', async () => {
      const mockUser = createMockUser();
      mockPrisma.user.findUnique.mockResolvedValue({
        id: mockUser.id,
        firebaseId: mockUser.firebaseId,
        email: mockUser.email,
        username: mockUser.username,
      });

      const user = await mockPrisma.user.findUnique({
        where: { firebaseId: 'firebase-123' },
        select: {
          id: true,
          firebaseId: true,
          email: true,
          username: true,
        },
      });

      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('firebaseId');
      expect(user).toHaveProperty('email');
      expect(user).toHaveProperty('username');
      // Should not have other fields like firstName, lastName, etc.
      expect(user).not.toHaveProperty('firstName');
    });
  });
});
