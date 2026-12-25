import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type BarcodeItem } from '../../types/barcode';
import { computePageLayout } from '../pageRenderer';

function makeItems(count: number): BarcodeItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-${i + 1}`,
    code: `CODE-${i + 1}`,
    name: `商品 ${i + 1}`,
  }));
}

describe('pageRenderer computePageLayout', () => {
  it('1ページあたり rowsPerPage * 2 件で正しくページ分割する', () => {
    const items = makeItems(24);
    const layout = computePageLayout(items, {
      ...DEFAULT_SETTINGS,
      rowsPerPage: 10,
    });

    expect(layout.itemsPerPage).toBe(20);
    expect(layout.totalPages).toBe(2);
    expect(layout.placements).toHaveLength(24);
    expect(layout.placements[19].pageIndex).toBe(0);
    expect(layout.placements[20].pageIndex).toBe(1);
  });

  it('縦優先（column-first / N字）では左列を埋めてから右列へ配置する', () => {
    const items = makeItems(6);
    const layout = computePageLayout(items, {
      ...DEFAULT_SETTINGS,
      rowsPerPage: 3,
      flowOrder: 'column-first',
    });

    expect(layout.placements.map((p) => [p.colIndex, p.rowIndex])).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
    ]);
    // 右列のX座標は左列より大きい
    expect(layout.placements[3].xMm).toBeGreaterThan(layout.placements[0].xMm);
    // 同じ行のY座標は一致する
    expect(layout.placements[3].yMm).toBe(layout.placements[0].yMm);
  });

  it('横優先（row-first / Z字）では左→右→次行の順で配置する', () => {
    const items = makeItems(6);
    const layout = computePageLayout(items, {
      ...DEFAULT_SETTINGS,
      rowsPerPage: 3,
      flowOrder: 'row-first',
    });

    expect(layout.placements.map((p) => [p.colIndex, p.rowIndex])).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
      [1, 2],
    ]);
  });
});
