import { Component, ElementRef, inject, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { RoleManagementService, Component as RoleComponent } from '@/shared/services/role-management.service';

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
                label: '',
                icon: '',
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
                    ...this.generateMasterMenu()
                ]
            }
        ];
    }

    private generateMasterMenu(): MenuItem[] {
        const userRoles = this.roleManagementService?.getUserRoles();
        if (!userRoles || !Array.isArray(userRoles) || userRoles.length === 0) {
            return [];
        }
        
        const masterMenuItems: MenuItem[] = [];

        // Find Master module in the role structure
        for (const userRole of userRoles) {
            if (!userRole?.role?.roleComponent || !Array.isArray(userRole?.role?.roleComponent)) {
                continue;
            }
            
            const masterModule = userRole?.role?.roleComponent?.find(comp => 
                comp?.componentName === 'Master' && comp?.componentType === 'MODULE'
            );

            if (masterModule?.children && Array.isArray(masterModule.children)) {
                // Generate menu items for each sub-module
                masterModule.children.forEach(subModule => {
                    if (subModule?.componentType === 'SUB_MODULE') {
                        const menuItem = this.createSubModuleMenuItem(subModule);
                        if (menuItem) {
                            masterMenuItems.push(menuItem);
                        }
                    }
                });
                break; // Use the first role that has Master module
            }
        }

        // If no dynamic menu items found, return empty array
        if (masterMenuItems.length === 0) {
            return [];
        }

        return [{
            label: 'Master',
            icon: 'pi pi-th-large',
            visible: this.roleManagementService.hasModuleAccess('Master'),
            items: masterMenuItems
        }];
    }

    private createSubModuleMenuItem(subModule: RoleComponent): MenuItem | null {
        if (!subModule?.componentName) {
            return null;
        }
        
        const menuItem: MenuItem = {
            label: subModule.componentName,
            icon: this.getIconForComponent(subModule.componentName),
            visible: this.roleManagementService.hasAnyChildComponentAccess('Master', subModule.componentName),
            items: []
        };

        // Add child components as menu items
        if (subModule.children && Array.isArray(subModule.children) && subModule.children.length > 0) {
            subModule.children.forEach(child => {
                if (child?.componentType === 'COMPONENT') {
                    const childMenuItem = this.createComponentMenuItem(child);
                    if (childMenuItem) {
                        menuItem.items!.push(childMenuItem);
                    }
                }
            });
        }

        return menuItem.items!.length > 0 ? menuItem : null;
    }

    private createComponentMenuItem(component: RoleComponent): MenuItem | null {
        if (!component?.componentName) {
            return null;
        }
        
        const routePath = this.getRoutePathForComponent(component?.componentName);
        
        if (!routePath) {
            return null; // Skip components without routes
        }

        return {
            label: component.componentName,
            icon: this.getIconForComponent(component.componentName),
            routerLink: [routePath],
            visible: this.roleManagementService.hasComponentAccess('Master', component.componentName),
            menuClick: true
        };
    }

    private getIconForComponent(componentName: string): string {
        if (!componentName) {
            return 'pi pi-fw pi-circle';
        }
        
        const iconMap: { [key: string]: string } = {
            // Sub-modules
            'Client': 'pi pi-fw pi-users',
            'Config': 'pi pi-fw pi-cog',
            'Org': 'pi pi-fw pi-sitemap',
            'Geo': 'pi pi-fw pi-globe',
            'Quick Code': 'pi pi-fw pi-code',
            'Party': 'pi pi-fw pi-users',
            'Item': 'pi pi-fw pi-warehouse',
            'Network': 'pi pi-fw pi-sitemap',
            'GHU': 'pi pi-fw pi-database',

            // Components
            'User': 'pi pi-fw pi-user',
            'Company': 'pi pi-fw pi-building',
            'Role': 'pi pi-fw pi-id-card',
            'User Role': 'pi pi-fw pi-users',
            'Role Component': 'pi pi-fw pi-th-large',
            'Component': 'pi pi-fw pi-cog',
            'Language': 'pi pi-fw pi-language',
            'Financial Year': 'pi pi-calendar',
            'System Level': 'pi pi-sliders-h',
            'Process Level': 'pi pi-sitemap',
            'Access Management': 'pi pi-shield',
            'Access Management Table': 'pi pi-key',
            'Job': 'pi pi-briefcase',
            'Audit Change Log': 'pi pi-history',
            'Notification': 'pi pi-bell',
            'Region': 'pi pi-fw pi-globe',
            'Country': 'pi pi-fw pi-globe',
            'State': 'pi pi-fw pi-map-marker',
            'District': 'pi pi-fw pi-map-marker',
            'City': 'pi pi-fw pi-building',
            'Zone': 'pi pi-fw pi-compass',
            'SubZone': 'pi pi-fw pi-sitemap',
            'Suburb': 'pi pi-fw pi-home',
            'Postal Code': 'pi pi-fw pi-envelope',
            'General Code': 'pi pi-clone',
            'Customer': 'pi pi-fw pi-database',
            'Vendor': 'pi pi-fw pi-briefcase',
            'Article': 'pi pi-fw pi-file',
            'Packing Material': 'pi pi-fw pi-box',
            'Oem': 'pi pi-fw pi-wrench',
            'Equipment': 'pi pi-fw pi-cog',
            'Transport Route': 'pi pi-fw pi-share-alt',
            'Service Network': 'pi pi-fw pi-sitemap',
            'Location': 'pi pi-fw pi-map-marker',
            'Ship Point': 'pi pi-fw pi-send',
            'Cus Ghu Map': 'pi pi-fw pi-map'
        };

        return iconMap[componentName] || 'pi pi-fw pi-circle';
    }

    private getRoutePathForComponent(componentName: string): string | null {
        if (!componentName) {
            return null;
        }
        
        const routeMap: { [key: string]: string } = {
            'Client': '/master/client/client',
            'Language': '/master/config/language',
            'Financial Year': '/master/config/financial-year',
            'System Level': '/master/config/system-level',
            'Process Level': '/master/config/process-level',
            'Access Management': '/master/config/access-management',
            'Access Management Table': '/master/config/access-management-table',
            'Job': '/master/config/job',
            'Audit Change Log': '/master/config/audit-change-log',
            'Notification': '/master/config/notification',
            'User': '/master/org/user',
            'Company': '/master/org/company',
            'Role': '/master/org/role',
            'User Role': '/master/org/user-role',
            'Role Component': '/master/org/role-component',
            'Component': '/master/org/component',
            'Region': '/master/geo-location/region',
            'Country': '/master/geo-location/country',
            'State': '/master/geo-location/state',
            'District': '/master/geo-location/district',
            'City': '/master/geo-location/city',
            'Zone': '/master/geo-location/zone',
            'SubZone': '/master/geo-location/sub-zone',
            'Suburb': '/master/geo-location/Suburb',
            'Postal Code': '/master/geo-location/postal-code',
            'General Code': '/master/general-code/general-code',
            'Customer': '/master/party/customer',
            'Vendor': '/master/party/vendor',
            'Article': '/master/item/article',
            'Item': '/master/item/item',
            'Packing Material': '/master/item/packing-material',
            'Oem': '/master/item/oem',
            'Equipment': '/master/item/equipment',
            'Transport Route': '/master/network/transport-route',
            'Service Network': '/master/network/service-network',
            'Location': '/master/network/location',
            'Ship Point': '/master/network/ship-point',
            'GHU': '/master/ghu/ghu',
            'Cus Ghu Map': '/master/ghu/cus-ghu-map'
        };

        return routeMap[componentName] || null;
    }
}