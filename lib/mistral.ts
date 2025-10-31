import type { MistralOcrResponse } from "./types";

/**
 * Mistral OCR APIを呼び出してPDFからテキストを抽出する
 * @param pdfBuffer PDFファイルのArrayBuffer
 * @param filename ファイル名
 * @returns 抽出されたテキスト
 */
export async function callMistralOcr(
  pdfBuffer: ArrayBuffer,
  filename: string
): Promise<string> {
  const apiKey = process.env.MISTRAL_API_KEY;

  if (!apiKey) {
    throw new Error(
      "MISTRAL_API_KEY が設定されていません。.env.local ファイルを確認してください。"
    );
  }

  try {
    // ステップ1: PDFファイルをMistralにアップロード
    const fileId = await uploadFileToMistral(pdfBuffer, filename, apiKey);

    // ステップ2: 署名付きURLを取得
    const signedUrl = await getSignedUrl(fileId, apiKey);

    // ステップ3: OCR処理を実行
    const ocrResult = await processOcr(signedUrl, apiKey);

    // ステップ4: ファイルを削除（クリーンアップ）
    await deleteFile(fileId, apiKey).catch((err) => {
      console.warn("ファイル削除に失敗しました:", err);
      // 削除失敗してもOCR結果は返す
    });

    // レスポンスからテキストを抽出
    return extractTextFromOcrResponse(ocrResult);
  } catch (error) {
    console.error("Mistral OCR API エラー:", error);
    throw new Error(
      error instanceof Error
        ? `OCR処理に失敗しました: ${error.message}`
        : "OCR処理中に不明なエラーが発生しました"
    );
  }
}

/**
 * PDFファイルをMistral Filesエンドポイントにアップロード
 */
async function uploadFileToMistral(
  pdfBuffer: ArrayBuffer,
  filename: string,
  apiKey: string
): Promise<string> {
  const formData = new FormData();
  // ArrayBufferを使用してBlobを作成
  const blob = new Blob([pdfBuffer], { type: "application/pdf" });
  formData.append("file", blob, filename);
  formData.append("purpose", "ocr");

  const response = await fetch("https://api.mistral.ai/v1/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `ファイルアップロードに失敗しました (${response.status}): ${errorText}`
    );
  }

  const data = await response.json();
  return data.id;
}

/**
 * アップロードしたファイルの署名付きURLを取得
 */
async function getSignedUrl(fileId: string, apiKey: string): Promise<string> {
  const response = await fetch(
    `https://api.mistral.ai/v1/files/${fileId}/url?expiry=1`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `署名付きURL取得に失敗しました (${response.status}): ${errorText}`
    );
  }

  const data = await response.json();
  return data.url;
}

/**
 * OCR処理を実行
 */
async function processOcr(
  documentUrl: string,
  apiKey: string
): Promise<MistralOcrResponse> {
  const response = await fetch("https://api.mistral.ai/v1/ocr", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "mistral-ocr-latest",
      document: {
        type: "document_url",
        document_url: documentUrl,
      },
      include_image_base64: false,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OCR処理に失敗しました (${response.status}): ${errorText}`);
  }

  return await response.json();
}

/**
 * アップロードしたファイルを削除
 */
async function deleteFile(fileId: string, apiKey: string): Promise<void> {
  const response = await fetch(`https://api.mistral.ai/v1/files/${fileId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`ファイル削除に失敗しました (${response.status})`);
  }
}

/**
 * OCRレスポンスからテキストを抽出
 */
function extractTextFromOcrResponse(response: MistralOcrResponse): string {
  if (!response.pages || response.pages.length === 0) {
    throw new Error("OCRレスポンスにページ情報が含まれていません");
  }

  // 全ページのMarkdownテキストを結合
  return response.pages
    .map((page) => {
      const pageNumber = page.index;
      const markdown = page.markdown || "";

      // ページが1つだけの場合はページ番号を表示しない
      if (response.pages.length === 1) {
        return markdown;
      }

      // 複数ページの場合はページ番号付きで表示
      return `--- Page ${pageNumber + 1} ---\n\n${markdown}`;
    })
    .join("\n\n");
}
