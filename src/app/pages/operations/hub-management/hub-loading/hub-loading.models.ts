export interface HubBranchOption {
  id: string;
  branchId?: string;
  branchName?: string;
  branchCode?: string;
  nameCode: string;
  label: string;
  name: string;
  latitude?: number;
  lat?: number;
  longitude?: number;
  lng?: number;
}

export interface HubBayOption {
  id: string;
  value: string;
  bayNumber: string | null;
  bayLabel?: string | null;
  label: string | null;
  type?: {
    codeValue?: string | null;
  } | null;
  branch?: {
    id?: string;
    branchCode?: string;
    branchName?: string;
    bayNumber?: string | null;
  };
}

export interface HubLocationRef {
  nameCode?: string;
}

/**
 * CN-wise eligible consignment item returned directly from the Hub Inventory API.
 * Field names match the backend response without synthetic row reshaping.
 */
export interface HubEligibleConsignment {
  id: string;
  gcId?: string;
  docNumber: string;
  docType?: string;
  customerName?: string;
  consignorName?: string;
  consigneeName?: string;
  consignorAddress?: string;
  consigneeAddress?: string;
  sourceBranchName?: string;
  destinationBranchName?: string;
  totalPackages?: number;
  totalVolume?: number;
  totalWeight?: number;
  branch?: HubLocationRef;
  nextLocation?: HubLocationRef;
}

export interface HubSelectionSummary {
  selectedCount: number;
  totalPackages: number;
  totalWeight: number;
  totalVolume: number;
}

export interface HubTripPlanningFilters {
  mode: string;
  source: string;
  from: string;
  destination: string;
  to: string;
  legBehavior: string[];
  bayId: string;
  cnIds: string[];
}

export interface HubTripPlanningContext {
  cnIds: string[];
  filters: HubTripPlanningFilters;
  normalizeJobs: (jobsList: Record<string, unknown>[]) => Record<string, unknown>[];
}

export const HUB_LOADING_UOM = {
  WEIGHT: 'Ton',
  VOLUME: 'CFT'
} as const;
