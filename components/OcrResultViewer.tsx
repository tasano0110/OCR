"use client";

import { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import type { ImageData } from "@/lib/types";

interface OcrResultViewerProps {
  text: string;
  images: ImageData[];
  loading: boolean;
  error: string;
}

// 正規表現の特殊文字をエスケープするヘルパー関数
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default function OcrResultViewer({
  text,
  images,
  loading,
  error,
}: OcrResultViewerProps) {
  const [copySuccess, setCopySuccess] = useState(false);

  // ページごとに画像をグループ化
  const imagesByPage = useMemo(() => {
    const grouped = new Map<number, ImageData[]>();
    images.forEach((image) => {
      const pageImages = grouped.get(image.pageIndex) || [];
      pageImages.push(image);
      grouped.set(image.pageIndex, pageImages);
    });
    console.log(`画像を ${grouped.size} ページにグループ化しました`);
    grouped.forEach((imgs, pageIdx) => {
      console.log(`  ページ ${pageIdx + 1}: ${imgs.length} 枚の画像`);
    });
    return grouped;
  }, [images]);

  // 画像ファイル名とbase64データのマップを作成
  const imageMap = useMemo(() => {
    const map = new Map<string, string>();
    images.forEach((image, index) => {
      if (image.filename) {
        // base64データがdata URIスキームを含んでいるか確認
        const imageSrc = image.base64.startsWith("data:")
          ? image.base64
          : `data:image/jpeg;base64,${image.base64}`;
        map.set(image.filename, imageSrc);
        console.log(`画像マップに追加: ${image.filename} -> base64データ長: ${image.base64.length}`);
      } else {
        console.warn(`画像 ${index} にfilenameがありません`);
      }
    });
    console.log(`画像マップのサイズ: ${map.size}`);
    return map;
  }, [images]);

  // テキストをページごとに分割し、画像参照を実際のbase64 URLに置換
  const pageContents = useMemo(() => {
    if (!text) return [];

    // "--- Page X ---" でテキストを分割
    const pageDelimiterRegex = /^--- Page (\d+) ---$/gm;
    const parts: { pageNumber: number; content: string }[] = [];

    let lastIndex = 0;
    let match;
    const matches: { index: number; pageNumber: number }[] = [];

    // すべてのページ区切りを見つける
    while ((match = pageDelimiterRegex.exec(text)) !== null) {
      matches.push({
        index: match.index,
        pageNumber: parseInt(match[1], 10),
      });
    }

    if (matches.length === 0) {
      // ページ区切りがない場合（単一ページ）
      let processed = text;
      imageMap.forEach((base64Url, filename) => {
        const regex = new RegExp(`!\\[([^\\]]*)\\]\\(${escapeRegExp(filename)}\\)`, "g");
        processed = processed.replace(regex, `![$1](${base64Url})`);
      });
      return [{ pageNumber: 1, content: processed }];
    }

    // 各ページのコンテンツを抽出
    matches.forEach((m, index) => {
      const nextMatch = matches[index + 1];
      const startIndex = m.index + text.substring(m.index).indexOf('\n') + 1;
      const endIndex = nextMatch ? nextMatch.index : text.length;
      let content = text.substring(startIndex, endIndex).trim();

      // 画像参照を置換
      imageMap.forEach((base64Url, filename) => {
        const regex = new RegExp(`!\\[([^\\]]*)\\]\\(${escapeRegExp(filename)}\\)`, "g");
        content = content.replace(regex, `![$1](${base64Url})`);
      });

      parts.push({
        pageNumber: m.pageNumber,
        content,
      });
    });

    console.log(`テキストを ${parts.length} ページに分割しました`);
    return parts;
  }, [text, imageMap]);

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
          <div className="space-y-8">
            {pageContents.map((page, pageIdx) => {
              // このページの画像を取得（pageNumberは1から始まるが、pageIndexは0から始まる）
              const pageIndex = page.pageNumber - 1;
              const pageImages = imagesByPage.get(pageIndex) || [];

              return (
                <div key={pageIdx} className="space-y-4">
                  {/* ページ番号の表示（複数ページの場合のみ） */}
                  {pageContents.length > 1 && (
                    <div className="flex items-center gap-2 pb-2 border-b border-[#003c68]/30">
                      <h3 className="text-lg font-semibold text-[#003c68]">
                        ページ {page.pageNumber}
                      </h3>
                    </div>
                  )}

                  {/* ページのテキストコンテンツ */}
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown
                      components={{
                        img: ({ node, ...props }) => {
                          // Don't render if src is empty or not provided
                          if (!props.src || props.src === '') {
                            return null;
                          }
                          return (
                            <img
                              {...props}
                              className="max-w-full h-auto rounded-lg shadow-md my-4"
                              style={{ maxHeight: "600px", objectFit: "contain" }}
                            />
                          );
                        },
                        p: ({ node, ...props }) => (
                          <p {...props} className="mb-4 text-gray-800" />
                        ),
                        h1: ({ node, ...props }) => (
                          <h1 {...props} className="text-2xl font-bold text-[#003c68] mt-6 mb-4" />
                        ),
                        h2: ({ node, ...props }) => (
                          <h2 {...props} className="text-xl font-semibold text-[#003c68] mt-5 mb-3" />
                        ),
                        h3: ({ node, ...props }) => (
                          <h3 {...props} className="text-lg font-semibold text-[#003c68] mt-4 mb-2" />
                        ),
                        pre: ({ node, ...props }) => (
                          <pre {...props} className="bg-gray-100 p-4 rounded-lg overflow-x-auto my-4" />
                        ),
                        code: ({ node, ...props }) => (
                          <code {...props} className="bg-gray-100 px-1 py-0.5 rounded text-sm" />
                        ),
                        ul: ({ node, ...props }) => (
                          <ul {...props} className="list-disc list-inside mb-4 space-y-2" />
                        ),
                        ol: ({ node, ...props }) => (
                          <ol {...props} className="list-decimal list-inside mb-4 space-y-2" />
                        ),
                        li: ({ node, ...props }) => (
                          <li {...props} className="text-gray-800" />
                        ),
                        table: ({ node, ...props }) => (
                          <div className="overflow-x-auto my-4">
                            <table {...props} className="min-w-full border-collapse border border-gray-300" />
                          </div>
                        ),
                        th: ({ node, ...props }) => (
                          <th {...props} className="border border-gray-300 bg-gray-100 px-4 py-2 text-left font-semibold" />
                        ),
                        td: ({ node, ...props }) => (
                          <td {...props} className="border border-gray-300 px-4 py-2" />
                        ),
                      }}
                    >
                      {page.content}
                    </ReactMarkdown>
                  </div>

                  {/* このページの画像を表示 */}
                  {pageImages.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <h4 className="text-sm font-medium text-[#003c68]/80">
                        このページの画像 ({pageImages.length}枚)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {pageImages.map((image, imgIndex) => {
                          const imageSrc = image.base64.startsWith("data:")
                            ? image.base64
                            : `data:image/jpeg;base64,${image.base64}`;
                          return (
                            <div
                              key={`${pageIndex}-${imgIndex}`}
                              className="border border-[#003c68]/20 rounded-lg p-3 bg-gray-50"
                            >
                              <img
                                src={imageSrc}
                                alt={`Page ${page.pageNumber} Image ${imgIndex + 1}`}
                                className="w-full h-auto rounded-lg shadow-md"
                                style={{ maxHeight: "400px", objectFit: "contain" }}
                              />
                              <p className="text-xs text-gray-500 mt-2 text-center">
                                画像 {imgIndex + 1}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
