"use client";

import { useState } from "react";
import FileUploadForm from "@/components/FileUploadForm";
import OcrResultViewer from "@/components/OcrResultViewer";
import type { OcrApiResponse, ImageData } from "@/lib/types";

export default function Home() {
  const [ocrText, setOcrText] = useState("");
  const [images, setImages] = useState<ImageData[]>([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const handleOcr = async (file: File) => {
    setLoading(true);
    setErrMsg("");
    setOcrText("");
    setImages([]);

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

      // テキストと画像データを設定
      if (data.text) {
        setOcrText(data.text);
      } else if (data.message) {
        setOcrText(
          `ファイル名: ${data.filename}\nサイズ: ${data.size} bytes\n\n${data.message}`
        );
      }

      if (data.images) {
        console.log(`${data.images.length}個の画像を受信しました`);
        data.images.forEach((img, idx) => {
          console.log(
            `画像 ${idx + 1}: ページ ${img.pageIndex + 1}, base64長 ${img.base64?.length || 0}`
          );
        });
        setImages(data.images);
      } else {
        console.log("画像データがレスポンスに含まれていません");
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

      <OcrResultViewer
        text={ocrText}
        images={images}
        loading={loading}
        error={errMsg}
      />
    </div>
  );
}
