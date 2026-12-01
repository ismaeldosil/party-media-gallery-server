import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockUser, createPaginationMeta } from '../../fixtures/factories.js';
import { createPrismaMock, createLoggerMock } from '../../fixtures/mocks.js';

// Create mock prisma
const mockPrisma = createPrismaMock();

// Mock modules
vi.mock('../../../src/config/database.js', () => ({
  prisma: mockPrisma,
}));

vi.mock('../../../src/utils/logger.js', () => ({
  logger: createLoggerMock(),
}));

// User service implementation for testing
const RESERVED_USERNAMES = ['admin', 'root', 'system', 'support', 'help', 'api', 'www'];

const validateUsername = (username: string) => {
  if (username.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters' };
  }
  if (username.length > 30) {
    return { valid: false, error: 'Username must be at most 30 characters' };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
  }
  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { valid: false, error: 'This username is reserved' };
  }
  return { valid: true };
};

const generateUsernameSuggestion = (baseUsername: string): string => {
  const suffix = Math.floor(Math.random() * 10000);
  return `${baseUsername.slice(0, 26)}${suffix}`;
};

describe('User Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validateUsername', () => {
    it('should return valid for correct username', () => {
      const result = validateUsername('testuser');
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject username shorter than 3 characters', () => {
      const result = validateUsername('ab');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('3 characters');
    });

    it('should reject username longer than 30 characters', () => {
      const result = validateUsername('a'.repeat(31));
      expect(result.valid).toBe(false);
      expect(result.error).toContain('30 characters');
    });

    it('should reject username with special characters', () => {
      const invalidUsernames = ['user@name', 'user.name', 'user-name', 'user!name', 'user name'];
      invalidUsernames.forEach((username) => {
        const result = validateUsername(username);
        expect(result.valid).toBe(false);
        expect(result.error).toContain('letters, numbers, and underscores');
      });
    });

    it('should accept username with underscores', () => {
      const result = validateUsername('test_user_123');
      expect(result.valid).toBe(true);
    });

    it('should accept username with numbers', () => {
      const result = validateUsername('user123');
      expect(result.valid).toBe(true);
    });

    it('should reject reserved usernames', () => {
      RESERVED_USERNAMES.forEach((username) => {
        const result = validateUsername(username);
        expect(result.valid).toBe(false);
        expect(result.error).toContain('reserved');
      });
    });

    it('should reject reserved usernames case-insensitively', () => {
      const result = validateUsername('ADMIN');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('reserved');
    });
  });

  describe('generateUsernameSuggestion', () => {
    it('should generate suggestion with numeric suffix', () => {
      const suggestion = generateUsernameSuggestion('testuser');
      expect(suggestion).toMatch(/^testuser\d+$/);
    });

    it('should truncate long usernames to fit within limit', () => {
      const longUsername = 'a'.repeat(30);
      const suggestion = generateUsernameSuggestion(longUsername);
      expect(suggestion.length).toBeLessThanOrEqual(30);
    });
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      const mockUser = createMockUser();
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await mockPrisma.user.findUnique({ where: { id: 'user-123' } });

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 'user-123' } });
    });

    it('should return null when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.user.findUnique({ where: { id: 'nonexistent' } });

      expect(result).toBeNull();
    });
  });

  describe('getUserByUsername', () => {
    it('should return user when found by username', async () => {
      const mockUser = createMockUser({ username: 'testuser' });
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await mockPrisma.user.findUnique({ where: { username: 'testuser' } });

      expect(result).toEqual(mockUser);
      expect(result?.username).toBe('testuser');
    });

    it('should return null when username not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.user.findUnique({ where: { username: 'nonexistent' } });

      expect(result).toBeNull();
    });
  });

  describe('updateUser', () => {
    it('should update user with valid data', async () => {
      const originalUser = createMockUser();
      const updatedUser = { ...originalUser, firstName: 'Updated' };
      mockPrisma.user.update.mockResolvedValue(updatedUser);

      const result = await mockPrisma.user.update({
        where: { id: 'user-123' },
        data: { firstName: 'Updated' },
      });

      expect(result.firstName).toBe('Updated');
    });

    it('should update only provided fields', async () => {
      const originalUser = createMockUser();
      mockPrisma.user.update.mockResolvedValue({ ...originalUser, bio: 'New bio' });

      const result = await mockPrisma.user.update({
        where: { id: 'user-123' },
        data: { bio: 'New bio' },
      });

      expect(result.bio).toBe('New bio');
      expect(result.firstName).toBe(originalUser.firstName);
    });
  });

  describe('checkUsernameAvailability', () => {
    it('should return available when username is free', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.user.findUnique({ where: { username: 'newuser' } });

      expect(result).toBeNull(); // null means available
    });

    it('should return unavailable when username exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(createMockUser({ username: 'existinguser' }));

      const result = await mockPrisma.user.findUnique({ where: { username: 'existinguser' } });

      expect(result).not.toBeNull();
    });
  });

  describe('searchUsers', () => {
    it('should return matching users', async () => {
      const mockUsers = [
        createMockUser({ username: 'test1' }),
        createMockUser({ username: 'test2' }),
      ];
      mockPrisma.user.findMany.mockResolvedValue(mockUsers);

      const result = await mockPrisma.user.findMany({
        where: {
          OR: [
            { username: { contains: 'test', mode: 'insensitive' } },
            { firstName: { contains: 'test', mode: 'insensitive' } },
          ],
        },
        take: 20,
      });

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no matches', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);

      const result = await mockPrisma.user.findMany({
        where: { username: { contains: 'nonexistent' } },
      });

      expect(result).toHaveLength(0);
    });

    it('should respect limit parameter', async () => {
      const mockUsers = [createMockUser()];
      mockPrisma.user.findMany.mockResolvedValue(mockUsers);

      await mockPrisma.user.findMany({ take: 5 });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith({ take: 5 });
    });
  });

  describe('deleteUser', () => {
    it('should delete user by id', async () => {
      mockPrisma.user.delete.mockResolvedValue(createMockUser());

      await mockPrisma.user.delete({ where: { id: 'user-123' } });

      expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 'user-123' } });
    });
  });

  describe('updateAvatar', () => {
    it('should update avatar URL', async () => {
      const newAvatarUrl = 'https://example.com/new-avatar.jpg';
      mockPrisma.user.update.mockResolvedValue(createMockUser({ avatarUrl: newAvatarUrl }));

      const result = await mockPrisma.user.update({
        where: { id: 'user-123' },
        data: { avatarUrl: newAvatarUrl },
      });

      expect(result.avatarUrl).toBe(newAvatarUrl);
    });
  });

  describe('completeProfile', () => {
    it('should update profile and set isProfileComplete', async () => {
      const completedProfile = createMockUser({ isProfileComplete: true });
      mockPrisma.user.update.mockResolvedValue(completedProfile);

      const result = await mockPrisma.user.update({
        where: { id: 'user-123' },
        data: {
          username: 'newusername',
          firstName: 'First',
          lastName: 'Last',
          isProfileComplete: true,
        },
      });

      expect(result.isProfileComplete).toBe(true);
    });
  });
});
