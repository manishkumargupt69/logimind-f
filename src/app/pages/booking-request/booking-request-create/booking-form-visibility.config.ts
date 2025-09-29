// booking-form-visibility.config.ts
// Support both old and new (nested) condition structures
export type FieldConditionRule = {
  field: string;
  operator: 'EQUALS' | 'IN';
  value: any;
};

export type FieldConditionGroup = {
  operator: 'AND' | 'OR';
  rules: (FieldConditionRule | FieldConditionGroup)[];
};

export interface FieldVisibilityConfig {
  key: string;
  visible?: boolean; // default true
  // Old style: { [questionKey]: allowedValues[] }
  // New style: nested AND/OR group
  condition?: { [questionKey: string]: any[] } | FieldConditionGroup;
  operator?: 'AND' | 'OR'; // for old style only
  labelField?: string; // for specifying label logic (e.g. 'code - name', 'codeValue - name')
}

export const BOOKING_FORM_VISIBILITY_CONFIG: FieldVisibilityConfig[] = [
  // Step 1: Basic Info
  { key: 'customerPRRef', visible: true },
  { key: 'brDateTime', visible: true },
  { key: 'customerId', visible: true },
  // Example: Show consignorName only if transportServiceTypeId is 'LTL'
  { key: 'consignorName', visible: true },
  // Example: Show consignorAddress if consignorName is set AND transportServiceTypeId is 'LTL'
  { key: 'consignorAddress', visible: true, condition: {
      operator: 'OR',
      rules: [
        {
          operator: 'AND',
          rules: [
            { field: 'consignorName', operator: 'EQUALS', value: 'Akshit' },
          
          ]
        },
    
      ]
    } },
  { key: 'consigneeId', visible: true },
  { key: 'consigneeAddress', visible: true,},
  { key: 'pickupDateTime', visible: true },
  { key: 'edd', visible: true },
  { key: 'rdd', visible: true },
  { key: 'riskCoverId', visible: true },
  { key: 'brStatusId', visible: true },
  { key: 'customerContractId', visible: true },
  { key: 'transportServiceTypeId', visible: true },
  // Updated: transportSubServiceId visibility depends on complex AND/OR logic
  {
    key: 'transportSubServiceId',
    visible: true,
    // Nested AND/OR condition as per user request
    condition: {
      operator: 'OR',
      rules: [
        {
          operator: 'AND',
          rules: [
            { field: 'transportServiceTypeId', operator: 'IN', value: ['LTL', 'FTL'] },
            { field: 'brStatusId', operator: 'EQUALS', value: 'DELIVERED' }
          ]
        },
        {
          operator: 'OR',
          rules: [
            { field: 'quantity', operator: 'EQUALS', value: 7 },
            { field: 'weight', operator: 'EQUALS', value: 8 }
          ]
        }
      ]
    }
  },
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

];
