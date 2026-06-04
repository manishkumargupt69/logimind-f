import { Routes } from '@angular/router';

export const AI_ROUTES: Routes = [
    {
        path: '',
        children: [
            {
                path: 'voice-log',
                data: { breadcrumb: 'AI API Logs' },
                loadComponent: () => import('./voice-call-log/voice-call-log.component').then(m => m.VoiceCallLogComponent)
            }
        ]
    }
];
