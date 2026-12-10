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
        hubServiceSpy = jasmine.createSpyObj<HubManagementService>('HubManagementService', ['searchHubCnInv']);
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
});
