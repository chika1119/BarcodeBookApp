import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Download,
  Loader2,
  SlidersHorizontal,
  Table2,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  SAMPLE_ITEMS,
  type BarcodeItem,
  type BookSettings,
} from './types/barcode';
import { validateBarcodeValue } from './utils/barcodeRenderer';
import { computePageLayout } from './utils/pageRenderer';
import { exportBookToPdf } from './utils/pdfExporter';
import { FileImportPanel } from './components/FileImportPanel';
import { DataTable } from './components/DataTable';
import { LayoutSettingsPanel } from './components/LayoutSettingsPanel';
import { BookPreview } from './components/BookPreview';

export const App: React.FC = () => {
  const [items, setItems] = useState<BarcodeItem[]>(SAMPLE_ITEMS);
  const [settings, setSettings] = useState<BookSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<'data' | 'layout'>('data');
  const [exportProgress, setExportProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const layoutSummary = useMemo(
    () => computePageLayout(items, settings),
    [items, settings]
  );

  const invalidCount = useMemo(
    () =>
      items.filter(
        (item) => !validateBarcodeValue(item.code, settings.format).valid
      ).length,
    [items, settings.format]
  );

  const handleImportItems = (
    imported: BarcodeItem[],
    mode: 'replace' | 'append'
  ) => {
    setItems((prev) => (mode === 'replace' ? imported : [...prev, ...imported]));
  };

  const handleUpdateItem = (
    id: string,
    field: 'code' | 'name',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code: '',
        name: '',
      },
    ]);
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportPdf = async () => {
    if (items.length === 0 || exportProgress) return;
    try {
      setExportProgress({ current: 1, total: layoutSummary.totalPages });
      await exportBookToPdf(items, settings, (current, total) => {
        setExportProgress({ current, total });
      });
    } finally {
      setExportProgress(null);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white text-[#37352f]">
      {/* トップバー（Notion風フラットヘッダー） */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#e9e9e7] bg-white px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#f7f7f5] text-[#37352f]">
            <Barcode className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-sm font-semibold tracking-tight text-[#37352f]">
              バーコードブック作成
            </h1>
            <span className="hidden text-xs text-[#787774] sm:inline">
              {items.length} 件 · {items.length === 0 ? 0 : layoutSummary.totalPages}{' '}
              ページ · {settings.format}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={items.length === 0 || exportProgress !== null}
          onClick={() => void handleExportPdf()}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#37352f] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2f2d28] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {exportProgress ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              PDF生成中 ({exportProgress.current}/{exportProgress.total})
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              PDFダウンロード
            </>
          )}
        </button>
      </header>

      {/* メイン2ペイン */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 左サイドパネル */}
        <aside className="flex h-[48%] w-full shrink-0 flex-col border-b border-[#e9e9e7] bg-[#f7f7f5] lg:h-full lg:w-[420px] lg:border-r lg:border-b-0">
          {/* タブ切替 */}
          <div className="flex border-b border-[#e9e9e7] px-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('data')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === 'data'
                  ? 'border-[#37352f] text-[#37352f]'
                  : 'border-transparent text-[#787774] hover:text-[#37352f]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              データ
              <span className="rounded bg-[#e9e9e7] px-1.5 py-0.5 text-[10px] text-[#37352f]">
                {items.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('layout')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === 'layout'
                  ? 'border-[#37352f] text-[#37352f]'
                  : 'border-transparent text-[#787774] hover:text-[#37352f]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              レイアウト
            </button>
          </div>

          {/* タブコンテンツ */}
          {activeTab === 'data' ? (
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-3.5">
              <FileImportPanel
                onImportItems={handleImportItems}
                onLoadSample={() => setItems(SAMPLE_ITEMS)}
              />
              <DataTable
                items={items}
                format={settings.format}
                onUpdateItem={handleUpdateItem}
                onAddItem={handleAddItem}
                onDeleteItem={handleDeleteItem}
                onClearAll={() => setItems([])}
              />
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
              <LayoutSettingsPanel settings={settings} onChange={setSettings} />
            </div>
          )}
        </aside>

        {/* 右メインプレビュー */}
        <main className="min-h-0 flex-1">
          <BookPreview
            items={items}
            settings={settings}
            invalidCount={invalidCount}
          />
        </main>
      </div>
    </div>
  );
};

export default App;
