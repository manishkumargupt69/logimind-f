import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app.config';
import { AppComponent } from './app.component';
import { ensureLatestAppVersion } from './app/core/version/version-sync';

import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

async function bootstrapApp() {
    const shouldBootstrap = await ensureLatestAppVersion();

    if (!shouldBootstrap) {
        return;
    }

    bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
}

void bootstrapApp();

