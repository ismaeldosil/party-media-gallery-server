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
  coverImageUrl: null,
  startsAt: new Date(Date.now() + 86400000),
  endsAt: null,
  status: 'PLANNED',
  isPrivate: false,
  accessCode: null,
  maxAttendees: null,
  attendeesCount: 1,
  mediaCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  host: mockUser,
  venue: null,
  tags: [],
};

const mockAttendee = {
  id: 'attendee-123',
  partyId: 'party-123',
  userId: 'user-123',
  role: 'HOST',
  status: 'GOING',
  joinedAt: new Date(),
  user: mockUser,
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
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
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
      delete: vi.fn(),
      count: vi.fn(),
    },
    mediaContent: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    venue: {
      upsert: vi.fn(),
    },
    $transaction: vi.fn((callback) => {
      if (typeof callback === 'function') {
        return callback({
          partyEvent: {
            create: vi.fn().mockResolvedValue(mockParty),
            update: vi.fn().mockResolvedValue(mockParty),
          },
          partyAttendee: {
            create: vi.fn().mockResolvedValue(mockAttendee),
            delete: vi.fn().mockResolvedValue(mockAttendee),
          },
          venue: {
            upsert: vi.fn(),
          },
        });
      }
      return Promise.all(callback);
    }),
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
import { partiesRouter } from '../src/routes/parties/index.js';

describe('Parties Routes', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/v1/parties', partiesRouter);
    app.use(errorHandler);
    vi.clearAllMocks();
  });

  describe('GET /api/v1/parties', () => {
    it('should return list of parties', async () => {
      vi.mocked(prisma.partyEvent.findMany).mockResolvedValue([mockParty]);
      vi.mocked(prisma.partyEvent.count).mockResolvedValue(1);

      const response = await request(app).get('/api/v1/parties');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should support pagination', async () => {
      vi.mocked(prisma.partyEvent.findMany).mockResolvedValue([mockParty]);
      vi.mocked(prisma.partyEvent.count).mockResolvedValue(100);

      const response = await request(app)
        .get('/api/v1/parties')
        .query({ page: 2, limit: 10 });

      expect(response.status).toBe(200);
      expect(response.body.meta).toBeDefined();
      expect(response.body.meta.page).toBe(2);
    });

    it('should filter by status', async () => {
      vi.mocked(prisma.partyEvent.findMany).mockResolvedValue([mockParty]);
      vi.mocked(prisma.partyEvent.count).mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/parties')
        .query({ status: 'PLANNED' });

      expect(response.status).toBe(200);
      expect(prisma.partyEvent.findMany).toHaveBeenCalled();
    });

    it('should filter by hostId', async () => {
      vi.mocked(prisma.partyEvent.findMany).mockResolvedValue([mockParty]);
      vi.mocked(prisma.partyEvent.count).mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/parties')
        .query({ hostId: 'user-123' });

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/v1/parties', () => {
    const validPartyData = {
      title: 'New Test Party',
      description: 'A great party',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      isPrivate: false,
    };

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/parties')
        .send(validPartyData);

      expect(response.status).toBe(401);
    });

    it('should return 400 for invalid title', async () => {
      const response = await request(app)
        .post('/api/v1/parties')
        .set('Authorization', 'Bearer valid-token')
        .send({
          ...validPartyData,
          title: 'AB', // too short
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing startsAt', async () => {
      const response = await request(app)
        .post('/api/v1/parties')
        .set('Authorization', 'Bearer valid-token')
        .send({
          title: 'Test Party',
          description: 'Missing date',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/parties/:id', () => {
    it('should return party by id', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findUnique).mockResolvedValue(null);

      const response = await request(app).get('/api/v1/parties/party-123');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.party).toBeDefined();
    });

    it('should return 404 for non-existent party', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(null);

      const response = await request(app).get('/api/v1/parties/nonexistent');

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/v1/parties/:id', () => {
    it('should update party successfully', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyEvent.update).mockResolvedValue({
        ...mockParty,
        title: 'Updated Title',
      });

      const response = await request(app)
        .put('/api/v1/parties/party-123')
        .set('Authorization', 'Bearer valid-token')
        .send({ title: 'Updated Title' });

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('updated');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .put('/api/v1/parties/party-123')
        .send({ title: 'Updated Title' });

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent party', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .put('/api/v1/parties/nonexistent')
        .set('Authorization', 'Bearer valid-token')
        .send({ title: 'Updated Title' });

      expect(response.status).toBe(404);
    });

    it('should return 403 when not the host', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue({
        ...mockParty,
        hostId: 'other-user',
      });

      const response = await request(app)
        .put('/api/v1/parties/party-123')
        .set('Authorization', 'Bearer valid-token')
        .send({ title: 'Updated Title' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/v1/parties/:id', () => {
    it('should delete party successfully', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyEvent.delete).mockResolvedValue(mockParty);

      const response = await request(app)
        .delete('/api/v1/parties/party-123')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app).delete('/api/v1/parties/party-123');

      expect(response.status).toBe(401);
    });

    it('should return 403 when not the host', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue({
        ...mockParty,
        hostId: 'other-user',
      });

      const response = await request(app)
        .delete('/api/v1/parties/party-123')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/v1/parties/:id/join', () => {
    it('should join party successfully', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/parties/party-123/join')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('Joined');
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/parties/party-123/join');

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent party', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/parties/nonexistent/join')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/v1/parties/:id/leave', () => {
    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/parties/party-123/leave');

      expect(response.status).toBe(401);
    });

    it('should return 404 when party not found', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/parties/nonexistent/leave')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/v1/parties/:id/attendees', () => {
    it('should return party attendees', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findMany).mockResolvedValue([mockAttendee]);
      vi.mocked(prisma.partyAttendee.count).mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/parties/party-123/attendees');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should support pagination', async () => {
      vi.mocked(prisma.partyEvent.findUnique).mockResolvedValue(mockParty);
      vi.mocked(prisma.partyAttendee.findMany).mockResolvedValue([mockAttendee]);
      vi.mocked(prisma.partyAttendee.count).mockResolvedValue(100);

      const response = await request(app)
        .get('/api/v1/parties/party-123/attendees')
        .query({ page: 2, limit: 10 });

      expect(response.status).toBe(200);
      expect(response.body.meta.page).toBe(2);
    });
  });

  describe('POST /api/v1/parties/join-by-code', () => {
    it('should return 400 when no access code provided', async () => {
      const response = await request(app)
        .post('/api/v1/parties/join-by-code')
        .set('Authorization', 'Bearer valid-token')
        .send({});

      expect(response.status).toBe(400);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .post('/api/v1/parties/join-by-code')
        .send({ accessCode: 'ABC123' });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/parties/:id/media', () => {
    it('should return party media', async () => {
      vi.mocked(prisma.mediaContent.findMany).mockResolvedValue([]);
      vi.mocked(prisma.mediaContent.count).mockResolvedValue(0);

      const response = await request(app)
        .get('/api/v1/parties/party-123/media');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should filter by mediaType', async () => {
      vi.mocked(prisma.mediaContent.findMany).mockResolvedValue([]);
      vi.mocked(prisma.mediaContent.count).mockResolvedValue(0);

      const response = await request(app)
        .get('/api/v1/parties/party-123/media')
        .query({ mediaType: 'PHOTO' });

      expect(response.status).toBe(200);
    });

    it('should filter by mood', async () => {
      vi.mocked(prisma.mediaContent.findMany).mockResolvedValue([]);
      vi.mocked(prisma.mediaContent.count).mockResolvedValue(0);

      const response = await request(app)
        .get('/api/v1/parties/party-123/media')
        .query({ mood: 'HYPE' });

      expect(response.status).toBe(200);
    });
  });
});
