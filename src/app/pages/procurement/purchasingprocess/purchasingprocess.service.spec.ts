import { TestBed } from '@angular/core/testing';

import { PurchasingprocessService } from './purchasingprocess.service';

describe('PurchasingprocessService', () => {
  let service: PurchasingprocessService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PurchasingprocessService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
