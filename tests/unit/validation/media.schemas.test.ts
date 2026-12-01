import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Media schemas for testing
const mediaTypeEnum = z.enum(['PHOTO', 'VIDEO', 'AUDIO']);
const moodEnum = z.enum(['HYPE', 'CHILL', 'WILD', 'ROMANTIC', 'CRAZY', 'ELEGANT']);

const requestUploadUrlSchema = z.object({
  partyId: z.string().uuid(),
  mediaType: mediaTypeEnum,
  contentType: z.string().min(1),
  fileName: z.string().optional(),
});

const confirmUploadSchema = z.object({
  filePath: z.string().min(1),
  partyId: z.string().uuid(),
  mediaType: mediaTypeEnum,
  mood: moodEnum.optional(),
  caption: z.string().max(500).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().int().positive().optional(),
});

const listMediaSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  mediaType: mediaTypeEnum.optional(),
  mood: moodEnum.optional(),
  uploaderId: z.string().uuid().optional(),
});

describe('Media Schemas', () => {
  describe('requestUploadUrlSchema', () => {
    const validData = {
      partyId: '550e8400-e29b-41d4-a716-446655440000',
      mediaType: 'PHOTO',
      contentType: 'image/jpeg',
    };

    it('should accept valid upload URL request', () => {
      const result = requestUploadUrlSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should accept with optional fileName', () => {
      const result = requestUploadUrlSchema.safeParse({
        ...validData,
        fileName: 'photo.jpg',
      });
      expect(result.success).toBe(true);
    });

    describe('partyId validation', () => {
      it('should reject non-UUID partyId', () => {
        const result = requestUploadUrlSchema.safeParse({
          ...validData,
          partyId: 'not-a-uuid',
        });
        expect(result.success).toBe(false);
      });

      it('should reject missing partyId', () => {
        const { partyId, ...data } = validData;
        const result = requestUploadUrlSchema.safeParse(data);
        expect(result.success).toBe(false);
      });
    });

    describe('mediaType validation', () => {
      it('should accept PHOTO', () => {
        const result = requestUploadUrlSchema.safeParse({ ...validData, mediaType: 'PHOTO' });
        expect(result.success).toBe(true);
      });

      it('should accept VIDEO', () => {
        const result = requestUploadUrlSchema.safeParse({ ...validData, mediaType: 'VIDEO' });
        expect(result.success).toBe(true);
      });

      it('should accept AUDIO', () => {
        const result = requestUploadUrlSchema.safeParse({ ...validData, mediaType: 'AUDIO' });
        expect(result.success).toBe(true);
      });

      it('should reject invalid mediaType', () => {
        const result = requestUploadUrlSchema.safeParse({ ...validData, mediaType: 'DOCUMENT' });
        expect(result.success).toBe(false);
      });
    });

    describe('contentType validation', () => {
      it('should accept valid content type', () => {
        const contentTypes = ['image/jpeg', 'image/png', 'video/mp4', 'audio/mpeg'];
        contentTypes.forEach((contentType) => {
          const result = requestUploadUrlSchema.safeParse({ ...validData, contentType });
          expect(result.success).toBe(true);
        });
      });

      it('should reject empty contentType', () => {
        const result = requestUploadUrlSchema.safeParse({ ...validData, contentType: '' });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('confirmUploadSchema', () => {
    const validData = {
      filePath: 'parties/party-123/media/photo/uuid.jpg',
      partyId: '550e8400-e29b-41d4-a716-446655440000',
      mediaType: 'PHOTO',
    };

    it('should accept valid confirm upload data', () => {
      const result = confirmUploadSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should accept with all optional fields', () => {
      const fullData = {
        ...validData,
        mood: 'HYPE',
        caption: 'Great party!',
        width: 1920,
        height: 1080,
      };
      const result = confirmUploadSchema.safeParse(fullData);
      expect(result.success).toBe(true);
    });

    it('should accept video with duration', () => {
      const result = confirmUploadSchema.safeParse({
        ...validData,
        mediaType: 'VIDEO',
        duration: 120,
      });
      expect(result.success).toBe(true);
    });

    describe('mood validation', () => {
      it('should accept all valid moods', () => {
        const moods = ['HYPE', 'CHILL', 'WILD', 'ROMANTIC', 'CRAZY', 'ELEGANT'];
        moods.forEach((mood) => {
          const result = confirmUploadSchema.safeParse({ ...validData, mood });
          expect(result.success).toBe(true);
        });
      });

      it('should reject invalid mood', () => {
        const result = confirmUploadSchema.safeParse({ ...validData, mood: 'BORING' });
        expect(result.success).toBe(false);
      });
    });

    describe('caption validation', () => {
      it('should accept caption up to 500 characters', () => {
        const result = confirmUploadSchema.safeParse({
          ...validData,
          caption: 'A'.repeat(500),
        });
        expect(result.success).toBe(true);
      });

      it('should reject caption longer than 500 characters', () => {
        const result = confirmUploadSchema.safeParse({
          ...validData,
          caption: 'A'.repeat(501),
        });
        expect(result.success).toBe(false);
      });
    });

    describe('dimensions validation', () => {
      it('should accept positive width and height', () => {
        const result = confirmUploadSchema.safeParse({
          ...validData,
          width: 1920,
          height: 1080,
        });
        expect(result.success).toBe(true);
      });

      it('should reject zero width', () => {
        const result = confirmUploadSchema.safeParse({ ...validData, width: 0 });
        expect(result.success).toBe(false);
      });

      it('should reject negative height', () => {
        const result = confirmUploadSchema.safeParse({ ...validData, height: -100 });
        expect(result.success).toBe(false);
      });
    });

    describe('duration validation', () => {
      it('should accept positive duration', () => {
        const result = confirmUploadSchema.safeParse({ ...validData, duration: 120 });
        expect(result.success).toBe(true);
      });

      it('should reject zero duration', () => {
        const result = confirmUploadSchema.safeParse({ ...validData, duration: 0 });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('listMediaSchema', () => {
    it('should accept empty query with defaults', () => {
      const result = listMediaSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
      }
    });

    it('should coerce string numbers', () => {
      const result = listMediaSchema.safeParse({ page: '3', limit: '30' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(3);
        expect(result.data.limit).toBe(30);
      }
    });

    it('should accept mediaType filter', () => {
      const result = listMediaSchema.safeParse({ mediaType: 'VIDEO' });
      expect(result.success).toBe(true);
    });

    it('should accept mood filter', () => {
      const result = listMediaSchema.safeParse({ mood: 'WILD' });
      expect(result.success).toBe(true);
    });

    it('should accept uploaderId filter', () => {
      const result = listMediaSchema.safeParse({
        uploaderId: '550e8400-e29b-41d4-a716-446655440000',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid uploaderId', () => {
      const result = listMediaSchema.safeParse({ uploaderId: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });

    it('should reject limit over 100', () => {
      const result = listMediaSchema.safeParse({ limit: 101 });
      expect(result.success).toBe(false);
    });
  });
});
