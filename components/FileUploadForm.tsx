"use client";

import { useState } from "react";

interface FileUploadFormProps {
  onFileSubmit: (file: File) => void;
  loading: boolean;
}

export default function FileUploadForm({
  onFileSubmit,
  loading,
}: FileUploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/pdf") {
      setSelectedFile(file);
    } else {
      alert("PDFファイルを選択してください。");
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFile) {
      onFileSubmit(selectedFile);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="border-2 border-dashed border-[#003c68]/30 rounded-lg p-6 text-center hover:border-[#003c68]/50 transition-colors">
        <input
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          className="hidden"
          id="pdf-upload"
          disabled={loading}
        />
        <label
          htmlFor="pdf-upload"
          className="cursor-pointer block"
        >
          <svg
            className="mx-auto h-12 w-12 text-[#003c68]/50"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="mt-2 block text-sm font-medium text-gray-900">
            {selectedFile ? selectedFile.name : "PDFファイルを選択"}
          </span>
          {selectedFile && (
            <span className="mt-1 block text-xs text-gray-500">
              {(selectedFile.size / 1024).toFixed(2)} KB
            </span>
          )}
          {!selectedFile && (
            <span className="mt-1 block text-xs text-gray-500">
              クリックしてファイルを選択
            </span>
          )}
        </label>
      </div>

      <button
        type="submit"
        disabled={!selectedFile || loading}
        className="w-full bg-[#003c68] text-white py-3 px-4 rounded-lg font-medium hover:bg-[#004d85] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "解析中..." : "実行"}
      </button>
    </form>
  );
}
