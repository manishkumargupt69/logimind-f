import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { MegaMenuItem } from 'primeng/api';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { StyleClassModule } from 'primeng/styleclass';
import { LayoutService } from '@/layout/service/layout.service';
import { Ripple } from 'primeng/ripple';
// import {InputText} from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { MegaMenuModule } from 'primeng/megamenu';
import { BadgeModule } from 'primeng/badge';
import { OverlayBadge } from 'primeng/overlaybadge';
import { Menu, MenuModule } from 'primeng/menu';
import { AuthService } from '@/pages/auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { DropdownModule } from 'primeng/dropdown';
import { GENERAL_CODE_ENDPOINTS } from '@/apiEndPoint';

@Component({
    selector: '[app-topbar]',
    standalone: true,
    imports: [RouterModule, MenuModule, CommonModule, StyleClassModule, FormsModule, Ripple, ButtonModule, BadgeModule,
        ButtonModule,
        MegaMenuModule,
        DropdownModule
    ],
    template: `
        <div class="layout-topbar-start">
            <a class="layout-topbar-logo" routerLink="/">
              <p>TMS</p>
                <svg width="41" height="32" viewBox="0 0 41 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="layout-topbar-logo-slim">
                    <path
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M40.7209 8.57017C40.6612 8.42729 40.5217 8.33484 40.367 8.33484H38.2593L39.407 6.95037C39.502 6.83653 39.5211 6.67837 39.4583 6.54466C39.3955 6.41095 39.2606 6.32537 39.112 6.32537H15.9826L9.42361 0.10518C9.29643 -0.0147766 9.10336 -0.0346421 8.95625 0.0585729L5.27643 2.36221L5.27336 2.36526L5.26953 2.36679L0.92315 5.21978C0.912424 5.22666 0.907061 5.23735 0.897101 5.24576C0.875649 5.26257 0.857261 5.28091 0.840406 5.30154C0.825083 5.31987 0.812825 5.33821 0.801332 5.35884C0.789074 5.381 0.780646 5.40316 0.772985 5.42684C0.765323 5.45129 0.760726 5.47574 0.757662 5.50172C0.756895 5.51471 0.75 5.5254 0.75 5.53916C0.75 5.55138 0.755363 5.56055 0.756895 5.57278C0.759194 5.59799 0.764557 5.62168 0.772218 5.64689C0.77988 5.6721 0.788308 5.69579 0.801332 5.71948C0.806695 5.72941 0.807461 5.74011 0.813591 5.75004C0.818954 5.75844 0.828914 5.7615 0.835043 5.76914C0.861858 5.80352 0.89327 5.83179 0.930046 5.85471C0.943836 5.86312 0.954563 5.87382 0.968353 5.88069C1.01892 5.90514 1.07408 5.92119 1.13384 5.92119H6.36743L7.54883 8.86052L7.55036 8.86281V8.8651L15.2364 27.2292L10.6993 31.3353C10.582 31.4415 10.5422 31.608 10.5997 31.7555C10.6564 31.903 10.7989 32 10.9567 32H17.4889C17.5395 32 17.5893 31.9893 17.636 31.9702C17.6827 31.9511 17.7249 31.9228 17.7601 31.8877L21.194 28.4502C21.1986 28.4555 21.2001 28.4624 21.2055 28.4678L24.457 31.8808C24.5298 31.958 24.6256 31.9794 24.7367 32C30.6399 31.9671 39.5962 31.9373 40.0176 31.9809C40.0574 31.9939 40.098 32 40.1386 32C40.2697 32 40.3976 31.9335 40.4689 31.8182C40.6903 31.459 40.6887 31.4552 29.3765 20.2603L40.6374 8.98888C40.7477 8.87733 40.7799 8.71305 40.7209 8.57017ZM38.2983 7.08867L37.2663 8.33484H18.1018L16.7879 7.08867H38.2983ZM9.11178 0.862361L16.9909 8.33484H8.16329L5.95447 2.83898L9.11178 0.862361ZM2.41178 5.15636L5.29864 3.2615L6.0602 5.15636H2.41178ZM21.7602 27.9406C21.7502 27.9299 21.7364 27.9253 21.7257 27.9169L24.4701 25.1701V30.7844L21.7602 27.9406ZM39.2545 31.213C37.808 31.1916 34.214 31.1825 25.2362 31.2321V24.6513C25.2362 24.581 25.2117 24.5183 25.1788 24.461L28.8364 20.7997C32.4434 24.3701 37.5498 29.4519 39.2545 31.213ZM17.6222 30.9425L8.47894 9.0989H37.3506C37.3782 9.10501 37.4058 9.11342 37.4334 9.11342C37.4556 9.11342 37.4763 9.10272 37.4985 9.0989H39.4445L17.6222 30.9425Z"
                        fill="var(--topbar-item-text-color)"
                    />
                </svg>
            </a>
            <a #menuButton class="layout-menu-button" (click)="onMenuButtonClick()">
                <i class="pi pi-chevron-right"></i>
            </a>

            <button class="app-config-button app-config-mobile-button" (click)="toggleConfigSidebar()">
                <i class="pi pi-cog"></i>
            </button>

            <a #mobileMenuButton class="layout-topbar-mobile-button" (click)="onTopbarMenuToggle()">
                <i class="pi pi-ellipsis-v"></i>
            </a>
        </div>

        <div class="layout-topbar-end">
            <div class="layout-topbar-actions-start">
                <p-megamenu [model]="model" styleClass="layout-megamenu" breakpoint="0px"></p-megamenu>
            </div>
            <div class="layout-topbar-actions-end">
                <ul class="layout-topbar-items">
                    <!-- <li class="layout-topbar-search">
                        <a pStyleClass="@next" enterFromClass="!hidden" enterActiveClass="animate-scalein" leaveToClass="!hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true" (click)="focusSearchInput()">
                            <i class="pi pi-search"></i>
                        </a>

                        <div class="layout-search-panel !hidden p-input-filled">
                            <i class="pi pi-search"></i>
                            <input #searchInput type="text" pInputText placeholder="Search" />
                            <button pButton pRipple type="button" icon="pi pi-times" rounded text pStyleClass=".layout-search-panel" leaveToClass="!hidden" leaveActiveClass="animate-fadeout"></button>
                        </div>
                    </li> -->
                    <li>
                        <button class="app-config-button" (click)="toggleConfigSidebar()">
                            <i class="pi pi-cog"></i>
                        </button>
                    </li>                
                    <li>
                        <a pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein" leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                            <i class="pi pi-table"></i>
                        </a>
                        <div class="hidden">
                            <div class="flex flex-wrap">
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" icon="pi pi-image"></button>
                                    <span>Products</span>
                                </div>
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" severity="success" icon="pi pi-file-pdf"></button>
                                    <span>Reports</span>
                                </div>
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" severity="contrast" icon="pi pi-dollar"></button>
                                    <span>Balance</span>
                                </div>
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" severity="warn" icon="pi pi-cog"></button>
                                    <span>Settings</span>
                                </div>
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" severity="help" icon="pi pi-key"></button>
                                    <span>Credentials</span>
                                </div>
                                <div class="w-4/12 flex flex-col items-center p-4">
                                    <button pButton pRipple rounded class="mb-2" severity="info" icon="pi pi-sitemap"></button>
                                    <span>Sitemap</span>
                                </div>
                            </div>
                        </div>
                    </li>
                    <!-- <li>
                    <a pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein"
                          leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                  <img [src]="userImage" alt="avatar" class="w-8 h-8 rounded-full cursor-pointer" />
                      </a>
                       <div class="hidden">
                            <ul class="list-none p-0 m-0">   
                                <li>
                                    <button class="p-link cursor-pointer flex items-center hover:bg-emphasis duration-150 transition-all px-4 py-2" (click)="logout()" pRipple>
                                      <i class="pi pi-power-off pi-fw"></i>
                                       <span>Logout</span>
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </li> -->
                    <li>
                    <a pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein"
                          leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                  <img [src]="userImage" alt="avatar" class="w-8 h-8 rounded-full cursor-pointer" />
                      </a>

                  <div class="hidden">
                    <ul class="list-none p-0 m-0">
                             <li>
                       <button class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
                             (click)="openImageOptions()">
                             <i class="pi pi-camera mr-2"></i>
                             <span>Upload Profile</span>
                        </button>
                     </li>
                     
                     <!-- <li>
                     <button class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
                             (click)="fetchLanguage()">
                             <i class="fas fa-language"></i>
                             <span>Change Language</span>
                        </button>
                     </li> -->
                <!-- <li>
                  <div class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2">
                    <i class="pi pi-globe pi-fw mr-2"></i>
                    <p-dropdown
                      class="flex-1"
                      [options]="quickCode"
                      optionLabel="codeValue"
                      [(ngModel)]="selectedLanguage"
                      dropdownIcon="pi pi-chevron-down" >
                    </p-dropdown>
                  </div>
                </li> -->
                  <li>
                <button class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
                        (click)="logout()" pRipple>
                    <i class="pi pi-power-off mr-2"></i>
                    <span>Logout</span>
                </button>
                    </li>
                </ul>
                </div> 
                    <input type="file" accept="image/*" #fileInput hidden (change)="onFileSelected($event)" />
                    </li>
                    <!-- <li>
                        <a (click)="onRightMenuButtonClick()">
                            <i class="pi pi-arrow-left"></i>
                        </a>
                    </li> -->
                </ul>
            </div>
        </div>
    `,
    host: {
        class: 'layout-topbar'
    },
    styles: `
        :host ::ng-deep .p-overlaybadge .p-badge {
            outline-width: 0px;
        }
    `
})
export class AppTopbar {
    layoutService = inject(LayoutService);
    auth = inject(AuthService);
    quickCode: any[] = [];
    errorMessage: string = '';
    selectedLanguage: any = null;
    


    ngOnInit() {
        this.fetchLanguage();
    }

    @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
    userImage: string = '/images/tmsLogin.png';


    @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

    @ViewChild('menuButton') menuButton!: ElementRef<HTMLButtonElement>;

    @ViewChild('mobileMenuButton') mobileMenuButton!: ElementRef<HTMLButtonElement>;
    constructor(private router: Router, private http: HttpClient) { }

    model: MegaMenuItem[] = [
        //     {
        //         label: 'UI KIT',
        //         items: [
        //             [
        //                 {
        //                     label: 'UI KIT 1',
        //                     items: [
        //                         { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', to: '/uikit/formlayout' },
        //                         { label: 'Input', icon: 'pi pi-fw pi-check-square', to: '/uikit/input' },
        //                         { label: 'Float Label', icon: 'pi pi-fw pi-bookmark', to: '/uikit/floatlabel' },
        //                         { label: 'Button', icon: 'pi pi-fw pi-mobile', to: '/uikit/button' },
        //                         { label: 'File', icon: 'pi pi-fw pi-file', to: '/uikit/file' }
        //                     ]
        //                 }
        //             ],
        //             [
        //                 {
        //                     label: 'UI KIT 2',
        //                     items: [
        //                         { label: 'Table', icon: 'pi pi-fw pi-table', to: '/uikit/table' },
        //                         { label: 'List', icon: 'pi pi-fw pi-list', to: '/uikit/list' },
        //                         { label: 'Tree', icon: 'pi pi-fw pi-share-alt', to: '/uikit/tree' },
        //                         { label: 'Panel', icon: 'pi pi-fw pi-tablet', to: '/uikit/panel' },
        //                         { label: 'Chart', icon: 'pi pi-fw pi-chart-bar', to: '/uikit/charts' }
        //                     ]
        //                 }
        //             ],
        //             [
        //                 {
        //                     label: 'UI KIT 3',
        //                     items: [
        //                         { label: 'Overlay', icon: 'pi pi-fw pi-clone', to: '/uikit/overlay' },
        //                         { label: 'Media', icon: 'pi pi-fw pi-image', to: '/uikit/media' },
        //                         { label: 'Menu', icon: 'pi pi-fw pi-bars', to: '/uikit/menu' },
        //                         { label: 'Message', icon: 'pi pi-fw pi-comment', to: '/uikit/message' },
        //                         { label: 'Misc', icon: 'pi pi-fw pi-circle-off', to: '/uikit/misc' }
        //                     ]
        //                 }
        //             ]
        //         ]
        //     },
        {
            label: 'FINANCIAL_YEAR',
            items: [
                [
                    { label: '2023-2024', icon: 'pi pi-fw pi-calendar', to: '/financial-year/2023-2024' },
                    { label: '2024-2025', icon: 'pi pi-fw pi-calendar', to: '/financial-year/2024-2025' },
                    { label: '2025-2026', icon: 'pi pi-fw pi-calendar', to: '/financial-year/2025-2026' },
                ]
            ]
        },
        {
            label: 'COMPANY',
            items: [
                [
                    {
                        label: 'UTILITIES 1',
                        items: [
                            {
                                label: 'Buy Now',
                                icon: 'pi pi-fw pi-shopping-cart',
                                target: '_blank'
                            },
                            {
                                label: 'Documentation',
                                icon: 'pi pi-fw pi-info-circle',
                                to: '/documentation'
                            }
                        ]
                    }
                ]
            ]
        }
    ];

    onMenuButtonClick() {
        this.layoutService.onMenuToggle();
    }

    openImageOptions() {
        this.fileInput.nativeElement.click();
    }

    // setLanguage(lang: string) {
    //     // Switch language logic
    // }

    onFileSelected(event: any) {
        this.errorMessage = '';
        const file = event.target.files[0];
        if (!file) return;
        const validImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!validImageTypes.includes(file.type)) {
            this.errorMessage = 'Only JPG, PNG, or WEBP images are allowed.';
            return;
        }
        const maxSizeInMB = 3;
        const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
        if (file.size > maxSizeInBytes) {
            this.errorMessage = `File size should not exceed ${maxSizeInMB} MB.`;
            return;
        }
        const reader = new FileReader();
        reader.onload = (e: any) => {
            this.userImage = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // onRightMenuButtonClick() {
    //     this.layoutService.openRightMenu();
    // }

    toggleConfigSidebar() {
        let layoutState = this.layoutService.layoutState();

        if (this.layoutService.isSidebarActive()) {
            layoutState.overlayMenuActive = false;
            layoutState.overlaySubmenuActive = false;
            layoutState.staticMenuMobileActive = false;
            layoutState.menuHoverActive = false;
            layoutState.configSidebarVisible = false;
        }
        layoutState.configSidebarVisible = !layoutState.configSidebarVisible;
        this.layoutService.layoutState.set({ ...layoutState });
    }

    focusSearchInput() {
        setTimeout(() => {
            this.searchInput.nativeElement.focus();
        }, 150);
    }

    onTopbarMenuToggle() {
        this.layoutService.layoutState.update((val) => ({ ...val, topbarMenuActive: !val.topbarMenuActive }));
    }

    logout() {
        const token = this.auth.getToken();
        this.http.post('http://34.100.253.156:5012/auth/logout', {}, {
            headers: { Authorization: `Bearer ${token}` }
        }).subscribe({
            next: () => {
                this.auth.removeToken();
                this.router.navigate(['auth/login']);
            },
            error: (err) => {
                console.error('Logout failed:', err);
                this.auth.removeToken(); // Even if API fails, still remove token
                this.router.navigate(['auth/login']);
            }
        });
    }


    fetchLanguage() {
        this.http.post<{ status: string, data: any }>(`${environment.baseUrl}${GENERAL_CODE_ENDPOINTS.GET_ALL}`, {
            "filters": {
                "codeType": "Language"
            },
            "select": {
                "codeValue": true
            }
        }).subscribe(
            response => {
                if (response) {
                    this.quickCode = response.data.data;
                    this.selectedLanguage = this.quickCode.find(lang => lang.codeValue === 'English');
                }
            },
            error => {
                console.log(error);
            },
        );
    }
}