import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import type { ColDef } from 'ag-grid-community';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { MasterListComponent } from './master-list.component';
import { ConfigService } from '@/pages/master/config/config.service';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MasterListComponent],
    template: `
        <app-master-list
            [tableKey]="'NESTED-TEST-TABLE'"
            [rowData]="rowData"
            [columnDefs]="columnDefs"
        ></app-master-list>
    `
})
class OnPushHostComponent {
    @ViewChild(MasterListComponent) masterList!: MasterListComponent;

    columnDefs: ColDef[] = [
        { field: 'code', headerName: 'Code' },
        { field: 'transactions', headerName: 'Transactions' }
    ];

    rowData: any[] = [
        {
            id: '1',
            code: 'CN-001',
            transactions: [
                {
                    packageNumber: 'PKG-1',
                    weight: 10,
                    nestedItems: [{ sku: 'SKU-1', qty: 2 }]
                }
            ]
        }
    ];
}

describe('MasterListComponent nested dialog behavior', () => {
    let fixture: ComponentFixture<OnPushHostComponent>;
    let host: OnPushHostComponent;

    const mockConfigService = {
        getEffectiveSettingByTableName: jasmine.createSpy('getEffectiveSettingByTableName').and.returnValue(
            of({
                status: 'success',
                data: {
                    id: 'ts-nested-1',
                    settings: [
                        { field: 'code', headerName: 'Code', hide: false, order: 0 },
                        {
                            field: 'transactions',
                            headerName: 'Transactions',
                            hide: false,
                            order: 1,
                            isNested: true,
                            nestedHeaders: [
                                { field: 'packageNumber', headerName: 'Package' },
                                { field: 'weight', headerName: 'Weight' },
                                {
                                    field: 'nestedItems',
                                    headerName: 'Nested Items',
                                    isNested: true,
                                    nestedHeaders: [
                                        { field: 'sku', headerName: 'SKU' },
                                        { field: 'qty', headerName: 'Qty' }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            })
        ),
        saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(of({ status: 'success', data: { id: 'ts-nested-1' } }))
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
            imports: [OnPushHostComponent],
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

        fixture = TestBed.createComponent(OnPushHostComponent);
        host = fixture.componentInstance;
    });

    it('should open nested dialog on the first click and not open twice on repeated clicks in an OnPush host', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 40));
        fixture.detectChanges();

        const masterList = host.masterList;
        const viewBtn = fixture.nativeElement.querySelector('[col-id="transactions"] button') as HTMLButtonElement | null;
        expect(viewBtn).not.toBeNull();

        // First click — must open immediately without needing a second click
        viewBtn!.click();
        await new Promise((resolve) => setTimeout(resolve, 30));

        expect(masterList.nestedDialogStack.length).toBe(1);
        expect(fixture.nativeElement.querySelectorAll('p-dialog .p-dialog').length).toBe(1);

        // Even if cell click fires again while modal is open, it must not push a duplicate dialog
        const nestedCol = masterList.columnDefs.find((c) => c.field === 'transactions');
        nestedCol?.onCellClicked?.({ value: host.rowData[0].transactions } as any);
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(masterList.nestedDialogStack.length).toBe(1);
        expect(fixture.nativeElement.querySelectorAll('p-dialog .p-dialog').length).toBe(1);
    });

    it('should support opening a second-level nested dialog without duplicating it on double click', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 40));
        fixture.detectChanges();

        const masterList = host.masterList;
        const viewBtn = fixture.nativeElement.querySelector('[col-id="transactions"] button') as HTMLButtonElement | null;
        expect(viewBtn).not.toBeNull();

        viewBtn!.click();
        await new Promise((resolve) => setTimeout(resolve, 30));
        expect(masterList.nestedDialogStack.length).toBe(1);

        const nestedRow = host.rowData[0].transactions[0];
        masterList.onNestedViewClick(nestedRow, 'nestedItems');
        expect(masterList.nestedDialogStack.length).toBe(2);

        // Duplicate click on the same nested View button must not open a third dialog
        masterList.onNestedViewClick(nestedRow, 'nestedItems');
        expect(masterList.nestedDialogStack.length).toBe(2);

        // Closing top dialog leaves level 1, closing level 1 leaves empty stack
        masterList.closeNestedDialog(1);
        expect(masterList.nestedDialogStack.length).toBe(1);
        masterList.closeNestedDialog(0);
        expect(masterList.nestedDialogStack.length).toBe(0);
    });
});
