import { Routes } from "@angular/router";

export const DOCUMENT_ROUTES: Routes = [
    {
        path: 'doc-type',
        data: { breadcrumb: 'DocType Category' },
        loadComponent: () => import('./doc-type/doc-type.component').then((m) => m.DocTypeComponent)
    },
    {
        path: 'doc-type/doc-type-form',
        data: { breadcrumb: 'DocType Category Form' },
        loadComponent: () => import('./doc-type/doc-type-form/doc-type-form.component').then((m) => m.DocTypeFormComponent)
    }
];
