import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { StandardTempComponent } from './standard-temp.component';
import { StandardTempService } from './standard-temp.service';
import { STANDARD_API } from '@/apiEndPoint';
import { UtilityService } from '@/layout/service/utility.service';

describe('StandardTempComponent', () => {
  let component: StandardTempComponent;
  let fixture: ComponentFixture<StandardTempComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StandardTempComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ConfirmationService,
        MessageService
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(StandardTempComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should configure toolbar strictly with edit only and no add or delete', () => {
    expect(component.showAdd).toBeFalse();
    expect(component.showDelete).toBeFalse();
    expect(component.showView).toBeFalse();
  });

  it('should update selectedRows on selectionChange', () => {
    const mockRow = { id: 'rec-1', payload: { test: true } };
    component.onSelectionChange([mockRow]);
    expect(component.selectedRows.length).toBe(1);
    expect(component.selectedRows[0].id).toBe('rec-1');
  });

  it('should warn if resubmit is clicked with no row selected', () => {
    const utilityService = TestBed.inject(UtilityService);
    spyOn(utilityService, 'showWarn');

    component.selectedRows = [];
    component.onResubmitSelected();

    expect(utilityService.showWarn).toHaveBeenCalled();
  });

  it('should apply sorting from table payloadChange and reset to default when sort is cleared', () => {
    const service = TestBed.inject(StandardTempService);
    const spy = spyOn(service, 'getStandardTempList').and.returnValue(of({ data: { data: [], totalRecords: 0 } }));

    component.onTablePayload({ page: 1, limit: 25, search: '', sortBy: 'apiName', sortOrder: 'desc' });
    expect(spy).toHaveBeenCalledWith(jasmine.objectContaining({
      sortBy: 'apiName',
      sortOrder: 'desc'
    }));

    component.onTablePayload({ page: 1, limit: 25, search: '' });
    expect(spy).toHaveBeenCalledWith(jasmine.objectContaining({
      sortBy: 'status',
      sortOrder: 'asc'
    }));
  });

  it('should forward custom sortBy and sortOrder in StandardTempService.getStandardTempList', () => {
    const service = TestBed.inject(StandardTempService);
    const httpMock = TestBed.inject(HttpTestingController);

    service.getStandardTempList({ page: 1, limit: 25, sortBy: 'createdAt', sortOrder: 'desc' }).subscribe();

    const reqs = httpMock.match(STANDARD_API.GET_ALL);
    const sortReq = reqs.find(r => r.request.body?.sortBy === 'createdAt');
    expect(sortReq).toBeTruthy();
    expect(sortReq?.request.body.sortOrder).toBe('desc');
  });
});
