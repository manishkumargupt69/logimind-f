/**
 * Global Constants & UOM Conversion Constants
 */

export interface UomConversionFactor {
  [uom: string]: number;
}

export const UOM_WEIGHT_CONVERSION_TO_TON: Record<string, number> = {
  TON: 1,
  TONS: 1,
  MT: 1,
  METRIC_TON: 1,
  METRICTON: 1,
  TONNE: 1,
  QTL: 0.1,
  QUINTAL: 0.1,
  KG: 0.001,
  KGS: 0.001,
  KILOGRAM: 0.001,
  KILOGRAMS: 0.001,
  G: 0.000001,
  GM: 0.000001,
  GRAM: 0.000001,
  GRAMS: 0.000001,
  MG: 0.000000001,
  MILLIGRAM: 0.000000001,
  MILLIGRAMS: 0.000000001,
  LB: 0.00045359237,
  LBS: 0.00045359237,
  POUND: 0.00045359237,
  POUNDS: 0.00045359237,
};

export const UOM_VOLUME_CONVERSION_TO_CFT: Record<string, number> = {
  CFT: 1,
  CUFT: 1,
  FT3: 1,
  'FT^3': 1,
  CBM: 35.3146667,
  M3: 35.3146667,
  'M^3': 35.3146667,
  CUBIC_METER: 35.3146667,
  CUBIC_METERS: 35.3146667,
  CM3: 0.0000353146667,
  CC: 0.0000353146667,
  'CM^3': 0.0000353146667,
  CUBIC_CENTIMETER: 0.0000353146667,
  CUBIC_CENTIMETERS: 0.0000353146667,
  IN3: 0.0005787037,
  'IN^3': 0.0005787037,
  CUBIC_INCH: 0.0005787037,
  CUBIC_INCHES: 0.0005787037,
};

export const UOM_DISTANCE_CONVERSION_TO_KM: Record<string, number> = {
  KM: 1,
  KMS: 1,
  KILOMETER: 1,
  KILOMETERS: 1,
  M: 0.001,
  METER: 0.001,
  METERS: 0.001,
  MILE: 1.609344,
  MILES: 1.609344,
};

export const GLOBAL_APP_CONSTANTS = {
  DEFAULT_WEIGHT_UNIT: 'Ton',
  DEFAULT_VOLUME_UNIT: 'CFT',
  DEFAULT_DISTANCE_UNIT: 'Km',
};

export interface UomOption {
  label: string;
  value: string;
  code: string;
  description?: string;
}

export const UOM_WEIGHT_OPTIONS: UomOption[] = [
  { label: 'Ton (Tonne / MT)', value: 'Ton', code: 'TON', description: 'Metric Ton (1,000 kg)' },
  { label: 'KG (Kilogram)', value: 'KG', code: 'KG', description: 'Kilogram (1,000 g)' },
  { label: 'Quintal (QTL)', value: 'QTL', code: 'QTL', description: 'Quintal (100 kg)' },
  { label: 'Gram (G)', value: 'Gram', code: 'GRAM', description: 'Metric Gram' },
  { label: 'Pound (LB)', value: 'LB', code: 'LB', description: 'Imperial Pound (0.4536 kg)' },
];

export const UOM_VOLUME_OPTIONS: UomOption[] = [
  { label: 'CFT (Cubic Feet)', value: 'CFT', code: 'CFT', description: 'Cubic Foot (0.0283 cbm)' },
  { label: 'CBM (Cubic Meter / M³)', value: 'CBM', code: 'CBM', description: 'Cubic Meter (35.3147 cft)' },
  { label: 'CM3 (Cubic Centimeter / CC)', value: 'CM3', code: 'CM3', description: 'Cubic Centimeter' },
  { label: 'IN3 (Cubic Inch)', value: 'IN3', code: 'IN3', description: 'Cubic Inch' },
];

export const UOM_DISTANCE_OPTIONS: UomOption[] = [
  { label: 'Km (Kilometer)', value: 'Km', code: 'KM', description: 'Kilometer (1,000 m)' },
  { label: 'Meter (M)', value: 'Meter', code: 'M', description: 'Standard Meter' },
  { label: 'Mile (Miles)', value: 'Mile', code: 'MILE', description: 'Imperial Mile (1.609 km)' },
];

