import { SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import {
  HUB_LOADING_UOM,
  HubBayOption,
  HubBranchOption,
  HubEligibleConsignment,
  HubSelectionSummary,
  HubTripPlanningContext,
  HubTripPlanningFilters
} from './hub-loading.models';

export type TranslateFn = (
  key: string,
  defaultText: string,
  params?: Record<string, string | number | boolean | null | undefined>
) => string;

/**
 * Normalizes a raw branch entity into a consistent dropdown option shape.
 */
export function mapBranchOption(rawBranch: Record<string, any>): HubBranchOption {
  const nameCode =
    rawBranch?.['nameCode'] ||
    (rawBranch?.['branchCode'] && rawBranch?.['branchName']
      ? `${rawBranch['branchCode']} - ${rawBranch['branchName']}`
      : null) ||
    rawBranch?.['branchName'] ||
    rawBranch?.['branchCode'] ||
    rawBranch?.['name'] ||
    rawBranch?.['id'] ||
    '';

  return {
    ...rawBranch,
    id: String(rawBranch?.['id'] ?? ''),
    nameCode,
    label: nameCode,
    name: nameCode
  };
}

/**
 * Extracts the current user's stored branch context from localStorage.
 */
export function getInitialBranchData(): HubBranchOption | null {
  const storedBranchId = localStorage.getItem('selectBranchId') || '';
  const storedBranchCode = localStorage.getItem('selectedBranch') || '';

  if (!storedBranchId) {
    return null;
  }

  let matchedBranch: Record<string, any> | null = null;
  try {
    const loginInfo = JSON.parse(localStorage.getItem('loginInfo') || '{}');
    const userCompanies: any[] = loginInfo?.userData?.userCompany || [];
    const userBranches: any[] = userCompanies.flatMap((c: any) => c?.userBranch || []);
    const foundUserBranch = userBranches.find(
      (ub: any) => ub?.branchId === storedBranchId || ub?.branch?.id === storedBranchId
    );
    if (foundUserBranch?.branch) {
      matchedBranch = foundUserBranch.branch;
    }
  } catch {
    matchedBranch = null;
  }

  const branchName = matchedBranch?.['branchName'] || matchedBranch?.['name'] || '';
  const branchCode = matchedBranch?.['branchCode'] || matchedBranch?.['code'] || storedBranchCode;
  const computedNameCode =
    matchedBranch?.['nameCode'] ||
    (branchCode && branchName
      ? `${branchCode} - ${branchName}`
      : branchName || branchCode || storedBranchCode);

  return {
    ...(matchedBranch || {}),
    id: storedBranchId,
    branchId: storedBranchId,
    branchName: branchName || storedBranchCode,
    branchCode: branchCode || storedBranchCode,
    nameCode: computedNameCode || storedBranchCode || storedBranchId,
    label: computedNameCode || storedBranchCode || storedBranchId,
    name: computedNameCode || storedBranchCode || storedBranchId
  };
}

/**
 * Normalizes bay dropdown responses into consistent options.
 */
export function mapBayOptions(res: any): HubBayOption[] {
  const list = res?.data?.data || res?.data || [];
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map((b: any) => {
    const bayNumber = b?.bayNumber ?? b?.branch?.bayNumber ?? null;
    return {
      ...b,
      id: String(b?.id ?? ''),
      value: String(b?.id ?? ''),
      bayNumber,
      label: bayNumber
    };
  });
}

/**
 * Builds the API search payload for fetching CN-wise eligible consignments.
 */
export function buildEligibleCnSearchPayload(branchId: string, bayId?: string | null): Record<string, unknown> {
  return {
    filters: {
      status: 'received',
      branchId,
      ...(bayId ? { bayId } : {})
    },
    select: {
      id: true,
      docNumber: true,
      docType: true,
      customerName: true,
      consignorName: true,
      consigneeName: true,
      consignorAddress: true,
      consigneeAddress: true,
      sourceBranchName: true,
      totalPackages: true,
      totalVolume: true,
      totalWeight: true,
      destinationBranchName: true,
      branch: {
        select: { nameCode: true }
      },
      nextLocation: {
        select: { nameCode: true }
      }
    }
  };
}

/**
 * Extracts CN-wise rows directly from the API response without transforming or flattening items.
 */
export function extractEligibleConsignments(res: any): HubEligibleConsignment[] {
  const data = res?.data?.data ?? res?.data ?? res ?? [];
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === 'object') {
    return [data as HubEligibleConsignment];
  }
  return [];
}

/**
 * Rounds numeric quantities cleanly to avoid floating-point artifacts (e.g. 0.7030000000000001).
 */
export function formatQuantity(value: unknown, decimals = 3): number {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Number(numeric.toFixed(decimals));
}

/**
 * Aggregates root-level packages, weight (Ton), and volume (CFT) strictly for selected CN rows.
 */
export function calculateSelectionSummary(
  selectedRows: ReadonlyArray<HubEligibleConsignment>
): HubSelectionSummary {
  const totals = selectedRows.reduce(
    (acc, row) => ({
      totalPackages: acc.totalPackages + (Number(row?.totalPackages) || 0),
      totalWeight: acc.totalWeight + (Number(row?.totalWeight) || 0),
      totalVolume: acc.totalVolume + (Number(row?.totalVolume) || 0)
    }),
    { totalPackages: 0, totalWeight: 0, totalVolume: 0 }
  );

  return {
    selectedCount: selectedRows.length,
    totalPackages: Math.round(totals.totalPackages),
    totalWeight: formatQuantity(totals.totalWeight),
    totalVolume: formatQuantity(totals.totalVolume)
  };
}

/**
 * Builds column definitions bound directly to root-level CN response keys.
 */
export function buildEligibleConsignmentColumns(t: TranslateFn): SortableFilterColumn[] {
  return [
    {
      key: 'select',
      type: 'checkbox',
      showHeaderCheckbox: true,
      header: '',
      width: '36px',
      minWidth: '36px',
      maxWidth: '44px',
      align: 'center',
      sortable: false,
      filterable: false
    },
    {
      key: 'docNumber',
      header: t('label.cnNo', 'CN No'),
      width: '120px',
      minWidth: '100px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'customerName',
      header: t('label.customer', 'Customer'),
      width: '150px',
      minWidth: '120px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'consignorName',
      header: t('label.consignor', 'Consignor'),
      width: '160px',
      minWidth: '130px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'consigneeName',
      header: t('label.consignee', 'Consignee'),
      width: '160px',
      minWidth: '130px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'sourceBranchName',
      header: t('label.sourceBranch', 'Source Branch'),
      width: '120px',
      minWidth: '100px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'destinationBranchName',
      header: t('label.destinationBranchColumn', 'Destination Branch'),
      width: '130px',
      minWidth: '110px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'totalPackages',
      header: t('label.packages', 'Packages'),
      width: '90px',
      minWidth: '80px',
      align: 'center',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'totalWeight',
      header: t('label.weight', 'Weight'),
      width: '110px',
      minWidth: '95px',
      align: 'right',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'totalVolume',
      header: t('label.volumeColumn', 'Volume'),
      width: '110px',
      minWidth: '95px',
      align: 'right',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'branch.nameCode',
      header: t('label.branch', 'Branch'),
      width: '130px',
      minWidth: '110px',
      sortable: true,
      filterable: true,
      wrap: false
    },
    {
      key: 'nextLocation.nameCode',
      header: t('label.nextLocation', 'Next Location'),
      width: '130px',
      minWidth: '110px',
      sortable: true,
      filterable: true,
      wrap: false
    }
  ];
}

function normalizeLegBehavior(val: unknown, t: TranslateFn): string {
  const pickupLabel = t('label.pickup', 'Pickup');
  if (!val) return pickupLabel;
  const raw = typeof val === 'string' ? val : ((val as any)?.label || (val as any)?.value || '');
  const normalized = String(raw).trim().toLowerCase();

  if (
    normalized.includes('pickup and delivery') ||
    normalized.includes('pickup & delivery') ||
    normalized.includes('pickupanddelivery')
  ) {
    return t('label.pickupAndDelivery', 'Pickup and Delivery');
  }
  if (normalized.includes('pickup')) {
    return pickupLabel;
  }
  if (normalized.includes('linehaul')) {
    return t('label.linehaul', 'Linehaul');
  }
  if (normalized.includes('delivery')) {
    return t('label.delivery', 'Delivery');
  }
  return pickupLabel;
}

/**
 * Builds the Trip Planning dialog payload, fallback jobs, and normalizer strictly for selected CNs.
 */
export function buildTripPlanningContext(params: {
  selectedConsignments: ReadonlyArray<HubEligibleConsignment>;
  bayId: string;
  sourceBranch: HubBranchOption | null;
  destBranch: HubBranchOption | null;
  t: TranslateFn;
}): HubTripPlanningContext {
  const { selectedConsignments, bayId, sourceBranch, destBranch, t } = params;

  const sourceBranchName = sourceBranch?.branchName || sourceBranch?.nameCode || '';
  const destBranchName = destBranch?.branchName || destBranch?.nameCode || '';
  const pickupLabel = t('label.pickup', 'Pickup');

  const sLat = Number(sourceBranch?.latitude ?? sourceBranch?.lat ?? 0);
  const sLng = Number(sourceBranch?.longitude ?? sourceBranch?.lng ?? 0);
  const dLat = Number(destBranch?.latitude ?? destBranch?.lat ?? 0);
  const dLng = Number(destBranch?.longitude ?? destBranch?.lng ?? 0);

  const uniqueCnIds = Array.from(
    new Set(selectedConsignments.map(row => row.id).filter(Boolean))
  );

  const fallbackJobs = selectedConsignments.map(row => {
    const weightTon = formatQuantity(row.totalWeight);
    const volumeCft = formatQuantity(row.totalVolume);
    return {
      id: row.id,
      bookingJobId: row.id,
      cnId: row.id,
      cnNumber: row.docNumber,
      jobName: row.docNumber,
      mode: 'Road',
      from: sourceBranchName || row.sourceBranchName || '',
      to: destBranchName || row.destinationBranchName || '',
      source: sourceBranchName || row.sourceBranchName || '',
      destination: destBranchName || row.destinationBranchName || '',
      sourceLatitude: sLat || undefined,
      sourceLongitude: sLng || undefined,
      pickupLatitude: sLat || undefined,
      pickupLongitude: sLng || undefined,
      sourceLat: sLat || undefined,
      sourceLng: sLng || undefined,
      destinationLatitude: dLat || undefined,
      destinationLongitude: dLng || undefined,
      legBehavior: pickupLabel,
      totalPackages: Number(row.totalPackages ?? 0),
      totalWeight: weightTon,
      totalVolume: volumeCft,
      loadWeightUom: HUB_LOADING_UOM.WEIGHT,
      loadVolumeUom: HUB_LOADING_UOM.VOLUME,
      customer: row.customerName || '',
      consignor: row.consignorName || '',
      consignee: row.consigneeName || '',
      bookingRequest: {
        bookingNo: row.docNumber,
        gcNumber: row.docNumber,
        cnType: row.docType,
        customerName: row.customerName,
        consignorName: row.consignorName,
        consigneeName: row.consigneeName,
        totalWeight: weightTon,
        totalVolume: volumeCft,
        loadWeightUom: HUB_LOADING_UOM.WEIGHT,
        loadVolumeUom: HUB_LOADING_UOM.VOLUME,
        consignor: {
          name: row.consignorName,
          locationName: sourceBranchName || row.sourceBranchName,
          latitude: sLat || undefined,
          longitude: sLng || undefined
        },
        consignee: {
          name: row.consigneeName,
          locationName: destBranchName || row.destinationBranchName,
          latitude: dLat || undefined,
          longitude: dLng || undefined
        }
      },
      goodsConsignment: {
        id: row.id,
        docNumber: row.docNumber,
        cnType: row.docType,
        customerName: row.customerName,
        consignorName: row.consignorName,
        consigneeName: row.consigneeName
      }
    };
  });

  const filters: HubTripPlanningFilters = {
    mode: 'Road',
    source: sourceBranchName,
    from: sourceBranchName,
    destination: destBranchName,
    to: destBranchName,
    legBehavior: [pickupLabel],
    bayId,
    cnIds: uniqueCnIds
  };

  const normalizeJobs = (jobsList: Record<string, unknown>[]): Record<string, unknown>[] =>
    (jobsList || []).map((job: any) => {
      const cnNum =
        job?.cnNumber ||
        job?.bookingRequest?.gcNumber ||
        job?.bookingRequest?.bookingNo ||
        job?.goodsConsignment?.docNumber ||
        job?.jobName;
      const rawLegBehavior =
        job?.legBehavior || job?.bookingJob?.legBehavior || job?.bookingRequest?.legBehavior;
      const jobLegBehavior = rawLegBehavior ? normalizeLegBehavior(rawLegBehavior, t) : pickupLabel;
      const matchingFallback = fallbackJobs.find(
        fb =>
          (fb.cnId && (fb.cnId === job?.cnId || fb.cnId === job?.id)) ||
          (fb.cnNumber && fb.cnNumber === cnNum)
      );

      return {
        ...job,
        jobName: job?.jobName || cnNum || 'Job',
        from: sourceBranchName || job?.from,
        to: destBranchName || job?.to,
        source: sourceBranchName || job?.source,
        destination: destBranchName || job?.destination,
        sourceLatitude: sLat || job?.sourceLatitude || job?.sourceLat,
        sourceLongitude: sLng || job?.sourceLongitude || job?.sourceLng,
        pickupLatitude: sLat || job?.pickupLatitude || job?.sourceLat,
        pickupLongitude: sLng || job?.pickupLongitude || job?.sourceLng,
        destinationLatitude: dLat || job?.destinationLatitude,
        destinationLongitude: dLng || job?.destinationLongitude,
        legBehavior: jobLegBehavior,
        cnNumber: cnNum || job?.cnNumber,
        loadWeightUom: HUB_LOADING_UOM.WEIGHT,
        loadVolumeUom: HUB_LOADING_UOM.VOLUME,
        totalWeight: matchingFallback ? matchingFallback.totalWeight : formatQuantity(job?.totalWeight),
        totalVolume: matchingFallback ? matchingFallback.totalVolume : formatQuantity(job?.totalVolume)
      };
    });

  return {
    cnIds: uniqueCnIds,
    filters,
    fallbackJobs,
    normalizeJobs
  };
}
