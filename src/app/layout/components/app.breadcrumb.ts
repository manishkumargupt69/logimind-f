import { LayoutService } from '@/layout/service/layout.service';
import { Component, Input, AfterViewInit, ViewChild, effect, inject } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterModule } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { filter } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { RippleModule } from 'primeng/ripple';
import { ButtonModule } from 'primeng/button';
import { AppMenu } from './app.menu';
import { TranslationService } from '@/core/i18n/translation.service';
import { RoleManagementService } from '@/shared/services/role-management.service';


export interface Breadcrumb {
    label: string;
    url?: string;
}

@Component({
    selector: '[app-breadcrumb]',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, RippleModule],
    template: `
        <nav class="layout-breadcrumb">
            <ol>
                <span class="pi pi-arrow-left" pTooltip="Back" onclick="window.history.back()" style="font-size: 0.9rem; cursor: pointer; margin-right: 0.8rem;"></span>
                <li><i class="pi pi-home"></i></li>
                <ng-template ngFor let-item let-i="index" let-last="last" [ngForOf]="breadcrumbs$ | async">
                    <li><i class="pi pi-angle-right"></i></li>
                    <li>
                        <a *ngIf="item.url; else notClickable" [routerLink]="item.url" (click)="onBreadcrumbClick(item, $event)">{{ item.label }}</a>
                        <ng-template #notClickable>
                            <span class="breadcrumb-non-link" (click)="onBreadcrumbClick(item, $event)" style="cursor:pointer;">{{ item.label }}</span>
                        </ng-template>
                    </li>
                </ng-template>
            </ol>
        </nav>
        <!-- <div class="layout-breadcrumb-buttons">
            <button pButton pRipple type="button" icon="pi pi-cloud-upload" class="p-button-rounded p-button-text p-button-plain"></button>
            <button pButton pRipple type="button" icon="pi pi-bookmark" class="p-button-rounded p-button-text p-button-plain"></button>
            <button pButton pRipple type="button" icon="pi pi-power-off" class="p-button-rounded p-button-text p-button-plain"></button>
        </div> -->
    `,
    host: {
        class: 'layout-breadcrumb-container'
    }
})
export class AppBreadcrumb implements AfterViewInit {
    layoutService = inject(LayoutService);
    private readonly translationService = inject(TranslationService);
    readonly t = this.translationService.translate.bind(this.translationService);
    private readonly roleManagementService = inject(RoleManagementService);
    private readonly _breadcrumbs$ = new BehaviorSubject<Breadcrumb[]>([]);

    readonly breadcrumbs$ = this._breadcrumbs$.asObservable();

    @Input() appMenu!: AppMenu;
    sidebarMenuTree: any[] = [];

    constructor(private router: Router) {
        // Keep breadcrumb labels synced when language or role/menu permissions are rehydrated.
        effect(() => {
            this.translationService.languageCode();
            this.translationService.languageAppliedVersion();
            this.roleManagementService.permissionAppliedVersion();

            if (!this.appMenu) {
                return;
            }

            queueMicrotask(() => this.updateBreadcrumbs());
        });
    }

    ngAfterViewInit() {
        // Get sidebar menu structure from AppMenu
        setTimeout(() => {
            if (!this.appMenu) return;
            this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
                this.updateBreadcrumbs();
            });
            this.updateBreadcrumbs();
        });
    }

    private updateBreadcrumbs() {
        if (!this.appMenu) {
            return;
        }

        // Always use latest translated sidebar model.
        this.sidebarMenuTree = this.appMenu.model?.[0]?.items || [];

        const url = this.router.url.split('?')[0].split('#')[0];

        // Recursively search the menu tree for the deepest match by routeLink or componentName
        function findPath(menu: any[], matcher: (item: any) => boolean, path: any[] = []): any[] | null {
            for (const item of menu) {
                const newPath = [...path, item];
                if (matcher(item)) {
                    return newPath;
                }
                if (item.items) {
                    const childPath = findPath(item.items, matcher, newPath);
                    if (childPath) return childPath;
                }
            }
            return null;
        }

        // Match by routeLink (if present) or by componentName (case-insensitive, spaces and dashes ignored)
        const matcher = (item: any) => {
            if (item.routerLink && Array.isArray(item.routerLink)) {
                const joined = item.routerLink.join('/').replace(/\/+/g, '/');
                if (url.endsWith(joined)) return true;
            }
            if (item.componentName) {
                const cleanComponent = (item.componentName + '').replace(/[-\s]/g, '').toLowerCase();
                const cleanUrl = url.split('/').pop()?.replace(/[-\s]/g, '').toLowerCase();
                if (cleanComponent && cleanUrl && cleanComponent === cleanUrl) return true;
            }
            return false;
        };
        let breadcrumbPath = findPath(this.sidebarMenuTree, matcher) || [];
        // Only show breadcrumbs if the last item in the path has a routerLink that matches the current route exactly
        let breadcrumbs: Breadcrumb[] = [];
        if (
            breadcrumbPath.length > 0 &&
            breadcrumbPath[breadcrumbPath.length - 1].routerLink &&
            Array.isArray(breadcrumbPath[breadcrumbPath.length - 1].routerLink) &&
            ('/' + breadcrumbPath[breadcrumbPath.length - 1].routerLink.join('/')).replace(/\/+/g, '/') === url
        ) {
            breadcrumbs = breadcrumbPath.map(item => ({
                label: item.label || '',
                url: item.routerLink ? (Array.isArray(item.routerLink) ? '/' + item.routerLink.join('/') : item.routerLink) : undefined
            }));
        }

        // If on a form route, extract the first word (parent) and build the menu path up to that parent
        const currentRoute = this.router.routerState.snapshot.root;
        let formBreadcrumb: Breadcrumb | null = null;
        let parentLabel: string | null = null;
        let parentPath: any[] | null = null;
        // Helper to normalize labels (remove spaces/dashes, lowercase)
        function normalizeLabel(label: string): string {
            return label.replace(/[-\s]/g, '').toLowerCase();
        }
        function findFormBreadcrumb(node: ActivatedRouteSnapshot, parentUrlAcc: string = '', parentLabelAcc: string = ''): void {
            const segments = node.url.map(s => s.path);
            const thisUrl = segments.length ? parentUrlAcc + '/' + segments.join('/') : parentUrlAcc;
            if (node.data && node.data['breadcrumb']) {
                if (/form/i.test(node.data['breadcrumb'])) {
                    formBreadcrumb = { label: node.data['breadcrumb'], url: thisUrl };
                    // Extract all words except 'Form' as parent label (handles multi-word parents)
                    const words = node.data['breadcrumb'].split(' ');
                    parentLabel = words.filter((w: string) => w.toLowerCase() !== 'form').join(' ');
                }
            }
            node.children.forEach(child => findFormBreadcrumb(child, thisUrl, node.data && node.data['breadcrumb'] ? node.data['breadcrumb'] : parentLabelAcc));
        }
        findFormBreadcrumb(currentRoute);

        // If we are on a form and parentLabel is found, build menu path up to parent (full ancestor path)
        if (formBreadcrumb && parentLabel) {
            // Find full menu path for parentLabel (deepest match, normalized)
            parentPath = findPath(this.sidebarMenuTree, (item: any) => {
                const menuLabel = item.label || '';
                return normalizeLabel(menuLabel) === normalizeLabel(parentLabel!);
            }) || [];
            if (parentPath.length > 0) {
                const parentBreadcrumbs: Breadcrumb[] = parentPath.map(item => ({
                    label: item.label || '',
                    url: item.routerLink ? (Array.isArray(item.routerLink) ? '/' + item.routerLink.join('/') : item.routerLink) : undefined
                }));
                // Show full path: menu up to parent (all ancestors), then form
                breadcrumbs = [...parentBreadcrumbs, formBreadcrumb];
            } else {
                // If no parent path in menu, do not show any breadcrumb
                breadcrumbs = [];
            }
        }

        if (breadcrumbs.length === 0) {
            breadcrumbs = this.buildRouteBreadcrumbs(currentRoute);
        }

        // Remove duplicates (by label)
        const seen = new Set();
        breadcrumbs = breadcrumbs.filter(b => {
            if (seen.has(b.label)) return false;
            seen.add(b.label);
            return true;
        });
        this._breadcrumbs$.next(breadcrumbs);
    }

    private buildRouteBreadcrumbs(root: ActivatedRouteSnapshot): Breadcrumb[] {
        const breadcrumbs: Breadcrumb[] = [];
        const segments: string[] = [];
        let current: ActivatedRouteSnapshot | null = root;

        while (current) {
            const currentSegments = current.url?.map((segment) => segment.path).filter(Boolean) ?? [];
            if (currentSegments.length > 0) {
                segments.push(...currentSegments);
            }

            const label = current.data?.['breadcrumb'];
            if (label) {
                breadcrumbs.push({
                    label,
                    url: segments.length > 0 ? '/' + segments.join('/') : undefined
                });
            }

            current = current.firstChild;
        }

        return breadcrumbs;
    }

    // Walks the activated route tree from root to leaf, collecting nodes and their url segments
    private collectBreadcrumbNodesAndSegments(root: ActivatedRouteSnapshot) {
        const breadcrumbNodes: { node: ActivatedRouteSnapshot, segments: string[] }[] = [];
        const urlSegments: string[] = [];
        let current: ActivatedRouteSnapshot | null = root;
        while (current) {
            const segments = current.url ? current.url.map(s => s.path) : [];
            breadcrumbNodes.push({ node: current, segments });
            urlSegments.push(...segments);
            current = current.firstChild;
        }
        return { breadcrumbNodes, urlSegments };
    }

    // No longer need addBreadcrumb or buildFullPath

    // Handle breadcrumb click
    onBreadcrumbClick(item: Breadcrumb, event: MouseEvent) {
        // Expand sidebar menu for the path up to the last menu item (not the form itself)
        if (this.appMenu) {
            const breadcrumbs = this._breadcrumbs$.value || [];
            // If the last breadcrumb is a form (not in the menu), use the path up to the previous breadcrumb
            let labels = breadcrumbs.map(b => b.label);
            if (breadcrumbs.length > 1 && labels[labels.length - 1].toLowerCase().includes('form')) {
                labels = labels.slice(0, -1);
            }
            this.appMenu.expandMenuByLabelPath(labels);
            // Ensure sidebar is open
            if (this.layoutService) {
                const isDesktop = this.layoutService.isDesktop();
                this.layoutService.layoutState.update((val) => ({
                    ...val,
                    sidebarActive: true,
                    staticMenuDesktopInactive: isDesktop ? false : val.staticMenuDesktopInactive,
                    staticMenuMobileActive: !isDesktop ? true : val.staticMenuMobileActive
                }));
            }
        }
        // Only prevent default if there is no URL (non-clickable container)
        if (!item.url) {
            event.preventDefault();
        }
    }
}
