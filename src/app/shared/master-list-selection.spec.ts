import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { DEFAULT_ROW_SELECTION, MasterListComponent } from './master-list.component';
import { ConfigService } from '@/pages/master/config/config.service';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';

describe('MasterListComponent selection configuration', () => {
    let fixture: ComponentFixture<MasterListComponent>;
    let component: MasterListComponent;

    const mockConfigService = {
        getEffectiveSettingByTableName: jasmine.createSpy('getEffectiveSettingByTableName').and.returnValue(of({ status: 'success', data: null })),
        saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(of({ status: 'success', data: { id: '1' } }))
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
                ConfirmationService,
                MessageService,
                { provide: ConfigService, useValue: mockConfigService },
                { provide: IndexedDbStoreService, useValue: mockIndexedDbStoreService }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MasterListComponent);
        component = fixture.componentInstance;
    });

    it('should default DEFAULT_ROW_SELECTION to "single" and selectionMode to "radio"', () => {
        expect(DEFAULT_ROW_SELECTION).toBe('single');
        expect(component.rowSelection).toBe('single');
        expect(component.selectionMode).toBe('radio');
        expect(component.isMultipleSelection).toBeFalse();
    });

    it('should ignore legacy multiRow gridOptions.rowSelection by default and enforce single selection', () => {
        component.tableKey = 'TEST-TABLE';
        component.gridOptions = {
            rowSelection: {
                mode: 'multiRow',
                checkboxes: true,
                headerCheckbox: true
            }
        };
        component.columnDefs = [
            { field: 'code', headerName: 'Code' },
            { field: 'name', headerName: 'Name' }
        ];
        component.rowData = [
            { id: '1', code: 'A', name: 'Alpha' },
            { id: '2', code: 'B', name: 'Beta' }
        ];

        fixture.detectChanges();

        expect(component.rowSelection).toBe('single');
        expect(component.gridOptions.rowSelection).toBe('single');
    });

    it('should show checkbox without header select-all on first visible column in default single mode when table settings exist', () => {
        component.tableKey = 'TEST-TABLE';
        component.columnDefs = [
            { field: 'id', headerName: 'ID' },
            { field: 'code', headerName: 'Code' },
            { field: 'name', headerName: 'Name' }
        ];

        component.applyTableSettings({
            id: 'ts-1',
            settings: [
                { field: 'id', headerName: 'ID', hide: true, order: 0 },
                { field: 'code', headerName: 'Code', hide: false, order: 1 },
                { field: 'name', headerName: 'Name', hide: false, order: 2 }
            ]
        });

        expect(component.columnDefs[0].checkboxSelection).toBeFalse();
        expect(component.columnDefs[0].headerCheckboxSelection).toBeFalse();
        expect(component.columnDefs[1].checkboxSelection).toBeTrue();
        expect(component.columnDefs[1].headerCheckboxSelection).toBeFalse();
        expect(component.columnDefs[2].checkboxSelection).toBeFalse();
        expect(component.columnDefs[2].headerCheckboxSelection).toBeFalse();
    });

    it('should enable headerCheckboxSelection on first visible column when configured as multiple', () => {
        component.tableKey = 'TEST-TABLE';
        component.rowSelection = 'multiple';
        component.columnDefs = [
            { field: 'id', headerName: 'ID' },
            { field: 'code', headerName: 'Code' }
        ];

        component.applyTableSettings({
            id: 'ts-2',
            settings: [
                { field: 'id', headerName: 'ID', hide: true, order: 0 },
                { field: 'code', headerName: 'Code', hide: false, order: 1 }
            ]
        });

        expect(component.selectionMode).toBe('multiple');
        expect(component.isMultipleSelection).toBeTrue();
        expect(component.columnDefs[0].checkboxSelection).toBeFalse();
        expect(component.columnDefs[0].headerCheckboxSelection).toBeFalse();
        expect(component.columnDefs[1].checkboxSelection).toBeTrue();
        expect(component.columnDefs[1].headerCheckboxSelection).toBeTrue();
    });

    it('should support selectionMode="multiple" and selectionMode="radio" aliases', () => {
        component.selectionMode = 'multiple';
        expect(component.rowSelection).toBe('multiple');
        expect(component.isMultipleSelection).toBeTrue();

        component.selectionMode = 'radio';
        expect(component.rowSelection).toBe('single');
        expect(component.isMultipleSelection).toBeFalse();
    });

    it('should override hardcoded headerCheckboxSelection when table settings are null in default single mode', () => {
        component.tableKey = 'TEST-TABLE';
        component.columnDefs = [
            { field: 'code', headerName: 'Code', checkboxSelection: true, headerCheckboxSelection: true },
            { field: 'name', headerName: 'Name' }
        ];

        component.applyTableSettings(null);

        expect(component.columnDefs[0].checkboxSelection).toBeTrue();
        expect(component.columnDefs[0].headerCheckboxSelection).toBeFalse();
        expect(component.columnDefs[1].checkboxSelection).toBeFalse();
        expect(component.columnDefs[1].headerCheckboxSelection).toBeFalse();
    });

    it('should update checkboxSelection and headerCheckboxSelection when column settings reorder or hide columns', () => {
        component.tableKey = 'TEST-TABLE';
        component.columnDefs = [
            { field: 'code', headerName: 'Code', checkboxSelection: true, headerCheckboxSelection: false },
            { field: 'name', headerName: 'Name' }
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
            { field: 'code', headerName: 'Code', visible: false, order: 0 },
            { field: 'name', headerName: 'Name', visible: true, order: 1 }
        ]);

        const codeCol = component.columnDefs.find((c) => c.field === 'code');
        const nameCol = component.columnDefs.find((c) => c.field === 'name');
        expect(codeCol?.checkboxSelection).toBeFalse();
        expect(nameCol?.checkboxSelection).toBeTrue();
        expect(nameCol?.headerCheckboxSelection).toBeFalse();
    });

    it('should enforce single selection radio behavior in rendered AG Grid (next row replaces previous)', async () => {
        component.tableKey = 'TEST-SINGLE-GRID';
        component.columnDefs = [
            { field: 'code', headerName: 'Code' },
            { field: 'name', headerName: 'Name' }
        ];
        component.rowData = [
            { id: '1', code: 'A', name: 'Alpha' },
            { id: '2', code: 'B', name: 'Beta' }
        ];

        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 20));
        fixture.detectChanges();

        const emittedSelections: any[] = [];
        component.selectionChange.subscribe((val) => emittedSelections.push(val));

        const checkboxes = fixture.nativeElement.querySelectorAll('.ag-selection-checkbox input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
        expect(checkboxes.length).toBe(2);
        expect(fixture.nativeElement.querySelectorAll('.ag-header-select-all:not(.ag-hidden)').length).toBe(0);

        checkboxes[0].click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(component.selectedRow).toEqual(jasmine.objectContaining({ id: '1', code: 'A' }));

        checkboxes[1].click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(component.selectedRow).toEqual(jasmine.objectContaining({ id: '2', code: 'B' }));
        expect(checkboxes[0].checked).toBeFalse();
        expect(checkboxes[1].checked).toBeTrue();
        expect(emittedSelections[emittedSelections.length - 1]).toEqual(jasmine.objectContaining({ id: '2', code: 'B' }));
    });

    it('should allow multi-row selection in rendered AG Grid when configured as multiple', async () => {
        component.tableKey = 'TEST-MULTI-GRID';
        component.rowSelection = 'multiple';
        component.columnDefs = [
            { field: 'code', headerName: 'Code' },
            { field: 'name', headerName: 'Name' }
        ];
        component.rowData = [
            { id: '1', code: 'A', name: 'Alpha' },
            { id: '2', code: 'B', name: 'Beta' }
        ];

        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 20));
        fixture.detectChanges();

        const checkboxes = fixture.nativeElement.querySelectorAll('.ag-selection-checkbox input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
        expect(checkboxes.length).toBe(2);
        expect(fixture.nativeElement.querySelectorAll('.ag-header-select-all:not(.ag-hidden)').length).toBe(1);

        checkboxes[0].click();
        checkboxes[1].click();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(Array.isArray(component.selectedRow)).toBeTrue();
        expect(component.selectedRow.length).toBe(2);
        expect(checkboxes[0].checked).toBeTrue();
        expect(checkboxes[1].checked).toBeTrue();
    });
});

