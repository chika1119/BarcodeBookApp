import React, { useMemo, useState } from 'react';
import { AlertCircle, Plus, Search, Trash2 } from 'lucide-react';
import type { BarcodeFormat, BarcodeItem } from '../types/barcode';
import { validateBarcodeValue } from '../utils/barcodeRenderer';

interface DataTableProps {
  items: BarcodeItem[];
  format: BarcodeFormat;
  onUpdateItem: (id: string, field: 'code' | 'name', value: string) => void;
  onAddItem: () => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export const DataTable: React.FC<DataTableProps> = ({
  items,
  format,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col space-y-2">
      {/* ヘッダーバー */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#787774]">
          データ一覧（{items.length} 件）
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#37352f] hover:bg-[#efefed]"
          >
            <Plus className="h-3.5 w-3.5" />
            行を追加
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded px-2 py-1 text-[11px] text-[#787774] hover:bg-[#fdf2f2] hover:text-[#c53030]"
            >
              すべて削除
            </button>
          )}
        </div>
      </div>

      {/* 検索フィルタ */}
      {items.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9b9a97]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="バーコードや名称で絞り込み..."
            className="w-full rounded-md border border-[#e9e9e7] bg-white py-1 pr-2.5 pl-8 text-xs text-[#37352f] placeholder:text-[#a8a6a1] focus:border-[#2383e2] focus:outline-none"
          />
        </div>
      )}

      {/* テーブル本体 */}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-md border border-[#e9e9e7] bg-white">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <p className="text-xs text-[#787774]">データがありません</p>
            <p className="mt-1 text-[11px] text-[#9b9a97]">
              CSV/Excelの読み込み、クリップボード貼り付け、または「行を追加」から始められます
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-[#e9e9e7] bg-[#f7f7f5] text-[11px] font-medium text-[#787774]">
              <tr>
                <th className="w-7 px-2 py-1.5 text-center">#</th>
                <th className="w-[42%] px-2 py-1.5">バーコード</th>
                <th className="px-2 py-1.5">名称</th>
                <th className="w-7 px-1 py-1.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efefed]">
              {filteredItems.map((item) => {
                const index = items.findIndex((x) => x.id === item.id);
                const validation = validateBarcodeValue(item.code, format);

                return (
                  <tr
                    key={item.id}
                    className={`group transition-colors hover:bg-[#f7f7f5] ${
                      !validation.valid ? 'bg-[#fffafa]' : ''
                    }`}
                  >
                    <td className="px-1.5 py-1 text-center text-[11px] text-[#9b9a97]">
                      {!validation.valid ? (
                        <span
                          title={validation.reason}
                          className="inline-flex items-center justify-center text-[#c53030]"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        index + 1
                      )}
                    </td>
                    <td className="px-1 py-0.5">
                      <input
                        type="text"
                        value={item.code}
                        onChange={(e) =>
                          onUpdateItem(item.id, 'code', e.target.value)
                        }
                        placeholder="コード値"
                        className={`w-full rounded bg-transparent px-1.5 py-1 font-mono text-xs focus:bg-white focus:ring-1 focus:outline-none ${
                          !validation.valid
                            ? 'text-[#c53030] focus:ring-[#c53030]'
                            : 'text-[#37352f] focus:ring-[#2383e2]'
                        }`}
                      />
                    </td>
                    <td className="px-1 py-0.5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          onUpdateItem(item.id, 'name', e.target.value)
                        }
                        placeholder="名称"
                        className="w-full rounded bg-transparent px-1.5 py-1 text-xs text-[#37352f] focus:bg-white focus:ring-1 focus:ring-[#2383e2] focus:outline-none"
                      />
                    </td>
                    <td className="px-1 py-0.5 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="rounded p-1 text-[#b4b3ae] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#fdf2f2] hover:text-[#c53030]"
                        aria-label="行を削除"
                        title="削除"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
