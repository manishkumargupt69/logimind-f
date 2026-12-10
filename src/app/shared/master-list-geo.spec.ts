import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import {
    MasterListComponent,
    extractGeoCoordinates,
    formatGeoCoordinates,
    buildGoogleMapsUrl
} from './master-list.component';
import { ConfigService } from '@/pages/master/config/config.service';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';

describe('Geo helpers', () => {
    it('should extract and format { latitude, longitude } objects', () => {
        const value = { latitude: 28.4654122, longitude: 77.0033483 };
        expect(extractGeoCoordinates(value)).toEqual({ lat: '28.4654122', lng: '77.0033483' });
        expect(formatGeoCoordinates(value)).toBe('28.4654122, 77.0033483');
        expect(buildGoogleMapsUrl(value)).toBe('https://www.google.com/maps?q=28.4654122,77.0033483');
    });

    it('should extract and format { lat, lng } fallback keys including zero coordinates', () => {
        expect(formatGeoCoordinates({ lat: 28.6303925, lng: 77.2227095 })).toBe('28.6303925, 77.2227095');
        expect(buildGoogleMapsUrl({ lat: 28.6303925, lng: 77.2227095 })).toBe('https://www.google.com/maps?q=28.6303925,77.2227095');

        expect(formatGeoCoordinates({ lat: 0, lng: 0 })).toBe('0, 0');
        expect(buildGoogleMapsUrl({ lat: 0, lng: 0 })).toBe('https://www.google.com/maps?q=0,0');
    });

    it('should handle mixed fallback keys and string/JSON inputs', () => {
        expect(formatGeoCoordinates({ latitude: null, lat: 19.076, longitude: undefined, lng: 72.8777 })).toBe('19.076, 72.8777');
        expect(formatGeoCoordinates('{"lat": 28.4654122, "lng": 77.0033483}')).toBe('28.4654122, 77.0033483');
        expect(formatGeoCoordinates('28.4654122, 77.0033483')).toBe('28.4654122, 77.0033483');
    });

    it('should return empty string / null for invalid or missing geo values', () => {
        expect(formatGeoCoordinates(null)).toBe('');
        expect(formatGeoCoordinates(undefined)).toBe('');
        expect(formatGeoCoordinates({})).toBe('');
        expect(formatGeoCoordinates({ latitude: 'abc', longitude: 77 })).toBe('');
        expect(buildGoogleMapsUrl(null)).toBeNull();
        expect(buildGoogleMapsUrl({ lat: '', lng: '' })).toBeNull();
    });
});

describe('MasterListComponent isGeo column support', () => {
    let fixture: ComponentFixture<MasterListComponent>;
    let component: MasterListComponent;

    const mockConfigService = {
        getEffectiveSettingByTableName: jasmine.createSpy('getEffectiveSettingByTableName').and.returnValue(
            of({
                status: 'success',
                data: {
                    id: 'ts-geo-1',
                    settings: [
                        { field: 'name', headerName: 'Route Name', hide: false, order: 0 },
                        { field: 'fromGoogleLoc', headerName: 'From Google Location', hide: false, order: 1, isGeo: true, isHyperLink: false },
                        { field: 'toGoogleLoc', headerName: 'To Google Location', hide: false, order: 2, isGeo: true, isHyperLink: false }
                    ]
                }
            })
        ),
        saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(of({ status: 'success', data: { id: 'ts-geo-1' } }))
    };

    const mockIndexedDbStoreService = {
        getTableSetting: jasmine.createSpy('getTableSetting').and.returnValue(Promise.resolve(null)),
        saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(Promise.resolve()),
        getMeta: jasmine.createSpy('getMeta').and.returnValue(Promise.resolve(null)),
        setMeta: jasmine.createSpy('setMeta').and.returnValue(Promise.resolve())
    };

    beforeEach(async () => {
        mockConfigService.getEffectiveSettingByTableName.calls.reset();
        mockIndexedDbStoreService.getTableSetting.calls.reset();

        await TestBed.configureTestingModule({
            imports: [MasterListComponent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideNoopAnimations(),
                ConfirmationService,
                MessageService,
                { provide: ConfigService, useValue: mockConfigService },
                { provide: IndexedDbStoreService, useValue: mockIndexedDbStoreService }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MasterListComponent);
        component = fixture.componentInstance;
    });

    it('should render isGeo columns as "lat, lng" hyperlinks and open Leaflet map popup with Google Maps option on click', async () => {
        const windowOpenSpy = spyOn(window, 'open');
        component.tableKey = 'TRANSPORT-ROUTE';
        component.rowData = [
            {
                id: '1',
                name: 'Route 1',
                fromGoogleLoc: { latitude: 28.4654122, longitude: 77.0033483 },
                toGoogleLoc: { lat: 28.6303925, lng: 77.2227095 }
            },
            {
                id: '2',
                name: 'Route 2',
                fromGoogleLoc: null,
                toGoogleLoc: {}
            }
        ];

        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 40));
        fixture.detectChanges();

        const fromCells = fixture.nativeElement.querySelectorAll('.ag-row [col-id="fromGoogleLoc"] a') as NodeListOf<HTMLAnchorElement>;
        const toCells = fixture.nativeElement.querySelectorAll('.ag-row [col-id="toGoogleLoc"] a') as NodeListOf<HTMLAnchorElement>;

        expect(fromCells.length).toBe(1);
        expect(fromCells[0].textContent?.trim()).toBe('28.4654122, 77.0033483');
        expect(toCells.length).toBe(1);
        expect(toCells[0].textContent?.trim()).toBe('28.6303925, 77.2227095');

        fromCells[0].click();
        await new Promise((resolve) => setTimeout(resolve, 30));
        fixture.detectChanges();

        expect(windowOpenSpy).not.toHaveBeenCalled();
        expect(component.showGeoMapDialog).toBeTrue();
        expect(component.geoMapLatitude).toBe(28.4654122);
        expect(component.geoMapLongitude).toBe(77.0033483);
        expect(component.geoMapTitle).toBe('From Google Location');

        const dialogButtons = Array.from(document.body.querySelectorAll('.p-dialog-footer button')) as HTMLButtonElement[];
        const googleMapsBtn = dialogButtons.find((btn) => btn.textContent?.includes('Open in Google Maps'));
        expect(googleMapsBtn).toBeDefined();
        expect(googleMapsBtn!.disabled).toBeFalse();

        googleMapsBtn!.click();
        expect(windowOpenSpy).toHaveBeenCalledWith(
            'https://www.google.com/maps?q=28.4654122,77.0033483',
            '_blank',
            'noopener,noreferrer'
        );

        const closeBtn = dialogButtons.find((btn) => btn.textContent?.includes('Close'));
        closeBtn?.click();
        fixture.detectChanges();

        const fromColDef = component.columnDefs.find((c) => c.field === 'fromGoogleLoc') as any;
        expect(fromColDef.isGeo).toBeTrue();
        expect(fromColDef.valueFormatter({ value: { latitude: 28.4654122, longitude: 77.0033483 } })).toBe('28.4654122, 77.0033483');
        expect(fromColDef.tooltipValueGetter({ value: { lat: 28.4654122, lng: 77.0033483 } })).toBe('28.4654122, 77.0033483');
        expect(fromColDef.filterValueGetter({ data: component.rowData[0] })).toBe('28.4654122, 77.0033483');
    });

    it('should preserve isGeo when applying column settings and mapping to DTO', () => {
        component.tableKey = 'TRANSPORT-ROUTE';
        component.columnDefs = [
            { field: 'fromGoogleLoc', headerName: 'From Google Location', isGeo: true } as any
        ];
        const mockGridApi = {
            setColumnsVisible: jasmine.createSpy('setColumnsVisible'),
            applyColumnState: jasmine.createSpy('applyColumnState'),
            setColumnWidths: jasmine.createSpy('setColumnWidths'),
            refreshHeader: jasmine.createSpy('refreshHeader'),
            refreshCells: jasmine.createSpy('refreshCells'),
            getColumn: jasmine.createSpy('getColumn').and.returnValue(null),
            getColumnState: jasmine.createSpy('getColumnState').and.returnValue([])
        };
        (component as any).gridApi = mockGridApi;

        component.applyColumnSettings([
            { field: 'fromGoogleLoc', headerName: 'From Google Location', visible: true, order: 0, isGeo: true }
        ]);

        const col = component.columnDefs.find((c) => c.field === 'fromGoogleLoc') as any;
        expect(col.isGeo).toBeTrue();
        expect(typeof col.cellRenderer).toBe('function');
        expect(col.valueFormatter({ value: { lat: 28.4654122, lng: 77.0033483 } })).toBe('28.4654122, 77.0033483');

        const dto = (component as any).mapToDto(component.columnSettings);
        expect(dto[0].isGeo).toBeTrue();
    });
});
