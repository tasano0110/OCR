"use client";

import { useState } from "react";
import FileUploadForm from "@/components/FileUploadForm";
import OcrResultViewer from "@/components/OcrResultViewer";
import type { OcrApiResponse } from "@/lib/types";

export default function Home() {
  const [ocrText, setOcrText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const handleOcr = async (file: File) => {
    setLoading(true);
    setErrMsg("");
    setOcrText("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      const data: OcrApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "OCR処理に失敗しました");
      }

      // 現時点では疎通テスト用のメッセージを表示
      // 将来的には data.text を使用します
      if (data.text) {
        setOcrText(data.text);
      } else if (data.message) {
        setOcrText(
          `ファイル名: ${data.filename}\nサイズ: ${data.size} bytes\n\n${data.message}`
        );
      }
    } catch (error) {
      setErrMsg(
        error instanceof Error ? error.message : "不明なエラーが発生しました"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-[#003c68]/20 p-6">
        <p className="text-gray-600 text-sm mb-6">
          PDFをアップロードするとOCRで読み取ったテキストを表示します。ファイルや結果は保存しません。
        </p>

        <FileUploadForm onFileSubmit={handleOcr} loading={loading} />
      </div>

      <OcrResultViewer text={ocrText} loading={loading} error={errMsg} />
    </div>
  );
}
