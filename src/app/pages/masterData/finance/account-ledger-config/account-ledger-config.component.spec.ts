import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountLedgerConfigComponent } from './account-ledger-config.component';

describe('AccountLedgerConfigComponent', () => {
  let component: AccountLedgerConfigComponent;
  let fixture: ComponentFixture<AccountLedgerConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccountLedgerConfigComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AccountLedgerConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
