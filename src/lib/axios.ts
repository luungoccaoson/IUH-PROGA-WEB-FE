import axios from "axios";

// Single Entry Point: All requests go through API Gateway at port 8080
const API_GATEWAY_URL =
  process.env.NEXT_PUBLIC_API_GATEWAY_URL || "http://localhost:8080/api/v1";

export const apiClient = axios.create({
  baseURL: API_GATEWAY_URL,
  headers: {
    "Content-Type": "application/json",
    "X-Client-Platform": "WEB",
  },
  timeout: 60000,
});

// Request Interceptor: Attach JWT Bearer token & Web platform header
apiClient.interceptors.request.use(
  (config) => {
    config.headers["X-Client-Platform"] = "WEB";
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptor: Handle SESSION_REPLACED & 401 Unauthorized
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const errMsg: string = error.response?.data?.message || "";

    // Nếu tài khoản vừa bị đăng nhập trên 1 trình duyệt Web khác -> đá phiên cũ ra ngay lập tức
    if (status === 401 && errMsg.includes("SESSION_REPLACED")) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        localStorage.removeItem("proga_last_activity_at");
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login?notice=session_replaced";
        }
      }
      return Promise.reject(error);
    }

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem("refreshToken");
        if (refreshToken) {
          const response = await axios.post(
            `${API_GATEWAY_URL}/auth/refresh-token`,
            {
              refreshToken,
            },
          );

          const { accessToken } = response.data.data || response.data;
          localStorage.setItem("accessToken", accessToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("user");
          localStorage.removeItem("proga_last_activity_at");
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
