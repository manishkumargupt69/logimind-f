// ─── External Job Sheet Interfaces ───────────────────────────────────────────

export interface ExtJsDropdownOption {
  label: string;
  value: string;
  data?: any;
}

export interface ExtJsBasicInfo {
  typeId: string | null;
  vehicleId: string | null;
  vehicleInDate: Date | null;
  kmReading: number | null;
  expectedCompletionDate: Date | null;
  workshopVendorId: string | null;
  supervisorId: string | null;
  // read-only display fields
  driverName: string;
  licenseNumber: string;
  licenseValidTill: string;
  vehicleModel: string;
  remarks: string;
}

export interface ExtJsComplaint {
  id?: string;
  lineNo?: number;
  workGroupId: string | null;
  workGroupName?: string;
  workItemId: string | null;
  workItemName?: string;
  complaint: string;
  actionRemarks?: string;
  moveToWorkList?: boolean;
}

export interface ExtJsWorkItem {
  id?: string;
  lineNo?: number;
  workGroupId: string | null;
  workGroupName?: string;
  workItemId: string | null;
  workItemName?: string;
  remarks?: string;
}

export interface ExtJsMaterialUsed {
  id?: string;
  lineNo?: number;
  itemSubGroupId: string | null;
  itemSubGroupName?: string;
  itemId: string | null;
  itemName?: string;
  uom?: string;
  usedQty: number | null;
  amount: number | null;
}

export interface ExternalJobSheetPayload {
  id?: string;
  typeId: string | null;
  vehicleId: string | null;
  vehicleInDate: string | null;
  kmReading: number | null;
  expectedCompletionDate: string | null;
  workshopVendorId: string | null;
  supervisorId: string | null;
  remarks?: string;
  driverComplaints?: ExtJsComplaint[];
  workItems?: ExtJsWorkItem[];
  materialUsed?: ExtJsMaterialUsed[];
  attachments?: any[];
}

export interface StepConfig {
  index: number;
  label: string;
  key: string;
  icon?: string;
}
