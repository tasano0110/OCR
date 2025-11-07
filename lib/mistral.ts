import type { MistralOcrResponse, ImageData } from "./types";

/**
 * Mistral OCR APIを呼び出してPDFからテキストと画像を抽出する
 * @param pdfBuffer PDFファイルのArrayBuffer
 * @param filename ファイル名
 * @returns 抽出されたテキストと画像データ
 */
export async function callMistralOcr(
  pdfBuffer: ArrayBuffer,
  filename: string
): Promise<{ text: string; images: ImageData[] }> {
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

    // デバッグ: OCRレスポンスの構造を確認
    console.log("=== Mistral OCR レスポンス詳細 ===");
    console.log(`ページ数: ${ocrResult.pages?.length || 0}`);
    ocrResult.pages?.forEach((page, index) => {
      console.log(`\nページ ${index + 1}:`);
      console.log(`  - Markdown長: ${page.markdown?.length || 0}`);
      console.log(`  - 画像数: ${page.images?.length || 0}`);
      if (page.images && page.images.length > 0) {
        page.images.forEach((img, imgIdx) => {
          console.log(`    画像 ${imgIdx + 1}:`);
          console.log(`      - base64有無: ${!!img.image_base64}`);
          console.log(`      - base64長: ${img.image_base64?.length || 0}`);
        });
      }
      // Markdownの最初の200文字を表示
      if (page.markdown) {
        console.log(`  - Markdown抜粋: ${page.markdown.substring(0, 200)}...`);
      }
    });
    console.log("=================================\n");

    // ステップ4: ファイルを削除（クリーンアップ）
    await deleteFile(fileId, apiKey).catch((err) => {
      console.warn("ファイル削除に失敗しました:", err);
      // 削除失敗してもOCR結果は返す
    });

    // レスポンスからテキストと画像を抽出
    const text = extractTextFromOcrResponse(ocrResult);
    const images = extractImagesFromOcrResponse(ocrResult);

    console.log("=== 抽出結果 ===");
    console.log(`抽出されたテキスト長: ${text.length}`);
    console.log(`抽出された画像数: ${images.length}`);
    images.forEach((img, idx) => {
      console.log(`  画像 ${idx + 1}:`);
      console.log(`    - ファイル名: ${img.filename}`);
      console.log(`    - ページ: ${img.pageIndex + 1}`);
      console.log(`    - base64長: ${img.base64.length}`);
      console.log(`    - base64開始: ${img.base64.substring(0, 50)}...`);
    });
    console.log("テキスト抜粋（最初の500文字）:");
    console.log(text.substring(0, 500));
    console.log("=================================\n");

    return { text, images };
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
      include_image_base64: true,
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
 * OCRレスポンスからテキストを抽出し、画像参照を追加
 */
function extractTextFromOcrResponse(response: MistralOcrResponse): string {
  if (!response.pages || response.pages.length === 0) {
    throw new Error("OCRレスポンスにページ情報が含まれていません");
  }

  // 全ページのMarkdownテキストを結合
  return response.pages
    .map((page) => {
      const pageNumber = page.index;
      let markdown = page.markdown || "";

      // Markdownから既存の画像参照を抽出
      const imageReferences = extractImageReferencesFromMarkdown(markdown);

      // ページに画像があるが、Markdownに画像参照がない場合は追加
      if (page.images && page.images.length > 0) {
        const missingImages: string[] = [];

        page.images.forEach((image, imageIndex) => {
          // 既存の画像参照がない、またはインデックスに対応する参照がない場合
          if (!imageReferences[imageIndex]) {
            const filename = `page-${page.index}-img-${imageIndex}`;
            missingImages.push(`![Page ${pageNumber + 1} Image ${imageIndex + 1}](${filename})`);
          }
        });

        // 不足している画像参照をMarkdownの最後に追加
        if (missingImages.length > 0) {
          markdown += "\n\n" + missingImages.join("\n\n");
        }
      }

      // ページが1つだけの場合はページ番号を表示しない
      if (response.pages.length === 1) {
        return markdown;
      }

      // 複数ページの場合はページ番号付きで表示
      return `--- Page ${pageNumber + 1} ---\n\n${markdown}`;
    })
    .join("\n\n");
}

/**
 * OCRレスポンスから画像を抽出
 */
function extractImagesFromOcrResponse(
  response: MistralOcrResponse
): ImageData[] {
  if (!response.pages || response.pages.length === 0) {
    return [];
  }

  const images: ImageData[] = [];

  // 全ページから画像を抽出
  response.pages.forEach((page) => {
    if (page.images && page.images.length > 0) {
      console.log(
        `ページ ${page.index + 1} に ${page.images.length} 個の画像が見つかりました`
      );

      // Markdownから画像参照を抽出（例: ![img-1.jpeg](img-1.jpeg)）
      const imageReferences = extractImageReferencesFromMarkdown(page.markdown || "");
      console.log(`ページ ${page.index + 1} で見つかった画像参照:`, imageReferences);

      page.images.forEach((image, imageIndex) => {
        if (image.image_base64) {
          console.log(
            `画像 ${imageIndex + 1} のbase64データ長: ${image.image_base64.length}`
          );

          // 画像のファイル名を取得（Markdownから抽出した参照を使用）
          // 見つからない場合は一意のIDを生成
          const filename = imageReferences[imageIndex] || `page-${page.index}-img-${imageIndex}`;

          images.push({
            base64: image.image_base64,
            pageIndex: page.index,
            filename,
          });
        } else {
          console.warn(
            `ページ ${page.index + 1} の画像 ${imageIndex + 1} にbase64データがありません`
          );
        }
      });
    }
  });

  console.log(`合計 ${images.length} 個の画像を抽出しました`);
  return images;
}

/**
 * Markdownから画像参照を抽出
 * 例: ![img-1.jpeg](img-1.jpeg) -> "img-1.jpeg"
 */
function extractImageReferencesFromMarkdown(markdown: string): string[] {
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
  const filenames: string[] = [];
  let match;

  while ((match = imageRegex.exec(markdown)) !== null) {
    // match[2]は画像のファイル名（例: img-1.jpeg）
    filenames.push(match[2]);
  }

  return filenames;
}
