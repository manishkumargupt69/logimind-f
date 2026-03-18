import { Routes } from '@angular/router';
import { ImageToTextComponent } from './image-to-text/image-to-text.component';
import { AiApiLogComponent } from './ai-api-log/ai-api-log.component';

export const UTILITY_ROUTES: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        redirectTo: 'image-to-text',
        pathMatch: 'full'
      },
      {
        path: 'image-to-text',
        component: ImageToTextComponent
      },
      {
        path: 'aiApiLog',
        component: AiApiLogComponent
      },
      
    ]
  }
];