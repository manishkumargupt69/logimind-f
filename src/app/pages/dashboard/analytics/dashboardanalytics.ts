
import { Component } from '@angular/core';
import { MegaMenuModule } from 'primeng/megamenu';
import { MegaMenuItem } from 'primeng/api';
import { MonthlyComparisonWidget } from './components/monthlycomparisonwidget';
import { InsightsWidget } from './components/insightswidget';
import { StatsWidget } from './components/statswidget';
import { StoresWidget } from './components/storeswidget';
import { TopSearchesWidget } from './components/topsearcheswidget';
import { AnalyticsTableWidget } from './components/analyticstablewidget';
import { ExpensesWidget } from './components/expenseswidget';
import { RatingsWidget } from './components/ratingswidget';
import { Router } from '@angular/router';

@Component({
    selector: 'app-dashboard-analytics',
    standalone: true,
    imports: [MonthlyComparisonWidget, MegaMenuModule, InsightsWidget, StatsWidget, StoresWidget, TopSearchesWidget, AnalyticsTableWidget, ExpensesWidget, RatingsWidget],
    template: `
        <div style="width: 100%; display: flex; justify-content: center; align-items: center; gap: 16px; margin-bottom: 14px;">
            <button (click)="goToDashboard('sales')" title="Go to Sales Dashboard" style="background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.10); min-width: 160px; height: 44px; display: flex; align-items: center; justify-content: center; border: 1px solid #2196f3; color: #2196f3; font-weight: 500; font-size: 16px; cursor: pointer;">
                Sales Dashboard
            </button>
            <button (click)="goToDashboard('saas')" title="Go to Saas Dashboard" style="background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.10); min-width: 160px; height: 44px; display: flex; align-items: center; justify-content: center; border: 1px solid #4caf50; color: #4caf50; font-weight: 500; font-size: 16px; cursor: pointer;">
                Saas Dashboard
            </button>
        </div>
        <div class="grid grid-cols-12 gap-8">
        
        <div class="col-span-12 md:col-span-8">
            <monthly-comparison-widget />
        </div>
        <div class="col-span-12 md:col-span-4">
            <insights-widget />
        </div>
        <stats-widget />
        <div class="col-span-12 md:col-span-12">
            <stores-widget />
              <p-megamenu [model]="model" styleClass="layout-megamenu" breakpoint="0px"></p-megamenu>
        </div>
        <div class="col-span-12 md:col-span-6">
            <top-searches-widget />
        </div>
        <div class="col-span-12 md:col-span-6">
            <analytics-table-widget />
        </div>
        <div class="col-span-12 md:col-span-4">
            <expenses-widget />
        </div>
        <div class="col-span-12 md:col-span-8">
            <ratings-widget />
        </div>
    </div>
      
    `
})
export class DashboardAnalytics {
    constructor(private router: Router) { }
    model: MegaMenuItem[] = [
        {
            label: 'UI KIT',
            items: [
                [
                    {
                        label: 'UI KIT 1',
                        items: [
                            { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', routerLink: '/uikit/formlayout' },
                            { label: 'Input', icon: 'pi pi-fw pi-check-square', routerLink: '/uikit/input' },
                            { label: 'Float Label', icon: 'pi pi-fw pi-bookmark', routerLink: '/uikit/floatlabel' },
                            { label: 'Button', icon: 'pi pi-fw pi-mobile', routerLink: '/uikit/button' },
                            { label: 'File', icon: 'pi pi-fw pi-file', routerLink: '/uikit/file' }
                        ]
                    }
                ],
                [
                    {
                        label: 'UI KIT 2',
                        items: [
                            { label: 'Table', icon: 'pi pi-fw pi-table', routerLink: '/uikit/table' },
                            { label: 'List', icon: 'pi pi-fw pi-list', routerLink: '/uikit/list' },
                            { label: 'Tree', icon: 'pi pi-fw pi-share-alt', routerLink: '/uikit/tree' },
                            { label: 'Panel', icon: 'pi pi-fw pi-tablet', routerLink: '/uikit/panel' },
                            { label: 'Chart', icon: 'pi pi-fw pi-chart-bar', routerLink: '/uikit/charts' }
                        ]
                    }
                ],
                [
                    {
                        label: 'UI KIT 3',
                        items: [
                            { label: 'Overlay', icon: 'pi pi-fw pi-clone', routerLink: '/uikit/overlay' },
                            { label: 'Media', icon: 'pi pi-fw pi-image', routerLink: '/uikit/media' },
                            { label: 'Menu', icon: 'pi pi-fw pi-bars', routerLink: '/uikit/menu' },
                            { label: 'Message', icon: 'pi pi-fw pi-comment', routerLink: '/uikit/message' },
                            { label: 'Misc', icon: 'pi pi-fw pi-circle-off', routerLink: '/uikit/misc' }
                        ]
                    }
                ]
            ]
        },

    ];

    goToDashboard(type: 'sales' | 'saas') {
        this.router.navigate([`/dashboards/${type}`]);
    }
}
