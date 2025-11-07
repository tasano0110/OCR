/**
 * 画像データ
 */
export interface ImageData {
  base64: string;
  pageIndex: number;
  filename?: string; // 画像のファイル名（例: img-1.jpeg）
}

/**
 * OCR APIのレスポンス型定義
 */
export interface OcrApiResponse {
  ok: boolean;
  filename?: string;
  size?: number;
  message?: string;
  text?: string;
  images?: ImageData[];
  error?: string;
}

/**
 * Mistral OCR APIのレスポンス型
 */
export interface MistralOcrResponse {
  pages: Array<{
    index: number;
    markdown: string;
    images?: Array<{
      top_left_x: number;
      top_left_y: number;
      bottom_right_x: number;
      bottom_right_y: number;
      image_base64?: string;
    }>;
    dimensions?: {
      dpi: number;
      height: number;
      width: number;
    };
  }>;
  model: string;
  usage_info?: {
    pages_processed: number;
    doc_size_bytes: number;
  };
}
