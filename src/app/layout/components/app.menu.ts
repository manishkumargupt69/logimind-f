import { Component, ElementRef, inject, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
    selector: 'app-menu, [app-menu]',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: ` <ul class="layout-menu" #menuContainer>
        <ng-container *ngFor="let item of model; let i = index">
        <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>       
        <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul>`
})
export class AppMenu implements OnInit {
    el: ElementRef = inject(ElementRef);
    @ViewChild('menuContainer') menuContainer!: ElementRef;

    model: MenuItem[] = [];

    constructor(private roleManagementService: RoleManagementService) {}

    ngOnInit() {
        this.buildMenu();
        
        // Rebuild menu when access control changes
        this.roleManagementService.accessControl$.subscribe(() => {
            this.buildMenu();
        });

        // Rebuild menu when current role changes
        this.roleManagementService.currentRole$.subscribe(() => {
            this.buildMenu();
        });
    }

    private buildMenu() {
        this.model = [
            {
                label: '', // or leave label blank if you want no header
                icon: '',      // optional
                items: [
                    {
                        label: 'Dashboards',
                        icon: 'pi pi-home',
                        items: [
                            { label: 'Dashboard', icon: 'pi pi-fw pi-chart-pie', routerLink: ['/dashboards/analytics'], menuClick: true },
                            { label: 'Sales Dashboard', icon: 'pi pi-fw pi-chart-line', routerLink: ['/dashboards/sales'], menuClick: true },
                            { label: 'Saas Dashboard', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/dashboards/saas'], menuClick: true }
                        ]
                    },
                    {
                        label: 'Master',
                        icon: 'pi pi-th-large',
                        visible: this.roleManagementService.hasModuleAccess('Master'),
                        items: [
                            {
                                label: 'Client',
                                icon: 'pi pi-fw pi-users',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Client'),
                                items: [
                                    {
                                        label: 'Client',
                                        icon: 'pi pi-fw pi-user',
                                        routerLink: ['/master/client/client'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Client'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Config',
                                icon: 'pi pi-fw pi-cog',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Config'),
                                items: [
                                    {
                                        label: 'Language',
                                        icon: 'pi pi-fw pi-language',
                                        routerLink: ['/master/config/language'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Language'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Financial Year',
                                        icon: 'pi pi-calendar',
                                        routerLink: ['/master/config/financial-year'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Financial Year'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'System Level',
                                        icon: 'pi pi-sliders-h',
                                        routerLink: ['/master/config/system-level'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'System Level'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Process Level',
                                        icon: 'pi pi-sitemap',
                                        routerLink: ['/master/config/process-level'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Process Level'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Access Management',
                                        icon: 'pi pi-shield',
                                        routerLink: ['/master/config/access-management'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Access Management'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Access Management',
                                        icon: 'pi pi-key',
                                        routerLink: ['/master/config/access-management-table'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Access Management Table'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Job',
                                        icon: 'pi pi-briefcase',
                                        routerLink: ['/master/config/job'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Job'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Change Audit Log',
                                        icon: 'pi pi-history',
                                        routerLink: ['/master/config/audit-change-log'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Audit Change Log'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Notification',
                                        icon: 'pi pi-bell', 
                                        routerLink: ['/master/config/notification'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Notification'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Stationary',
                                        icon: 'pi pi-sliders-h',
                                        routerLink: ['/master/config/stationary'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Stationary'),
                                        menuClick: true
                                    },                           
                                ]
                            },
                            {
                                label: 'Org',
                                icon: 'pi pi-fw pi-sitemap',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Org'),
                                items: [
                                    {
                                        label: 'User',
                                        icon: 'pi pi-fw pi-user',
                                        routerLink: ['/master/org/user'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'User'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Company',
                                        icon: 'pi pi-fw pi-building',
                                        routerLink: ['/master/org/company'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Company'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Role',
                                        icon: 'pi pi-fw pi-id-card',
                                        routerLink: ['/master/org/role'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Role'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'User Role',
                                        icon: 'pi pi-fw pi-users',
                                        routerLink: ['/master/org/user-role'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'User Role'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Role Component',
                                        icon: 'pi pi-fw pi-th-large',
                                        routerLink: ['/master/org/role-component'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Role Component'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Component',
                                        icon: 'pi pi-fw pi-cog',
                                        routerLink: ['/master/org/component'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Component'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Geo',
                                icon: 'pi pi-fw pi-globe',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Geo'),
                                items: [
                                    {
                                        label: 'Region',
                                        icon: 'pi pi-fw pi-globe',
                                        routerLink: ['/master/geo-location/region'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Region'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Country',
                                        icon: 'pi pi-fw pi-globe',
                                        routerLink: ['/master/geo-location/country'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Country'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'State',
                                        icon: 'pi pi-fw pi-map-marker',
                                        routerLink: ['/master/geo-location/state'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'State'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'District',
                                        icon: 'pi pi-fw pi-map-marker',
                                        routerLink: ['/master/geo-location/district'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'District'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'City',
                                        icon: 'pi pi-fw pi-building',
                                        routerLink: ['/master/geo-location/city'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'City'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Zone',
                                        icon: 'pi pi-fw pi-compass',
                                        routerLink: ['/master/geo-location/zone'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Zone'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Sub-Zone',
                                        icon: 'pi pi-fw pi-sitemap',
                                        routerLink: ['/master/geo-location/sub-zone'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Sub Zone'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Suburb',
                                        icon: 'pi pi-fw pi-home',
                                        routerLink: ['/master/geo-location/Suburb'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Suburb'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Postal Code',
                                        icon: 'pi pi-fw pi-envelope',
                                        routerLink: ['/master/geo-location/postal-code'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Postal Code'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Quick Code',
                                icon: 'pi pi-fw pi-code',
                                items: [
                                    {
                                        label: 'Quick Code',
                                        icon: 'pi pi-fw pi-code',
                                        visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Quick Code'),
                                        routerLink: ['/master/quick-code/quick-code'],
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Party',
                                icon: 'pi pi-fw pi-users',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Party'),
                                items: [
                                    {
                                        label: 'Customer',
                                        icon: 'pi pi-fw pi-database',
                                        routerLink: ['/master/party/customer'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Customer'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Vendor',
                                        icon: 'pi pi-fw pi-briefcase',
                                        routerLink: ['/master/party/vendor'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Vendor'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Item',
                                icon: 'pi pi-fw pi-warehouse',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Item'),
                                items: [
                                    {
                                        label: 'Article',
                                        icon: 'pi pi-fw pi-file',
                                        routerLink: ['/master/item/article'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Article'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Item',
                                        icon: 'pi pi-fw pi-tag',
                                        routerLink: ['/master/item/item'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Item'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Packing Material',
                                        icon: 'pi pi-fw pi-box',
                                        routerLink: ['/master/item/packing-material'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Packing Material'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Oem',
                                        icon: 'pi pi-fw pi-wrench',
                                        routerLink: ['/master/item/oem'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Oem'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Equipment',
                                        icon: 'pi pi-fw pi-cog',
                                        routerLink: ['/master/item/equipment'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Equipment'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'Network',
                                icon: 'pi pi-fw pi-sitemap',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'Network'),
                                items: [
                                    {
                                        label: 'Transport Route',
                                        icon: 'pi pi-fw pi-share-alt',
                                        routerLink: ['/master/network/transport-route'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Transport Route'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Service Network',
                                        icon: 'pi pi-fw pi-sitemap',
                                        routerLink: ['/master/network/service-network'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Service Network'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Location',
                                        icon: 'pi pi-fw pi-map-marker',
                                        routerLink: ['/master/network/location'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Location'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Ship Point',
                                        icon: 'pi pi-fw pi-send',
                                        routerLink: ['/master/network/ship-point'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Ship Point'),
                                        menuClick: true
                                    }
                                ]
                            },
                            {
                                label: 'GHU',
                                icon: 'pi pi-fw pi-database',
                                visible: this.roleManagementService.hasAnyChildComponentAccess('Master', 'GHU'),
                                items: [
                                    {
                                        label: 'GHU',
                                        icon: 'pi pi-fw pi-database',
                                        routerLink: ['/master/ghu/ghu'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'GHU'),
                                        menuClick: true
                                    },
                                    {
                                        label: 'Cus GHU Map',
                                        icon: 'pi pi-fw pi-map',
                                        routerLink: ['/master/ghu/cus-ghu-map'],
                                        visible: this.roleManagementService.hasComponentAccess('Master', 'Cus Ghu Map'),
                                        menuClick: true
                                    }
                                ]
                            }
                        ]
                    }
                ]
            }
        ];
    }
}