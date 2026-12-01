/**
 * Centralized Mocks for Testing
 */

import { vi } from 'vitest';
import { createMockUser, createMockDecodedToken } from './factories.js';

// Prisma Mock
export const createPrismaMock = () => ({
  user: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  partyEvent: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  partyAttendee: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  mediaContent: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  mediaLike: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  mediaFavorite: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  chatRoom: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  chatMessage: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  venue: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
  },
  tag: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    upsert: vi.fn(),
  },
  partyTag: {
    create: vi.fn(),
    upsert: vi.fn(),
  },
  userFollow: {
    findFirst: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  $transaction: vi.fn((callback) => {
    if (typeof callback === 'function') {
      return callback(createPrismaMock());
    }
    return Promise.all(callback);
  }),
  $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  $disconnect: vi.fn(),
});

// Firebase Auth Mock
export const createFirebaseAuthMock = (overrides = {}) => ({
  verifyIdToken: vi.fn().mockResolvedValue(createMockDecodedToken(overrides)),
});

// Firebase Storage Mock
export const createFirebaseStorageMock = () => ({
  bucket: vi.fn(() => ({
    file: vi.fn(() => ({
      getSignedUrl: vi.fn().mockResolvedValue(['https://storage.googleapis.com/signed-url']),
      exists: vi.fn().mockResolvedValue([true]),
      getMetadata: vi.fn().mockResolvedValue([{ contentType: 'image/jpeg', size: 1024000 }]),
      delete: vi.fn().mockResolvedValue(undefined),
    })),
  })),
});

// Redis Mock
export const createRedisMock = () => ({
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  ping: vi.fn().mockResolvedValue('PONG'),
  quit: vi.fn(),
  on: vi.fn(),
});

// Logger Mock
export const createLoggerMock = () => ({
  info: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
});

// Express Request Mock
export const createRequestMock = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  headers: {},
  user: undefined,
  ...overrides,
});

// Express Response Mock
export const createResponseMock = () => {
  const res: any = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
    setHeader: vi.fn().mockReturnThis(),
  };
  return res;
};

// Express Next Function Mock
export const createNextMock = () => vi.fn();

// Authenticated Request Mock
export const createAuthenticatedRequestMock = (overrides = {}) =>
  createRequestMock({
    user: {
      id: 'user-123',
      firebaseId: 'firebase-uid-123',
      email: 'test@example.com',
      username: 'testuser',
    },
    headers: {
      authorization: 'Bearer valid-token',
    },
    ...overrides,
  });

// Storage Service Mock
export const createStorageServiceMock = () => ({
  generateUploadUrl: vi.fn().mockResolvedValue({
    uploadUrl: 'https://storage.example.com/upload',
    downloadUrl: 'https://storage.example.com/download',
    filePath: 'parties/party-123/media/photo/uuid.jpg',
    expiresAt: new Date(Date.now() + 900000),
  }),
  confirmUpload: vi.fn().mockResolvedValue({ contentType: 'image/jpeg', size: 1024000 }),
  deleteMedia: vi.fn().mockResolvedValue(true),
  getThumbnailPath: vi.fn((path: string) => {
    const parts = path.split('/');
    const fileName = parts.pop() || '';
    const nameWithoutExt = fileName.split('.')[0];
    return [...parts, 'thumbnails', `${nameWithoutExt}_thumb.jpg`].join('/');
  }),
});

// Helper to setup common mocks
export const setupCommonMocks = () => {
  const prismaMock = createPrismaMock();
  const firebaseAuthMock = createFirebaseAuthMock();
  const loggerMock = createLoggerMock();

  return {
    prisma: prismaMock,
    firebaseAuth: firebaseAuthMock,
    logger: loggerMock,
    reset: () => {
      vi.clearAllMocks();
    },
  };
};
