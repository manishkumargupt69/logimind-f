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
    trip: {
      tripId: 'trip-1',
      tripNumber: 'TRP-001',
      status: 'Started',
      source: 'GURGAON',
      destination: 'JAIPUR',
      sourceLat: 28.4575,
      sourceLng: 77.0263,
      destinationLat: 26.92207,
      destinationLng: 75.778885,
      totalKm: 246.07,
      coveredKm: 0,
      remainingKm: 1333.38
    },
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

  it('should show Stopped Since and trip KM fields without extra bottom space', () => {
    const card = renderAtWidth(340);
    expect(card).toBeTruthy();

    const labels = Array.from(card.querySelectorAll('.vcard__lbl')).map(el =>
      (el.textContent || '').trim()
    );
    expect(labels).toContain('Stopped Since:');
    expect(labels).not.toContain('Run:');

    expect(card.scrollHeight).toBeLessThanOrEqual(card.clientHeight);

    const cardRect = card.getBoundingClientRect();
    const fields = Array.from(card.querySelectorAll('.vcard__field')) as HTMLElement[];
    expect(fields.length).toBe(21);

    expect(labels).toContain('Total KM:');
    expect(labels).toContain('Covered KM:');
    expect(labels).toContain('Remaining KM:');
    expect(card.textContent).toContain('246.07 km');
    expect(card.textContent).toContain('0 km');
    expect(card.textContent).toContain('1333.38 km');

    const coveredField = fields.find(f => f.textContent?.includes('Covered KM:'))!;
    const remainingField = fields.find(f => f.textContent?.includes('Remaining KM:'))!;
    expect(Math.abs(coveredField.getBoundingClientRect().top - remainingField.getBoundingClientRect().top)).toBeLessThanOrEqual(2);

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
    expect(fields.length).toBe(20);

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
