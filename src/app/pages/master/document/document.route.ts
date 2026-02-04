import { Routes } from "@angular/router";
import { DocTypeComponent } from "./doc-type/doc-type.component";
import { DocTypeFormComponent } from "./doc-type/doc-type-form/doc-type-form.component";

export const DOCUMENT_ROUTES: Routes = [
    {
        path: 'doc-type',
        data: { breadcrumb: 'DocType Category' },
        component: DocTypeComponent
    },
    {
        path: 'doc-type/doc-type-form',
        data: { breadcrumb: 'DocType Category Form' },
        component: DocTypeFormComponent
    }
]