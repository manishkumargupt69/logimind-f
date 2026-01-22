import { Routes } from '@angular/router';
import { ImageToTextComponent } from './image-to-text/image-to-text.component';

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
        data: {breadcrumb: 'Image to Text Form'},
        component: ImageToTextComponent
      }
    ]
  }
];