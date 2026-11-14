import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LastWorkItemListComponent } from './last-work-item-list.component';
import { JobSheetFormService } from '../job-sheet-form.service';
import { UtilityService } from '@/layout/service/utility.service';

describe('LastWorkItemListComponent', () => {
  let component: LastWorkItemListComponent;
  let fixture: ComponentFixture<LastWorkItemListComponent>;

  const mockJobSheetService = {
    searchWorkItems: jasmine.createSpy('searchWorkItems').and.returnValue(of({ data: { data: [], total: 0 } }))
  };

  const mockUtilityService = {
    showError: jasmine.createSpy('showError'),
    showSuccess: jasmine.createSpy('showSuccess'),
    showWarn: jasmine.createSpy('showWarn')
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LastWorkItemListComponent],
      providers: [
        { provide: JobSheetFormService, useValue: mockJobSheetService },
        { provide: UtilityService, useValue: mockUtilityService }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(LastWorkItemListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should format search as { name: string } in getData payload', () => {
    mockJobSheetService.searchWorkItems.calls.reset();
    component.getData({ page: 1, limit: 10, search: 'UP12TR5393' });
    expect(mockJobSheetService.searchWorkItems).toHaveBeenCalledWith(jasmine.objectContaining({
      search: { name: 'UP12TR5393' }
    }));
  });

  it('should format search as { name: string } in exportFn payload', () => {
    mockJobSheetService.searchWorkItems.calls.reset();
    component.exportFn({ page: 1, limit: 10, search: 'UP12TR5393' });
    expect(mockJobSheetService.searchWorkItems).toHaveBeenCalledWith(jasmine.objectContaining({
      search: { name: 'UP12TR5393' }
    }));
  });
});
