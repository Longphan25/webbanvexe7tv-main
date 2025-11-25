// env.d.ts (tạo trong src/ hoặc root dự án)
interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string;
  // Thêm các biến khác nếu có
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
