import { TestBed } from '@angular/core/testing';

import { GhuService } from './ghu.service';

describe('GhuService', () => {
  let service: GhuService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GhuService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
