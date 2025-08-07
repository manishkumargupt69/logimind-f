// import { CommonFunctionService } from '@/shared/services/common-function.service';
// import { Component } from '@angular/core';
// import { ActivatedRoute } from '@angular/router';
// import { ClientService } from '../client.service';
// import {  Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
// import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
// import { CommonModule, JsonPipe, NgClass } from '@angular/common';
// import { ReactiveFormsModule } from '@angular/forms';

// import { DropdownModule } from 'primeng/dropdown';

// import { ButtonModule } from 'primeng/button';
// // import { FormErrorPipe } from '../form-error.pipe';
// // import { InputTransformDirective } from '../directives/input-transform.directive';

// import { AbstractControl, ValidationErrors } from '@angular/forms';
// import { ButtonGroupModule } from 'primeng/buttongroup';

// @Component({
//   selector: 'app-role-component-map',
//   imports: [  CommonModule, ReactiveFormsModule,
//      DropdownModule,
//      ButtonModule
//     , ButtonGroupModule,
//     ],
//   templateUrl: './role-component-map.component.html',
//   styleUrl: './role-component-map.component.scss'
// })
// export class RoleComponentMapComponent {
//   moduleName = '';
//   componentName = '';
// constructor(private commonFunctionService: CommonFunctionService ,private route: ActivatedRoute,private clientService: ClientService) {
//   this.route.queryParams.subscribe((params:any) => {
//     this.moduleName = params['moduleName'] || '';
//     this.componentName = params['componentName'] || '';
//     this.getRoleComponentMap();
//   });
// }
// form!: FormGroup;
// getRoleComponentMap() {
//   const payload = {
 
//   };
//   this.clientService.getRoleComponentMap(payload).subscribe((res:any) => {
//     console.log(res,'res');
//   });
// }
// }
