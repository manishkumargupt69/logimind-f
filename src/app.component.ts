import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from './app/pages/auth/auth.service';
import { LayoutService } from './app/layout/service/layout.service';
import { LoaderComponent } from './app/shared/loader/loader.component';
import { OrgService } from './app/pages/master/org/org.service';
import { ToastModule } from 'primeng/toast';
import { normalizeFontFamily } from './app/layout/config/font-options';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule, LoaderComponent, ToastModule],
    template: `
        <p-toast position="top-right" [breakpoints]="{'920px': {width: '100%', right: '0', left: '0'}}" />
        <app-loader></app-loader>
        <router-outlet></router-outlet>
    `
})
export class AppComponent implements OnInit {
    private authService = inject(AuthService);
    private layoutService = inject(LayoutService);
    private orgService = inject(OrgService);

    ngOnInit() {
        const userDataLocal = JSON.parse(localStorage.getItem('userData') || '{}');
        setTimeout(() => {
            this.layoutService.layoutConfig.update((config) =>
                this.getUpdatedThemeConfig(config, userDataLocal)
            );
            this.applyFontFamily(normalizeFontFamily(userDataLocal?.fontFamily));
        }, 100);
    }

    private getUpdatedThemeConfig(config: any, user: any) {
        return {
            ...config,
            primary: user?.primary || config.primary,
            surface: user?.surface || config.surface,
            fontFamily: normalizeFontFamily(user?.fontFamily || config.fontFamily),
            menuTheme: user?.menuTheme || config.menuTheme,
            topbarTheme: user?.topbarTheme || config.topbarTheme,
            darkTheme: user?.darkTheme !== undefined ? user.darkTheme : config.darkTheme,
            menuMode: user?.menuMode || config.menuMode,
            menuProfilePosition: user?.menuProfilePosition || config.menuProfilePosition,
        };
    }

    private applyFontFamily(fontFamily: string) {
        document.documentElement.style.setProperty('--primary-font', fontFamily);
    }
}
