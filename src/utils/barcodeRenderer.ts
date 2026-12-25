import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import type { BarcodeFormat } from '../types/barcode';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * EAN-13 / EAN-8 のチェックディジット（モジュラス10 / ウェイト3）を計算する
 */
export function computeEanCheckDigit(digitsWithoutCheck: string): number {
  const len = digitsWithoutCheck.length;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const digit = Number(digitsWithoutCheck[len - 1 - i]);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * 選択されたバーコード規格に対して値が有効か検証する
 */
export function validateBarcodeValue(
  value: string,
  format: BarcodeFormat
): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, reason: 'バーコード値が空です' };
  }

  switch (format) {
    case 'CODE128': {
      if (!/^[\x20-\x7E]+$/.test(trimmed)) {
        return {
          valid: false,
          reason: 'CODE128は半角英数字・記号のみ対応しています',
        };
      }
      return { valid: true };
    }

    case 'EAN13': {
      if (!/^\d{12,13}$/.test(trimmed)) {
        return {
          valid: false,
          reason: 'JAN-13は12桁または13桁の半角数字で入力してください',
        };
      }
      if (trimmed.length === 13) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 12));
        if (Number(trimmed[12]) !== expected) {
          return {
            valid: false,
            reason: `チェックディジットが不正です（正しくは末尾 ${expected}）`,
          };
        }
      }
      return { valid: true };
    }

    case 'EAN8': {
      if (!/^\d{7,8}$/.test(trimmed)) {
        return {
          valid: false,
          reason: 'JAN-8は7桁または8桁の半角数字で入力してください',
        };
      }
      if (trimmed.length === 8) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 7));
        if (Number(trimmed[7]) !== expected) {
          return {
            valid: false,
            reason: `チェックディジットが不正です（正しくは末尾 ${expected}）`,
          };
        }
      }
      return { valid: true };
    }

    case 'CODE39': {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(trimmed)) {
        return {
          valid: false,
          reason: 'CODE39は半角数字・英大文字・一部記号(- . $ / + % 空白)のみ対応',
        };
      }
      return { valid: true };
    }

    case 'codabar': {
      if (!/^[A-Da-d]?[0-9\-$:/.+]+[A-Da-d]?$/.test(trimmed)) {
        return {
          valid: false,
          reason: 'NW-7は数字と記号(- $ : / . +)、前後A〜Dのみ対応しています',
        };
      }
      return { valid: true };
    }

    case 'ITF': {
      if (!/^\d{2,}$/.test(trimmed) || trimmed.length % 2 !== 0) {
        return {
          valid: false,
          reason: 'ITFは2桁以上の偶数桁の半角数字で入力してください',
        };
      }
      return { valid: true };
    }

    case 'QR': {
      if (trimmed.length > 2000) {
        return {
          valid: false,
          reason: 'QRコードは2000文字以内で入力してください',
        };
      }
      return { valid: true };
    }
  }
}

export interface RenderBarcodeOptions {
  showCodeText: boolean;
  targetWidthPx: number;
  targetHeightPx: number;
}

/**
 * バーコードまたはQRコードをオフスクリーンCanvasに高解像度描画する
 */
export async function renderBarcodeToCanvas(
  value: string,
  format: BarcodeFormat,
  options: RenderBarcodeOptions
): Promise<HTMLCanvasElement> {
  const trimmed = value.trim();
  const canvas = document.createElement('canvas');

  if (format === 'QR') {
    const size = Math.max(
      96,
      Math.round(Math.min(options.targetWidthPx, options.targetHeightPx))
    );
    await QRCode.toCanvas(canvas, trimmed, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
    return canvas;
  }

  // 1Dバーコード: JsBarcode で高解像度描画
  const barHeight = Math.max(
    36,
    Math.round(options.targetHeightPx * (options.showCodeText ? 0.72 : 0.9))
  );
  const fontSize = Math.max(12, Math.round(options.targetHeightPx * 0.17));
  const moduleWidth = Math.max(2, Math.round(options.targetWidthPx / 150));

  JsBarcode(canvas, trimmed, {
    format,
    width: moduleWidth,
    height: barHeight,
    displayValue: options.showCodeText,
    font: 'monospace',
    fontSize,
    textMargin: Math.max(2, Math.round(fontSize * 0.18)),
    margin: Math.max(4, Math.round(moduleWidth * 3)),
    background: '#ffffff',
    lineColor: '#000000',
    flat: format === 'EAN13' || format === 'EAN8' ? false : undefined,
  });

  return canvas;
}
