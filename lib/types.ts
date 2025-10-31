/**
 * OCR APIのレスポンス型定義
 */
export interface OcrApiResponse {
  ok: boolean;
  filename?: string;
  size?: number;
  message?: string;
  text?: string;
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
