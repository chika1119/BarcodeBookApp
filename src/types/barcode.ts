export type BarcodeFormat =
  | 'CODE128'
  | 'EAN13'
  | 'EAN8'
  | 'CODE39'
  | 'codabar'
  | 'ITF'
  | 'QR';

export interface BarcodeItem {
  id: string;
  code: string;
  name: string;
}

export type CellLayout =
  | 'horizontal-code-left'
  | 'horizontal-name-left'
  | 'stacked';

export type FlowOrder = 'column-first' | 'row-first';

export interface BookSettings {
  format: BarcodeFormat;
  showCodeText: boolean;
  title: string;
  showHeader: boolean;
  showDate: boolean;
  showPageNumbers: boolean;
  showBorders: boolean;
  rowsPerPage: number;
  cellLayout: CellLayout;
  flowOrder: FlowOrder;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  columnGapMm: number;
  rowGapMm: number;
  barcodeHeightRatio: number;
  nameFontSizePt: number;
}

export interface BarcodeFormatOption {
  value: BarcodeFormat;
  label: string;
  description: string;
  example: string;
}

export const BARCODE_FORMAT_OPTIONS: BarcodeFormatOption[] = [
  {
    value: 'CODE128',
    label: 'CODE128（汎用・推奨）',
    description: '英数字・記号に対応した標準的な高密度バーコード',
    example: 'ITEM-00123',
  },
  {
    value: 'EAN13',
    label: 'JAN-13 (EAN-13)',
    description: '12桁または13桁の半角数字（13桁目はチェックディジット）',
    example: '4901234567894',
  },
  {
    value: 'EAN8',
    label: 'JAN-8 (EAN-8)',
    description: '7桁または8桁の半角数字（8桁目はチェックディジット）',
    example: '49123456',
  },
  {
    value: 'CODE39',
    label: 'CODE39',
    description: '半角数字・英大文字・記号（- . $ / + % スペース）',
    example: 'PART-A01',
  },
  {
    value: 'codabar',
    label: 'NW-7 (Codabar)',
    description: '数字と一部記号（- $ : / . +）、前後A〜D可',
    example: 'A1234567A',
  },
  {
    value: 'ITF',
    label: 'ITF（物流コード）',
    description: '2桁以上の偶数桁の半角数字',
    example: '1234567890',
  },
  {
    value: 'QR',
    label: 'QRコード',
    description: '日本語・URL・長文テキストにも対応',
    example: 'https://example.com/item/1',
  },
];

export const DEFAULT_SETTINGS: BookSettings = {
  format: 'CODE128',
  showCodeText: true,
  title: 'バーコードブック',
  showHeader: true,
  showDate: true,
  showPageNumbers: true,
  showBorders: true,
  rowsPerPage: 10,
  cellLayout: 'horizontal-code-left',
  flowOrder: 'column-first',
  marginTopMm: 12,
  marginBottomMm: 12,
  marginLeftMm: 10,
  marginRightMm: 10,
  columnGapMm: 6,
  rowGapMm: 3,
  barcodeHeightRatio: 0.78,
  nameFontSizePt: 9.5,
};

export const SAMPLE_ITEMS: BarcodeItem[] = [
  { id: 'sample-1', code: '4901001000012', name: 'コピー用紙 A4 500枚パック' },
  { id: 'sample-2', code: '4901001000029', name: 'クリアファイル A4 100枚入' },
  { id: 'sample-3', code: '4901001000036', name: '油性ボールペン 黒 0.5mm' },
  { id: 'sample-4', code: '4901001000043', name: '油性ボールペン 赤 0.5mm' },
  { id: 'sample-5', code: '4901001000050', name: '蛍光マーカー 5色セット' },
  { id: 'sample-6', code: '4901001000067', name: 'ホッチキス針 No.10 1000本' },
  { id: 'sample-7', code: '4901001000074', name: '付箋紙 75×75mm イエロー' },
  { id: 'sample-8', code: '4901001000081', name: 'ダブルクリップ 中 10個入' },
  { id: 'sample-9', code: '4901001000098', name: '修正テープ 5mm幅 詰め替え用' },
  { id: 'sample-10', code: '4901001000104', name: 'クラフトテープ 50mm×50m' },
  { id: 'sample-11', code: '4901001000111', name: 'OPP透明梱包テープ 48mm幅' },
  { id: 'sample-12', code: '4901001000128', name: 'ラベルシール A4 24面 20枚' },
  { id: 'sample-13', code: '4901001000135', name: 'アルカリ乾電池 単3形 10本パック' },
  { id: 'sample-14', code: '4901001000142', name: 'アルカリ乾電池 単4形 10本パック' },
  { id: 'sample-15', code: '4901001000159', name: '除菌ウェットティッシュ 詰替用' },
  { id: 'sample-16', code: '4901001000166', name: 'ペーパータオル レギュラー 200枚' },
  { id: 'sample-17', code: '4901001000173', name: 'ごみ袋 45L 半透明 50枚入' },
  { id: 'sample-18', code: '4901001000180', name: 'USB-C 充電ケーブル 1.5m' },
  { id: 'sample-19', code: '4901001000197', name: '電源タップ 6個口 2m 雷ガード付' },
  { id: 'sample-20', code: '4901001000203', name: 'ホワイトボードマーカー 黒 中字' },
  { id: 'sample-21', code: '4901001000210', name: 'カッターナイフ 替刃 大 10枚入' },
  { id: 'sample-22', code: '4901001000227', name: 'ダンボール箱 100サイズ 10枚組' },
  { id: 'sample-23', code: '4901001000234', name: '緩衝材 プチプチ 600mm×10m' },
  { id: 'sample-24', code: '4901001000241', name: 'ハンドソープ 泡タイプ 詰替 450ml' },
];
