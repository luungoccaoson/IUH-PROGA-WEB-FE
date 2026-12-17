export type RoleName = 'ADMIN' | 'PM' | 'MEMBER' | 'ASSISTANT';

export interface User {
  id: number;
  username: string;
  email: string;
  avatarUrl?: string;
  phoneNumber?: string;
  fullName?: string;
  displayName?: string;
  jobTitle?: string;
  bio?: string;
  isAdmin: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  user?: User;
  otpRequired?: boolean;
  challengeId?: string;
  otpPurpose?: string;
  otpEmail?: string;
  expiresInSeconds?: number;
  resendCooldownSeconds?: number;
}
