// booking-form-visibility.config.ts
export interface FieldVisibilityConfig {
  key: string;
  visible?: boolean; // default true
  // New: Multiple dependency support
  condition?: {
    [questionKey: string]: any[]; // allowed values for each dependency
  };
  operator?: 'AND' | 'OR'; // how to combine multiple conditions
  labelField?: string; // for specifying label logic (e.g. 'code - name', 'codeValue - name')
}

export const BOOKING_FORM_VISIBILITY_CONFIG: FieldVisibilityConfig[] = [
  // Step 1: Basic Info
  { key: 'customerPRRef', visible: true },
  { key: 'brDateTime', visible: true },
  { key: 'customerId', visible: true },
  // Example: Show consignorName only if transportServiceTypeId is 'LTL'
  { key: 'consignorName', visible: true, condition: { transportServiceTypeId: ['LTL'] }, operator: 'AND' },
  // Example: Show consignorAddress if consignorName is set AND transportServiceTypeId is 'LTL'
  { key: 'consignorAddress', visible: true, condition: { consignorName: ['Akshit'], transportServiceTypeId: ['LTL'] }, operator: 'AND' },
  { key: 'consigneeId', visible: true },
  { key: 'consigneeAddress', visible: true,},
  { key: 'pickupDateTime', visible: true },
  { key: 'edd', visible: true },
  { key: 'rdd', visible: true },
  { key: 'riskCoverId', visible: true },
  { key: 'brStatusId', visible: true },
  { key: 'customerContractId', visible: true },
  { key: 'transportServiceTypeId', visible: true },
  { key: 'transportSubServiceId', visible: true, condition: { transportServiceTypeId: ['LTL', 'FTL'] , brStatusId: ['DELIVERED'] }, operator: 'OR' },
  { key: 'bookingBranchId', visible: true },
  { key: 'servingBranchId', visible: true,},
  { key: 'deliveryBranchId', visible: true,},
  { key: 'BookingService', visible: true },
  // ...existing code for other steps...

  // Step 2: Goods (Shipment Details, tempShipmentForm)
  { key: 'ghuid', visible: true },
  { key: 'ghuDescription', visible: true },
  { key: 'quantity', visible: true },
  { key: 'weight', visible: true },
  { key: 'dimensions', visible: true },
  { key: 'volume', visible: true },
  { key: 'ghuSrNo', visible: true },
  { key: 'materialId', visible: true },
  { key: 'goodsValue', visible: true },
  { key: 'hsnCode', visible: true },
  { key: 'isHazardous', visible: true },

  // Step 3: Charges (tempChargeForm)
  { key: 'chargeTypeId', visible: true },
  { key: 'chargeRate', visible: true },
  { key: 'chargeable', visible: true },
  { key: 'UOMId', visible: true },
  { key: 'chargeValue', visible: true },
  { key: 'taxRate', visible: true },
  { key: 'taxValue', visible: true },
  { key: 'totalAmount', visible: true },

  // Step 4: Instructions (tempInstructionForm)
  { key: 'instructionType', visible: true },
  { key: 'instructionName', visible: true },
  { key: 'description', visible: true },

  // Step 5: Invoice (tempInvoiceForm)
  { key: 'invoiceNumber', visible: true },
  { key: 'invoiceDate', visible: true },
  { key: 'value', visible: true },
  { key: 'eWaybill', visible: true },
  { key: 'expiryDate', visible: true },

  // Step 6: Documents (file upload handled separately, but you can add meta fields if needed)
  // { key: 'documentType', visible: true },
  // { key: 'documentName', visible: true },
  // { key: 'description', visible: true },

  // Step 7: Service Jobs (no direct fields, handled by embedded component)
  // Step 8: Review (no direct fields)
];
