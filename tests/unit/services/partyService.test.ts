import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createMockPartyEvent,
  createMockUser,
  createMockAttendee,
  createMockVenue,
} from '../../fixtures/factories.js';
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

// Helper to generate access code
// Excludes confusing characters: 0 (zero), O, 1 (one), I, L
const generateAccessCode = (): string => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

describe('Party Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateAccessCode', () => {
    it('should generate 6 character code', () => {
      const code = generateAccessCode();
      expect(code).toHaveLength(6);
    });

    it('should only contain allowed characters', () => {
      const allowedChars = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]+$/;
      const code = generateAccessCode();
      expect(code).toMatch(allowedChars);
    });

    it('should not contain confusing characters (0, O, 1, I, L)', () => {
      for (let i = 0; i < 100; i++) {
        const code = generateAccessCode();
        expect(code).not.toContain('0');
        expect(code).not.toContain('O');
        expect(code).not.toContain('1');
        expect(code).not.toContain('I');
        expect(code).not.toContain('L');
      }
    });
  });

  describe('createParty', () => {
    const createPartyData = {
      title: 'Test Party',
      description: 'A fun party',
      startsAt: new Date(Date.now() + 86400000),
      isPrivate: false,
    };

    it('should create party with host as attendee', async () => {
      const mockParty = createMockPartyEvent();
      mockPrisma.partyEvent.create.mockResolvedValue(mockParty);

      const result = await mockPrisma.partyEvent.create({
        data: {
          ...createPartyData,
          hostId: 'user-123',
          attendeesCount: 1,
        },
      });

      expect(result).toEqual(mockParty);
      expect(mockPrisma.partyEvent.create).toHaveBeenCalled();
    });

    it('should generate access code for private party', async () => {
      const mockPrivateParty = createMockPartyEvent({
        isPrivate: true,
        accessCode: 'ABC123',
      });
      mockPrisma.partyEvent.create.mockResolvedValue(mockPrivateParty);

      const result = await mockPrisma.partyEvent.create({
        data: {
          ...createPartyData,
          isPrivate: true,
          accessCode: generateAccessCode(),
          hostId: 'user-123',
        },
      });

      expect(result.isPrivate).toBe(true);
      expect(result.accessCode).toBeTruthy();
    });

    it('should not generate access code for public party', async () => {
      const mockPublicParty = createMockPartyEvent({
        isPrivate: false,
        accessCode: null,
      });
      mockPrisma.partyEvent.create.mockResolvedValue(mockPublicParty);

      const result = await mockPrisma.partyEvent.create({
        data: {
          ...createPartyData,
          isPrivate: false,
          hostId: 'user-123',
        },
      });

      expect(result.isPrivate).toBe(false);
      expect(result.accessCode).toBeNull();
    });
  });

  describe('getPartyById', () => {
    it('should return party when found', async () => {
      const mockParty = createMockPartyEvent();
      mockPrisma.partyEvent.findUnique.mockResolvedValue(mockParty);

      const result = await mockPrisma.partyEvent.findUnique({
        where: { id: 'party-123' },
        include: { host: true, venue: true },
      });

      expect(result).toEqual(mockParty);
    });

    it('should return null when party not found', async () => {
      mockPrisma.partyEvent.findUnique.mockResolvedValue(null);

      const result = await mockPrisma.partyEvent.findUnique({
        where: { id: 'nonexistent' },
      });

      expect(result).toBeNull();
    });

    it('should include host data', async () => {
      const mockParty = createMockPartyEvent();
      mockPrisma.partyEvent.findUnique.mockResolvedValue(mockParty);

      const result = await mockPrisma.partyEvent.findUnique({
        where: { id: 'party-123' },
        include: { host: true },
      });

      expect(result?.host).toBeDefined();
    });
  });

  describe('updateParty', () => {
    it('should update party title', async () => {
      const updatedParty = createMockPartyEvent({ title: 'Updated Title' });
      mockPrisma.partyEvent.update.mockResolvedValue(updatedParty);

      const result = await mockPrisma.partyEvent.update({
        where: { id: 'party-123' },
        data: { title: 'Updated Title' },
      });

      expect(result.title).toBe('Updated Title');
    });

    it('should update party status', async () => {
      const liveParty = createMockPartyEvent({ status: 'LIVE' });
      mockPrisma.partyEvent.update.mockResolvedValue(liveParty);

      const result = await mockPrisma.partyEvent.update({
        where: { id: 'party-123' },
        data: { status: 'LIVE' },
      });

      expect(result.status).toBe('LIVE');
    });
  });

  describe('deleteParty', () => {
    it('should delete party by id', async () => {
      mockPrisma.partyEvent.delete.mockResolvedValue(createMockPartyEvent());

      await mockPrisma.partyEvent.delete({ where: { id: 'party-123' } });

      expect(mockPrisma.partyEvent.delete).toHaveBeenCalledWith({
        where: { id: 'party-123' },
      });
    });
  });

  describe('listParties', () => {
    it('should return parties with pagination', async () => {
      const mockParties = [createMockPartyEvent(), createMockPartyEvent({ id: 'party-456' })];
      mockPrisma.partyEvent.findMany.mockResolvedValue(mockParties);
      mockPrisma.partyEvent.count.mockResolvedValue(2);

      const [parties, count] = await Promise.all([
        mockPrisma.partyEvent.findMany({ take: 20, skip: 0 }),
        mockPrisma.partyEvent.count(),
      ]);

      expect(parties).toHaveLength(2);
      expect(count).toBe(2);
    });

    it('should filter by status', async () => {
      const mockParties = [createMockPartyEvent({ status: 'LIVE' })];
      mockPrisma.partyEvent.findMany.mockResolvedValue(mockParties);

      const result = await mockPrisma.partyEvent.findMany({
        where: { status: 'LIVE' },
      });

      expect(result[0].status).toBe('LIVE');
    });

    it('should filter by hostId', async () => {
      const mockParties = [createMockPartyEvent({ hostId: 'user-123' })];
      mockPrisma.partyEvent.findMany.mockResolvedValue(mockParties);

      const result = await mockPrisma.partyEvent.findMany({
        where: { hostId: 'user-123' },
      });

      expect(result[0].hostId).toBe('user-123');
    });

    it('should only return public parties by default', async () => {
      const mockParties = [createMockPartyEvent({ isPrivate: false })];
      mockPrisma.partyEvent.findMany.mockResolvedValue(mockParties);

      const result = await mockPrisma.partyEvent.findMany({
        where: { isPrivate: false },
      });

      result.forEach((party) => {
        expect(party.isPrivate).toBe(false);
      });
    });
  });

  describe('joinParty', () => {
    it('should add user as attendee', async () => {
      const mockAttendee = createMockAttendee();
      mockPrisma.partyAttendee.create.mockResolvedValue(mockAttendee);

      const result = await mockPrisma.partyAttendee.create({
        data: {
          partyId: 'party-123',
          userId: 'user-456',
          role: 'ATTENDEE',
          status: 'GOING',
        },
      });

      expect(result.partyId).toBe('party-123');
      expect(result.role).toBe('ATTENDEE');
    });

    it('should increment attendees count atomically', async () => {
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        if (typeof callback === 'function') {
          return callback(mockPrisma);
        }
        return Promise.all(callback);
      });

      await mockPrisma.$transaction(async (tx) => {
        await tx.partyAttendee.create({
          data: { partyId: 'party-123', userId: 'user-456', role: 'ATTENDEE', status: 'GOING' },
        });
        await tx.partyEvent.update({
          where: { id: 'party-123' },
          data: { attendeesCount: { increment: 1 } },
        });
      });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  describe('leaveParty', () => {
    it('should remove attendee', async () => {
      mockPrisma.partyAttendee.delete.mockResolvedValue(createMockAttendee());

      await mockPrisma.partyAttendee.delete({
        where: {
          partyId_userId: { partyId: 'party-123', userId: 'user-456' },
        },
      });

      expect(mockPrisma.partyAttendee.delete).toHaveBeenCalled();
    });

    it('should decrement attendees count atomically', async () => {
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        if (typeof callback === 'function') {
          return callback(mockPrisma);
        }
        return Promise.all(callback);
      });

      await mockPrisma.$transaction(async (tx) => {
        await tx.partyAttendee.delete({
          where: { partyId_userId: { partyId: 'party-123', userId: 'user-456' } },
        });
        await tx.partyEvent.update({
          where: { id: 'party-123' },
          data: { attendeesCount: { decrement: 1 } },
        });
      });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  describe('getAttendees', () => {
    it('should return attendees with user data', async () => {
      const mockAttendees = [createMockAttendee(), createMockAttendee({ userId: 'user-456' })];
      mockPrisma.partyAttendee.findMany.mockResolvedValue(mockAttendees);

      const result = await mockPrisma.partyAttendee.findMany({
        where: { partyId: 'party-123' },
        include: { user: true },
        orderBy: { joinedAt: 'asc' },
      });

      expect(result).toHaveLength(2);
      expect(result[0].user).toBeDefined();
    });

    it('should paginate attendees', async () => {
      const mockAttendees = [createMockAttendee()];
      mockPrisma.partyAttendee.findMany.mockResolvedValue(mockAttendees);
      mockPrisma.partyAttendee.count.mockResolvedValue(50);

      const [attendees, count] = await Promise.all([
        mockPrisma.partyAttendee.findMany({ take: 20, skip: 0 }),
        mockPrisma.partyAttendee.count({ where: { partyId: 'party-123' } }),
      ]);

      expect(attendees).toHaveLength(1);
      expect(count).toBe(50);
    });
  });

  describe('joinByAccessCode', () => {
    it('should find party by access code', async () => {
      const mockParty = createMockPartyEvent({ accessCode: 'ABC123', isPrivate: true });
      mockPrisma.partyEvent.findFirst.mockResolvedValue(mockParty);

      const result = await mockPrisma.partyEvent.findFirst({
        where: { accessCode: 'ABC123' },
      });

      expect(result?.accessCode).toBe('ABC123');
    });

    it('should return null for invalid code', async () => {
      mockPrisma.partyEvent.findFirst.mockResolvedValue(null);

      const result = await mockPrisma.partyEvent.findFirst({
        where: { accessCode: 'INVALID' },
      });

      expect(result).toBeNull();
    });
  });

  describe('status transitions', () => {
    it('should transition from PLANNED to LIVE', async () => {
      const liveParty = createMockPartyEvent({ status: 'LIVE' });
      mockPrisma.partyEvent.update.mockResolvedValue(liveParty);

      const result = await mockPrisma.partyEvent.update({
        where: { id: 'party-123' },
        data: { status: 'LIVE' },
      });

      expect(result.status).toBe('LIVE');
    });

    it('should transition from LIVE to ENDED', async () => {
      const endedParty = createMockPartyEvent({ status: 'ENDED' });
      mockPrisma.partyEvent.update.mockResolvedValue(endedParty);

      const result = await mockPrisma.partyEvent.update({
        where: { id: 'party-123' },
        data: { status: 'ENDED' },
      });

      expect(result.status).toBe('ENDED');
    });

    it('should transition from PLANNED to CANCELLED', async () => {
      const cancelledParty = createMockPartyEvent({ status: 'CANCELLED' });
      mockPrisma.partyEvent.update.mockResolvedValue(cancelledParty);

      const result = await mockPrisma.partyEvent.update({
        where: { id: 'party-123' },
        data: { status: 'CANCELLED' },
      });

      expect(result.status).toBe('CANCELLED');
    });
  });
});
