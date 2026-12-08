export const appConfig = {
  name: import.meta.env.VITE_APP_NAME || 'Hệ thống Quản lý Công tác Đảng Nội bộ',
  description: 'Nền tảng quản trị nội bộ',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
} as const
