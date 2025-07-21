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
                    items: [
                        {
                            label: 'Client',
                            icon: 'pi pi-fw pi-user',
                            routerLink: ['/master/client/client'],
                            menuClick: true
                        }
                    ]
                },
                {
                    label: 'Config',
                    icon: 'pi pi-fw pi-cog',
                    items: [
                        {
                            label: 'Language',
                            icon: 'pi pi-fw pi-language',
                            routerLink: ['/master/config/language'],
                            menuClick: true
                        },
                        {
                            label: 'Access Management',
                            icon: 'pi pi-fw pi-shield',
                            routerLink: ['/master/config/acess-management'],
                            menuClick: true
                        },

                        {
                            label: 'Financial Year',
                            icon: 'pi pi-calendar',
                            routerLink: ['/master/config/financial-year'],
                            menuClick: true
                        },
                        {
                            label: 'System Level',
                            icon: 'pi pi-sliders-h',
                            routerLink: ['/master/config/system-level'],
                            menuClick: true
                        },
                        {
                            label: 'Process Level',
                            icon: 'pi pi-sitemap',
                            routerLink: ['/master/config/process-level'],
                            menuClick: true
                        },
                        {
                            label: 'Job',
                            icon: 'pi pi-briefcase',
                            routerLink: ['/master/config/job'],
                            menuClick: true
                        }
                    ]
                },
                {
                    label: 'Org',
                    icon: 'pi pi-fw pi-sitemap',
                    items: [
                        {
                            label: 'User',
                            icon: 'pi pi-fw pi-user',
                            routerLink: ['/master/org/user'],
                            menuClick: true
                        },
                        {
                            label: 'Company',
                            icon: 'pi pi-fw pi-building',
                            routerLink: ['/master/org/company'],
                            menuClick: true
                        },
                        {
                            label: 'Role',
                            icon: 'pi pi-fw pi-id-card',
                            routerLink: ['/master/org/role'],
                            menuClick: true
                        },
                        {
                            label: 'User Role',
                            icon: 'pi pi-fw pi-users',
                            items: [
                                {
                                    label: 'Client',
                                    icon: 'pi pi-fw pi-user',
                                    routerLink: ['/master/client/client'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Config',
                            icon: 'pi pi-fw pi-cog',
                            items: [
                                {
                                    label: 'Language',
                                    icon: 'pi pi-fw pi-language',
                                    routerLink: ['/master/config/language'],
                                    menuClick: true
                                },
                                {
                                    label: 'Financial Year',
                                    icon: 'pi pi-calendar',
                                    routerLink: ['/master/config/financial-year'],
                                    menuClick: true
                                },
                                {
                                    label: 'System Level',
                                    icon: 'pi pi-sliders-h',
                                    routerLink: ['/master/config/system-level'],
                                    menuClick: true
                                },
                                {
                                    label: 'Process Level',
                                    icon: 'pi pi-sitemap',
                                    routerLink: ['/master/config/process-level'],
                                    menuClick: true
                                },
                                {
                                    label: 'Job',
                                    icon: 'pi pi-briefcase',
                                    routerLink: ['/master/config/job'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Org',
                            icon: 'pi pi-fw pi-sitemap',
                            items: [
                                {
                                    label: 'User',
                                    icon: 'pi pi-fw pi-user',
                                    routerLink: ['/master/org/user'],
                                    menuClick: true
                                },
                                {
                                    label: 'Company',
                                    icon: 'pi pi-fw pi-building',
                                    routerLink: ['/master/org/company'],
                                    menuClick: true
                                },
                                {
                                    label: 'Role',
                                    icon: 'pi pi-fw pi-id-card',
                                    routerLink: ['/master/org/role'],
                                    menuClick: true
                                },
                                {
                                    label: 'User Role',
                                    icon: 'pi pi-fw pi-users',
                                    routerLink: ['/master/org/user-role'],
                                    menuClick: true
                                },
                                {
                                    label: 'Role Component',
                                    icon: 'pi pi-fw pi-th-large',
                                    routerLink: ['/master/org/role-component'],
                                    menuClick: true
                                },
                                {
                                    label: 'Component',
                                    icon: 'pi pi-fw pi-cog',
                                    routerLink: ['/master/org/component'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Geo',
                            icon: 'pi pi-fw pi-globe',
                            items: [
                                {
                                    label: 'Region',
                                    icon: 'pi pi-fw pi-globe',
                                    routerLink: ['/master/geo-location/region'],
                                    menuClick: true
                                },
                                {
                                    label: 'Country',
                                    icon: 'pi pi-fw pi-globe',
                                    routerLink: ['/master/geo-location/country'],
                                    menuClick: true
                                },
                                {
                                    label: 'State',
                                    icon: 'pi pi-fw pi-map-marker',
                                    routerLink: ['/master/geo-location/state'],
                                    menuClick: true
                                },
                                {
                                    label: 'District',
                                    icon: 'pi pi-fw pi-map-marker',
                                    routerLink: ['/master/geo-location/district'],
                                    menuClick: true
                                },
                                {
                                    label: 'City',
                                    icon: 'pi pi-fw pi-building',
                                    routerLink: ['/master/geo-location/city'],
                                    menuClick: true
                                },
                                {
                                    label: 'Zone',
                                    icon: 'pi pi-fw pi-compass',
                                    routerLink: ['/master/geo-location/zone'],
                                    menuClick: true
                                },
                                {
                                    label: 'Sub-Zone',
                                    icon: 'pi pi-fw pi-sitemap',
                                    routerLink: ['/master/geo-location/sub-zone'],
                                    menuClick: true
                                },
                                {
                                    label: 'Suburb',
                                    icon: 'pi pi-fw pi-home',
                                    routerLink: ['/master/geo-location/Suburb'],
                                    menuClick: true
                                },
                                {
                                    label: 'Postal Code',
                                    icon: 'pi pi-fw pi-envelope',
                                    routerLink: ['/master/geo-location/postal-code'],
                                    menuClick: true
                                },

                            ]
                        },
                        {
                            label: 'Quick Code',
                            icon: 'pi pi-fw pi-code',
                            items: [
                                {
                                    label: 'Quick Code',
                                    icon: 'pi pi-clone',
                                    routerLink: ['/master/general-code/general-code'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'GHU',
                            icon: 'pi pi-fw pi-database',
                            items: [
                                {
                                    label: 'GHU',
                                    icon: 'pi pi-fw pi-database',
                                    routerLink: ['/master/ghu/ghu'],
                                    menuClick: true
                                },
                                {
                                    label: 'Cus GHU Map',
                                    icon: 'pi pi-fw pi-map',
                                    routerLink: ['/master/ghu/cus-ghu-map'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Party',
                            icon: 'pi pi-fw pi-users',
                            items: [
                                {
                                    label: 'Customer',
                                    icon: 'pi pi-fw pi-database',
                                    routerLink: ['/master/party/customer'],
                                    menuClick: true
                                },
                                {
                                    label: 'Vendor',
                                    icon: 'pi pi-fw pi-briefcase',
                                    routerLink: ['/master/party/vendor'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Item',
                            icon: 'pi pi-fw pi-warehouse',
                            items: [
                                {
                                    label: 'Article',
                                    icon: 'pi pi-fw pi-file',
                                    routerLink: ['/master/item/article'],
                                    menuClick: true
                                },
                                {
                                    label: 'Item',
                                    icon: 'pi pi-fw pi-tag',
                                    routerLink: ['/master/item/item'],
                                    menuClick: true
                                },
                                {
                                    label: 'Packing Material',
                                    icon: 'pi pi-fw pi-box',
                                    routerLink: ['/master/item/packing-material'],
                                    menuClick: true
                                },
                                {
                                    label: 'Oem',
                                    icon: 'pi pi-fw pi-wrench',
                                    routerLink: ['/master/item/oem'],
                                    menuClick: true
                                },
                                {
                                    label: 'Equipment',
                                    icon: 'pi pi-fw pi-cog',
                                    routerLink: ['/master/item/equipment'],
                                    menuClick: true
                                }
                            ]
                        },
                        {
                            label: 'Network',
                            icon: 'pi pi-fw pi-sitemap',
                            items: [
                                {
                                    label: 'Transport Route',
                                    icon: 'pi pi-fw pi-share-alt',
                                    routerLink: ['/master/network/transport-route'],
                                    menuClick: true
                                },
                                {
                                    label: 'Service Network',
                                    icon: 'pi pi-fw pi-sitemap',
                                    routerLink: ['/master/network/service-network'],
                                    menuClick: true
                                },
                                {
                                    label: 'Location',
                                    icon: 'pi pi-fw pi-map-marker',
                                    routerLink: ['/master/network/location'],
                                    menuClick: true
                                },
                                {
                                    label: 'Ship Point',
                                    icon: 'pi pi-fw pi-send',
                                    routerLink: ['/master/network/ship-point'],
                                    menuClick: true
                                },
                            ]
                        }
                    ]
                }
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
