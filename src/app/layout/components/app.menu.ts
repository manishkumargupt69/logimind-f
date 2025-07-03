import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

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
export class AppMenu {
    el: ElementRef = inject(ElementRef);

    @ViewChild('menuContainer') menuContainer!: ElementRef;

    model: MenuItem[] = [
        {
            label: 'Dashboards',
            icon: 'pi pi-home',
            items: [
                {
                    label: 'Dashboard',
                    icon: 'pi pi-fw pi-chart-pie',
                    routerLink: ['/dashboards/analytics']
                },
                // {
                //     label: 'Sales Dashboard',
                //     icon: 'pi pi-fw pi-home',
                //     routerLink: ['/dashboards/sales']
                // },
                // {
                //     label: 'SaaS Dashboard',
                //     icon: 'pi pi-fw pi-bolt',
                //     routerLink: ['/dashboards/saas']
                // }
            ]
        },
        {
            label: 'Master',
            icon: 'pi pi-th-large',
            items: [
                {
                    label: 'Geo',
                    icon: 'pi pi-fw pi-globe',
                    items: [
                        {
                            label: 'region',
                            icon: 'pi pi-fw pi-globe',
                            routerLink: ['/master/geo-location/region']
                        },
                        {
                            label: 'State',
                            icon: 'pi pi-fw pi-map-marker',
                            routerLink: ['/master/geo-location/state']
                        },
                        {
                            label: 'District',
                            icon: 'pi pi-fw pi-map-marker',
                            routerLink: ['/master/geo-location/district']
                        },
                        {
                            label: 'Country',
                            icon: 'pi pi-fw pi-globe',
                            routerLink: ['/master/geo-location/country']
                        }, {
                            label: 'City',
                            icon: 'pi pi-fw pi-building',
                            routerLink: ['/master/geo-location/city']
                        },
                        {
                            label: 'Zone',
                            icon: 'pi pi-fw pi-compass',
                            routerLink: ['/master/geo-location/zone']
                        },
                        {
                            label: 'Sub-Zone',
                            icon: 'pi pi-fw pi-sitemap',
                            routerLink: ['/master/geo-location/sub-zone']
                        },
                        {
                            label: 'Postal Code',
                            icon: 'pi pi-fw pi-envelope',
                            routerLink: ['/master/geo-location/postal-code']
                        },
                        {
                            label: 'Suburb',
                            icon: 'pi pi-fw pi-home',
                            routerLink: ['/master/geo-location/Suburb']
                        }

                    ]
                },
                {
                    label: 'Role',
                    icon: 'pi pi-fw pi-shield',
                    items: [
                        {
                            label: 'User',
                            icon: 'pi pi-fw pi-user',
                            // routerLink: ['/master/geo-location/state']
                        },

                        {
                            label: 'Module',
                            icon: 'pi pi-fw pi-folder',
                            // routerLink: ['/master/geo-location/district']
                        },
                        {
                            label: 'Component',
                            icon: 'pi pi-fw pi-sliders-h',
                            // routerLink: ['/master/geo-location/district']
                        },

                    ]
                },


            ]
        },
        // {
        //     label: 'UI Kit',
        //     icon: 'pi pi-fw pi-star-fill',
        //     items: [
        //         {
        //             label: 'Form Layout',
        //             icon: 'pi pi-fw pi-id-card',
        //             routerLink: ['/uikit/formlayout']
        //         },
        //         {
        //             label: 'Input',
        //             icon: 'pi pi-fw pi-check-square',
        //             routerLink: ['/uikit/input']
        //         },
        //         {
        //             label: 'Button',
        //             icon: 'pi pi-fw pi-box',
        //             routerLink: ['/uikit/button']
        //         },
        //         {
        //             label: 'Table',
        //             icon: 'pi pi-fw pi-table',
        //             routerLink: ['/uikit/table']
        //         },
        //         {
        //             label: 'List',
        //             icon: 'pi pi-fw pi-list',
        //             routerLink: ['/uikit/list']
        //         },
        //         {
        //             label: 'Tree',
        //             icon: 'pi pi-fw pi-share-alt',
        //             routerLink: ['/uikit/tree']
        //         },
        //         {
        //             label: 'Panel',
        //             icon: 'pi pi-fw pi-tablet',
        //             routerLink: ['/uikit/panel']
        //         },
        //         {
        //             label: 'Overlay',
        //             icon: 'pi pi-fw pi-clone',
        //             routerLink: ['/uikit/overlay']
        //         },
        //         {
        //             label: 'Media',
        //             icon: 'pi pi-fw pi-image',
        //             routerLink: ['/uikit/media']
        //         },
        //         {
        //             label: 'Menu',
        //             icon: 'pi pi-fw pi-bars',
        //             routerLink: ['/uikit/menu'],
        //             routerLinkActiveOptions: { paths: 'subset', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' }
        //         },
        //         {
        //             label: 'Message',
        //             icon: 'pi pi-fw pi-comment',
        //             routerLink: ['/uikit/message']
        //         },
        //         {
        //             label: 'File',
        //             icon: 'pi pi-fw pi-file',
        //             routerLink: ['/uikit/file']
        //         },
        //         {
        //             label: 'Chart',
        //             icon: 'pi pi-fw pi-chart-bar',
        //             routerLink: ['/uikit/charts']
        //         },
        //         {
        //             label: 'Timeline',
        //             icon: 'pi pi-fw pi-calendar',
        //             routerLink: ['/uikit/timeline']
        //         },
        //         {
        //             label: 'Misc',
        //             icon: 'pi pi-fw pi-circle-off',
        //             routerLink: ['/uikit/misc']
        //         }
        //     ]
        // },


        // {
        //     label: 'Pages',
        //     icon: 'pi pi-fw pi-briefcase',
        //     items: [

        //         {
        //             label: 'Auth',
        //             icon: 'pi pi-fw pi-user',
        //             items: [
        //                 {
        //                     label: 'Login',
        //                     icon: 'pi pi-fw pi-sign-in',
        //                     routerLink: ['/auth/login']
        //                 },
        //                 // {
        //                 //     label: 'Login 2',
        //                 //     icon: 'pi pi-fw pi-sign-in',
        //                 //     routerLink: ['/auth/login2']
        //                 // },
        //                 // {
        //                 //     label: 'Error',
        //                 //     icon: 'pi pi-fw pi-times-circle',
        //                 //     routerLink: ['/auth/error']
        //                 // },
        //                 // {
        //                 //     label: 'Error 2',
        //                 //     icon: 'pi pi-fw pi-times-circle',
        //                 //     routerLink: ['/auth/error2']
        //                 // },
        //                 // {
        //                 //     label: 'Access Denied',
        //                 //     icon: 'pi pi-fw pi-lock',
        //                 //     routerLink: ['/auth/access']
        //                 // },
        //                 // {
        //                 //     label: 'Access Denied 2',
        //                 //     icon: 'pi pi-fw pi-lock',
        //                 //     routerLink: ['/auth/access2']
        //                 // },
        //                 // {
        //                 //     label: 'Register',
        //                 //     icon: 'pi pi-fw pi-user-plus',
        //                 //     routerLink: ['/auth/register']
        //                 // },
        //                 // {
        //                 //     label: 'Forgot Password',
        //                 //     icon: 'pi pi-fw pi-question',
        //                 //     routerLink: ['/auth/forgotpassword']
        //                 // },
        //                 // {
        //                 //     label: 'New Password',
        //                 //     icon: 'pi pi-fw pi-cog',
        //                 //     routerLink: ['/auth/newpassword']
        //                 // },
        //                 // {
        //                 //     label: 'Verification',
        //                 //     icon: 'pi pi-fw pi-envelope',
        //                 //     routerLink: ['/auth/verification']
        //                 // },
        //                 // {
        //                 //     label: 'Lock Screen',
        //                 //     icon: 'pi pi-fw pi-eye-slash',
        //                 //     routerLink: ['/auth/lockscreen']
        //                 // }
        //             ]
        //         },




        //     ]
        // },


    ];
}
