import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { HubManagementService } from '../hub.service';
import { ExcessComponent } from './excess.component';

describe('ExcessComponent', () => {
    let component: ExcessComponent;
    let fixture: ComponentFixture<ExcessComponent>;
    let hubServiceSpy: jasmine.SpyObj<HubManagementService>;

    beforeEach(async () => {
        hubServiceSpy = jasmine.createSpyObj<HubManagementService>('HubManagementService', ['searchHubCnInv', 'bayToBayTransfer']);
        hubServiceSpy.searchHubCnInv.and.returnValue(
            of({
                data: {
                    data: [{ id: '1' }],
                    totalRecords: 1
                }
            })
        );

        await TestBed.configureTestingModule({
            imports: [ExcessComponent],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideNoopAnimations(),
                MessageService,
                { provide: HubManagementService, useValue: hubServiceSpy },
                {
                    provide: ActivatedRoute,
                    useValue: {
                        queryParams: of({})
                    }
                }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ExcessComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create and load hub CN inventory records with excess filter and include', () => {
        expect(component).toBeTruthy();
        expect(component.tableKey).toBe('SHORT-BAY');
        expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
            page: 1,
            limit: 25,
            filters: {
                transactions: {
                    some: {
                        activityType: { in: ['excess'] },
                        bayNumber: {
                            type: {
                                codeValue: {
                                    in: ['excess'],
                                    mode: 'insensitive'
                                }
                            }
                        }
                    }
                }
            },
            include: {
                transactions: {
                    where: {
                        activityType: { in: ['excess'] },
                        bayNumber: {
                            type: {
                                codeValue: {
                                    in: ['excess'],
                                    mode: 'insensitive'
                                }
                            }
                        }
                    },
                    include: {
                        bayNumber: {
                            include: {
                                type: true
                            }
                        }
                    }
                }
            }
        });
        expect(component.rowData().length).toBe(1);
        expect(component.totalItems()).toBe(1);
    });

    it('should preserve fixed excess filter and include when table payload changes', () => {
        hubServiceSpy.searchHubCnInv.calls.reset();

        component.onTablePayload({
            page: 2,
            limit: 25,
            search: 'CN456',
            filters: {
                status: 'OPEN'
            }
        });

        expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
            page: 2,
            limit: 25,
            search: { name: 'CN456' },
            filters: {
                status: 'OPEN',
                transactions: {
                    some: {
                        activityType: { in: ['excess'] },
                        bayNumber: {
                            type: {
                                codeValue: {
                                    in: ['excess'],
                                    mode: 'insensitive'
                                }
                            }
                        }
                    }
                }
            },
            include: {
                transactions: {
                    where: {
                        activityType: { in: ['excess'] },
                        bayNumber: {
                            type: {
                                codeValue: {
                                    in: ['excess'],
                                    mode: 'insensitive'
                                }
                            }
                        }
                    },
                    include: {
                        bayNumber: {
                            include: {
                                type: true
                            }
                        }
                    }
                }
            }
        });
    });

    it('should open bay transfer modal with prefilled excess transactions for selected rows', () => {
        component.openTransferModal([
            {
                id: 'da85bb28-658f-4de4-9ed4-fed4ea3382e0',
                gcId: '622e1b14-59bb-46f4-aa15-2386791aefc2',
                docNumber: 'CN31',
                transactions: [
                    {
                        id: 'c1b00eeb-e9bd-4465-87d0-078f5f7e304c',
                        packageNumber: '6774432',
                        weight: 1,
                        activityType: 'excess',
                        remarks: 'Menu Configuration',
                        bayNumber: { id: 'bay-1', bayNumber: 'BAY02DEC0001' }
                    },
                    {
                        id: '4a486bbb-9712-4577-9ef8-0ecc05431c4c',
                        packageNumber: '213331',
                        weight: 12,
                        activityType: 'excess',
                        remarks: 'Menu Configuration',
                        bayNumber: { id: 'bay-1', bayNumber: 'BAY02DEC0001' }
                    }
                ]
            }
        ]);

        expect(component.showTransferModal()).toBeTrue();
        expect(component.transferPrefillData()).toEqual({
            items: [
                {
                    id: 'c1b00eeb-e9bd-4465-87d0-078f5f7e304c',
                    cnId: '622e1b14-59bb-46f4-aa15-2386791aefc2',
                    gcNumber: 'CN31',
                    ghuName: '6774432',
                    ghuDescription: 'BAY02DEC0001 - Menu Configuration',
                    quantity: 1,
                    weight: 1,
                    goodsValue: 0,
                    selected: true
                },
                {
                    id: '4a486bbb-9712-4577-9ef8-0ecc05431c4c',
                    cnId: '622e1b14-59bb-46f4-aa15-2386791aefc2',
                    gcNumber: 'CN31',
                    ghuName: '213331',
                    ghuDescription: 'BAY02DEC0001 - Menu Configuration',
                    quantity: 1,
                    weight: 12,
                    goodsValue: 0,
                    selected: true
                }
            ]
        });
    });

    it('should close transfer modal and reload excess list after transfer completes', () => {
        component.onSelectionChange({
            id: 'inv-1',
            docNumber: 'CN31',
            transactions: [{ id: 'tx-1', packageNumber: '6774432', weight: 1 }]
        });
        component.openTransferModal();
        hubServiceSpy.searchHubCnInv.calls.reset();

        component.onTransferCompleted();

        expect(component.showTransferModal()).toBeFalse();
        expect(component.transferPrefillData()).toBeNull();
        expect(component.selectedRows()).toEqual([]);
        expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledTimes(1);
    });
});
