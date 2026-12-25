import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import type { BarcodeItem, BookSettings } from '../types/barcode';
import {
  computePageLayout,
  renderBookPageToCanvas,
} from '../utils/pageRenderer';

interface BookPreviewProps {
  items: BarcodeItem[];
  settings: BookSettings;
  invalidCount: number;
}

const PREVIEW_DPI = 144;

export const BookPreview: React.FC<BookPreviewProps> = ({
  items,
  settings,
  invalidCount,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');

  const layout = computePageLayout(items, settings);
  const totalPages = layout.totalPages;
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  useEffect(() => {
    if (pageIndex >= totalPages) {
      setPageIndex(Math.max(0, totalPages - 1));
    }
  }, [pageIndex, totalPages]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || items.length === 0) return;

    const render = async () => {
      await renderBookPageToCanvas(
        canvas,
        items,
        safePageIndex,
        settings,
        PREVIEW_DPI
      );
      if (cancelled) return;
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [items, safePageIndex, settings]);

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#fbfbfa] px-6 text-center">
        <div className="max-w-xs space-y-2">
          <p className="text-sm font-medium text-[#37352f]">
            A4プレビューを表示するデータがありません
          </p>
          <p className="text-xs leading-relaxed text-[#787774]">
            左のパネルから CSV / Excel を読み込むか、Excel からコピーして貼り付けると、ここに A4 縦・2段組のプレビューが表示されます。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#fbfbfa]">
      {/* プレビューツールバー */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9e9e7] bg-white px-4 py-2">
        <div className="flex items-center gap-1.5 text-xs text-[#787774]">
          <span className="font-medium text-[#37352f]">A4 縦・2段組</span>
          <span>·</span>
          <span>210 × 297 mm</span>
        </div>

        {/* ページ送り */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePageIndex <= 0}
            onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
            className="rounded p-1 text-[#37352f] hover:bg-[#f7f7f5] disabled:opacity-30"
            aria-label="前のページ"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[64px] text-center font-mono text-xs text-[#37352f]">
            {safePageIndex + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePageIndex >= totalPages - 1}
            onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
            className="rounded p-1 text-[#37352f] hover:bg-[#f7f7f5] disabled:opacity-30"
            aria-label="次のページ"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* ズーム切替 */}
        <button
          type="button"
          onClick={() => setZoomMode((m) => (m === 'fit' ? 'actual' : 'fit'))}
          className="inline-flex items-center gap-1.5 rounded border border-[#e9e9e7] bg-white px-2 py-1 text-xs text-[#37352f] hover:bg-[#f7f7f5]"
        >
          {zoomMode === 'fit' ? (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-[#787774]" />
              拡大表示
            </>
          ) : (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-[#787774]" />
              画面に合わせる
            </>
          )}
        </button>
      </div>

      {/* 規格エラー警告バー */}
      {invalidCount > 0 && (
        <div className="flex items-center gap-2 border-b border-[#f5d0d0] bg-[#fdf2f2] px-4 py-1.5 text-xs text-[#c53030]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            選択中の規格（{settings.format}）に合わないデータが {invalidCount}{' '}
            件あります。「データ」タブで該当行を修正するか、規格を変更してください。
          </span>
        </div>
      )}

      {/* A4用紙キャンバス表示 */}
      <div className="flex-1 overflow-auto p-6">
        <div className="flex min-h-full items-start justify-center">
          <div
            className={`border border-[#e2e1dd] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] ${
              zoomMode === 'fit'
                ? 'w-full max-w-[640px]'
                : 'w-[794px] shrink-0'
            }`}
          >
            <canvas
              ref={canvasRef}
              className="block h-auto w-full"
              aria-label={`A4バーコードブック プレビュー ${safePageIndex + 1}ページ目`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
