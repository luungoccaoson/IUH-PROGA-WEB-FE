import { apiClient } from '@/lib/axios';
import { AuthResponse, User, ApiResponse } from '@/types';

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', {
      usernameOrEmail: email,
      password,
    });
    return response.data.data;
  },

  register: async (
    username: string,
    email: string,
    password: string,
    fullName?: string,
    phoneNumber?: string
  ): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', {
      username,
      email,
      password,
      fullName: fullName || undefined,
      phoneNumber: phoneNumber || undefined,
    });
    return response.data.data;
  },

  verifyOtp: async (challengeId: string, otp: string): Promise<AuthResponse> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/verify-otp', {
      challengeId,
      otp,
    });
    return response.data.data;
  },

  resendOtp: async (challengeId: string): Promise<{ data: AuthResponse; message: string }> => {
    const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/resend-otp', {
      challengeId,
    });
    return {
      data: response.data.data,
      message: response.data.message || 'Đã gửi lại mã OTP tới email của bạn.',
    };
  },

  forgotPassword: async (email: string): Promise<string> => {
    const response = await apiClient.post<ApiResponse<void>>('/auth/forgot-password', {
      email,
    });
    return response.data.message || 'Mã OTP đã được gửi tới email của bạn.';
  },

  resetPassword: async (email: string, otp: string, newPassword: string): Promise<string> => {
    const response = await apiClient.post<ApiResponse<void>>('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
    return response.data.message || 'Đặt lại mật khẩu thành công.';
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<string> => {
    const response = await apiClient.post<ApiResponse<void>>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data.message || 'Đổi mật khẩu thành công.';
  },

  getProfile: async (): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>('/auth/me');
    return response.data.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },
};
