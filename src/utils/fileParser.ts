import * as XLSX from 'xlsx';
import type { BarcodeItem } from '../types/barcode';

export interface ParsedTableResult {
  rows: string[][];
  sourceName: string;
  encoding?: 'utf-8' | 'shift_jis' | 'excel' | 'clipboard';
}

export interface DetectedColumns {
  hasHeader: boolean;
  codeCol: number;
  nameCol: number;
}

const CODE_HEADER_PATTERNS = [
  /barcode/i,
  /bar_?code/i,
  /jan/i,
  /ean/i,
  /sku/i,
  /code/i,
  /バーコード/,
  /コード/,
  /品番/,
  /商品番号/,
  /型番/,
  /番号/,
];

const NAME_HEADER_PATTERNS = [
  /name/i,
  /label/i,
  /title/i,
  /item/i,
  /product/i,
  /desc/i,
  /名称/,
  /商品名/,
  /品名/,
  /項目名/,
  /名前/,
  /ラベル/,
  /説明/,
];

/**
 * CSVバイナリを UTF-8 (BOMあり/なし) または Shift_JIS (cp932) として自動デコードする
 */
export function decodeCsvBuffer(buffer: ArrayBuffer): {
  text: string;
  encoding: 'utf-8' | 'shift_jis';
} {
  const bytes = new Uint8Array(buffer);

  // UTF-8 BOM (EF BB BF)
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
  ) {
    const decoder = new TextDecoder('utf-8');
    return { text: decoder.decode(bytes.subarray(3)), encoding: 'utf-8' };
  }

  // 厳密な UTF-8 として試行
  try {
    const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
    return { text: utf8Decoder.decode(bytes), encoding: 'utf-8' };
  } catch {
    // 失敗したら Shift_JIS にフォールバック
    const sjisDecoder = new TextDecoder('shift_jis');
    return { text: sjisDecoder.decode(bytes), encoding: 'shift_jis' };
  }
}

/**
 * タブ区切り（TSV）またはカンマ区切り（CSV）のテキストを2次元配列へパースする
 * Excel/スプレッドシートからのクリップボード貼り付けにも対応
 */
export function parseDelimitedText(text: string): string[][] {
  const normalized = text.replace(/^\uFEFF/, '');
  if (!normalized.trim()) return [];

  // 先頭数行から区切り文字を自動判別（タブがあればTSVを優先）
  const sampleLines = normalized
    .split(/\r\n|\n|\r/)
    .filter((l) => l.trim().length > 0)
    .slice(0, 5);
  const tabCount = sampleLines.reduce(
    (sum, line) => sum + (line.match(/\t/g)?.length ?? 0),
    0
  );
  const commaCount = sampleLines.reduce(
    (sum, line) => sum + (line.match(/,/g)?.length ?? 0),
    0
  );
  const delimiter = tabCount > 0 && tabCount >= commaCount ? '\t' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"' && currentCell.length === 0) {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  // 完全に空の行を除外し、列数を最大列数に揃える
  const nonEmptyRows = rows.filter((row) =>
    row.some((cell) => cell.trim().length > 0)
  );
  if (nonEmptyRows.length === 0) return [];

  const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
  return nonEmptyRows.map((r) => {
    const padded = [...r];
    while (padded.length < maxCols) padded.push('');
    return padded;
  });
}

/**
 * CSV / TSV / Excel ファイルを読み込み、2次元配列として返す
 */
export async function parseSpreadsheetFile(
  file: File
): Promise<ParsedTableResult> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { rows: [], sourceName: file.name, encoding: 'excel' };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      defval: '',
    });

    const stringRows = rawRows
      .map((row) =>
        Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
      )
      .filter((row) => row.some((cell) => cell.length > 0));

    if (stringRows.length === 0) {
      return { rows: [], sourceName: file.name, encoding: 'excel' };
    }

    const maxCols = Math.max(...stringRows.map((r) => r.length));
    const paddedRows = stringRows.map((r) => {
      const copy = [...r];
      while (copy.length < maxCols) copy.push('');
      return copy;
    });

    return { rows: paddedRows, sourceName: file.name, encoding: 'excel' };
  }

  const { text, encoding } = decodeCsvBuffer(buffer);
  const rows = parseDelimitedText(text);
  return { rows, sourceName: file.name, encoding };
}

/**
 * ヘッダー行の有無と、バーコード列・名称列を自動推定する
 */
export function detectColumns(rows: string[][]): DetectedColumns {
  if (rows.length === 0) {
    return { hasHeader: false, codeCol: 0, nameCol: 1 };
  }

  const colCount = rows[0].length;
  if (colCount === 1) {
    const first = rows[0][0] ?? '';
    const looksLikeHeader = CODE_HEADER_PATTERNS.some((re) => re.test(first));
    return { hasHeader: looksLikeHeader, codeCol: 0, nameCol: 0 };
  }

  const firstRow = rows[0];
  let matchedCodeCol = -1;
  let matchedNameCol = -1;

  firstRow.forEach((cell, idx) => {
    if (
      matchedCodeCol === -1 &&
      CODE_HEADER_PATTERNS.some((re) => re.test(cell))
    ) {
      matchedCodeCol = idx;
    } else if (
      matchedNameCol === -1 &&
      NAME_HEADER_PATTERNS.some((re) => re.test(cell))
    ) {
      matchedNameCol = idx;
    }
  });

  if (matchedCodeCol !== -1 || matchedNameCol !== -1) {
    const codeCol = matchedCodeCol !== -1 ? matchedCodeCol : matchedNameCol === 0 ? 1 : 0;
    const nameCol =
      matchedNameCol !== -1
        ? matchedNameCol
        : codeCol === 0
          ? Math.min(1, colCount - 1)
          : 0;
    return { hasHeader: true, codeCol, nameCol };
  }

  // ヘッダーキーワードがない場合、データ形状（ASCII英数字主体の列をコード列とみなす）から推定
  const sampleRows = rows.slice(0, Math.min(rows.length, 10));
  const codeScores = Array.from({ length: colCount }, (_, colIdx) => {
    let score = 0;
    for (const row of sampleRows) {
      const val = (row[colIdx] ?? '').trim();
      if (!val) continue;
      if (/^[0-9A-Za-z\-_.+$/%:]+$/.test(val)) score += 2;
      if (/^\d{6,14}$/.test(val)) score += 3;
      if (/[^\x20-\x7E]/.test(val)) score -= 3;
    }
    return score;
  });

  let bestCodeCol = 0;
  let bestScore = -Infinity;
  codeScores.forEach((score, idx) => {
    if (score > bestScore) {
      bestScore = score;
      bestCodeCol = idx;
    }
  });

  const bestNameCol = bestCodeCol === 0 ? Math.min(1, colCount - 1) : 0;
  return { hasHeader: false, codeCol: bestCodeCol, nameCol: bestNameCol };
}

/**
 * 2次元配列から BarcodeItem[] を抽出する
 */
export function extractItems(
  rows: string[][],
  options: { hasHeader: boolean; codeCol: number; nameCol: number }
): BarcodeItem[] {
  const startIdx = options.hasHeader ? 1 : 0;
  const items: BarcodeItem[] = [];
  const timestamp = Date.now();

  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    const code = (row[options.codeCol] ?? '').trim();
    const name =
      options.codeCol === options.nameCol
        ? ''
        : (row[options.nameCol] ?? '').trim();

    if (!code && !name) continue;

    items.push({
      id: `item-${timestamp}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      code,
      name,
    });
  }

  return items;
}

/**
 * ひな形CSV（UTF-8 BOM付き）の文字列を生成する
 */
export function createSampleCsvContent(): string {
  const lines = [
    'バーコード,名称',
    '4901001000012,コピー用紙 A4 500枚パック',
    '4901001000029,クリアファイル A4 100枚入',
    '4901001000036,油性ボールペン 黒 0.5mm',
    '4901001000043,蛍光マーカー 5色セット',
    '4901001000050,ホッチキス針 No.10 1000本',
  ];
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}
