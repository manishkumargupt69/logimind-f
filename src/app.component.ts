import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from './app/pages/auth/auth.service';
import { LayoutService } from './app/layout/service/layout.service';
import { LoaderComponent } from './app/shared/loader/loader.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule, LoaderComponent],
    template: `<app-loader></app-loader><router-outlet></router-outlet>`
})
export class AppComponent implements OnInit {
    private authService = inject(AuthService);
    private layoutService = inject(LayoutService);

    ngOnInit() {
        const loginInfo = this.authService.getLoginInfo();
        const userData = loginInfo?.userData;
        if (userData) {
            this.layoutService.layoutConfig.update((config) => ({
                ...config,
                primary: userData.primary || config.primary,
                surface: userData.surface || config.surface,
                menuTheme: userData.menuTheme || config.menuTheme,
                topbarTheme: userData.topbarTheme || config.topbarTheme,
                darkTheme: userData.darkTheme !== undefined ? userData.darkTheme : config.darkTheme,
                menuMode: userData.menuMode || config.menuMode,
                menuProfilePosition: userData.menuProfilePosition || config.menuProfilePosition,
            }));
        }
    }
}
