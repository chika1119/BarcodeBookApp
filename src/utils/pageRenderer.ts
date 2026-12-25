import type { BarcodeItem, BookSettings } from '../types/barcode';
import {
  renderBarcodeToCanvas,
  validateBarcodeValue,
} from './barcodeRenderer';

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const COLUMNS_PER_PAGE = 2;

export interface CellPlacement {
  item: BarcodeItem;
  globalIndex: number;
  pageIndex: number;
  colIndex: 0 | 1;
  rowIndex: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export interface PageLayoutSummary {
  totalPages: number;
  itemsPerPage: number;
  headerHeightMm: number;
  footerHeightMm: number;
  cellWidthMm: number;
  cellHeightMm: number;
  placements: CellPlacement[];
}

/**
 * A4縦・左右2段組のページ分割と各セルのmm座標を計算する純粋関数
 */
export function computePageLayout(
  items: BarcodeItem[],
  settings: BookSettings
): PageLayoutSummary {
  const rowsPerPage = Math.max(1, Math.min(20, Math.round(settings.rowsPerPage)));
  const itemsPerPage = rowsPerPage * COLUMNS_PER_PAGE;
  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));

  const headerHeightMm = settings.showHeader ? 11 : 0;
  const footerHeightMm = settings.showPageNumbers ? 7 : 0;

  const contentLeft = settings.marginLeftMm;
  const contentTop = settings.marginTopMm + headerHeightMm;
  const contentWidth = Math.max(
    40,
    A4_WIDTH_MM - settings.marginLeftMm - settings.marginRightMm
  );
  const contentHeight = Math.max(
    60,
    A4_HEIGHT_MM -
      settings.marginTopMm -
      settings.marginBottomMm -
      headerHeightMm -
      footerHeightMm
  );

  const cellWidthMm = (contentWidth - settings.columnGapMm) / COLUMNS_PER_PAGE;
  const cellHeightMm =
    (contentHeight - settings.rowGapMm * (rowsPerPage - 1)) / rowsPerPage;

  const placements: CellPlacement[] = items.map((item, globalIndex) => {
    const pageIndex = Math.floor(globalIndex / itemsPerPage);
    const indexInPage = globalIndex % itemsPerPage;

    let colIndex: 0 | 1;
    let rowIndex: number;

    if (settings.flowOrder === 'column-first') {
      // 縦優先（N字）: 左列を上から下まで埋めてから右列へ
      colIndex = (indexInPage < rowsPerPage ? 0 : 1) as 0 | 1;
      rowIndex = indexInPage % rowsPerPage;
    } else {
      // 横優先（Z字）: 左→右→次行
      rowIndex = Math.floor(indexInPage / COLUMNS_PER_PAGE);
      colIndex = (indexInPage % COLUMNS_PER_PAGE) as 0 | 1;
    }

    const xMm = contentLeft + colIndex * (cellWidthMm + settings.columnGapMm);
    const yMm = contentTop + rowIndex * (cellHeightMm + settings.rowGapMm);

    return {
      item,
      globalIndex,
      pageIndex,
      colIndex,
      rowIndex,
      xMm,
      yMm,
      widthMm: cellWidthMm,
      heightMm: cellHeightMm,
    };
  });

  return {
    totalPages,
    itemsPerPage,
    headerHeightMm,
    footerHeightMm,
    cellWidthMm,
    cellHeightMm,
    placements,
  };
}

function mmToPx(mm: number, dpi: number): number {
  return (mm / 25.4) * dpi;
}

function ptToPx(pt: number, dpi: number): number {
  return (pt / 72) * dpi;
}

/**
 * 日本語を含むテキストを指定幅で文字単位折り返しし、最大行数で省略する
 */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  if (!text || maxLines <= 0) return [];
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length === maxLines) {
          // 最終行に省略記号を付与
          let last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + '…';
          return lines;
        }
      } else {
        current = test;
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        return lines;
      }
    }
  }

  return lines.slice(0, maxLines);
}

function formatTodayJa(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

const FONT_FAMILY =
  '"Yu Gothic UI", "Meiryo", "Hiragino Sans", "Noto Sans JP", sans-serif';

/**
 * 指定ページのA4縦・2段組バーコードブックをCanvasに高解像度描画する
 * プレビュー（例: 144DPI）とPDF出力（300DPI）で共通利用する
 */
export async function renderBookPageToCanvas(
  canvas: HTMLCanvasElement,
  allItems: BarcodeItem[],
  pageIndex: number,
  settings: BookSettings,
  dpi: number
): Promise<void> {
  const widthPx = Math.round(mmToPx(A4_WIDTH_MM, dpi));
  const heightPx = Math.round(mmToPx(A4_HEIGHT_MM, dpi));

  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 白背景
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, widthPx, heightPx);

  const layout = computePageLayout(allItems, settings);
  const pageCells = layout.placements.filter((p) => p.pageIndex === pageIndex);

  // ヘッダー描画
  if (settings.showHeader) {
    const leftPx = mmToPx(settings.marginLeftMm, dpi);
    const rightPx = mmToPx(A4_WIDTH_MM - settings.marginRightMm, dpi);
    const headerTopPx = mmToPx(settings.marginTopMm, dpi);
    const headerBottomPx = mmToPx(
      settings.marginTopMm + layout.headerHeightMm - 2.5,
      dpi
    );

    ctx.fillStyle = '#2f2d28';
    ctx.font = `600 ${ptToPx(12, dpi)}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const titleText = settings.title.trim() || 'バーコードブック';
    ctx.fillText(titleText, leftPx, (headerTopPx + headerBottomPx) / 2);

    if (settings.showDate) {
      ctx.fillStyle = '#787774';
      ctx.font = `400 ${ptToPx(8.5, dpi)}px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(
        formatTodayJa(),
        rightPx,
        (headerTopPx + headerBottomPx) / 2
      );
    }

    // ヘッダー下線
    ctx.strokeStyle = '#d3d1cb';
    ctx.lineWidth = Math.max(1, mmToPx(0.25, dpi));
    ctx.beginPath();
    ctx.moveTo(leftPx, headerBottomPx);
    ctx.lineTo(rightPx, headerBottomPx);
    ctx.stroke();
  }

  // フッター（ページ番号）描画
  if (settings.showPageNumbers) {
    const footerY = mmToPx(
      A4_HEIGHT_MM - settings.marginBottomMm - layout.footerHeightMm * 0.35,
      dpi
    );
    ctx.fillStyle = '#787774';
    ctx.font = `400 ${ptToPx(8.5, dpi)}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${pageIndex + 1} / ${layout.totalPages}`,
      widthPx / 2,
      footerY
    );
  }

  // 各セル描画
  const paddingPx = mmToPx(2.0, dpi);
  const innerGapPx = mmToPx(2.2, dpi);
  const borderWidthPx = Math.max(1, mmToPx(0.2, dpi));
  const nameFontPx = ptToPx(settings.nameFontSizePt, dpi);
  const lineHeightPx = nameFontPx * 1.32;

  for (const cell of pageCells) {
    const cx = mmToPx(cell.xMm, dpi);
    const cy = mmToPx(cell.yMm, dpi);
    const cw = mmToPx(cell.widthMm, dpi);
    const ch = mmToPx(cell.heightMm, dpi);

    // セル枠線
    if (settings.showBorders) {
      ctx.strokeStyle = '#d3d1cb';
      ctx.lineWidth = borderWidthPx;
      ctx.strokeRect(
        cx + borderWidthPx / 2,
        cy + borderWidthPx / 2,
        cw - borderWidthPx,
        ch - borderWidthPx
      );
    }

    const innerX = cx + paddingPx;
    const innerY = cy + paddingPx;
    const innerW = Math.max(10, cw - paddingPx * 2);
    const innerH = Math.max(10, ch - paddingPx * 2);

    // バーコード領域と名称領域を計算
    let codeRect: { x: number; y: number; w: number; h: number };
    let nameRect: { x: number; y: number; w: number; h: number };

    const isQr = settings.format === 'QR';

    if (settings.cellLayout === 'stacked') {
      const nameAreaH = Math.min(innerH * 0.36, lineHeightPx * 2 + mmToPx(1, dpi));
      nameRect = { x: innerX, y: innerY, w: innerW, h: nameAreaH };
      const codeAreaH = Math.max(10, innerH - nameAreaH - innerGapPx * 0.5);
      const scaledH = codeAreaH * settings.barcodeHeightRatio;
      codeRect = {
        x: innerX,
        y: innerY + nameAreaH + innerGapPx * 0.5 + (codeAreaH - scaledH) / 2,
        w: innerW,
        h: scaledH,
      };
    } else {
      const codeRatio = isQr ? 0.32 : 0.54;
      const codeW = (innerW - innerGapPx) * codeRatio;
      const nameW = innerW - innerGapPx - codeW;
      const scaledCodeH = innerH * settings.barcodeHeightRatio;
      const codeY = innerY + (innerH - scaledCodeH) / 2;

      if (settings.cellLayout === 'horizontal-code-left') {
        codeRect = { x: innerX, y: codeY, w: codeW, h: scaledCodeH };
        nameRect = {
          x: innerX + codeW + innerGapPx,
          y: innerY,
          w: nameW,
          h: innerH,
        };
      } else {
        nameRect = { x: innerX, y: innerY, w: nameW, h: innerH };
        codeRect = {
          x: innerX + nameW + innerGapPx,
          y: codeY,
          w: codeW,
          h: scaledCodeH,
        };
      }
    }

    // 名称テキスト描画
    ctx.fillStyle = '#37352f';
    ctx.font = `500 ${nameFontPx}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = settings.cellLayout === 'stacked' ? 'center' : 'left';

    const maxLines = Math.max(1, Math.floor(nameRect.h / lineHeightPx));
    const displayName = cell.item.name.trim() || '（名称未設定）';
    const lines = wrapTextLines(ctx, displayName, nameRect.w, maxLines);
    const totalTextH = lines.length * lineHeightPx;
    const textStartY = nameRect.y + Math.max(0, (nameRect.h - totalTextH) / 2);
    const textX =
      settings.cellLayout === 'stacked'
        ? nameRect.x + nameRect.w / 2
        : nameRect.x;

    ctx.fillStyle = cell.item.name.trim() ? '#37352f' : '#a8a6a1';
    lines.forEach((line, idx) => {
      ctx.fillText(line, textX, textStartY + idx * lineHeightPx);
    });

    // バーコード描画（バリデーション確認）
    const validation = validateBarcodeValue(cell.item.code, settings.format);
    if (!validation.valid) {
      ctx.fillStyle = '#fdf2f2';
      ctx.fillRect(codeRect.x, codeRect.y, codeRect.w, codeRect.h);
      ctx.strokeStyle = '#e06c75';
      ctx.lineWidth = Math.max(1, mmToPx(0.2, dpi));
      ctx.strokeRect(codeRect.x, codeRect.y, codeRect.w, codeRect.h);

      ctx.fillStyle = '#c53030';
      ctx.font = `500 ${ptToPx(7, dpi)}px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const errLines = wrapTextLines(
        ctx,
        validation.reason ?? '規格エラー',
        codeRect.w - mmToPx(2, dpi),
        2
      );
      const errLineH = ptToPx(7, dpi) * 1.3;
      const errStartY =
        codeRect.y + codeRect.h / 2 - ((errLines.length - 1) * errLineH) / 2;
      errLines.forEach((line, idx) => {
        ctx.fillText(line, codeRect.x + codeRect.w / 2, errStartY + idx * errLineH);
      });
      continue;
    }

    try {
      const barcodeCanvas = await renderBarcodeToCanvas(
        cell.item.code,
        settings.format,
        {
          showCodeText: settings.showCodeText,
          targetWidthPx: codeRect.w,
          targetHeightPx: codeRect.h,
        }
      );

      // アスペクト比を保って中央にフィット描画
      const scale = Math.min(
        codeRect.w / barcodeCanvas.width,
        codeRect.h / barcodeCanvas.height
      );
      const drawW = barcodeCanvas.width * scale;
      const drawH = barcodeCanvas.height * scale;
      const drawX = codeRect.x + (codeRect.w - drawW) / 2;
      const drawY = codeRect.y + (codeRect.h - drawH) / 2;

      const prevSmoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(barcodeCanvas, drawX, drawY, drawW, drawH);
      ctx.imageSmoothingEnabled = prevSmoothing;

      // QRコードでコード値表示ONの場合は下部に小さくコード文字列を添える
      if (isQr && settings.showCodeText) {
        const subFontPx = ptToPx(6.5, dpi);
        ctx.fillStyle = '#55534e';
        ctx.font = `400 ${subFontPx}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const qrText = wrapTextLines(ctx, cell.item.code, codeRect.w, 1)[0] ?? '';
        const textY = Math.min(
          cy + ch - paddingPx - subFontPx,
          drawY + drawH + mmToPx(0.4, dpi)
        );
        if (textY >= drawY + drawH - 1) {
          ctx.fillText(qrText, codeRect.x + codeRect.w / 2, textY);
        }
      }
    } catch {
      ctx.fillStyle = '#fdf2f2';
      ctx.fillRect(codeRect.x, codeRect.y, codeRect.w, codeRect.h);
      ctx.fillStyle = '#c53030';
      ctx.font = `500 ${ptToPx(7, dpi)}px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('描画エラー', codeRect.x + codeRect.w / 2, codeRect.y + codeRect.h / 2);
    }
  }
}
