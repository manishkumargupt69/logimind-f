import { TestBed } from '@angular/core/testing';

import { GeneralCodeService } from './general-code.service';

describe('GeneralCodeService', () => {
  let service: GeneralCodeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GeneralCodeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
