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

export type OtpPurpose = 'LOGIN' | 'REGISTER';

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  user?: User;
  otpRequired?: boolean;
  challengeId?: string;
  otpPurpose?: OtpPurpose | string;
  otpEmail?: string;
  expiresInSeconds?: number;
  resendCooldownSeconds?: number;
}

export interface PendingOtpSession {
  challengeId: string;
  purpose: OtpPurpose;
  otpEmail: string;
  accountLabel: string;
  expiresAt: number;
  cooldownUntil: number;
}
