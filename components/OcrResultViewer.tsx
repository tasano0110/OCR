"use client";

import { useState } from "react";

interface OcrResultViewerProps {
  text: string;
  loading: boolean;
  error: string;
}

export default function OcrResultViewer({
  text,
  loading,
  error,
}: OcrResultViewerProps) {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("クリップボードへのコピーに失敗しました:", err);
    }
  };

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#003c68]">解析結果</h2>
        {text && (
          <button
            onClick={handleCopy}
            className="px-4 py-2 text-sm font-medium text-[#003c68] bg-white border border-[#003c68] rounded-lg hover:bg-[#003c68]/5 transition-colors"
          >
            {copySuccess ? "コピーしました！" : "コピー"}
          </button>
        )}
      </div>

      <div className="bg-white border border-[#003c68]/20 rounded-lg p-4 min-h-[300px] max-h-[600px] overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center h-[300px]">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#003c68]"></div>
              <p className="mt-4 text-gray-600">解析中...</p>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 font-medium">エラーが発生しました</p>
            <p className="text-red-500 text-sm mt-1">{error}</p>
          </div>
        )}

        {!loading && !error && !text && (
          <div className="flex items-center justify-center h-[300px]">
            <p className="text-gray-400 text-center">
              ここに解析結果が表示されます
              <br />
              <span className="text-sm">PDFファイルを選択して「実行」ボタンを押してください</span>
            </p>
          </div>
        )}

        {!loading && !error && text && (
          <pre className="whitespace-pre-wrap font-mono text-sm text-gray-800">
            {text}
          </pre>
        )}
      </div>
    </div>
  );
}
