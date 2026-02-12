import { Component } from '@angular/core';
import { RouterOutlet } from 'node_modules/@angular/router/router_module.d-Bx9ArA6K';

@Component({
  selector: 'app-global',
  template: `<router-outlet></router-outlet>`,
  standalone: true,
  imports: [RouterOutlet]
})
export class GlobalComponent {

}
