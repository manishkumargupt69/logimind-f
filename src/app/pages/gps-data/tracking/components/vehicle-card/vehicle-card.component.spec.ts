import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { VehicleCardComponent } from './vehicle-card.component';
import { Vehicle } from '@/pages/gps-data/tracking/tracking.model';

describe('VehicleCardComponent', () => {
  let component: VehicleCardComponent;
  let fixture: ComponentFixture<VehicleCardComponent>;

  const stoppedVehicle: Vehicle = {
    id: '1',
    vehicleNo: 'HR38U7568',
    status: 'In Trip',
    lat: 22.56974,
    lng: 88.13632,
    speed: 0,
    ignition: true,
    heading: 0,
    alertCount: 2,
    insidePoi: true,
    poi: 'Dhulagori',
    vehicleType: '16T Container',
    segment: 'Goods',
    fleet: 'MAN32FT10T',
    owner: 'Own',
    customerName: 'Test Customer',
    statusDate: '12 Nov 26 04:06 am',
    gpsProvider: 'G TRACK',
    gpsStatus: 'Stopped',
    gpsDateTime: '12 Nov 26 04:06 am',
    receivedDateTime: '08 May 26 04:57 pm',
    lastLocationTime: '12 Nov 26 04:06 am',
    address: 'Kanduah_Malick_Para_Road,_Paniara,_Dhulagori,_Howrah,_West_Bengal_711302',
    driver: 'DEENU',
    driverMobile: '9813421792',
    tripNo: 'TRP-001',
    tripStatus: 'Started',
    lastUpdate: '12 Nov 2026 04:06',
    stoppedSince: '00 hrs:11 min',
    totalDistance: 0,
    runningTime: '0h',
    stoppedTime: '00 hrs:11 min'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleCardComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(VehicleCardComponent);
    component = fixture.componentInstance;
    component.vehicle = stoppedVehicle;
  });

  function renderAtWidth(widthPx: number): HTMLElement {
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'flow-root';
    host.style.width = `${widthPx}px`;
    fixture.detectChanges();
    return host.querySelector('.vcard') as HTMLElement;
  }

  it('should show Stopped Since next to Run without extra bottom space', () => {
    const card = renderAtWidth(340);
    expect(card).toBeTruthy();

    const labels = Array.from(card.querySelectorAll('.vcard__lbl')).map(el =>
      (el.textContent || '').trim()
    );
    expect(labels).toContain('Stopped Since:');
    expect(labels).toContain('Run:');

    expect(card.scrollHeight).toBeLessThanOrEqual(card.clientHeight);

    const cardRect = card.getBoundingClientRect();
    const fields = Array.from(card.querySelectorAll('.vcard__field')) as HTMLElement[];
    expect(fields.length).toBe(20);

    const runField = fields.find(f => f.textContent?.includes('Run:'))!;
    const stoppedField = fields.find(f => f.textContent?.includes('Stopped Since:'))!;
    expect(Math.abs(runField.getBoundingClientRect().top - stoppedField.getBoundingClientRect().top)).toBeLessThanOrEqual(2);

    const lastBottom = Math.max(...fields.map(f => f.getBoundingClientRect().bottom));
    expect(cardRect.bottom - lastBottom).toBeLessThanOrEqual(12);

    for (const field of fields) {
      const rect = field.getBoundingClientRect();
      expect(rect.height).toBeGreaterThan(0);
      expect(rect.top).toBeGreaterThanOrEqual(cardRect.top);
      expect(rect.bottom).toBeLessThanOrEqual(cardRect.bottom);
    }
  });

  it('should not show extra bottom space when Stopped Since is hidden', () => {
    component.vehicle = { ...stoppedVehicle, status: 'Running', gpsStatus: 'Running', stoppedSince: undefined };
    const card = renderAtWidth(340);
    const cardRect = card.getBoundingClientRect();
    const fields = Array.from(card.querySelectorAll('.vcard__field')) as HTMLElement[];
    expect(fields.length).toBe(19);

    const lastBottom = Math.max(...fields.map(f => f.getBoundingClientRect().bottom));
    expect(cardRect.bottom - lastBottom).toBeLessThanOrEqual(12);
  });

  it('should keep all fields inside visible card bounds when narrowed to minimum panel width', () => {
    const card = renderAtWidth(240);
    expect(card.scrollHeight).toBeLessThanOrEqual(card.clientHeight);

    const cardRect = card.getBoundingClientRect();
    const fields = Array.from(card.querySelectorAll('.vcard__field')) as HTMLElement[];
    for (const field of fields) {
      const rect = field.getBoundingClientRect();
      expect(rect.bottom).toBeLessThanOrEqual(cardRect.bottom);
    }
  });
});
