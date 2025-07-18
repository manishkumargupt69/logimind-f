import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from './app/pages/auth/auth.service';
import { LayoutService } from './app/layout/service/layout.service';
import { LoaderComponent } from './app/shared/loader/loader.component';
import { OrgService } from './app/pages/master/org/org.service';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule, LoaderComponent],
    template: `<app-loader></app-loader><router-outlet></router-outlet>`
})
export class AppComponent implements OnInit {
    private authService = inject(AuthService);
    private layoutService = inject(LayoutService);
    private orgService = inject(OrgService);

    ngOnInit() {
        const loginInfo = this.authService.getLoginInfo();
        const userData = loginInfo?.userData;
        const userId = userData?.id;
        if (userId) {
            this.orgService.getUser({ page: 1, limit: 1, search: { id: userId } }).subscribe({
                next: (res) => {
                    const user = res?.data?.data?.[0];
                    if (user) {
                        this.layoutService.layoutConfig.update((config) => ({
                            ...config,
                            primary: user.primary || config.primary,
                            surface: user.surface || config.surface,
                            menuTheme: user.menuTheme || config.menuTheme,
                            topbarTheme: user.topbarTheme || config.topbarTheme,
                            darkTheme: user.darkTheme !== undefined ? user.darkTheme : config.darkTheme,
                            menuMode: user.menuMode || config.menuMode,
                            menuProfilePosition: user.menuProfilePosition || config.menuProfilePosition,
                        }));
                        localStorage.setItem('userData', JSON.stringify({ ...userData, ...user }));
                    } else {
                        this.applyThemeFromLocal(userData);
                    }
                },
                error: () => {
                    this.applyThemeFromLocal(userData);
                }
            });
        } else {
            // Fallback to localStorage if no userId
            this.applyThemeFromLocal(userData);
        }
    }

    private applyThemeFromLocal(userData: any) {
        if (userData) {
            this.layoutService.layoutConfig.update((config) => ({
                ...config,
                primary: userData?.primary || config?.primary,
                surface: userData?.surface || config?.surface,
                menuTheme: userData?.menuTheme || config?.menuTheme,
                topbarTheme: userData.topbarTheme || config?.topbarTheme,
                darkTheme: userData?.darkTheme !== undefined ? userData?.darkTheme : config.darkTheme,
                menuMode: userData?.menuMode || config?.menuMode,
                menuProfilePosition: userData?.menuProfilePosition || config.menuProfilePosition,
            }));
        }
    }
}
