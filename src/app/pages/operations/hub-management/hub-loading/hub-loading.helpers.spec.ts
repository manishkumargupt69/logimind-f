import {
  buildEligibleConsignmentColumns,
  buildTripPlanningContext,
  calculateSelectionSummary,
  extractEligibleConsignments,
  extractTripJobsFromResponse,
  formatQuantity
} from './hub-loading.helpers';
import { HubEligibleConsignment } from './hub-loading.models';

describe('hub-loading.helpers', () => {
  const identityTranslate = (_key: string, fallback: string) => fallback;

  const sampleCnRow: HubEligibleConsignment = {
    id: 'c0675e03-12da-408e-9480-14197490fe52',
    docNumber: 'CN36',
    docType: 'GC',
    customerName: 'MayankTyagi',
    consignorName: 'CUST456-OWN-MayankTyagi-GURHR-01',
    consigneeName: 'CUST456-OWN-MayankTyagi-NAJDL-41',
    consignorAddress: 'asd, dfs, Gurgaon, Haryana - 122001',
    consigneeAddress: '7654, 6, Najagarh, Delhi - 110041',
    sourceBranchName: 'Gurgaon',
    totalPackages: 6,
    totalVolume: 6,
    totalWeight: 0.703,
    destinationBranchName: 'Najagarh',
    branch: { nameCode: 'Gurgaon (GGN)' },
    nextLocation: { nameCode: 'Najagarh (NJF)' }
  };

  it('extracts CN-wise response rows without modifying or exploding transactions', () => {
    const response = {
      data: {
        data: [
          {
            ...sampleCnRow,
            transactions: [
              { id: 't1', packageNumber: 'GHU008', weight: 702, volume: 3 },
              { id: 't2', packageNumber: 'GHU017', weight: 1, volume: 1 }
            ]
          }
        ]
      }
    };

    const result = extractEligibleConsignments(response);
    expect(result.length).toBe(1);
    expect(result[0].id).toBe(sampleCnRow.id);
    expect(result[0].totalPackages).toBe(6);
    expect(result[0].totalVolume).toBe(6);
    expect(result[0].totalWeight).toBe(0.703);
  });

  it('builds eligible columns without GHU No, Damage, or Damage Remarks and binds root keys', () => {
    const cols = buildEligibleConsignmentColumns(identityTranslate);
    const keys = cols.map(c => c.key);

    expect(keys).not.toContain('ghuNumber');
    expect(keys).not.toContain('damage');
    expect(keys).not.toContain('damageRemarks');
    expect(keys).toContain('totalPackages');
    expect(keys).toContain('totalWeight');
    expect(keys).toContain('totalVolume');
    expect(keys).toContain('branch.nameCode');
    expect(keys).toContain('nextLocation.nameCode');
  });

  it('calculates summary strictly from selected rows with clean rounding', () => {
    const emptySummary = calculateSelectionSummary([]);
    expect(emptySummary).toEqual({
      selectedCount: 0,
      totalPackages: 0,
      totalWeight: 0,
      totalVolume: 0
    });

    const secondRow: HubEligibleConsignment = {
      id: 'cn-2',
      docNumber: 'CN37',
      totalPackages: 4,
      totalWeight: 0.102,
      totalVolume: 2.5
    };

    const summary = calculateSelectionSummary([sampleCnRow, secondRow]);
    expect(summary).toEqual({
      selectedCount: 2,
      totalPackages: 10,
      totalWeight: 0.805,
      totalVolume: 8.5
    });
  });

  it('builds trip planning context only for selected CNs and normalizes API jobs without fallback rows', () => {
    const ctx = buildTripPlanningContext({
      selectedConsignments: [sampleCnRow],
      bayId: 'bay-1',
      sourceBranch: {
        id: 'b-1',
        branchName: 'Gurgaon',
        nameCode: 'Gurgaon (GGN)',
        label: 'Gurgaon (GGN)',
        name: 'Gurgaon (GGN)'
      },
      destBranch: {
        id: 'b-2',
        branchName: 'Najagarh',
        nameCode: 'Najagarh (NJF)',
        label: 'Najagarh (NJF)',
        name: 'Najagarh (NJF)'
      },
      t: identityTranslate
    });

    expect(ctx.cnIds).toEqual([sampleCnRow.id]);
    expect(extractTripJobsFromResponse({ data: { data: [] } })).toEqual([]);
    expect(extractTripJobsFromResponse({ data: [] })).toEqual([]);
    expect(extractTripJobsFromResponse(null)).toEqual([]);

    const apiJobs = extractTripJobsFromResponse({
      data: [{ id: 'job-1', cnId: sampleCnRow.id, cnNumber: 'CN36', totalWeight: 0.703, totalVolume: 6 }]
    });
    const normalized = ctx.normalizeJobs(apiJobs);
    expect(normalized.length).toBe(1);
    expect(normalized[0]['from']).toBe('Gurgaon');
    expect(normalized[0]['to']).toBe('Najagarh');
    expect(normalized[0]['totalWeight']).toBe(0.703);
    expect(normalized[0]['totalVolume']).toBe(6);
  });

  it('formats quantities safely', () => {
    expect(formatQuantity(0.7030000000000001)).toBe(0.703);
    expect(formatQuantity(undefined)).toBe(0);
    expect(formatQuantity('6')).toBe(6);
  });
});
