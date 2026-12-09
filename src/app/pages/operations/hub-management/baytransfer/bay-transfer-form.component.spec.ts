import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { SESSION_KEYS, SessionContextService } from '@/core/session/session-context.service';
import { BayTransferFormComponent } from './bay-transfer-form.component';

describe('BayTransferFormComponent', () => {
  let component: BayTransferFormComponent;
  let fixture: ComponentFixture<BayTransferFormComponent>;
  let sessionCtx: SessionContextService;

  beforeEach(async () => {
    localStorage.removeItem(SESSION_KEYS.BRANCH_ID);

    await TestBed.configureTestingModule({
      imports: [BayTransferFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParams: {} },
            queryParams: of({}),
          },
        },
      ],
    }).compileComponents();

    sessionCtx = TestBed.inject(SessionContextService);
    sessionCtx.branchId.set('');

    fixture = TestBed.createComponent(BayTransferFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(SESSION_KEYS.BRANCH_ID);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter destination bays by SessionContextService branchId when present', () => {
    sessionCtx.branchId.set('branch-123');
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-123' });
  });

  it('should fall back to localStorage selectBranchId when SessionContextService branchId is empty', () => {
    localStorage.setItem(SESSION_KEYS.BRANCH_ID, 'branch-storage-456');
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-storage-456' });
  });

  it('should omit filters when no current branchId is set', () => {
    expect(component.destinationBayPayload['filters']).toBeUndefined();
  });

  it('should configure hubCNInv search endpoint and default transactions filter', () => {
    expect(component.endpoints.hubCnInv).toBe('hubCNInv/search-HubCNInv');
    expect(component.cnSearchPayload).toEqual({
      page: 1,
      limit: 25,
      filters: {
        transactions: {
          some: {},
        },
      },
      include: {
        transactions: {
          where: {
            activityType: {
              in: ['shortage'],
            },
            bayNumber: {
              type: {
                codeValue: {
                  in: ['shortage'],
                  mode: 'insensitive',
                },
              },
            },
          },
          include: {
            bayNumber: {
              include: {
                type: true,
              },
            },
          },
        },
      },
    });
  });

  it('should build OR docNumber and packageNumber insensitive filter for CN/GHU search', () => {
    expect(component.customCnSearchFilter('CN53')).toEqual({
      OR: [
        {
          docNumber: 'CN53',
          mode: 'insensitive',
        },
        {
          transactions: {
            some: {
              packageNumber: {
                in: ['CN53'],
                mode: 'insensitive',
              },
            },
          },
        },
      ],
    });

    expect(component.customCnSearchFilter('my162, my163')).toEqual({
      OR: [
        {
          docNumber: 'my162',
          mode: 'insensitive',
        },
        {
          docNumber: 'my163',
          mode: 'insensitive',
        },
        {
          transactions: {
            some: {
              packageNumber: {
                in: ['my162', 'my163'],
                mode: 'insensitive',
              },
            },
          },
        },
      ],
    });

    expect(component.customCnSearchFilter('   ')).toEqual({});
  });

  it('should transform search-HubCNInv response transactions into GHU items and match client filter by packageNumber', () => {
    const apiResponse = {
      status: 'success',
      data: {
        data: [
          {
            id: 'b7548892-8506-4804-8fdd-7939e0a13d3f',
            gcId: '5484eb6f-a8cc-4d2b-91f9-1867bb8a757f',
            docNumber: 'CN53',
            transactions: [
              {
                id: '195206bf-4f3f-4909-b678-31aa823675a0',
                packageNumber: 'MY162',
                weight: 12,
                activityType: 'shortage',
                remarks: 'Shortage (BAY02DEC0001) on Unload from Trip TRIP20260261A',
                bayNumber: {
                  bayNumber: 'BAY02DEC0001',
                },
              },
            ],
          },
        ],
      },
    };

    const transformed = component.cnResponseTransform(apiResponse);
    expect(transformed.length).toBe(1);
    expect(transformed[0].id).toBe('b7548892-8506-4804-8fdd-7939e0a13d3f');
    expect(transformed[0].gcNumber).toBe('CN53');
    expect(transformed[0].shipmentDetails).toEqual([
      {
        id: '195206bf-4f3f-4909-b678-31aa823675a0',
        ghuName: 'MY162',
        ghuDescription: 'BAY02DEC0001 - Shortage (BAY02DEC0001) on Unload from Trip TRIP20260261A',
        quantity: 1,
        goodsValue: 0,
        weight: 12,
      },
    ]);

    expect(component.cnClientFilterFn(transformed[0], 'my162')).toBeTrue();
    expect(component.cnClientFilterFn(transformed[0], 'cn53')).toBeTrue();
    expect(component.cnClientFilterFn(transformed[0], 'unknown')).toBeFalse();

    component.onCnOptionsSelected(transformed);
    expect(component.transferGhuList.length).toBe(1);
    expect(component.transferGhuList[0].gcNumber).toBe('CN53');
    expect(component.transferGhuList[0].ghuName).toBe('MY162');
    expect(component.extractGhuCode(component.transferGhuList[0])).toBe('MY162');
  });
});
