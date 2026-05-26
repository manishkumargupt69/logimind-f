import { TestBed } from '@angular/core/testing';

import { FleetMaintenanceService } from './fleet-maintenance.service';

describe('FleetMaintenanceService', () => {
  let service: FleetMaintenanceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FleetMaintenanceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
