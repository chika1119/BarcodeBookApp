import { describe, expect, it } from 'vitest';
import { computeEanCheckDigit, validateBarcodeValue } from '../barcodeRenderer';

describe('barcodeRenderer validation', () => {
  it('EANチェックディジットを正しく計算できる', () => {
    expect(computeEanCheckDigit('490123456789')).toBe(4);
    expect(computeEanCheckDigit('4912345')).toBe(6);
  });

  it('CODE128の正常値と日本語エラーを判定できる', () => {
    expect(validateBarcodeValue('ITEM-001', 'CODE128').valid).toBe(true);
    expect(validateBarcodeValue('日本語', 'CODE128').valid).toBe(false);
    expect(validateBarcodeValue('', 'CODE128').valid).toBe(false);
  });

  it('JAN-13 (EAN13) の桁数とチェックディジットを検証できる', () => {
    expect(validateBarcodeValue('4901234567894', 'EAN13').valid).toBe(true);
    expect(validateBarcodeValue('490123456789', 'EAN13').valid).toBe(true);
    expect(validateBarcodeValue('4901234567890', 'EAN13').valid).toBe(false);
    expect(validateBarcodeValue('12345', 'EAN13').valid).toBe(false);
  });

  it('JAN-8 (EAN8) の桁数とチェックディジットを検証できる', () => {
    expect(validateBarcodeValue('49123456', 'EAN8').valid).toBe(true);
    expect(validateBarcodeValue('4912345', 'EAN8').valid).toBe(true);
    expect(validateBarcodeValue('49123450', 'EAN8').valid).toBe(false);
  });

  it('CODE39 / NW-7 / ITF / QR の検証が正しく動作する', () => {
    expect(validateBarcodeValue('PART-A01', 'CODE39').valid).toBe(true);
    expect(validateBarcodeValue('part-a01', 'CODE39').valid).toBe(false);

    expect(validateBarcodeValue('A1234567A', 'codabar').valid).toBe(true);
    expect(validateBarcodeValue('Z1234567Z', 'codabar').valid).toBe(false);

    expect(validateBarcodeValue('12345678', 'ITF').valid).toBe(true);
    expect(validateBarcodeValue('1234567', 'ITF').valid).toBe(false);

    expect(validateBarcodeValue('https://example.com/商品', 'QR').valid).toBe(
      true
    );
  });
});
