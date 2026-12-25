import { jsPDF } from 'jspdf';
import type { BarcodeItem, BookSettings } from '../types/barcode';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  computePageLayout,
  renderBookPageToCanvas,
} from './pageRenderer';

const PDF_RENDER_DPI = 300;

function buildPdfFilename(title: string): string {
  const sanitized = (title.trim() || 'barcode-book').replace(
    /[\\/:*?"<>|]/g,
    '_'
  );
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${sanitized}_${y}${m}${d}.pdf`;
}

/**
 * A4縦・2段組のバーコードブックPDFをブラウザ内で直接生成してダウンロードする
 */
export async function exportBookToPdf(
  items: BarcodeItem[],
  settings: BookSettings,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<void> {
  if (items.length === 0) return;

  const layout = computePageLayout(items, settings);
  const totalPages = layout.totalPages;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const canvas = document.createElement('canvas');

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    onProgress?.(pageIndex + 1, totalPages);

    if (pageIndex > 0) {
      pdf.addPage('a4', 'portrait');
    }

    await renderBookPageToCanvas(
      canvas,
      items,
      pageIndex,
      settings,
      PDF_RENDER_DPI
    );

    // バーコードのにじみを防ぐため可逆圧縮PNGで埋め込む
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(
      imgData,
      'PNG',
      0,
      0,
      A4_WIDTH_MM,
      A4_HEIGHT_MM,
      undefined,
      'FAST'
    );

    // ページ数が多い場合にUIスレッドをブロックしないよう譲る
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  pdf.save(buildPdfFilename(settings.title));
}
