import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BARCODE_FORMAT_OPTIONS,
  DEFAULT_SETTINGS,
  type BarcodeFormat,
  type BookSettings,
  type CellLayout,
  type FlowOrder,
} from '../types/barcode';

interface LayoutSettingsPanelProps {
  settings: BookSettings;
  onChange: (next: BookSettings) => void;
}

export const LayoutSettingsPanel: React.FC<LayoutSettingsPanelProps> = ({
  settings,
  onChange,
}) => {
  const update = <K extends keyof BookSettings>(
    key: K,
    value: BookSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  const currentFormatInfo = BARCODE_FORMAT_OPTIONS.find(
    (opt) => opt.value === settings.format
  );

  return (
    <div className="space-y-5 pb-4">
      {/* バーコード規格 */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-medium text-[#787774]">
          バーコード規格
        </h3>
        <div className="space-y-2 rounded-md border border-[#e9e9e7] bg-white p-3">
          <select
            value={settings.format}
            onChange={(e) => update('format', e.target.value as BarcodeFormat)}
            className="w-full rounded border border-[#e9e9e7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#37352f] focus:border-[#2383e2] focus:outline-none"
          >
            {BARCODE_FORMAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {currentFormatInfo && (
            <p className="text-[11px] leading-relaxed text-[#787774]">
              {currentFormatInfo.description}
              <span className="ml-1 font-mono text-[#9b9a97]">
                例: {currentFormatInfo.example}
              </span>
            </p>
          )}
          <label className="flex items-center gap-2 pt-1 text-xs text-[#37352f]">
            <input
              type="checkbox"
              checked={settings.showCodeText}
              onChange={(e) => update('showCodeText', e.target.checked)}
              className="rounded border-[#d3d1cb] accent-[#37352f]"
            />
            バーコード下にコード値を表示する
          </label>
        </div>
      </section>

      {/* 2段組レイアウト */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-medium text-[#787774]">
          A4縦・2段組レイアウト
        </h3>
        <div className="space-y-3 rounded-md border border-[#e9e9e7] bg-white p-3">
          {/* 1ページあたりの行数 */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#37352f]">1ページあたりの行数</span>
              <span className="font-mono text-[#787774]">
                {settings.rowsPerPage} 行（{settings.rowsPerPage * 2} 件 / 頁）
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={15}
              step={1}
              value={settings.rowsPerPage}
              onChange={(e) => update('rowsPerPage', Number(e.target.value))}
              className="w-full accent-[#37352f]"
            />
          </div>

          {/* ブロック内配置 */}
          <div className="space-y-1.5">
            <span className="block text-xs text-[#37352f]">
              ブロック内の配置
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'horizontal-code-left', label: '左コード・右名称' },
                  { id: 'horizontal-name-left', label: '左名称・右コード' },
                  { id: 'stacked', label: '上名称・下コード' },
                ] as { id: CellLayout; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('cellLayout', opt.id)}
                  className={`rounded border px-1.5 py-1.5 text-[11px] transition-colors ${
                    settings.cellLayout === opt.id
                      ? 'border-[#37352f] bg-[#37352f] font-medium text-white'
                      : 'border-[#e9e9e7] bg-white text-[#37352f] hover:bg-[#f7f7f5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 流し込み順序 */}
          <div className="space-y-1.5">
            <span className="block text-xs text-[#37352f]">
              並べ順（流し込み方向）
            </span>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'column-first', label: '縦優先（左列→右列）' },
                  { id: 'row-first', label: '横優先（左→右→次行）' },
                ] as { id: FlowOrder; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('flowOrder', opt.id)}
                  className={`rounded border px-2 py-1.5 text-[11px] transition-colors ${
                    settings.flowOrder === opt.id
                      ? 'border-[#37352f] bg-[#37352f] font-medium text-white'
                      : 'border-[#e9e9e7] bg-white text-[#37352f] hover:bg-[#f7f7f5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ヘッダー・フッター・枠線 */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-medium text-[#787774]">
          ヘッダー・表示設定
        </h3>
        <div className="space-y-2.5 rounded-md border border-[#e9e9e7] bg-white p-3">
          <label className="block space-y-1">
            <span className="text-xs text-[#37352f]">ブックタイトル</span>
            <input
              type="text"
              value={settings.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="バーコードブック"
              className="w-full rounded border border-[#e9e9e7] px-2.5 py-1.5 text-xs text-[#37352f] focus:border-[#2383e2] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 pt-0.5 text-xs text-[#37352f]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.showHeader}
                onChange={(e) => update('showHeader', e.target.checked)}
                className="rounded border-[#d3d1cb] accent-[#37352f]"
              />
              ヘッダーを表示
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.showDate}
                disabled={!settings.showHeader}
                onChange={(e) => update('showDate', e.target.checked)}
                className="rounded border-[#d3d1cb] accent-[#37352f]"
              />
              作成日を表示
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.showPageNumbers}
                onChange={(e) => update('showPageNumbers', e.target.checked)}
                className="rounded border-[#d3d1cb] accent-[#37352f]"
              />
              ページ番号
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.showBorders}
                onChange={(e) => update('showBorders', e.target.checked)}
                className="rounded border-[#d3d1cb] accent-[#37352f]"
              />
              セル枠線を表示
            </label>
          </div>
        </div>
      </section>

      {/* 余白・文字サイズ・バーコード高さ */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-medium text-[#787774]">
          余白・サイズ微調整
        </h3>
        <div className="space-y-3 rounded-md border border-[#e9e9e7] bg-white p-3">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] text-[#787774]">上下余白 (mm)</span>
              <input
                type="number"
                min={5}
                max={30}
                value={settings.marginTopMm}
                onChange={(e) => {
                  const v = Math.max(5, Math.min(30, Number(e.target.value) || 5));
                  onChange({ ...settings, marginTopMm: v, marginBottomMm: v });
                }}
                className="w-full rounded border border-[#e9e9e7] px-2 py-1 font-mono text-xs focus:border-[#2383e2] focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#787774]">左右余白 (mm)</span>
              <input
                type="number"
                min={5}
                max={30}
                value={settings.marginLeftMm}
                onChange={(e) => {
                  const v = Math.max(5, Math.min(30, Number(e.target.value) || 5));
                  onChange({ ...settings, marginLeftMm: v, marginRightMm: v });
                }}
                className="w-full rounded border border-[#e9e9e7] px-2 py-1 font-mono text-xs focus:border-[#2383e2] focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#787774]">段間 (mm)</span>
              <input
                type="number"
                min={0}
                max={20}
                value={settings.columnGapMm}
                onChange={(e) =>
                  update(
                    'columnGapMm',
                    Math.max(0, Math.min(20, Number(e.target.value) || 0))
                  )
                }
                className="w-full rounded border border-[#e9e9e7] px-2 py-1 font-mono text-xs focus:border-[#2383e2] focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#787774]">行間 (mm)</span>
              <input
                type="number"
                min={0}
                max={12}
                step={0.5}
                value={settings.rowGapMm}
                onChange={(e) =>
                  update(
                    'rowGapMm',
                    Math.max(0, Math.min(12, Number(e.target.value) || 0))
                  )
                }
                className="w-full rounded border border-[#e9e9e7] px-2 py-1 font-mono text-xs focus:border-[#2383e2] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#37352f]">名称の文字サイズ</span>
              <span className="font-mono text-[#787774]">
                {settings.nameFontSizePt} pt
              </span>
            </div>
            <input
              type="range"
              min={7}
              max={14}
              step={0.5}
              value={settings.nameFontSizePt}
              onChange={(e) => update('nameFontSizePt', Number(e.target.value))}
              className="w-full accent-[#37352f]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#37352f]">バーコード高さ比率</span>
              <span className="font-mono text-[#787774]">
                {Math.round(settings.barcodeHeightRatio * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.05}
              value={settings.barcodeHeightRatio}
              onChange={(e) =>
                update('barcodeHeightRatio', Number(e.target.value))
              }
              className="w-full accent-[#37352f]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onChange(DEFAULT_SETTINGS)}
          className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs text-[#787774] hover:bg-[#efefed] hover:text-[#37352f]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          レイアウトを初期値に戻す
        </button>
      </div>
    </div>
  );
};
