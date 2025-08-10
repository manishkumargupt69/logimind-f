import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService } from '../client.service';
import {  Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl, FormsModule } from '@angular/forms';
import { CommonModule, JsonPipe, NgClass, NgIf } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

import { DropdownModule } from 'primeng/dropdown';

import { ButtonModule } from 'primeng/button';
// import { FormErrorPipe } from '../form-error.pipe';
// import { InputTransformDirective } from '../directives/input-transform.directive';

import { AbstractControl, ValidationErrors } from '@angular/forms';
import { ButtonGroupModule } from 'primeng/buttongroup';
import { OrgService } from '../../org/org.service';
import { TreeModule } from 'primeng/tree';
import { MultiSelectModule } from 'primeng/multiselect';
import { TreeNode } from 'primeng/api';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-role-component-map',
  imports: [  CommonModule, ReactiveFormsModule,TreeModule, FormsModule,   
     DropdownModule,
     ButtonModule
    , ButtonGroupModule,
    TreeModule,                
    MultiSelectModule ,NgIf
    ],
  templateUrl: './role-component-map.component.html',
  styleUrls: ['./role-component-map.component.scss']
})
export class RoleComponentMapComponent implements OnInit {
  moduleName = '';
  componentName = '';
  roleOptions: { roleName: string; id: number }[] = [];
  treeStructure: TreeNode[] = [];  // Avoid undefined error
  selectedNodes: any[] = [];  form!: FormGroup;

  
 
constructor(private commonFunctionService: CommonFunctionService ,private route: ActivatedRoute,private orgService: OrgService , private fb: FormBuilder,private router: Router,private utilityService: UtilityService) {

}
  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      this.moduleName = params['moduleName'] || '';
      this.componentName = params['componentName'] || '';
      this.getRoles();
    });

    this.form = this.fb.group({
      mapcontrole: [null, Validators.required]
    });

    this.form.get('mapcontrole')?.valueChanges.subscribe((selectedRoleId: number) => {
      if (selectedRoleId) {
        this.getRoleComponentMap(selectedRoleId);
      }
    });
  }

  getRoles() {
    this.orgService.getRole().subscribe((res: any) => {
      this.roleOptions = res?.data?.data;
    });
  }
  isParentSelected(node: TreeNode): boolean {
    if (!node.parent) return false; // no parent → root node
    return this.selectedNodes.includes(node.parent);
  }
  getRoleComponentMap(selectedRoleId: number) {
    this.orgService.getRoleComponentMap(selectedRoleId).subscribe((res: any) => {
      const rawData = res?.data;
      this.treeStructure = this.transformToTreeNodes(rawData);
      this.selectedNodes = [];
      this.setSelectedNodes(this.treeStructure);
    });
  }
  onNodeClick(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
  }
  transformToTreeNodes(data: any[]): TreeNode[] {
    return data.map((item) => this.mapNode(item));
  }

  mapNode(item: any): TreeNode {
    return {
      label: item.componentName,
      key: item.id,
      icon: item.icon,
      data: { ...item },
      selectable: true,
      expanded: true,
      children: item.children?.length ? item.children.map((child: any) => this.mapNode(child)) : []
    };
  }
  setSelectedNodes(nodes: TreeNode[]) {
    const collectSelected = (tree: TreeNode[], parentHasAccess = false) => {
      for (let node of tree) {
        const currentHasAccess = node.data?.hasAccess || parentHasAccess;
  
        if (currentHasAccess) {
          this.selectedNodes.push(node);
        }
  
        if (node.children?.length) {
          collectSelected(node.children, currentHasAccess);
        }
      }
    };
  
    collectSelected(nodes);
  }

  getActionOptions(actions: string[]): { label: string; value: string }[] {
    return actions.map(action => ({ label: action, value: action }));
  }
  onReset(): void {
    this.form.get('mapcontrole')?.setValue(null); // Clear dropdown
    this.treeStructure = [];                      // Clear tree
    this.selectedNodes = [];                      // Clear selection
  }
  submitForm() {
    const selectedComponentIds = new Set(this.selectedNodes?.map(n => n.key));
    const components: any[] = [];
  
    const processNode = (nodes: TreeNode[]) => {
      for (let node of nodes) {
        const isSelected = selectedComponentIds.has(node.key);
        const hasChildren = !!node.children?.length;
  
        if (isSelected) {
          // If parent is selected, skip its children to avoid duplicates
          components.push({
            componentId: node.key,
            actions: node.data?.assignedActions || []
          });
        } else if (hasChildren) {
          // If parent is not selected, check children
          processNode(node.children!);
        }
      }
    };
  
    processNode(this.treeStructure);
  
    const payload = {
      roleId: this.form.get('mapcontrole')?.value,
      components
    };
  
    console.log('Submit Payload:', payload);
    // Call your service here
    this.orgService.saveRoleComponentMap(payload).subscribe((res: any) => {
      console.log(res)
      this.utilityService.openSnackBar('Role component map saved successfully');
      this.router.navigate(['/dashboards/analytics']);
    });  }
  

}
