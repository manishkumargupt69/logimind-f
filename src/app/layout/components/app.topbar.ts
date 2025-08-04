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
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
    selector: '[app-topbar]',
    standalone: true,
    imports: [RouterModule, CommonModule, StyleClassModule, Ripple, ButtonModule,
        ButtonModule,
        MegaMenuModule,
        OverlayPanelModule,
        DropdownModule,
        FormsModule,
        BreadcrumbModule,
    ],
    template: `
        <div class="layout-topbar-start" style="padding-left:0.5rem;">
            <a class="layout-topbar-logo" routerLink="/">
              <span class="logo-hover" style="display:inline-block; width:45px; height:45px; border-radius:50%; overflow:hidden; vertical-align:middle; margin-right:8px; background:#fff;">
                <img src="/images/innolabsLogo.jpeg" alt="Innolabs Logo" style="width:100%; height:100%; object-fit:cover; display:block; transition: transform 0.3s;" />
              </span>
              <p style="display:inline; vertical-align:middle;">TMS</p>
                <svg width="41" height="32" viewBox="0 0 41 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="layout-topbar-logo-slim">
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

<div class="layout-topbar-center">
    <div app-breadcrumb></div>
</div>

        <div class="layout-topbar-end">
            <div class="layout-topbar-actions-start">
                <!-- Role Switcher Dropdown - Only visible to SuperAdmin -->
                <div class="role-switcher" 
                     >
                    <p-dropdown 
                        [options]="availableRoles" 
                        [(ngModel)]="currentRole"
                        (onChange)="onRoleChange($event)"
                        placeholder="Select Role"
                        [style]="{'min-width': '150px'}"
                        class="role-dropdown">
                        <ng-template pTemplate="selectedItem" let-role>
                            <div class="flex align-items-center gap-2">
                                <i class="pi pi-user"></i>
                                <span>{{ role }}</span>
                            </div>
                        </ng-template>
                        <ng-template pTemplate="item" let-role>
                            <div class="flex align-items-center gap-2">
                                <i class="pi pi-user"></i>
                                <span>{{ role }}</span>
                            </div>
                        </ng-template>
                    </p-dropdown>
                </div>

               

                <!-- Example: Manager or SuperAdmin Button -->
                <!-- <button *ngIf="roleManagementService.hasAnyRole(['Manager', 'SuperAdmin'])"
                        class="manager-button"
                        (click)="managerAction()">
                    <i class="pi pi-briefcase"></i>
                    Manager Action
                </button> -->

                <!-- Example: Any User with Master Access -->
                <!-- <button *ngIf="roleManagementService.hasModuleAccess('Master')"
                        class="master-button"
                        (click)="masterAction()">
                    <i class="pi pi-cog"></i>
                    Master Action
                </button> -->
             </div>
            <div class="layout-topbar-actions-end">
                <ul class="layout-topbar-items">
                    <li>
                        <span class="selected-company" style="font-weight: 600; color: #fff; display: flex; align-items: center; padding-top: 8px;">
                            {{ selectedCompany }}
                        </span>
                    </li>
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
                            <img [src]="profileImageUrl" alt="avatar" class="w-8 h-8 rounded-full cursor-pointer" />
                        </a>

                  <div class="hidden">
                    <ul class="list-none p-0 m-0">
                          
                     
                     <li>
            <button type="button" class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2">
                <i class="pi pi-globe mr-2"></i>
                <span>Language</span>
                <span #langTarget class="ml-auto flex items-center" (click)="langOverlay.toggle($event)">
                    <span class="fi fi-{{ selectedLanguage?.flag }} mr-2"></span>
                    {{ selectedLanguage?.name }}
                </span>
            </button>
            </li>

            <li>
              <button type="button" class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
                (click)="fyOverlay.toggle($event)">
                <i class="pi pi-calendar mr-2"></i>
                <span>Financial Year</span>
                <span class="ml-auto">{{ selectedYear }}</span>
              </button>
            </li>

            <li *ngIf="company.length">
             <button type="button" class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
               (click)="companyOverlay.toggle($event)">
              <i class="pi pi-briefcase mr-2"></i>
              <span>Company</span>
              <span class="ml-auto">{{ selectedCompany }}</span>
             </button>
            </li>

            <p-overlayPanel #langOverlay [showCloseIcon]="false" appendTo="body" [style]="{ minWidth: '200px', maxWidth: '250px' }" styleClass="custom-language-panel">
              <div class="w-48 max-h-60 overflow-y-auto py-2">
                  <div *ngFor="let lang of quickCode" class="flex items-center gap-2 px-3 py-2 hover:bg-gray-10 cursor-pointer" (click)="selectLanguage(lang); langOverlay.hide()">
                      <span class="fi fi-{{ lang.flag }}"></span>
                      <span>{{ lang.name }}</span>
                      <i *ngIf="selectedLanguage?.code === lang.code" class="pi pi-check-circle text-green-500 ml-auto text-lg"></i>
                  </div>
              </div>
            </p-overlayPanel>

            <p-overlayPanel #fyOverlay appendTo="body" [style]="{ minWidth: '200px', maxWidth: '250px' }">
              <div class="w-48 max-h-60 overflow-y-auto py-2">
                  <div *ngFor="let y of year" class="flex items-center gap-2 px-3 py-2 hover:bg-gray-10 cursor-pointer" (click)="selectYear(y); fyOverlay.hide()">
                      <span>{{ y.label }}</span>
                      <i *ngIf="selectedYear === y.code" class="pi pi-check-circle text-green-500 ml-auto text-lg"></i>
                  </div>
              </div>
            </p-overlayPanel>

            <p-overlayPanel *ngIf="company.length" #companyOverlay appendTo="body" [style]="{ minWidth: '200px', maxWidth: '250px' }">
  <div class="w-48 max-h-60 overflow-y-auto py-2">
    <div *ngFor="let c of company" 
      class="flex items-center gap-2 px-3 py-2 hover:bg-gray-10 cursor-pointer"
      (click)="selectedCompany = c.company?.name; companyOverlay.hide()">
      <span>{{ c.company?.name }}</span>
      <i *ngIf="selectedCompany === c.company?.name" class="pi pi-check-circle text-green-500 ml-auto text-lg"></i>
    </div>
  </div>
</p-overlayPanel>


            <li>
                <button class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2" (click)="logout()" pRipple>
                    <i class="pi pi-power-off mr-2"></i>
                    <span>Logout</span>
                </button>
                    </li>
            <li>
                <button class="w-full text-left p-link cursor-pointer flex items-center hover:bg-gray-200 px-4 py-2"
                        pRipple
                        (click)="router.navigate(['/auth/reset-password'])">
                    <i class="pi pi-key mr-2"></i>
                    <span>Reset password</span>
                </button>
                    </li>
                </ul>
                </div> 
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
        .logo-hover img:hover {
            transform: scale(1.1);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .role-switcher {
            margin-right: 1rem;
        }
        .role-dropdown {
            background: var(--surface-card);
            border: 1px solid var(--surface-border);
            border-radius: 6px;
        }
        .admin-button, .manager-button, .master-button {
            margin-right: 0.5rem;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            border: 1px solid var(--surface-border);
            background: var(--surface-card);
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
        }
        .admin-button {
            background: var(--red-50);
            border-color: var(--red-200);
            color: var(--red-700);
        }
        .manager-button {
            background: var(--blue-50);
            border-color: var(--blue-200);
            color: var(--blue-700);
        }
        .master-button {
            background: var(--green-50);
            border-color: var(--green-200);
            color: var(--green-700);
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
    loginInfo = this.auth.getLoginInfo();
    
    // Role management properties
    availableRoles: string[] = [];
    currentRole: string = '';

    getFinancialYearCode(date: Date): string {
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const fyStartYear = month >= 4 ? year : year - 1;
        const fyEndYear = (fyStartYear + 1).toString().slice(-2);
        return `${fyStartYear}-${fyEndYear}`;
    }

    ngOnInit() {
        this.fetchLanguage();
        this.financialYear();
        this.FetchCompany();
        this.setProfileImage();
        this.initializeRoleManagement();
    }

    initializeRoleManagement() {
        // Get available roles
        this.availableRoles = this.roleManagementService.getAvailableRoles();
        
        // If no roles are set in the service, try to initialize from stored login data
        if (this.availableRoles.length === 0) {
            const loginInfo = this.auth.getLoginInfo();
            if (loginInfo?.userData?.userRole) {
                const defaultRole = loginInfo?.userData?.defaultRole;
                this.roleManagementService.setUserRoles(loginInfo.userData.userRole, defaultRole);
                this.availableRoles = this.roleManagementService.getAvailableRoles();
            }
        }
        
        // Get current role
        this.currentRole = this.roleManagementService.getCurrentRole();
        
        // Subscribe to role changes
        this.roleManagementService.currentRole$.subscribe(role => {
            this.currentRole = role;
        });

        // Subscribe to user roles changes to update available roles
        this.roleManagementService.userRoles$.subscribe(() => {
            this.availableRoles = this.roleManagementService.getAvailableRoles();
        });
    }

    onRoleChange(event: any) {
        const selectedRole = event.value;
        this.roleManagementService.switchRole(selectedRole);
    }

   

    @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
    userImage: string = '/images/tmsLogin.png';
    @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;
    @ViewChild('menuButton') menuButton!: ElementRef<HTMLButtonElement>;
    @ViewChild('mobileMenuButton') mobileMenuButton!: ElementRef<HTMLButtonElement>;
    @ViewChild('companyOverlay') companyOverlay!: any;

    constructor(
        public router: Router, 
        private http: HttpClient, 
        private commonService: CommonFunctionService,
        public roleManagementService: RoleManagementService
    ) {
        this.commonService.profileImage$.subscribe(url => {
            this.profileImageUrl = url;
        });
    }

    model: MegaMenuItem[] = [];

    onMenuButtonClick() {
        this.layoutService.onMenuToggle();
    }


    openImageOptions() {
        this.fileInput.nativeElement.click();
    }
    getProfileImage(): string {
        return this.commonService.getProfileImage();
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
        this.auth.logoutFunction();
    }
    fetchLanguage() {
        this.quickCode = this.loginInfo?.languageData?.map((lang: any) => ({
            ...lang,
            flag: this.mapLanguageToFlag(lang.code)
        }));
        this.selectedLanguage = this.quickCode.find(lang => lang.code === 'en') || this.quickCode[0]?.quickCode?.name;
        this.selectedinfo['selectedLanguage'] = this.selectedLanguage
        localStorage.setItem('selectedinfo', JSON.stringify(this.selectedinfo))
    }

    mapLanguageToFlag(code: string): string {
        const map: Record<string, string> = {
            en: 'us',
            ja: 'jp',
            hi: 'in',
            'zh-CN': 'cn',
        };
        return map[code] || code;
    }

    selectLanguage(lang: any) {
        this.selectedLanguage = lang.name;
        this.selectedinfo['selectedLanguage'] = this.selectedLanguage
        localStorage.setItem('selectedinfo', JSON.stringify(this.selectedinfo))
    }

    financialYear() {
        this.year = this.loginInfo?.financialYear;
        const today = new Date();
        const currentFY = this.getFinancialYearCode(today);
        const match = this.year.find((y: any) => y.code === currentFY);
        if (match) {
            this.selectedYear = match.code;
        } else {
            this.selectedYear = this.year[0]?.code || '';
        }
        this.selectedinfo['selectedYear'] = this.selectedYear
        localStorage.setItem('selectedinfo', JSON.stringify(this.selectedinfo))
    }
    selectYear(year: any) {
        this.selectedYear = year.code;
        this.selectedinfo['selectedYear'] = this.selectedYear;
        localStorage.setItem('selectedinfo', JSON.stringify(this.selectedinfo))
    }

    FetchCompany() {
        this.company = this.loginInfo?.userData?.userCompany || [];
        this.selectedCompany = this.company[0]?.company?.name || '';
        this.selectedinfo['selectedCompany'] = this.selectedCompany;
        localStorage.setItem('selectedinfo', JSON.stringify(this.selectedinfo))
    }

    profileImageUrl: string = '/images/default-image.png';

    setProfileImage() {
        // 1. Check for uploaded profile image
        const uploaded = localStorage.getItem('ProfileImage');
        if (uploaded) {
            this.profileImageUrl = uploaded;
            return;
        }
        // 2. Check for login profile image
        const loginData = localStorage.getItem('loginDataInfo');
        if (loginData) {
            try {
                const parsed = JSON.parse(loginData);
                if (parsed?.userData?.profile) {
                    this.profileImageUrl = parsed.userData.profile;
                    return;
                }
            } catch (e) { }
        }
        // 3. Fallback to default avatar
        this.profileImageUrl = '/images/default-image.png';
    }
    selectedinfo: any = {}
}