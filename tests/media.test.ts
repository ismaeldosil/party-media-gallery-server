import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { type NextFunction, type Response } from 'express';

import { errorHandler } from '../src/middleware/errorHandler.js';
import type { AuthenticatedRequest } from '../src/middleware/authenticate.js';

// Mock data
const mockUser = {
  id: 'user-123',
  firebaseId: 'firebase-uid-123',
  email: 'test@example.com',
  username: 'testuser',
  firstName: 'Test',
  lastName: 'User',
  bio: 'Test bio',
  avatarUrl: null,
  followersCount: 0,
  followingCount: 0,
  isProfileComplete: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockParty = {
  id: 'party-123',
  hostId: 'user-123',
  title: 'Test Party',
  description: 'A fun test party',
  status: 'LIVE',
  isPrivate: false,
  attendeesCount: 5,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockMedia = {
  id: 'media-123',
  partyId: 'party-123',
  uploaderId: 'user-123',
  type: 'PHOTO',
  url: 'parties/party-123/media/photo/uuid.jpg',
  thumbnailUrl: 'parties/party-123/media/photo/thumbnails/uuid_thumb.jpg',
  mood: 'HYPE',
  caption: 'Great party!',
  duration: null,
  width: 1920,
  height: 1080,
  fileSize: 1024000,
  mimeType: 'image/jpeg',
  likesCount: 5,
  viewsCount: 100,
  createdAt: new Date(),
  updatedAt: new Date(),
  uploader: mockUser,
  party: mockParty,
};

const mockAttendee = {
  id: 'attendee-123',
  partyId: 'party-123',
  userId: 'user-123',
  role: 'ATTENDEE',
  status: 'GOING',
  joinedAt: new Date(),
};

// Mock Firebase
vi.mock('../src/config/firebase.js', () => ({
  getFirebaseAuth: vi.fn(() => ({
    verifyIdToken: vi.fn().mockResolvedValue({
      uid: 'firebase-uid-123',
      email: 'test@example.com',
    }),
  })),
}));

// Mock Prisma
vi.mock('../src/config/database.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
    partyEvent: {
      findUnique: vi.fn(),
    },
    partyAttendee: {
      findUnique: vi.fn(),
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
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    mediaFavorite: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn((operations) => {
      if (typeof operations === 'function') {
        return operations({
          mediaLike: {
            create: vi.fn(),
            delete: vi.fn(),
          },
          mediaContent: {
            update: vi.fn(),
          },
        });
      }
      return Promise.all(operations);
    }),
  },
}));

// Mock storage service
vi.mock('../src/services/storageService.js', () => ({
  storageService: {
    generateUploadUrl: vi.fn().mockResolvedValue({
      uploadUrl: 'https://storage.example.com/upload',
      downloadUrl: 'https://storage.example.com/download',
      filePath: 'parties/party-123/media/photo/uuid.jpg',
      expiresAt: new Date(Date.now() + 900000),
    }),
    confirmUpload: vi.fn().mockResolvedValue({
      contentType: 'image/jpeg',
      size: 1024000,
    }),
    deleteMedia: vi.fn().mockResolvedValue(true),
    getThumbnailPath: vi.fn().mockReturnValue('parties/party-123/media/photo/thumbnails/uuid_thumb.jpg'),
  },
}));

// Mock logger
vi.mock('../src/utils/logger.js', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// Mock authenticate middleware
vi.mock('../src/middleware/authenticate.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/middleware/authenticate.js')>();
  const { AppError } = await import('../src/middleware/errorHandler.js');
  return {
    ...original,
    authenticate: vi.fn((req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return next(new AppError('No token provided', 401));
      }
      req.user = {
        id: 'user-123',
        firebaseId: 'firebase-uid-123',
        email: 'test@example.com',
        username: 'testuser',
      };
      next();
    }),
  };
});

// Import mocked modules
import { prisma } from '../src/config/database.js';
import { mediaRouter } from '../src/routes/media/index.js';

describe('Media Routes', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/v1/media', mediaRouter);
    app.use(errorHandler);
    vi.clearAllMocks();
  });

  describe('POST /api/v1/media/upload-url', () => {
    const validUploadRequest = {
      partyId: 'party-123',
      mediaType: 'PHOTO',
      contentType: 'image/jpeg',
    };

    it('should generate upload URL successfully', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findUnique).mockResolvedValue(mockAttendee);

      const response = await request(app)
        .post('/api/v1/media/upload-url')
        .set('Authorization', 'Bearer valid-token')
        .send(validUploadRequest);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('uploadUrl');
      expect(response.body.data).toHaveProperty('filePath');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/media/upload-url')
        .send(validUploadRequest);

      expect(response.status).toBe(401);
    });

    it('should return 404 when party not found', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/media/upload-url')
        .set('Authorization', 'Bearer valid-token')
        .send(validUploadRequest);

      expect(response.status).toBe(404);
    });

    it('should return 403 when user is not attendee', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/media/upload-url')
        .set('Authorization', 'Bearer valid-token')
        .send(validUploadRequest);

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid mediaType', async () => {
      const response = await request(app)
        .post('/api/v1/media/upload-url')
        .set('Authorization', 'Bearer valid-token')
        .send({
          ...validUploadRequest,
          mediaType: 'INVALID',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/v1/media/confirm', () => {
    const validConfirmRequest = {
      filePath: 'parties/party-123/media/photo/uuid.jpg',
      partyId: 'party-123',
      mediaType: 'PHOTO',
      mood: 'HYPE',
      caption: 'Great photo!',
    };

    it('should confirm upload successfully', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.mediaContent.create).mockResolvedValue(mockMedia);

      const response = await request(app)
        .post('/api/v1/media/confirm')
        .set('Authorization', 'Bearer valid-token')
        .send(validConfirmRequest);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.media).toBeDefined();
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/media/confirm')
        .send(validConfirmRequest);

      expect(response.status).toBe(401);
    });

    it('should return 400 for invalid mood', async () => {
      const response = await request(app)
        .post('/api/v1/media/confirm')
        .set('Authorization', 'Bearer valid-token')
        .send({
          ...validConfirmRequest,
          mood: 'INVALID',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/media/:id', () => {
    it('should return media by id', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaContent.update).mockResolvedValue(mockMedia);

      const response = await request(app).get('/api/v1/media/media-123');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.media).toBeDefined();
    });

    it('should return 404 for non-existent media', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(null);

      const response = await request(app).get('/api/v1/media/nonexistent');

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/v1/media/:id', () => {
    it('should delete media when user is uploader', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaContent.delete).mockResolvedValue(mockMedia);

      const response = await request(app)
        .delete('/api/v1/media/media-123')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app).delete('/api/v1/media/media-123');

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent media', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .delete('/api/v1/media/nonexistent')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });

    it('should return 403 when not authorized', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue({
        ...mockMedia,
        uploaderId: 'other-user',
        party: { hostId: 'other-host' },
      });

      const response = await request(app)
        .delete('/api/v1/media/media-123')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/v1/media/:id/like', () => {
    it('should like media successfully', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaLike.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/media/media-123/like')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('liked');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app).post('/api/v1/media/media-123/like');

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent media', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/media/nonexistent/like')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });

    it('should return 400 when already liked', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaLike.findUnique).mockResolvedValue({
        id: 'like-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const response = await request(app)
        .post('/api/v1/media/media-123/like')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/v1/media/:id/like', () => {
    it('should unlike media successfully', async () => {
      vi.mocked(prisma.mediaLike.findUnique).mockResolvedValue({
        id: 'like-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const response = await request(app)
        .delete('/api/v1/media/media-123/like')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('unliked');
    });

    it('should return 404 when like not found', async () => {
      vi.mocked(prisma.mediaLike.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .delete('/api/v1/media/media-123/like')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/v1/media/:id/favorite', () => {
    it('should add to favorites successfully', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaFavorite.findUnique).mockResolvedValue(null);
      vi.mocked(prisma.mediaFavorite.create).mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const response = await request(app)
        .post('/api/v1/media/media-123/favorite')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('favorite');
    });

    it('should return 400 when already in favorites', async () => {
      vi.mocked(prisma.mediaContent.findUnique).mockResolvedValue(mockMedia);
      vi.mocked(prisma.mediaFavorite.findUnique).mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const response = await request(app)
        .post('/api/v1/media/media-123/favorite')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/v1/media/:id/favorite', () => {
    it('should remove from favorites successfully', async () => {
      vi.mocked(prisma.mediaFavorite.findUnique).mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });
      vi.mocked(prisma.mediaFavorite.delete).mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const response = await request(app)
        .delete('/api/v1/media/media-123/favorite')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
    });

    it('should return 404 when not in favorites', async () => {
      vi.mocked(prisma.mediaFavorite.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .delete('/api/v1/media/media-123/favorite')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/v1/media/favorites', () => {
    it('should return user favorites', async () => {
      vi.mocked(prisma.mediaFavorite.findMany).mockResolvedValue([
        {
          id: 'fav-123',
          mediaId: 'media-123',
          userId: 'user-123',
          createdAt: new Date(),
          media: mockMedia,
        },
      ]);
      vi.mocked(prisma.mediaFavorite.count).mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/media/favorites')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});
