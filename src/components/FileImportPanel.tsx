import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { BarcodeItem } from '../types/barcode';
import {
  createSampleCsvContent,
  detectColumns,
  extractItems,
  parseDelimitedText,
  parseSpreadsheetFile,
  type ParsedTableResult,
} from '../utils/fileParser';

interface FileImportPanelProps {
  onImportItems: (items: BarcodeItem[], mode: 'replace' | 'append') => void;
  onLoadSample: () => void;
}

export const FileImportPanel: React.FC<FileImportPanelProps> = ({
  onImportItems,
  onLoadSample,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 列マッピング調整用の直近読み込みデータ
  const [pendingTable, setPendingTable] = useState<ParsedTableResult | null>(
    null
  );
  const [hasHeader, setHasHeader] = useState(true);
  const [codeCol, setCodeCol] = useState(0);
  const [nameCol, setNameCol] = useState(1);

  const applyParsedTable = (
    parsed: ParsedTableResult,
    mode: 'replace' | 'append'
  ) => {
    setErrorMessage(null);
    if (parsed.rows.length === 0) {
      setErrorMessage('読み込めるデータが見つかりませんでした。');
      return;
    }

    const detected = detectColumns(parsed.rows);
    setPendingTable(parsed);
    setHasHeader(detected.hasHeader);
    setCodeCol(detected.codeCol);
    setNameCol(detected.nameCol);

    const items = extractItems(parsed.rows, detected);
    onImportItems(items, mode);

    const encLabel =
      parsed.encoding === 'shift_jis'
        ? 'Shift_JIS'
        : parsed.encoding === 'utf-8'
          ? 'UTF-8'
          : parsed.encoding === 'excel'
            ? 'Excel'
            : 'クリップボード';
    setStatusMessage(
      `${parsed.sourceName}（${encLabel}）から ${items.length} 件を${mode === 'replace' ? '読み込み' : '追加'}しました`
    );
  };

  const handleFile = async (file: File) => {
    try {
      setErrorMessage(null);
      const parsed = await parseSpreadsheetFile(file);
      applyParsedTable(parsed, importMode);
    } catch {
      setErrorMessage(
        'ファイルの読み込みに失敗しました。CSV または Excel (.xlsx / .xls) を指定してください。'
      );
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleClipboardButton = async () => {
    setErrorMessage(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setErrorMessage('クリップボードにテキストがありません。');
        return;
      }
      const rows = parseDelimitedText(text);
      applyParsedTable(
        { rows, sourceName: 'クリップボード', encoding: 'clipboard' },
        importMode
      );
    } catch {
      // ブラウザ権限で読めない場合は貼り付けボックスを開く
      setShowPasteBox(true);
      setErrorMessage(
        'クリップボードへの自動アクセスが許可されませんでした。下の欄に Ctrl+V で貼り付けてください。'
      );
    }
  };

  const handleApplyPasteText = () => {
    if (!pasteText.trim()) return;
    const rows = parseDelimitedText(pasteText);
    applyParsedTable(
      { rows, sourceName: '貼り付けデータ', encoding: 'clipboard' },
      importMode
    );
    setPasteText('');
    setShowPasteBox(false);
  };

  const handleRemapApply = (
    nextHasHeader: boolean,
    nextCodeCol: number,
    nextNameCol: number
  ) => {
    setHasHeader(nextHasHeader);
    setCodeCol(nextCodeCol);
    setNameCol(nextNameCol);
    if (!pendingTable) return;
    const items = extractItems(pendingTable.rows, {
      hasHeader: nextHasHeader,
      codeCol: nextCodeCol,
      nameCol: nextNameCol,
    });
    onImportItems(items, 'replace');
    setStatusMessage(`列設定を更新しました（${items.length} 件）`);
  };

  const handleDownloadTemplate = () => {
    const csv = createSampleCsvContent();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'barcode_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const colCount = pendingTable?.rows[0]?.length ?? 0;
  const colOptions = Array.from({ length: colCount }, (_, idx) => {
    const sample = pendingTable?.rows[0]?.[idx] ?? '';
    const preview = sample.length > 14 ? sample.slice(0, 14) + '…' : sample;
    return {
      idx,
      label: `列 ${idx + 1}${preview ? `（${preview}）` : ''}`,
    };
  });

  return (
    <div className="space-y-3">
      {/* 取り込みモード切替 */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#787774]">
          データ取り込み
        </span>
        <div className="inline-flex rounded-md border border-[#e9e9e7] bg-white p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setImportMode('replace')}
            className={`rounded px-2 py-0.5 transition-colors ${
              importMode === 'replace'
                ? 'bg-[#37352f] text-white'
                : 'text-[#787774] hover:text-[#37352f]'
            }`}
          >
            上書き
          </button>
          <button
            type="button"
            onClick={() => setImportMode('append')}
            className={`rounded px-2 py-0.5 transition-colors ${
              importMode === 'append'
                ? 'bg-[#37352f] text-white'
                : 'text-[#787774] hover:text-[#37352f]'
            }`}
          >
            末尾に追加
          </button>
        </div>
      </div>

      {/* ドロップゾーン */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-md border border-dashed px-3 py-4 text-center transition-colors ${
          isDragging
            ? 'border-[#2383e2] bg-[#f0f7ff]'
            : 'border-[#d3d1cb] bg-white hover:bg-[#f7f7f5]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleFile(file);
              e.target.value = '';
            }
          }}
        />
        <div className="flex flex-col items-center gap-1">
          <Upload className="h-4 w-4 text-[#787774]" />
          <p className="text-xs font-medium text-[#37352f]">
            CSV / Excel ファイルをドロップまたは選択
          </p>
          <p className="text-[11px] text-[#787774]">
            .xlsx / .xls / .csv（UTF-8・Shift_JIS 自動対応）
          </p>
        </div>
      </div>

      {/* クイックアクション行 */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => void handleClipboardButton()}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#e9e9e7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#37352f] transition-colors hover:bg-[#efefed]"
        >
          <ClipboardPaste className="h-3.5 w-3.5 text-[#787774]" />
          クリップボード貼付
        </button>
        <button
          type="button"
          onClick={() => setShowPasteBox((v) => !v)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showPasteBox
              ? 'border-[#37352f] bg-[#37352f] text-white'
              : 'border-[#e9e9e7] bg-white text-[#37352f] hover:bg-[#efefed]'
          }`}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          貼り付け欄を開く
        </button>
      </div>

      {/* 手動貼り付けエリア */}
      {showPasteBox && (
        <div className="space-y-2 rounded-md border border-[#e9e9e7] bg-white p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#787774]">
              Excel・スプレッドシートからコピーして Ctrl+V で貼り付け
            </span>
            <button
              type="button"
              onClick={() => setShowPasteBox(false)}
              className="rounded p-0.5 text-[#787774] hover:bg-[#f7f7f5]"
              aria-label="閉じる"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            onPaste={(e) => {
              // 貼り付け直後に自動パースせず確認してから反映できるようそのまま入力
              const text = e.clipboardData.getData('text');
              if (text && !pasteText) {
                setPasteText(text);
                e.preventDefault();
              }
            }}
            rows={4}
            placeholder={'4901001000012\tコピー用紙 A4\n4901001000029\tクリアファイル A4'}
            className="w-full resize-y rounded border border-[#e9e9e7] bg-[#fbfbfa] px-2 py-1.5 font-mono text-xs text-[#37352f] focus:border-[#2383e2] focus:bg-white focus:outline-none"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setPasteText('')}
              className="rounded px-2 py-1 text-xs text-[#787774] hover:bg-[#f7f7f5]"
            >
              クリア
            </button>
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={handleApplyPasteText}
              className="rounded bg-[#37352f] px-3 py-1 text-xs font-medium text-white hover:bg-[#2f2d28] disabled:opacity-40"
            >
              取り込む
            </button>
          </div>
        </div>
      )}

      {/* 列マッピング調整バー */}
      {pendingTable && colCount >= 2 && (
        <div className="space-y-2 rounded-md border border-[#e9e9e7] bg-white p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#37352f]">
              列の割り当て（{pendingTable.sourceName}）
            </span>
            <button
              type="button"
              onClick={() => setPendingTable(null)}
              className="rounded p-0.5 text-[#787774] hover:bg-[#f7f7f5]"
              title="閉じる"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#37352f]">
            <input
              type="checkbox"
              checked={hasHeader}
              onChange={(e) =>
                handleRemapApply(e.target.checked, codeCol, nameCol)
              }
              className="rounded border-[#d3d1cb] accent-[#37352f]"
            />
            1行目をヘッダー行として除外する
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="block text-[11px] text-[#787774]">
                バーコード列
              </span>
              <select
                value={codeCol}
                onChange={(e) =>
                  handleRemapApply(hasHeader, Number(e.target.value), nameCol)
                }
                className="w-full rounded border border-[#e9e9e7] bg-white px-2 py-1 text-xs text-[#37352f] focus:border-[#2383e2] focus:outline-none"
              >
                {colOptions.map((opt) => (
                  <option key={opt.idx} value={opt.idx}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] text-[#787774]">名称列</span>
              <select
                value={nameCol}
                onChange={(e) =>
                  handleRemapApply(hasHeader, codeCol, Number(e.target.value))
                }
                className="w-full rounded border border-[#e9e9e7] bg-white px-2 py-1 text-xs text-[#37352f] focus:border-[#2383e2] focus:outline-none"
              >
                {colOptions.map((opt) => (
                  <option key={opt.idx} value={opt.idx}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {/* 補助リンク（サンプル・テンプレート） */}
      <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#787774]">
        <button
          type="button"
          onClick={() => {
            onLoadSample();
            setPendingTable(null);
            setErrorMessage(null);
            setStatusMessage('サンプルデータ（24件）を読み込みました');
          }}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#efefed] hover:text-[#37352f]"
        >
          <Sparkles className="h-3 w-3" />
          サンプル読込
        </button>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#efefed] hover:text-[#37352f]"
        >
          <Download className="h-3 w-3" />
          CSVひな形
        </button>
      </div>

      {/* ステータス / エラー表示 */}
      {statusMessage && (
        <p className="rounded bg-[#f0f7ff] px-2.5 py-1.5 text-[11px] text-[#1b64b0]">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p className="rounded bg-[#fdf2f2] px-2.5 py-1.5 text-[11px] text-[#c53030]">
          {errorMessage}
        </p>
      )}
    </div>
  );
};
