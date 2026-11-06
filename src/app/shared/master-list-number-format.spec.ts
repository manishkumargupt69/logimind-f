import { formatMasterListNumber, formatNumber, DEFAULT_NUMBER_FORMAT } from './master-list.component';

describe('formatMasterListNumber', () => {
    it('should have top-level variable DEFAULT_NUMBER_FORMAT configured as "#"', () => {
        expect(DEFAULT_NUMBER_FORMAT).toBe('#');
    });

    it('should return value as is without formatting when DEFAULT_NUMBER_FORMAT is "#"', () => {
        expect(formatMasterListNumber(1234567)).toBe(1234567);
        expect(formatMasterListNumber(1000)).toBe(1000);
        expect(formatMasterListNumber(0)).toBe(0);
        expect(formatMasterListNumber(5)).toBe(5);
        expect(formatMasterListNumber(50)).toBe(50);
        expect(formatMasterListNumber(1234.56)).toBe(1234.56);
        expect(formatMasterListNumber('5')).toBe('5');
        expect(formatNumber(5)).toBe(5);
        expect(formatNumber(1234567)).toBe(1234567);
    });

    it('should handle "0" format: whole number rounded to nearest integer with no commas', () => {
        expect(formatMasterListNumber(1234.4, '0')).toBe('1234');
        expect(formatMasterListNumber(1234.5, '0')).toBe('1235');
        expect(formatMasterListNumber(1234567.89, '0')).toBe('1234568');
        expect(formatMasterListNumber(0, '0')).toBe('0');
        expect(formatMasterListNumber(50, '0')).toBe('50');
    });

    it('should handle "0.0" format: 1 decimal place for both whole numbers and fractions', () => {
        expect(formatMasterListNumber(1234.56, '0.0')).toBe('1234.6');
        expect(formatMasterListNumber(1234.5, '0.0')).toBe('1234.5');
        expect(formatMasterListNumber(50, '0.0')).toBe('50.0');
        expect(formatMasterListNumber(5, '0.0')).toBe('5.0');
        expect(formatMasterListNumber(0, '0.0')).toBe('0.0');
    });

    it('should handle "0.00" format: 2 decimals for both whole numbers and fractions', () => {
        expect(formatMasterListNumber(5, '0.00')).toBe('5.00');
        expect(formatMasterListNumber(1234.5, '0.00')).toBe('1234.50');
        expect(formatMasterListNumber(1234567.891, '0.00')).toBe('1234567.89');
        expect(formatMasterListNumber(50, '0.00')).toBe('50.00');
        expect(formatMasterListNumber(1000, '0.00')).toBe('1000.00');
    });

    it('should handle "0.000" format: 3 decimals for both whole numbers and fractions', () => {
        expect(formatMasterListNumber(5, '0.000')).toBe('5.000');
        expect(formatMasterListNumber(1234.5, '0.000')).toBe('1234.500');
        expect(formatMasterListNumber(1234567.8916, '0.000')).toBe('1234567.892');
        expect(formatMasterListNumber(50, '0.000')).toBe('50.000');
    });

    it('should handle "00,000.00" format: Indian commas with 2 decimals for both whole and fractions', () => {
        expect(formatMasterListNumber(5, '00,000.00')).toBe('5.00');
        expect(formatMasterListNumber(1234567.89, '00,000.00')).toBe('12,34,567.89');
        expect(formatMasterListNumber(1234567, '00,000.00')).toBe('12,34,567.00');
        expect(formatMasterListNumber(100000, '00,000.00')).toBe('1,00,000.00');
        expect(formatMasterListNumber(100000.5, '00,000.00')).toBe('1,00,000.50');
        expect(formatMasterListNumber(10000000, '00,000.00')).toBe('1,00,00,000.00');
    });

    it('should handle "000,000.000" format: International currency format with commas and 3 decimals', () => {
        expect(formatMasterListNumber(5, '000,000.000')).toBe('5.000');
        expect(formatMasterListNumber(1234567.89, '000,000.000')).toBe('1,234,567.890');
        expect(formatMasterListNumber(1234567, '000,000.000')).toBe('1,234,567.000');
        expect(formatMasterListNumber(1234.5, '000,000.000')).toBe('1,234.500');
    });

    it('should handle negative numbers', () => {
        expect(formatMasterListNumber(-1234567.89, '00,000.00')).toBe('-12,34,567.89');
        expect(formatMasterListNumber(-1234567, '00,000.00')).toBe('-12,34,567.00');
        expect(formatMasterListNumber(-1234.5, '0')).toBe('-1235');
    });

    it('should handle numeric strings', () => {
        expect(formatMasterListNumber('5', '0.00')).toBe('5.00');
        expect(formatMasterListNumber('1234567.89', '00,000.00')).toBe('12,34,567.89');
        expect(formatMasterListNumber('1234567', '00,000.00')).toBe('12,34,567.00');
        expect(formatMasterListNumber('1234.5', '0.00')).toBe('1234.50');
    });

    it('should return non-numeric strings as is', () => {
        expect(formatMasterListNumber('TRIP-001', '00,000.00')).toBe('TRIP-001');
        expect(formatMasterListNumber('hello')).toBe('hello');
    });

    it('should not apply any formatting and return value as is when format contains #', () => {
        expect(formatMasterListNumber(1234567.89, '#')).toBe(1234567.89);
        expect(formatMasterListNumber('1234567.89', '#')).toBe('1234567.89');
        expect(formatMasterListNumber(50, '#')).toBe(50);
        expect(formatMasterListNumber('00123', '#')).toBe('00123');
        expect(formatMasterListNumber(0, '#')).toBe(0);
        expect(formatMasterListNumber(1234567.89, '#,##,##0')).toBe(1234567.89);
        expect(formatNumber(1234567.89, '#')).toBe(1234567.89);
    });

    it('should return empty string for null, undefined, and empty string', () => {
        expect(formatMasterListNumber(null, '0.00')).toBe('');
        expect(formatMasterListNumber(undefined, '0.00')).toBe('');
        expect(formatMasterListNumber('', '0.00')).toBe('');
    });
    it('should handle "00,000" format: round to whole number with Indian comma grouping', () => {
        expect(formatMasterListNumber(10494.59, '00,000')).toBe('10,495');
        expect(formatMasterListNumber('10,494.59', '00,000')).toBe('10,495');
        expect(formatMasterListNumber(1.37, '00,000')).toBe('1');
        expect(formatMasterListNumber(1.95, '00,000')).toBe('2');
        expect(formatMasterListNumber(16.46, '00,000')).toBe('16');
        expect(formatMasterListNumber(32.56, '00,000')).toBe('33');
        expect(formatMasterListNumber(22, '00,000')).toBe('22');
        expect(formatMasterListNumber(1029.36, '00,000')).toBe('1,029');
        expect(formatMasterListNumber('1,029.36', '00,000')).toBe('1,029');
        expect(formatMasterListNumber(1234567, '00,000')).toBe('12,34,567');
        expect(formatMasterListNumber(1234567.89, '00,000')).toBe('12,34,568');
        expect(formatMasterListNumber(0, '00,000')).toBe('0');
        expect(formatMasterListNumber(-10494.59, '00,000')).toBe('-10,495');
    });

    it('should handle "000,000" format: round to whole number with Western comma grouping', () => {
        expect(formatMasterListNumber(10494.59, '000,000')).toBe('10,495');
        expect(formatMasterListNumber(1234567.89, '000,000')).toBe('1,234,568');
    });

    it('should handle underscore formats like "00_000" and "00_000.00" by converting to commas', () => {
        expect(formatMasterListNumber(10494.59, '00_000')).toBe('10,495');
        expect(formatMasterListNumber('10,494.59', '00_000')).toBe('10,495');
        expect(formatMasterListNumber(1.37, '00_000')).toBe('1');
        expect(formatMasterListNumber(1.95, '00_000')).toBe('2');
        expect(formatMasterListNumber(1234567.89, '00_000')).toBe('12,34,568');
        expect(formatMasterListNumber(5, '00_000.00')).toBe('5.00');
        expect(formatMasterListNumber(1234567.89, '00_000.00')).toBe('12,34,567.89');
        expect(formatMasterListNumber(100000, '00_000.00')).toBe('1,00,000.00');
        expect(formatMasterListNumber('1234567.89', '00_000.00')).toBe('12,34,567.89');
        expect(formatMasterListNumber(10494.59, '000_000')).toBe('10,495');
        expect(formatMasterListNumber(1234567.89, '000_000.000')).toBe('1,234,567.890');
    });
});
