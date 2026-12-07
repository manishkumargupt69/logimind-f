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
});
