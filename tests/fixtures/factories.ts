/**
 * Test Factories - Centralized test data generators
 */

// User factory
export const createMockUser = (overrides = {}) => ({
  id: 'user-123',
  firebaseId: 'firebase-uid-123',
  email: 'test@example.com',
  username: 'testuser',
  firstName: 'Test',
  lastName: 'User',
  bio: 'Test bio',
  avatarUrl: null,
  coverPhotoUrl: null,
  followersCount: 0,
  followingCount: 0,
  isProfileComplete: true,
  lastLoginAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

// Party Event factory
export const createMockPartyEvent = (overrides = {}) => ({
  id: 'party-123',
  hostId: 'user-123',
  title: 'Test Party',
  description: 'A fun test party',
  coverImageUrl: 'https://example.com/cover.jpg',
  startsAt: new Date(Date.now() + 86400000), // tomorrow
  endsAt: new Date(Date.now() + 90000000),
  status: 'PLANNED',
  isPrivate: false,
  accessCode: null,
  maxAttendees: 100,
  attendeesCount: 1,
  venueId: null,
  chatRoomId: 'chat-123',
  createdAt: new Date(),
  updatedAt: new Date(),
  host: createMockUser(),
  ...overrides,
});

// Venue factory
export const createMockVenue = (overrides = {}) => ({
  id: 'venue-123',
  partyId: 'party-123',
  name: 'Test Venue',
  address: '123 Test St',
  latitude: 40.7128,
  longitude: -74.006,
  placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

// Media Content factory
export const createMockMediaContent = (overrides = {}) => ({
  id: 'media-123',
  partyId: 'party-123',
  uploaderId: 'user-123',
  type: 'PHOTO',
  url: 'https://storage.example.com/media/photo.jpg',
  thumbnailUrl: 'https://storage.example.com/media/photo_thumb.jpg',
  caption: 'Test caption',
  mood: 'HYPE',
  width: 1920,
  height: 1080,
  duration: null,
  fileSize: 1024000,
  mimeType: 'image/jpeg',
  likesCount: 0,
  viewsCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  uploader: createMockUser(),
  ...overrides,
});

// Party Attendee factory
export const createMockAttendee = (overrides = {}) => ({
  id: 'attendee-123',
  partyId: 'party-123',
  userId: 'user-123',
  role: 'ATTENDEE',
  status: 'GOING',
  checkedInAt: null,
  joinedAt: new Date(),
  user: createMockUser(),
  ...overrides,
});

// Chat Room factory
export const createMockChatRoom = (overrides = {}) => ({
  id: 'chat-123',
  partyId: 'party-123',
  isEventChat: true,
  lastMessageAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

// Chat Message factory
export const createMockChatMessage = (overrides = {}) => ({
  id: 'message-123',
  chatRoomId: 'chat-123',
  senderId: 'user-123',
  content: 'Test message',
  type: 'TEXT',
  mediaUrl: null,
  replyToId: null,
  isEdited: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  sender: createMockUser(),
  ...overrides,
});

// Tag factory
export const createMockTag = (overrides = {}) => ({
  id: 'tag-123',
  name: 'music',
  usageCount: 10,
  createdAt: new Date(),
  ...overrides,
});

// Firebase decoded token factory
export const createMockDecodedToken = (overrides = {}) => ({
  uid: 'firebase-uid-123',
  email: 'test@example.com',
  email_verified: true,
  ...overrides,
});

// API Response helpers
export const createSuccessResponse = <T>(data: T, message?: string) => ({
  success: true,
  data,
  message,
});

export const createErrorResponse = (
  message: string,
  errors?: Array<{ path: string; message: string }>
) => ({
  success: false,
  message,
  errors,
});

// Pagination meta factory
export const createPaginationMeta = (overrides = {}) => ({
  page: 1,
  limit: 20,
  total: 100,
  totalPages: 5,
  ...overrides,
});

// Upload URL response factory
export const createMockUploadUrlResponse = (overrides = {}) => ({
  uploadUrl: 'https://storage.googleapis.com/bucket/upload?signed=true',
  downloadUrl: 'https://storage.googleapis.com/bucket/parties/party-123/media/photo/uuid.jpg',
  filePath: 'parties/party-123/media/photo/uuid.jpg',
  expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
  ...overrides,
});

// Constants for testing
export const TestConstants = {
  VALID_EMAIL: 'test@example.com',
  INVALID_EMAIL: 'not-an-email',
  VALID_PASSWORD: 'SecurePass123!',
  SHORT_PASSWORD: '123',
  VALID_USERNAME: 'testuser',
  INVALID_USERNAME: 'ab', // too short
  RESERVED_USERNAME: 'admin',
  VALID_FIREBASE_TOKEN: 'valid-firebase-token',
  INVALID_FIREBASE_TOKEN: 'invalid-token',
  VALID_UUID: '550e8400-e29b-41d4-a716-446655440000',
};

// Error messages
export const ErrorMessages = {
  UNAUTHORIZED: 'Unauthorized',
  NOT_FOUND: 'Not found',
  INVALID_CREDENTIALS: 'Invalid credentials',
  USER_EXISTS: 'User already exists',
  USERNAME_TAKEN: 'Username is already taken',
  INVALID_TOKEN: 'Invalid token',
  NO_TOKEN: 'No token provided',
};
