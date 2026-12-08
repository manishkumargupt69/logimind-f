import { flattenDepsHistory } from './hub.service';

describe('flattenDepsHistory', () => {
  it('should flatten DEPS case incidents and map packageNumbers as comma-separated display string', () => {
    const sampleResponse = {
      id: '016edada-a190-4e78-b541-5ccc56db3588',
      depsCaseNumber: 'DEPS029',
      totalClaimAmount: 0,
      incidents: [
        {
          id: '0aa40721-8fdc-4d73-a3e1-1f1777652a24',
          depsCaseId: '016edada-a190-4e78-b541-5ccc56db3588',
          depsIncidentNumber: 'INC049',
          incidentLocation: 'Hub',
          incidentEvent: 'Loading',
          incidentDateTime: '2026-12-08 10:30:30',
          incidentReportingDateTime: '2026-12-08 10:30:46',
          damageType: 'Leaked',
          damageSeverity: 'Major',
          damageRemark: 'ok',
          depsType: 'Damage',
          packageNumbers: ['GHUN33'],
          packageNumber: 'GHUN33',
          photosVideos: [{ url: 'img.png', signedUrl: 'https://example.com/img.png' }]
        },
        {
          id: 'inc-2',
          depsIncidentNumber: 'INC050',
          depsType: 'Shortage',
          packageNumbers: ['GHUN34', 'GHUN35']
        }
      ]
    };

    const rows = flattenDepsHistory(sampleResponse);
    expect(rows.length).toBe(2);
    expect(rows[0].depsCaseNumber).toBe('DEPS029');
    expect(rows[0].depsIncidentNumber).toBe('INC049');
    expect(rows[0].packageNumbers).toEqual(['GHUN33']);
    expect(rows[0].packageNumbersDisplay).toBe('GHUN33');
    expect(rows[0].images).toEqual(['https://example.com/img.png']);
    expect(rows[1].packageNumbers).toEqual(['GHUN34', 'GHUN35']);
    expect(rows[1].packageNumbersDisplay).toBe('GHUN34, GHUN35');
  });

  it('should fall back to singular packageNumber when packageNumbers is empty', () => {
    const rows = flattenDepsHistory([
      {
        id: 'case-1',
        depsCaseNumber: 'DEPS001',
        incidents: [
          {
            id: 'inc-1',
            depsIncidentNumber: 'INC001',
            depsType: 'Damage',
            packageNumbers: [],
            packageNumber: 'PKG-01'
          }
        ]
      }
    ]);

    expect(rows.length).toBe(1);
    expect(rows[0].packageNumbers).toEqual(['PKG-01']);
    expect(rows[0].packageNumbersDisplay).toBe('PKG-01');
  });

  it('should handle empty or null responses safely', () => {
    expect(flattenDepsHistory(null)).toEqual([]);
    expect(flattenDepsHistory([])).toEqual([]);
  });
});
