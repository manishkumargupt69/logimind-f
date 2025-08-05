import { TestBed } from '@angular/core/testing';

import { QuickCodeService } from './quick-code.service';

describe('QuickCodeService', () => {
  let service: QuickCodeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(QuickCodeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
