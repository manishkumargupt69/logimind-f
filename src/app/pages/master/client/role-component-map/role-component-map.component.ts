import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ClientService } from '../client.service';

@Component({
  selector: 'app-role-component-map',
  imports: [],
  templateUrl: './role-component-map.component.html',
  styleUrl: './role-component-map.component.scss'
})
export class RoleComponentMapComponent {
  moduleName = '';
  componentName = '';
constructor(private commonFunctionService: CommonFunctionService ,private route: ActivatedRoute,private clientService: ClientService) {
  this.route.queryParams.subscribe((params:any) => {
    this.moduleName = params['moduleName'] || '';
    this.componentName = params['componentName'] || '';
    this.getRoleComponentMap();
  });
}
getRoleComponentMap() {
  const payload = {
 
  };
  this.clientService.getRoleComponentMap(payload).subscribe((res:any) => {
    console.log(res,'res');
  });
}
}
