import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '数字人视频生成平台',
  description: '基于MiniMax音色克隆和速创API的数字人视频生成系统',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
