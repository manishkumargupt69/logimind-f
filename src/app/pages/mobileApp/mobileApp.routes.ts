import { Routes } from "@angular/router";
import { MobileAppComponent } from "./mobileApp.component";
import { ApkComponent } from "./apk/apk.component";

export const MOBILE_APP_ROUTES: Routes = [
    {
        path: '',
        component: MobileAppComponent,
        children: [
            {
                path: 'apk',
                component: ApkComponent,
                data: { breadcrumb: 'APK' }
            }
        ]
    }
]