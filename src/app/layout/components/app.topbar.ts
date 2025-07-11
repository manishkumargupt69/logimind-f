import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { StyleClassModule } from 'primeng/styleclass';
import { LayoutService } from '@/layout/service/layout.service';
import { Ripple } from 'primeng/ripple';
import { ButtonModule } from 'primeng/button';
import { MegaMenuModule } from 'primeng/megamenu';
import { AuthService } from '@/pages/auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { DropdownModule } from 'primeng/dropdown';
import { FormsModule } from '@angular/forms';
import { MegaMenuItem } from 'primeng/api';
import { environment } from 'src/environment/environment';
import { COMPANY_ENDPOINTS, LANGUAGE_ENDPOINTS, LOGOUT_ENDPOINTS } from '@/apiEndPoint';

@Component({
    selector: '[app-topbar]',
    standalone: true,
    imports: [RouterModule, CommonModule, StyleClassModule, Ripple, ButtonModule,
        ButtonModule,
        MegaMenuModule,
        OverlayPanelModule,
        DropdownModule,
        FormsModule
    ],
    template: `
        <div class="layout-topbar-start">
            <a class="layout-topbar-logo" routerLink="/">
              <p>TMS</p>
                <svg width="41" height="32" viewBox="0 0 41 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="layout-topbar-logo-slim">
                    <!-- SVG content omitted for brevity -->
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
                <!-- <span *ngIf="selectedYear" class="ml-3 font-semibold text-white-600">
                  {{ selectedYear }} 
                </span> -->
             </div>
            <div class="layout-topbar-actions-end">
                <ul class="layout-topbar-items">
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
                            </div>
                        </div>
                    </li>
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
                     
                     <li>
  <button
    type="button"
    class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
  >
    <i class="pi pi-globe mr-2"></i>
    <span>Language</span>
    <span
      #langTarget
      class="ml-auto flex items-center"
      (click)="langOverlay.toggle($event)"
    >
      <span class="fi fi-{{ selectedLanguage?.flag }} mr-2"></span>
      {{ selectedLanguage?.name }}
    </span>
  </button>
</li>

<p-overlayPanel #langOverlay [showCloseIcon]="false" appendTo="body" [style]="{ minWidth: '200px', maxWidth: '250px' }" styleClass="custom-language-panel">
  <div class="w-48 max-h-60 overflow-y-auto py-2">
    <div *ngFor="let lang of quickCode"
         class="flex items-center gap-2 px-3 py-2 hover:bg-gray-10 cursor-pointer"
         (click)="selectLanguage(lang); langOverlay.hide()">
      <span class="fi fi-{{ lang.flag }}"></span>
      <span>{{ lang.name }}</span>
      <i *ngIf="selectedLanguage?.code === lang.code" class="pi pi-check-circle text-green-500 ml-auto text-lg"></i>
    </div>
  </div>
</p-overlayPanel>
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
    year: any[] = [];
    company: any[] = [];
    selectedYear: string = '';
    selectedCompany: string = '';
    getFinancialYearCode(date: Date): string {
        const year = date.getFullYear();
        const month = date.getMonth() + 1; // Months are zero-indexed in JavaScript
        const fyStartYear = month >= 4 ? year : year - 1;
        const fyEndYear = (fyStartYear + 1).toString().slice(-2); // Only last 2 digits
        return `${fyStartYear}-${fyEndYear}`; // returns "2025-26"
    }


    ngOnInit() {
        this.fetchLanguage();
        this.financialYear();
        this.FetchCompany();
    }

    @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
    userImage: string = '/images/tmsLogin.png';


    @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

    @ViewChild('menuButton') menuButton!: ElementRef<HTMLButtonElement>;

    @ViewChild('mobileMenuButton') mobileMenuButton!: ElementRef<HTMLButtonElement>;
    constructor(private router: Router, private http: HttpClient) { }

    model: MegaMenuItem[] = [];

    onMenuButtonClick() {
        this.layoutService.onMenuToggle();
    }

    openImageOptions() {
        this.fileInput.nativeElement.click();
    }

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

    onTopbarMenuToggle() {
        this.layoutService.layoutState.update((val) => ({ ...val, topbarMenuActive: !val.topbarMenuActive }));
    }

    logout() {
        const token = this.auth.getToken();
        this.http.post(`${environment.baseUrl}${LOGOUT_ENDPOINTS.LOGOUT}`, {}, {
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
        this.http.post<{ status: string, data: any }>(`${environment.baseUrl}${LANGUAGE_ENDPOINTS.GET_ALL}`, {}).subscribe(
            response => {
                if (response) {
                    this.quickCode = response.data.data.map((lang: any) => ({
                        ...lang,
                        flag: this.mapLanguageToFlag(lang.code)
                    }));
                    this.selectedLanguage = this.quickCode.find(lang => lang.code === 'en') || this.quickCode[0];
                    console.log("Language selected:", this.selectedLanguage);
                    console.log("Languages:", this.quickCode);
                }
            },
            error => {
                console.log(error);
            },
        );
    }
    mapLanguageToFlag(code: string): string {
        const map: Record<string, string> = {
            en: 'us', // English -> US flag
            ja: 'jp', // Japanese -> Japan flag
            hi: 'in', // Hindi -> India flag
            'zh-CN': 'cn', // Chinese -> China flag
        };
        return map[code] || code;
    }

    selectLanguage(lang: any) {
        this.selectedLanguage = lang;
        console.log("Language selected:", lang.name);
    }

    financialYear() {
        this.http.post<{ status: string, data: any }>(`${environment.baseUrl}financialYear/get`, {}).subscribe(
            response => {
                if (response && response.data?.data) {
                    this.year = response.data.data;
                    console.log("Year:", this.year);
                    const today = new Date();
                    const currentFY = this.getFinancialYearCode(today);

                    // ✅ Try to find that code in the API response
                    const match = this.year.find((y: any) => y.code === currentFY);

                    // ✅ If found, set selectedYear; else fallback to first one
                    if (match) {
                        this.selectedYear = match.code;
                    } else {
                        this.selectedYear = this.year[0]?.code || '';
                    }
                    this.updateMenuModel(); // Update the menu model after fetching financial years
                }
            },
            error => {
                console.log(error);
            }
        );
    }

    FetchCompany() {
        this.http.post<{ status: string, data: any }>(`${environment.baseUrl}${COMPANY_ENDPOINTS.GET_ALL}`, {}).subscribe(
            response => {
                if (response) {
                    this.company = response.data.data;
                    this.updateMenuModel();
                    console.log("Company fetched:", this.company);
                }
            },
            error => {
                console.log(error);
            },
        );
    }

    updateMenuModel() {
        this.model = [
            {
                label: 'FINANCIAL_YEAR',
                items: [
                    [
                        {
                            label: 'Select Year',
                            items: this.year.map((y: any) => ({
                                label: y.label,
                                icon: this.selectedYear === y.code ? 'pi pi-check text-green-500' : '',
                                command: () => {
                                    this.selectedYear = y.code;
                                    this.updateMenuModel();
                                    console.log('Selected year:', y.code);
                                }
                            }))
                        }
                    ]
                ]
            },
            {
                label: 'COMPANY',
                items: [
                    [
                        {
                            label: 'Select Company',
                            items: this.company.map((c: any) => ({
                                label: c.name,
                                icon: this.selectedCompany === c.name ? 'pi pi-check text-green-500' : '',
                                command: () => {
                                    this.selectedCompany = c.name;
                                    this.updateMenuModel();
                                    console.log('Selected company:', c.name);
                                }
                            }))
                        }
                    ]
                ]
            }
        ];
    }
}