import { NextRequest, NextResponse } from "next/server";
import type { OcrApiResponse } from "@/lib/types";
import { callMistralOcr } from "@/lib/mistral";

/**
 * OCR APIエンドポイント
 * POSTリクエストでPDFファイルを受け取り、Mistral OCR APIに送信する
 */
export async function POST(request: NextRequest) {
  try {
    // FormDataからファイルを取得
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    // バリデーション
    if (!file) {
      return NextResponse.json(
        { ok: false, error: "ファイルが指定されていません" } as OcrApiResponse,
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { ok: false, error: "PDFファイルのみ対応しています" } as OcrApiResponse,
        { status: 400 }
      );
    }

    // ファイル情報を取得
    const filename = file.name;

    // PDFのArrayBufferを取得
    const arrayBuffer = await file.arrayBuffer();

    // Mistral OCR APIを呼び出してテキストと画像を抽出
    const { text, images } = await callMistralOcr(arrayBuffer, filename);

    // 成功レスポンスを返す
    const response: OcrApiResponse = {
      ok: true,
      text,
      images,
      filename,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("OCR API エラー:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "サーバーエラーが発生しました",
      } as OcrApiResponse,
      { status: 500 }
    );
  }
}
