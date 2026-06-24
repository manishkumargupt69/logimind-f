import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupportTicketGridComponent } from './support-ticket-grid.component';

describe('SupportTicketGridComponent', () => {
  let component: SupportTicketGridComponent;
  let fixture: ComponentFixture<SupportTicketGridComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupportTicketGridComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupportTicketGridComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
