import { describe, expect, it } from 'vitest';
import {
  decodeCsvBuffer,
  detectColumns,
  extractItems,
  parseDelimitedText,
} from '../fileParser';

describe('fileParser', () => {
  it('UTF-8 (BOMなし・BOMあり) のCSVバッファをデコードできる', () => {
    const raw = new TextEncoder().encode('バーコード,名称\n4901001000012,コピー用紙');
    const decoded = decodeCsvBuffer(raw.buffer);
    expect(decoded.encoding).toBe('utf-8');
    expect(decoded.text).toContain('コピー用紙');

    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...raw]);
    const decodedBom = decodeCsvBuffer(withBom.buffer);
    expect(decodedBom.encoding).toBe('utf-8');
    expect(decodedBom.text.startsWith('バーコード')).toBe(true);
  });

  it('Shift_JIS バイト列を自動判別してデコードできる', () => {
    // Shift_JIS で "名称" = 0x96 0xBC 0x8F 0xCC, ",123"
    const sjisBytes = new Uint8Array([0x96, 0xbc, 0x8f, 0xcc, 0x2c, 0x31, 0x32, 0x33]);
    const decoded = decodeCsvBuffer(sjisBytes.buffer);
    expect(decoded.encoding).toBe('shift_jis');
    expect(decoded.text).toBe('名称,123');
  });

  it('TSV（Excelクリップボード貼り付け）を正しくパースできる', () => {
    const tsv = '4901001000012\tコピー用紙 A4\r\n4901001000029\tクリアファイル\r\n';
    const rows = parseDelimitedText(tsv);
    expect(rows).toEqual([
      ['4901001000012', 'コピー用紙 A4'],
      ['4901001000029', 'クリアファイル'],
    ]);
  });

  it('ダブルクォートやカンマを含むCSVを正しくパースできる', () => {
    const csv = 'バーコード,名称\n"ITEM-01","ペン, 黒 ""0.5mm"""\nITEM-02,ノート';
    const rows = parseDelimitedText(csv);
    expect(rows).toEqual([
      ['バーコード', '名称'],
      ['ITEM-01', 'ペン, 黒 "0.5mm"'],
      ['ITEM-02', 'ノート'],
    ]);
  });

  it('ヘッダーありの列を自動推定しアイテムを抽出できる', () => {
    const rows = [
      ['商品名', 'JANコード'],
      ['コーヒー', '4901234567894'],
      ['緑茶', '4901234567887'],
    ];
    const detected = detectColumns(rows);
    expect(detected).toEqual({ hasHeader: true, codeCol: 1, nameCol: 0 });

    const items = extractItems(rows, detected);
    expect(items).toHaveLength(2);
    expect(items[0].code).toBe('4901234567894');
    expect(items[0].name).toBe('コーヒー');
  });

  it('ヘッダーなしデータでもコード列と名称列を推定できる', () => {
    const rows = [
      ['コピー用紙', '4901001000012'],
      ['クリアファイル', '4901001000029'],
    ];
    const detected = detectColumns(rows);
    expect(detected.hasHeader).toBe(false);
    expect(detected.codeCol).toBe(1);
    expect(detected.nameCol).toBe(0);
  });
});
