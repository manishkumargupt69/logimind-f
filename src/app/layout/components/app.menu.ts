import { Component, ElementRef, inject, ViewChild, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { RoleManagementService, Component as RoleComponent } from '@/shared/services/role-management.service';
import { ContextService } from '@/shared/services/context.service';
import { LayoutService } from '@/layout/service/layout.service';
import { getSidebarMenuTree } from './print-sidebar-menu';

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
    // Programmatically expand a menu item and all its parents by label path
    public expandMenuByLabelPath(labels: string[]): void {
        // Find the index path to the menu item by breadcrumb label path
        const indexPath: number[] = [];
        let lastMatchedItem: MenuItem | null = null;
        function findIndexPath(items: MenuItem[] | undefined, labels: string[], parentIndexes: number[]): boolean {
            if (!items || labels.length === 0) return false;
            for (let idx = 0; idx < items.length; idx++) {
                const item = items[idx];
                if (item.label === labels[0]) {
                    const currentIndexes = [...parentIndexes, idx];
                    lastMatchedItem = item;
                    if (labels.length === 1) {
                        indexPath.push(...currentIndexes);
                        return true;
                    }
                    if (item.items && findIndexPath(item.items, labels.slice(1), currentIndexes)) {
                        return true;
                    }
                }
            }
            return false;
        }
        // Reset all actives first
        const resetActive = (items: MenuItem[] | undefined) => {
            if (!items) return;
            for (const item of items) {
                (item as any).active = false;
                if (item.items) resetActive(item.items);
            }
        };
        const menuRoot = this.model[0]?.items || [];
        resetActive(menuRoot);
        findIndexPath(menuRoot, labels, []);
        // Reset menu state before expanding new path
        if (this.layoutService && this.layoutService.reset) {
            this.layoutService.reset();
        }
        // Emit menu state change events for each parent and the active item in the path
        // Prepend 0 to match the root key structure
        const fullIndexPath = [0, ...indexPath];
        for (let i = 0; i < fullIndexPath.length; i++) {
            const key = fullIndexPath.slice(0, i + 1).join('-');
            if (this.layoutService && this.layoutService.onMenuStateChange) {
                this.layoutService.onMenuStateChange({ key, routeEvent: true });
            }
        }
        if (!lastMatchedItem) {
        }
    }
    el: ElementRef = inject(ElementRef);
    @ViewChild('menuContainer') menuContainer!: ElementRef;

    model: MenuItem[] = [];

    constructor(
        private roleManagementService: RoleManagementService,
        private contextService: ContextService,
        public layoutService: LayoutService
    ) { }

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

        // Print sidebar menu structure for debugging
        const sidebarTree = getSidebarMenuTree(this.roleManagementService, this.contextService);
    }

    // Public method to manually rebuild menu (for testing)
    public rebuildMenu() {
        this.buildMenu();
    }

    private buildMenu() {
        const menuItems = this.generateAllMenus();

        this.model = [
            {
                label: '',
                icon: '',
                items: menuItems
            }
        ];

        this.logMenuStructure(this.model, 0);
    }

    private logMenuStructure(items: MenuItem[], level: number) {
        const indent = '  '.repeat(level);
        items.forEach((item, index) => {
            if (item.items && item.items.length > 0) {
                this.logMenuStructure(item.items, level + 1);
            }
        });
    }

    private generateAllMenus(): MenuItem[] {
        const roleObject = this.roleManagementService.getCurrentRoleObject();
        if (!roleObject || !roleObject.roleComponent || !Array.isArray(roleObject.roleComponent)) {
            return [];
        }


        const allMenuItems: MenuItem[] = [];

        // Process modules for the current active role only
        roleObject.roleComponent.forEach((module: RoleComponent) => {
            if (module?.children && Array.isArray(module?.children)) {
                const menuItem = this.createModuleMenuItem(module);
                if (menuItem) {
                    allMenuItems?.push(menuItem);
                }
            }
        });

        return allMenuItems;
    }

    private createModuleMenuItem(module: RoleComponent): MenuItem | null {
        if (!module?.componentName) {
            return null;
        }

        const hasChildren = Array.isArray(module.children) && module.children.length > 0;
        if (hasChildren) {
            const moduleMenuItems: MenuItem[] = [];
            module.children?.forEach(subModule => {
                const menuItem = this.createSubModuleMenuItem(subModule, module.componentName);
                if (menuItem) {
                    moduleMenuItems?.push(menuItem);
                }
            });
            return {
                label: module.componentName,
                icon: (module?.icon && module.icon !== null) ? module?.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasModuleAccess(module?.componentName),
                items: moduleMenuItems,
                moduleName: module?.moduleName,
                componentName: module?.componentName,
                queryParams: {
                    moduleName: module?.moduleName,
                    componentName: module?.componentName
                },
                command: () => {
                    this.contextService.setContext(module?.moduleName || '', module?.componentName || '');
                }
            };
        } else {
            // No children: set routerLink only
            return {
                label: module.componentName,
                icon: (module?.icon && module.icon !== null) ? module?.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasModuleAccess(module?.componentName),
                routerLink: [module.routeLink],
                menuClick: true,
                moduleName: module?.moduleName,
                componentName: module?.componentName,
                queryParams: {
                    moduleName: module?.moduleName,
                    componentName: module?.componentName
                },
                command: () => {
                    this.contextService.setContext(module?.moduleName || '', module?.componentName || '');
                }
            };
        }
    }

    private createSubModuleMenuItem(subModule: RoleComponent, parentModuleName: string): MenuItem | null {
        if (!subModule?.componentName) {
            return null;
        }

        // Check if this sub-module has children
        const hasChildren = subModule?.children && Array.isArray(subModule?.children) && subModule.children.length > 0;
        // Check if this sub-module has a route
        const hasRoute = subModule?.routeLink && subModule.routeLink !== null;

        if (hasChildren) {
            // Sub-module has children - make it a container
            const menuItem: MenuItem = {
                label: subModule?.componentName,
                icon: (subModule?.icon && subModule.icon !== null) ? subModule.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasComponentAccess(subModule.moduleName || parentModuleName, subModule.componentName),
                items: [],
                moduleName: subModule?.moduleName,
                componentName: subModule?.componentName,
                queryParams: {
                    moduleName: subModule?.moduleName,
                    componentName: subModule?.componentName
                },
                command: () => {
                    // Set context when sub-module is accessed
                    this.contextService.setContext(subModule?.moduleName || '', subModule?.componentName || '');
                }
            };

            // Add child components as menu items
            subModule.children?.forEach(child => {
                const childMenuItem = this.createComponentMenuItem(child, subModule.moduleName || parentModuleName);
                if (childMenuItem) {
                    menuItem?.items!.push(childMenuItem);
                }
            });

            return menuItem;
        } else if (hasRoute) {
            // Sub-module has no children but has a route - make it clickable
            return {
                label: subModule.componentName,
                icon: (subModule?.icon && subModule.icon !== null) ? subModule.icon : 'pi pi-fw pi-user',
                routerLink: [subModule?.routeLink],
                visible: this.roleManagementService.hasComponentAccess(subModule.moduleName || parentModuleName, subModule.componentName),
                menuClick: true,
                moduleName: subModule?.moduleName,
                componentName: subModule?.componentName,
                queryParams: {
                    moduleName: subModule?.moduleName,
                    componentName: subModule?.componentName
                },
                command: () => {
                    // Set context when sub-module is accessed
                    this.contextService.setContext(subModule?.moduleName || '', subModule?.componentName || '');
                }
            };
        } else {
            // Sub-module has no children and no route - show it as a non-clickable container
            // This provides organizational structure even when empty
            return {
                label: subModule.componentName,
                icon: (subModule?.icon && subModule.icon !== null) ? subModule.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasComponentAccess(subModule.moduleName || parentModuleName, subModule.componentName),
                items: [], // Empty items array
                moduleName: subModule?.moduleName,
                componentName: subModule?.componentName,
                queryParams: {
                    moduleName: subModule?.moduleName,
                    componentName: subModule?.componentName
                },
                command: () => {
                    // Set context when sub-module is accessed
                    this.contextService.setContext(subModule?.moduleName || '', subModule?.componentName || '');
                }
            };
        }
    }

    private createComponentMenuItem(component: RoleComponent, parentModuleName: string): MenuItem | null {
        if (!component?.componentName) {
            return null;
        }

        // Check if this component has children (Sub-Components)
        const hasChildren = component?.children && Array.isArray(component?.children) && component.children.length > 0;
        // Check if this component has a route
        const hasRoute = component?.routeLink && component.routeLink !== null;

        if (hasChildren) {
            // Component has children (Sub-Components) - make it a container
            const menuItem: MenuItem = {
                label: component.componentName,
                icon: (component?.icon && component.icon !== null) ? component.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasComponentAccess(component.moduleName || parentModuleName, component.componentName),
                items: [],
                moduleName: component?.moduleName,
                componentName: component?.componentName,
                queryParams: {
                    moduleName: component?.moduleName,
                    componentName: component?.componentName
                },
                command: () => {
                    // Set context when component is accessed
                    this.contextService.setContext(component?.moduleName || '', component?.componentName || '');
                }
            };

            // Add sub-components as menu items
            component.children?.forEach(subComponent => {
                const subComponentMenuItem = this.createSubComponentMenuItem(subComponent, component.moduleName || parentModuleName);
                if (subComponentMenuItem) {
                    menuItem?.items!.push(subComponentMenuItem);
                }
            });

            return menuItem;
        } else if (hasRoute) {
            // Component has no children but has a route - make it clickable
            return {
                label: component.componentName,
                icon: (component?.icon && component.icon !== null) ? component.icon : 'pi pi-fw pi-user',
                routerLink: [component?.routeLink],
                visible: this.roleManagementService.hasComponentAccess(component.moduleName || parentModuleName, component.componentName),
                menuClick: true,
                moduleName: component?.moduleName,
                componentName: component?.componentName,
                queryParams: {
                    moduleName: component?.moduleName,
                    componentName: component?.componentName
                },
                command: () => {
                    // Set context when component is accessed
                    this.contextService.setContext(component?.moduleName || '', component?.componentName || '');
                }
            };
        } else {
            // Component has no children and no route - show it as a non-clickable container
            // This provides organizational structure even when empty
            return {
                label: component.componentName,
                icon: (component?.icon && component.icon !== null) ? component.icon : 'pi pi-fw pi-user',
                visible: this.roleManagementService.hasComponentAccess(component.moduleName || parentModuleName, component.componentName),
                items: [], // Empty items array
                moduleName: component?.moduleName,
                componentName: component?.componentName,
                queryParams: {
                    moduleName: component?.moduleName,
                    componentName: component?.componentName
                },
                command: () => {
                    // Set context when component is accessed
                    this.contextService.setContext(component?.moduleName || '', component?.componentName || '');
                }
            };
        }
    }

    private createSubComponentMenuItem(subComponent: RoleComponent, parentModuleName: string): MenuItem | null {
        if (!subComponent?.componentName) {
            return null;
        }

        // Sub-components are the leaf nodes - make them clickable if they have a route
        const routePath = (subComponent?.routeLink && subComponent.routeLink !== null)
            ? subComponent.routeLink
            : '/dashboards/analytics';

        return {
            label: subComponent.componentName,
            icon: (subComponent?.icon && subComponent.icon !== null) ? subComponent.icon : 'pi pi-fw pi-user',
            routerLink: [routePath],
            visible: this.roleManagementService.hasComponentAccess(subComponent.moduleName || parentModuleName, subComponent.componentName),
            menuClick: true,
            moduleName: subComponent?.moduleName,
            componentName: subComponent?.componentName,
            queryParams: {
                moduleName: subComponent?.moduleName,
                componentName: subComponent?.componentName
            },
            command: () => {
                // Set context when sub-component is accessed
                this.contextService.setContext(subComponent?.moduleName || '', subComponent?.componentName || '');
            }
        };
    }
}