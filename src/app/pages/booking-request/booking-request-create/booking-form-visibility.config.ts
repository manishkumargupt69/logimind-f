// booking-form-visibility.config.ts
// Support both old and new (nested) condition structures
export type FieldConditionRule = {
  field: string;
  operator: 'EQUALS' | 'IN' | 'NOT_EQUALS' | 'NOT_IN';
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
  configType?: 'field' | 'tab'; // discriminator for field vs tab rules
}

export const BOOKING_FORM_VISIBILITY_CONFIG: FieldVisibilityConfig[] = [
  // Step 1: Basic Info
  { key: 'customerPRRef', visible: true },
  { key: 'brDateTime', visible: true },
  { key: 'customerId', visible: true },
  { key: 'consignorName', visible: true },
  { key: 'consignorAddress', visible: true },
  { key: 'consigneeId', visible: true },
  { key: 'consigneeAddress', visible: true },
  { key: 'pickupDateTime', visible: true },
  { key: 'edd', visible: true },
  { key: 'rdd', visible: true },
  { key: 'riskCoverId', visible: true },
  { key: 'brStatusId', visible: true },
  { key: 'customerContractId', visible: true },
  { key: 'transportServiceTypeId', visible: true },
  {
    key: 'transportSubService',
    visible: true,
    // Uncomment and configure condition as needed:
    // condition: {
    //   operator: 'OR',
    //   rules: [
    //     {
    //       operator: 'AND',
    //       rules: [
    //         { field: 'transportServiceTypeId', operator: 'IN', value: ['LTL', 'FTL'] },
    //         { field: 'brStatusId', operator: 'EQUALS', value: 'DELIVERED' }
    //       ]
    //     },
    //     {
    //       operator: 'OR',
    //       rules: [
    //         { field: 'quantity', operator: 'EQUALS', value: 7 },
    //         { field: 'weight', operator: 'EQUALS', value: 8 }
    //       ]
    //     }
    //   ]
    // }
  },
  { key: 'bookingBranchId', visible: true },
  { key: 'servingBranchId', visible: true },
  { key: 'deliveryBranchId', visible: true },
  { key: 'BookingService', visible: true },
  { key: 'needPickup', visible: true },
  { key: 'pickupByConsignee', visible: true },
  { key: 'remarks', visible: true },
  { key: 'riskCoverAmount', visible: true },
  { key: 'consignorId', visible: true },
  { key: 'consigneeAddress', visible: true },
  { key: 'consignorAddress', visible: true },

  // Step 2: Article List
  { key: 'articleCategoryId', visible: true },
  { key: 'articleId', visible: true },
  { key: 'articleLocationId', visible: true },
  { key: 'quantity', visible: true },
  { key: 'unitPrice', visible: true },
  { key: 'totalPrice', visible: true },
  { key: 'packingRequired', visible: true },

  // Step 3: Goods (Shipment Details, tempShipmentForm)
  { key: 'ghuid', visible: true },
  { key: 'ghuDescription', visible: true },
  { key: 'weight', visible: true },
  { key: 'dimensions', visible: true },
  { key: 'volume', visible: true },
  { key: 'ghuSrNo', visible: true },
  { key: 'materialId', visible: true },
  { key: 'goodsValue', visible: true },
  { key: 'hsnCode', visible: true },
  { key: 'isHazardous', visible: true },

  // Step 4: Charges (tempChargeForm)
  { key: 'chargeTypeId', visible: true },
  { key: 'chargeRate', visible: true },
  { key: 'chargeable', visible: true },
  { key: 'UOMId', visible: true },
  { key: 'rateBasisCodeId', visible: true },
  { key: 'chargeValue', visible: true },
  { key: 'taxRate', visible: true },
  { key: 'taxValue', visible: true },
  { key: 'totalAmount', visible: true },

  // Step 5: Instructions (tempInstructionForm)
  { key: 'instructionType', visible: true },
  { key: 'instructionName', visible: true },
  { key: 'description', visible: true },

  // Step 6: Invoice (tempInvoiceForm)
  { key: 'invoiceNumber', visible: true },
  { key: 'invoiceDate', visible: true },
  { key: 'value', visible: true },
  { key: 'eWaybill', visible: true },
  { key: 'expiryDate', visible: true },

  // CN page fields
  { key: 'gcTypeId', visible: true },
  { key: 'gcDate', visible: true },
  { key: 'gcStatusId', visible: true },
];

// ── Tab visibility rules ──────────────────────────────────────────────────────
// Each entry maps to a stepper step. Set visible: false or add a condition
// to conditionally hide an entire tab/step.
//
// Example — hide Charges tab unless a customer contract is selected:
// {
//   key: 'tab_charges',
//   configType: 'tab',
//   visible: true,
//   condition: {
//     operator: 'AND',
//     rules: [
//       { field: 'customerContractId', operator: 'NOT_EQUALS', value: '' },
//       { field: 'customerContractId', operator: 'NOT_EQUALS', value: null }
//     ]
//   }
// }
export const BOOKING_FORM_TAB_VISIBILITY_CONFIG: FieldVisibilityConfig[] = [
  { key: 'tab_basic_info',     configType: 'tab', visible: true },
  { key: 'tab_article_list',   configType: 'tab', visible: true },
  { key: 'tab_goods_info',     configType: 'tab', visible: true },
  { key: 'tab_charges',        configType: 'tab', visible: true },
  { key: 'tab_instructions',   configType: 'tab', visible: true },
  { key: 'tab_invoice',        configType: 'tab', visible: true },
  { key: 'tab_documents',      configType: 'tab', visible: true },
  { key: 'tab_execution_plan', configType: 'tab', visible: true },
  { key: 'tab_review',         configType: 'tab', visible: true },
];