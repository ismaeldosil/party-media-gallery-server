import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Party schemas for testing
const venueSchema = z
  .object({
    name: z.string().min(1).max(200),
    address: z.string().max(500).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    placeId: z.string().optional(),
  })
  .optional();

const createPartySchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must be at most 100 characters'),
  description: z.string().max(2000).optional(),
  coverImageUrl: z.string().url().optional(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().optional(),
  isPrivate: z.boolean().default(false),
  maxAttendees: z.number().int().positive().optional(),
  venue: venueSchema,
  tags: z.array(z.string()).max(10).optional(),
});

const updatePartySchema = createPartySchema.partial();

const listPartiesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['PLANNED', 'LIVE', 'ENDED', 'CANCELLED']).optional(),
  hostId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
  upcoming: z.coerce.boolean().optional(),
});

describe('Party Schemas', () => {
  describe('createPartySchema', () => {
    const validData = {
      title: 'Test Party',
      description: 'A fun party',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      isPrivate: false,
    };

    it('should accept valid party data', () => {
      const result = createPartySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should accept party with all optional fields', () => {
      const fullData = {
        ...validData,
        coverImageUrl: 'https://example.com/cover.jpg',
        endsAt: new Date(Date.now() + 90000000).toISOString(),
        maxAttendees: 100,
        venue: {
          name: 'Test Venue',
          address: '123 Test St',
          latitude: 40.7128,
          longitude: -74.006,
        },
        tags: ['music', 'dance'],
      };

      const result = createPartySchema.safeParse(fullData);
      expect(result.success).toBe(true);
    });

    describe('title validation', () => {
      it('should reject title shorter than 3 characters', () => {
        const result = createPartySchema.safeParse({ ...validData, title: 'AB' });
        expect(result.success).toBe(false);
      });

      it('should reject title longer than 100 characters', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          title: 'A'.repeat(101),
        });
        expect(result.success).toBe(false);
      });

      it('should accept title with exactly 3 characters', () => {
        const result = createPartySchema.safeParse({ ...validData, title: 'ABC' });
        expect(result.success).toBe(true);
      });
    });

    describe('description validation', () => {
      it('should reject description longer than 2000 characters', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          description: 'A'.repeat(2001),
        });
        expect(result.success).toBe(false);
      });

      it('should accept empty description', () => {
        const { description, ...data } = validData;
        const result = createPartySchema.safeParse(data);
        expect(result.success).toBe(true);
      });
    });

    describe('coverImageUrl validation', () => {
      it('should accept valid URL', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          coverImageUrl: 'https://example.com/image.jpg',
        });
        expect(result.success).toBe(true);
      });

      it('should reject invalid URL', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          coverImageUrl: 'not-a-url',
        });
        expect(result.success).toBe(false);
      });
    });

    describe('startsAt validation', () => {
      it('should accept valid date string', () => {
        const result = createPartySchema.safeParse(validData);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.startsAt).toBeInstanceOf(Date);
        }
      });

      it('should reject invalid date', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          startsAt: 'invalid-date',
        });
        expect(result.success).toBe(false);
      });
    });

    describe('isPrivate validation', () => {
      it('should default to false when not provided', () => {
        const { isPrivate, ...data } = validData;
        const result = createPartySchema.safeParse(data);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.isPrivate).toBe(false);
        }
      });

      it('should accept true value', () => {
        const result = createPartySchema.safeParse({ ...validData, isPrivate: true });
        expect(result.success).toBe(true);
      });
    });

    describe('maxAttendees validation', () => {
      it('should accept positive integer', () => {
        const result = createPartySchema.safeParse({ ...validData, maxAttendees: 50 });
        expect(result.success).toBe(true);
      });

      it('should reject zero', () => {
        const result = createPartySchema.safeParse({ ...validData, maxAttendees: 0 });
        expect(result.success).toBe(false);
      });

      it('should reject negative number', () => {
        const result = createPartySchema.safeParse({ ...validData, maxAttendees: -1 });
        expect(result.success).toBe(false);
      });

      it('should reject non-integer', () => {
        const result = createPartySchema.safeParse({ ...validData, maxAttendees: 50.5 });
        expect(result.success).toBe(false);
      });
    });

    describe('venue validation', () => {
      it('should accept valid venue', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          venue: {
            name: 'Test Venue',
            latitude: 40.7128,
            longitude: -74.006,
          },
        });
        expect(result.success).toBe(true);
      });

      it('should reject latitude out of range', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          venue: {
            name: 'Test',
            latitude: 91,
            longitude: 0,
          },
        });
        expect(result.success).toBe(false);
      });

      it('should reject longitude out of range', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          venue: {
            name: 'Test',
            latitude: 0,
            longitude: 181,
          },
        });
        expect(result.success).toBe(false);
      });
    });

    describe('tags validation', () => {
      it('should accept up to 10 tags', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
        });
        expect(result.success).toBe(true);
      });

      it('should reject more than 10 tags', () => {
        const result = createPartySchema.safeParse({
          ...validData,
          tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
        });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('updatePartySchema', () => {
    it('should accept partial update data', () => {
      const result = updatePartySchema.safeParse({ title: 'Updated Title' });
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = updatePartySchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should still validate individual fields', () => {
      const result = updatePartySchema.safeParse({ title: 'AB' });
      expect(result.success).toBe(false);
    });
  });

  describe('listPartiesSchema', () => {
    it('should accept empty query with defaults', () => {
      const result = listPartiesSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
      }
    });

    it('should coerce string numbers to numbers', () => {
      const result = listPartiesSchema.safeParse({ page: '2', limit: '50' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(50);
      }
    });

    it('should reject limit greater than 100', () => {
      const result = listPartiesSchema.safeParse({ limit: '101' });
      expect(result.success).toBe(false);
    });

    it('should accept valid status values', () => {
      const statuses = ['PLANNED', 'LIVE', 'ENDED', 'CANCELLED'];
      statuses.forEach((status) => {
        const result = listPartiesSchema.safeParse({ status });
        expect(result.success).toBe(true);
      });
    });

    it('should reject invalid status value', () => {
      const result = listPartiesSchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });

    it('should accept valid UUID for hostId', () => {
      const result = listPartiesSchema.safeParse({
        hostId: '550e8400-e29b-41d4-a716-446655440000',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid UUID for hostId', () => {
      const result = listPartiesSchema.safeParse({ hostId: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });

    it('should coerce upcoming to boolean', () => {
      const result = listPartiesSchema.safeParse({ upcoming: 'true' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.upcoming).toBe(true);
      }
    });
  });
});
