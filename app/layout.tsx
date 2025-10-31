import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AIONA OCR Demo",
  description: "PDFをOCRでテキスト化するシンプルなアプリ。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50`}
      >
        <div className="min-h-screen flex flex-col">
          {/* ヘッダー */}
          <header className="bg-[#003c68] border-b border-[#002a4a] py-4">
            <div className="max-w-2xl mx-auto px-4">
              <h1 className="text-2xl font-bold text-white">
                AIONA OCR Demo
              </h1>
            </div>
          </header>

          {/* メインコンテンツ */}
          <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8">
            {children}
          </main>

          {/* フッター */}
          <footer className="bg-[#003c68] border-t border-[#002a4a] py-4">
            <div className="max-w-2xl mx-auto px-4">
              <p className="text-sm text-white/80 text-center">
                アップロードされたファイルは一時的にOCR処理にのみ使用されます。
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
