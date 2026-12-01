import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Define schemas for testing (these should match your actual schemas)
const registerSchema = z.object({
  firebaseToken: z.string().min(1, 'Firebase token is required'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  bio: z.string().max(500, 'Bio must be at most 500 characters').optional(),
});

const loginSchema = z.object({
  firebaseToken: z.string().min(1, 'Firebase token is required'),
});

describe('Auth Schemas', () => {
  describe('registerSchema', () => {
    const validData = {
      firebaseToken: 'valid-firebase-token',
      username: 'testuser',
      firstName: 'Test',
      lastName: 'User',
      bio: 'Hello world',
    };

    it('should accept valid registration data', () => {
      const result = registerSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should accept registration without optional bio', () => {
      const { bio, ...dataWithoutBio } = validData;
      const result = registerSchema.safeParse(dataWithoutBio);
      expect(result.success).toBe(true);
    });

    describe('firebaseToken validation', () => {
      it('should reject empty firebaseToken', () => {
        const result = registerSchema.safeParse({ ...validData, firebaseToken: '' });
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].path).toContain('firebaseToken');
        }
      });

      it('should reject missing firebaseToken', () => {
        const { firebaseToken, ...data } = validData;
        const result = registerSchema.safeParse(data);
        expect(result.success).toBe(false);
      });
    });

    describe('username validation', () => {
      it('should reject username shorter than 3 characters', () => {
        const result = registerSchema.safeParse({ ...validData, username: 'ab' });
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toContain('3 characters');
        }
      });

      it('should reject username longer than 30 characters', () => {
        const result = registerSchema.safeParse({
          ...validData,
          username: 'a'.repeat(31),
        });
        expect(result.success).toBe(false);
      });

      it('should reject username with special characters', () => {
        const invalidUsernames = ['user@name', 'user.name', 'user-name', 'user name', 'user!name'];

        invalidUsernames.forEach((username) => {
          const result = registerSchema.safeParse({ ...validData, username });
          expect(result.success).toBe(false);
        });
      });

      it('should accept username with underscores', () => {
        const result = registerSchema.safeParse({ ...validData, username: 'test_user_123' });
        expect(result.success).toBe(true);
      });

      it('should accept username with numbers', () => {
        const result = registerSchema.safeParse({ ...validData, username: 'user123' });
        expect(result.success).toBe(true);
      });
    });

    describe('firstName validation', () => {
      it('should reject empty firstName', () => {
        const result = registerSchema.safeParse({ ...validData, firstName: '' });
        expect(result.success).toBe(false);
      });

      it('should reject missing firstName', () => {
        const { firstName, ...data } = validData;
        const result = registerSchema.safeParse(data);
        expect(result.success).toBe(false);
      });
    });

    describe('lastName validation', () => {
      it('should reject empty lastName', () => {
        const result = registerSchema.safeParse({ ...validData, lastName: '' });
        expect(result.success).toBe(false);
      });

      it('should reject missing lastName', () => {
        const { lastName, ...data } = validData;
        const result = registerSchema.safeParse(data);
        expect(result.success).toBe(false);
      });
    });

    describe('bio validation', () => {
      it('should reject bio longer than 500 characters', () => {
        const result = registerSchema.safeParse({
          ...validData,
          bio: 'a'.repeat(501),
        });
        expect(result.success).toBe(false);
      });

      it('should accept bio with exactly 500 characters', () => {
        const result = registerSchema.safeParse({
          ...validData,
          bio: 'a'.repeat(500),
        });
        expect(result.success).toBe(true);
      });
    });
  });

  describe('loginSchema', () => {
    it('should accept valid login data', () => {
      const result = loginSchema.safeParse({ firebaseToken: 'valid-token' });
      expect(result.success).toBe(true);
    });

    it('should reject empty firebaseToken', () => {
      const result = loginSchema.safeParse({ firebaseToken: '' });
      expect(result.success).toBe(false);
    });

    it('should reject missing firebaseToken', () => {
      const result = loginSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});
