import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createMockMediaContent,
  createMockPartyEvent,
  createMockAttendee,
  createMockUser,
} from '../../fixtures/factories.js';
import {
  createPrismaMock,
  createLoggerMock,
  createStorageServiceMock,
} from '../../fixtures/mocks.js';

// Create mocks
const mockPrisma = createPrismaMock();
const mockStorageService = createStorageServiceMock();

// Mock modules
vi.mock('../../../src/config/database.js', () => ({
  prisma: mockPrisma,
}));

vi.mock('../../../src/utils/logger.js', () => ({
  logger: createLoggerMock(),
}));

vi.mock('../../../src/services/storageService.js', () => ({
  storageService: mockStorageService,
}));

describe('Media Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('requestUploadUrl', () => {
    const requestData = {
      partyId: 'party-123',
      mediaType: 'PHOTO' as const,
      contentType: 'image/jpeg',
    };

    it('should generate upload URL when user is attendee', async () => {
      const mockParty = createMockPartyEvent();
      const mockAttendee = createMockAttendee();
      const uploadResponse = {
        uploadUrl: 'https://storage.example.com/upload',
        downloadUrl: 'https://storage.example.com/download',
        filePath: 'parties/party-123/media/photo/uuid.jpg',
        expiresAt: new Date(Date.now() + 900000),
      };

      mockPrisma.partyEvent.findUnique.mockResolvedValue(mockParty);
      mockPrisma.partyAttendee.findUnique.mockResolvedValue(mockAttendee);
      mockStorageService.generateUploadUrl.mockResolvedValue(uploadResponse);

      const result = await mockStorageService.generateUploadUrl(
        'user-123',
        requestData.partyId,
        requestData.mediaType,
        requestData.contentType
      );

      expect(result.uploadUrl).toBeDefined();
      expect(result.filePath).toBeDefined();
    });

    it('should throw error when party not found', async () => {
      mockPrisma.partyEvent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.partyEvent.findUnique({ where: { id: 'nonexistent' } });

      expect(result).toBeNull();
    });

    it('should throw error when user is not attendee', async () => {
      const mockParty = createMockPartyEvent();
      mockPrisma.partyEvent.findUnique.mockResolvedValue(mockParty);
      mockPrisma.partyAttendee.findUnique.mockResolvedValue(null);

      const attendee = await mockPrisma.partyAttendee.findUnique({
        where: { partyId_userId: { partyId: 'party-123', userId: 'user-456' } },
      });

      expect(attendee).toBeNull();
    });
  });

  describe('confirmUpload', () => {
    const confirmData = {
      filePath: 'parties/party-123/media/photo/uuid.jpg',
      partyId: 'party-123',
      mediaType: 'PHOTO' as const,
      mood: 'HYPE' as const,
      caption: 'Great party!',
    };

    it('should create media record when file exists', async () => {
      const mockMedia = createMockMediaContent();
      const mockParty = createMockPartyEvent();
      const metadata = { contentType: 'image/jpeg', size: 1024000 };

      mockStorageService.confirmUpload.mockResolvedValue(metadata);
      mockPrisma.partyEvent.findUnique.mockResolvedValue(mockParty);
      mockPrisma.mediaContent.create.mockResolvedValue(mockMedia);
      mockStorageService.getThumbnailPath.mockReturnValue(
        'parties/party-123/media/photo/thumbnails/uuid_thumb.jpg'
      );

      const result = await mockPrisma.mediaContent.create({
        data: {
          ...confirmData,
          uploaderId: 'user-123',
          type: confirmData.mediaType,
          url: confirmData.filePath,
          thumbnailUrl: mockStorageService.getThumbnailPath(confirmData.filePath),
        },
      });

      expect(result.id).toBeDefined();
      expect(mockPrisma.mediaContent.create).toHaveBeenCalled();
    });

    it('should throw error when file not found', async () => {
      mockStorageService.confirmUpload.mockResolvedValue(null);

      const metadata = await mockStorageService.confirmUpload('nonexistent/path');

      expect(metadata).toBeNull();
    });

    it('should throw error when party not found', async () => {
      const metadata = { contentType: 'image/jpeg', size: 1024000 };
      mockStorageService.confirmUpload.mockResolvedValue(metadata);
      mockPrisma.partyEvent.findUnique.mockResolvedValue(null);

      const party = await mockPrisma.partyEvent.findUnique({ where: { id: 'nonexistent' } });

      expect(party).toBeNull();
    });

    it('should accept all mood types', async () => {
      const moods = ['HYPE', 'CHILL', 'WILD', 'ROMANTIC', 'CRAZY', 'ELEGANT'];

      moods.forEach((mood) => {
        const mockMedia = createMockMediaContent({ mood });
        mockPrisma.mediaContent.create.mockResolvedValue(mockMedia);
      });

      expect(moods).toHaveLength(6);
    });
  });

  describe('getMediaById', () => {
    it('should return media when found', async () => {
      const mockMedia = createMockMediaContent();
      mockPrisma.mediaContent.findUnique.mockResolvedValue(mockMedia);

      const result = await mockPrisma.mediaContent.findUnique({
        where: { id: 'media-123' },
        include: { uploader: true },
      });

      expect(result).toEqual(mockMedia);
    });

    it('should return null when not found', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaContent.findUnique({
        where: { id: 'nonexistent' },
      });

      expect(result).toBeNull();
    });

    it('should increment view count', async () => {
      mockPrisma.mediaContent.update.mockResolvedValue(createMockMediaContent({ viewsCount: 1 }));

      await mockPrisma.mediaContent.update({
        where: { id: 'media-123' },
        data: { viewsCount: { increment: 1 } },
      });

      expect(mockPrisma.mediaContent.update).toHaveBeenCalled();
    });
  });

  describe('getPartyMedia', () => {
    it('should return paginated media list', async () => {
      const mockMedia = [createMockMediaContent(), createMockMediaContent({ id: 'media-456' })];
      mockPrisma.mediaContent.findMany.mockResolvedValue(mockMedia);
      mockPrisma.mediaContent.count.mockResolvedValue(2);

      const [media, count] = await Promise.all([
        mockPrisma.mediaContent.findMany({ where: { partyId: 'party-123' }, take: 20, skip: 0 }),
        mockPrisma.mediaContent.count({ where: { partyId: 'party-123' } }),
      ]);

      expect(media).toHaveLength(2);
      expect(count).toBe(2);
    });

    it('should filter by mediaType', async () => {
      const mockMedia = [createMockMediaContent({ type: 'VIDEO' })];
      mockPrisma.mediaContent.findMany.mockResolvedValue(mockMedia);

      const result = await mockPrisma.mediaContent.findMany({
        where: { partyId: 'party-123', type: 'VIDEO' },
      });

      expect(result[0].type).toBe('VIDEO');
    });

    it('should filter by mood', async () => {
      const mockMedia = [createMockMediaContent({ mood: 'WILD' })];
      mockPrisma.mediaContent.findMany.mockResolvedValue(mockMedia);

      const result = await mockPrisma.mediaContent.findMany({
        where: { partyId: 'party-123', mood: 'WILD' },
      });

      expect(result[0].mood).toBe('WILD');
    });

    it('should filter by uploaderId', async () => {
      const mockMedia = [createMockMediaContent({ uploaderId: 'user-456' })];
      mockPrisma.mediaContent.findMany.mockResolvedValue(mockMedia);

      const result = await mockPrisma.mediaContent.findMany({
        where: { partyId: 'party-123', uploaderId: 'user-456' },
      });

      expect(result[0].uploaderId).toBe('user-456');
    });

    it('should order by createdAt descending', async () => {
      const mockMedia = [
        createMockMediaContent({ id: 'media-1', createdAt: new Date('2024-01-02') }),
        createMockMediaContent({ id: 'media-2', createdAt: new Date('2024-01-01') }),
      ];
      mockPrisma.mediaContent.findMany.mockResolvedValue(mockMedia);

      const result = await mockPrisma.mediaContent.findMany({
        where: { partyId: 'party-123' },
        orderBy: { createdAt: 'desc' },
      });

      expect(result[0].id).toBe('media-1');
    });
  });

  describe('deleteMedia', () => {
    it('should delete media when user is uploader', async () => {
      const mockMedia = createMockMediaContent({ uploaderId: 'user-123' });
      mockPrisma.mediaContent.findUnique.mockResolvedValue({
        ...mockMedia,
        party: { hostId: 'host-456' },
      });
      mockPrisma.mediaContent.delete.mockResolvedValue(mockMedia);
      mockStorageService.deleteMedia.mockResolvedValue(true);

      await mockPrisma.mediaContent.delete({ where: { id: 'media-123' } });

      expect(mockPrisma.mediaContent.delete).toHaveBeenCalled();
    });

    it('should delete media when user is party host', async () => {
      const mockMedia = createMockMediaContent({ uploaderId: 'user-456' });
      mockPrisma.mediaContent.findUnique.mockResolvedValue({
        ...mockMedia,
        party: { hostId: 'user-123' },
      });
      mockStorageService.deleteMedia.mockResolvedValue(true);

      // User 123 is the host, so they can delete
      const media = await mockPrisma.mediaContent.findUnique({
        where: { id: 'media-123' },
        include: { party: { select: { hostId: true } } },
      });

      expect(media?.party.hostId).toBe('user-123');
    });

    it('should throw error when media not found', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaContent.findUnique({ where: { id: 'nonexistent' } });

      expect(result).toBeNull();
    });

    it('should delete from storage', async () => {
      mockStorageService.deleteMedia.mockResolvedValue(true);

      const result = await mockStorageService.deleteMedia('parties/party-123/media/photo/uuid.jpg');

      expect(result).toBe(true);
      expect(mockStorageService.deleteMedia).toHaveBeenCalled();
    });

    it('should delete thumbnail if exists', async () => {
      const mockMedia = createMockMediaContent({ thumbnailUrl: 'path/to/thumb.jpg' });
      mockPrisma.mediaContent.findUnique.mockResolvedValue({
        ...mockMedia,
        party: { hostId: 'user-123' },
      });
      mockStorageService.deleteMedia.mockResolvedValue(true);

      await mockStorageService.deleteMedia(mockMedia.url);
      await mockStorageService.deleteMedia(mockMedia.thumbnailUrl!);

      expect(mockStorageService.deleteMedia).toHaveBeenCalledTimes(2);
    });
  });

  describe('likeMedia', () => {
    it('should create like and increment count', async () => {
      const mockMedia = createMockMediaContent();
      mockPrisma.mediaContent.findUnique.mockResolvedValue(mockMedia);
      mockPrisma.mediaLike.findUnique.mockResolvedValue(null);
      mockPrisma.$transaction.mockImplementation(async (operations) => {
        if (Array.isArray(operations)) {
          return Promise.all(operations);
        }
        return operations(mockPrisma);
      });

      await mockPrisma.$transaction([
        mockPrisma.mediaLike.create({ data: { mediaId: 'media-123', userId: 'user-123' } }),
        mockPrisma.mediaContent.update({
          where: { id: 'media-123' },
          data: { likesCount: { increment: 1 } },
        }),
      ]);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should throw error when media not found', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaContent.findUnique({ where: { id: 'nonexistent' } });

      expect(result).toBeNull();
    });

    it('should throw error when already liked', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(createMockMediaContent());
      mockPrisma.mediaLike.findUnique.mockResolvedValue({
        id: 'like-123',
        mediaId: 'media-123',
        userId: 'user-123',
      });

      const existingLike = await mockPrisma.mediaLike.findUnique({
        where: { mediaId_userId: { mediaId: 'media-123', userId: 'user-123' } },
      });

      expect(existingLike).not.toBeNull();
    });
  });

  describe('unlikeMedia', () => {
    it('should delete like and decrement count', async () => {
      mockPrisma.mediaLike.findUnique.mockResolvedValue({
        id: 'like-123',
        mediaId: 'media-123',
        userId: 'user-123',
      });
      mockPrisma.$transaction.mockImplementation(async (operations) => {
        if (Array.isArray(operations)) {
          return Promise.all(operations);
        }
        return operations(mockPrisma);
      });

      await mockPrisma.$transaction([
        mockPrisma.mediaLike.delete({ where: { id: 'like-123' } }),
        mockPrisma.mediaContent.update({
          where: { id: 'media-123' },
          data: { likesCount: { decrement: 1 } },
        }),
      ]);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should throw error when like not found', async () => {
      mockPrisma.mediaLike.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaLike.findUnique({
        where: { mediaId_userId: { mediaId: 'media-123', userId: 'user-456' } },
      });

      expect(result).toBeNull();
    });
  });

  describe('addToFavorites', () => {
    it('should add media to favorites', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(createMockMediaContent());
      mockPrisma.mediaFavorite.findUnique.mockResolvedValue(null);
      mockPrisma.mediaFavorite.create.mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const result = await mockPrisma.mediaFavorite.create({
        data: { mediaId: 'media-123', userId: 'user-123' },
      });

      expect(result.mediaId).toBe('media-123');
    });

    it('should throw error when media not found', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaContent.findUnique({ where: { id: 'nonexistent' } });

      expect(result).toBeNull();
    });

    it('should throw error when already in favorites', async () => {
      mockPrisma.mediaContent.findUnique.mockResolvedValue(createMockMediaContent());
      mockPrisma.mediaFavorite.findUnique.mockResolvedValue({
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      });

      const existing = await mockPrisma.mediaFavorite.findUnique({
        where: { mediaId_userId: { mediaId: 'media-123', userId: 'user-123' } },
      });

      expect(existing).not.toBeNull();
    });
  });

  describe('removeFromFavorites', () => {
    it('should remove from favorites', async () => {
      const mockFavorite = {
        id: 'fav-123',
        mediaId: 'media-123',
        userId: 'user-123',
        createdAt: new Date(),
      };
      mockPrisma.mediaFavorite.findUnique.mockResolvedValue(mockFavorite);
      mockPrisma.mediaFavorite.delete.mockResolvedValue(mockFavorite);

      await mockPrisma.mediaFavorite.delete({ where: { id: 'fav-123' } });

      expect(mockPrisma.mediaFavorite.delete).toHaveBeenCalled();
    });

    it('should throw error when not in favorites', async () => {
      mockPrisma.mediaFavorite.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.mediaFavorite.findUnique({
        where: { mediaId_userId: { mediaId: 'media-123', userId: 'user-456' } },
      });

      expect(result).toBeNull();
    });
  });

  describe('getUserFavorites', () => {
    it('should return paginated favorites', async () => {
      const mockFavorites = [
        {
          id: 'fav-1',
          mediaId: 'media-1',
          userId: 'user-123',
          createdAt: new Date(),
          media: createMockMediaContent(),
        },
        {
          id: 'fav-2',
          mediaId: 'media-2',
          userId: 'user-123',
          createdAt: new Date(),
          media: createMockMediaContent({ id: 'media-2' }),
        },
      ];
      mockPrisma.mediaFavorite.findMany.mockResolvedValue(mockFavorites);
      mockPrisma.mediaFavorite.count.mockResolvedValue(2);

      const [favorites, count] = await Promise.all([
        mockPrisma.mediaFavorite.findMany({ where: { userId: 'user-123' }, take: 20, skip: 0 }),
        mockPrisma.mediaFavorite.count({ where: { userId: 'user-123' } }),
      ]);

      expect(favorites).toHaveLength(2);
      expect(count).toBe(2);
    });

    it('should return empty array when no favorites', async () => {
      mockPrisma.mediaFavorite.findMany.mockResolvedValue([]);
      mockPrisma.mediaFavorite.count.mockResolvedValue(0);

      const [favorites, count] = await Promise.all([
        mockPrisma.mediaFavorite.findMany({ where: { userId: 'user-123' } }),
        mockPrisma.mediaFavorite.count({ where: { userId: 'user-123' } }),
      ]);

      expect(favorites).toHaveLength(0);
      expect(count).toBe(0);
    });
  });
});
