import { environment } from 'src/environment/environment';

import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService } from '../client.service';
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
import { CheckboxModule } from 'primeng/checkbox';
import { TreeNode } from 'primeng/api';
import { UtilityService } from '@/layout/service/utility.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-role-component-map',
  imports: [CommonModule, ReactiveFormsModule, TreeModule, FormsModule,
    DropdownModule,
    ButtonModule
    , ButtonGroupModule,
    TreeModule,
    MultiSelectModule, CheckboxModule, NgIf, UiLabelPipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './role-component-map.component.html',
  styleUrls: ['./role-component-map.component.scss']
})

export class RoleComponentMapComponent implements OnInit {
  @Input() embedMode: boolean = false;
  @Input() selectedRoleId: number | string | null = null;
  @Output() payloadSelected = new EventEmitter<any>();
  @Output() cancel = new EventEmitter<void>();
  endpoints = {
    quickRole: 'role/search-role',
  };

  moduleName = '';
  componentName = '';
  roleOptions: { roleName: string; id: number; displayLabel: string }[] = [];
  treeStructure: TreeNode[] = [];  // Avoid undefined error
  selectedNodes: any[] = [];
  private selectedNodeKeySet = new Set<string | number>();
  private disabledNodeKeySet = new Set<string | number>();
  private nodeLookup = new Map<string | number, TreeNode>();
  private actionOptionsCache = new Map<string, { label: string; value: string }[]>();
  private parentSelectedCache = new Map<string | number, boolean>();
  form!: FormGroup;



  constructor(
    private cdr: ChangeDetectorRef,
    private commonFunctionService: CommonFunctionService,
    private route: ActivatedRoute,
    private orgService: OrgService,
    private fb: FormBuilder,
    private router: Router,
    private utilityService: UtilityService,
  ) { }

  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        // Store in session storage for persistence
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        // If no query params, try to get from session storage
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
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
    const payload = { sortBy: 'roleName', sortOrder: 'asc', include: { company: { select: { name: true } } } };
    this.orgService.getRole(payload).subscribe((res: any) => {
      this.roleOptions = (res?.data?.data || []).map((r: any) => ({
        ...r,
        displayLabel: r.company?.name ? `${r.roleName} (${r.company.name})` : r.roleName
      }));

      if (this.embedMode && this.roleOptions.length) {
        const matchedRole = this.selectedRoleId != null
          ? this.roleOptions.find((role) => String(role.id) === String(this.selectedRoleId))
          : null;
        const prefilledRoleId = matchedRole?.id ?? this.roleOptions[0].id;
        this.form.get('mapcontrole')?.setValue(prefilledRoleId);
      }

      this.cdr.markForCheck();
    });
  }

  onRoleDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickRole}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'roleName',
      { sortBy: 'roleName', sortOrder: 'asc', include: { company: { select: { name: true } } } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.roleOptions = arr.map((r: any) => ({
        ...r,
        displayLabel: r.company?.name ? `${r.roleName} (${r.company.name})` : r.roleName
      }));
      this.cdr.markForCheck();
    });
  }
  isParentSelected(node: TreeNode): boolean {
    if (node?.key !== undefined && this.parentSelectedCache.has(node.key)) {
      return this.parentSelectedCache.get(node.key) ?? false;
    }

    let current = node.parent;
    while (current) {
      if (this.isNodeSelected(current)) {
        if (node?.key !== undefined) {
          this.parentSelectedCache.set(node.key, true);
        }
        return true;
      }
      current = current.parent;
    }

    if (node?.key !== undefined) {
      this.parentSelectedCache.set(node.key, false);
    }
    return false;
  }

  hasSelectedChildren(node: TreeNode): boolean {
    if (!node.children?.length) return false;
    return node.children.some(child => this.isNodeSelected(child));
  }

  isCheckboxDisabled(node: TreeNode): boolean {
    return node?.key !== undefined && this.disabledNodeKeySet.has(node.key);
  }
  getRoleComponentMap(selectedRoleId: number) {
    this.orgService.getRoleComponentMap(selectedRoleId).subscribe((res: any) => {
      const rawData = res?.data;
      this.nodeLookup.clear();
      this.actionOptionsCache.clear();
      this.parentSelectedCache.clear();
      this.disabledNodeKeySet.clear();
      this.treeStructure = this.transformToTreeNodes(rawData);
      this.selectedNodes = [];
      this.selectedNodeKeySet.clear();
      this.setSelectedNodes(this.treeStructure);
      this.cdr.detectChanges();
    });
  }
  onNodeClick(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onCheckboxChange(node: TreeNode, checked: boolean, originalEvent?: Event): void {
    originalEvent?.preventDefault();
    originalEvent?.stopPropagation();

    if (this.isCheckboxDisabled(node)) {
      return;
    }

    this.handleCheckboxSelection(node, checked);
  }

  isNodeChecked(node: TreeNode): boolean {
    return this.isNodeSelected(node);
  }

  // Handle checkbox selection with manual parent-child propagation
  handleCheckboxSelection(node: TreeNode, isSelected: boolean) {
    if (isSelected) {
      // Add the node to selection
      this.selectNode(node);
      // Set hasAccess true for selected node
      if (node.data) {
        node.data.hasAccess = true;
      }
      // If parent is selected, remove children from selection
      if (node.children?.length) {
        this.removeChildrenFromSelection(node);
        // Clear assignedActions and hasAccess for all children so their actions are not visible
        const clearChildActions = (n: TreeNode) => {
          if (n.data) {
            n.data.assignedActions = [];
            n.data.hasAccess = false;
          }
          if (n.children?.length) {
            n.children.forEach(clearChildActions);
          }
        };
        node.children.forEach(clearChildActions);
      }
      // If child is selected, remove parent from selection
      this.removeParentFromSelection(node);

      // --- NEW LOGIC: If all siblings are selected, select parent and unselect all siblings ---
      if (node.parent && node.parent.children) {
        const parent = node.parent;
        const siblings = parent.children ?? [];
        const allSiblingsSelected = siblings.length > 0 && siblings.every(child => this.isNodeSelected(child));
        if (allSiblingsSelected && parent && parent.key !== undefined) {
          // Select parent
          this.selectNode(parent);
          if (parent.data) parent.data.hasAccess = true;
          // Unselect all siblings (children)
          siblings.forEach(child => {
            this.deselectNode(child);
            if (child.data) {
              child.data.hasAccess = false;
              child.data.assignedActions = [];
            }
          });
        }
      }
    } else {
      // Remove the node from selection
      this.deselectNode(node);
      // Set hasAccess false for unselected node
      if (node.data) {
        node.data.hasAccess = false;
        node.data.assignedActions = [];
      }
      // If parent is unselected, add children back to selection if they had access
      if (node.children?.length) {
        this.addChildrenBackToSelection(node);
      }
    }

    this.syncSelectedNodesFromSet();
  }

  // Remove children from selection when parent is selected
  private removeChildrenFromSelection(parentNode: TreeNode) {
    const removeChildren = (node: TreeNode) => {
      this.deselectNode(node);
      // Clear child actions when parent is selected
      if (node.data) {
        node.data.assignedActions = [];
      }
      if (node.children?.length) {
        node.children.forEach(removeChildren);
      }
    };

    if (parentNode.children?.length) {
      parentNode.children.forEach(removeChildren);
    }
  }

  // Remove parent from selection when child is selected
  private removeParentFromSelection(childNode: TreeNode) {
    let current = childNode.parent;
    while (current) {
      this.deselectNode(current);
      current = current.parent;
    }
  }

  // Add children back to selection when parent is unselected
  private addChildrenBackToSelection(parentNode: TreeNode) {
    const addChildren = (node: TreeNode) => {
      if (node.data?.hasAccess && !this.isNodeSelected(node)) {
        this.selectNode(node);
      }
      if (node.children?.length) {
        node.children.forEach(addChildren);
      }
    };

    if (parentNode.children?.length) {
      parentNode.children.forEach(addChildren);
    }
  }

  transformToTreeNodes(data: any[]): TreeNode[] {
    return data.map((item) => this.mapNode(item));
  }

  mapNode(item: any): TreeNode {
    const node: TreeNode = {
      label: item.componentName,
      key: item.id,
      icon: item.icon,
      data: { ...item },
      selectable: true,
      expanded: true,
      children: item.children?.length ? item.children.map((child: any) => this.mapNode(child)) : []
    };
    if (node.key !== undefined) {
      this.nodeLookup.set(node.key, node);
    }
    return node;
  }
  setSelectedNodes(nodes: TreeNode[]) {
    this.selectedNodes = [];
    this.selectedNodeKeySet.clear();
    this.parentSelectedCache.clear();
    const collectSelected = (tree: TreeNode[], parentSelected = false) => {
      for (let node of tree) {
        if (parentSelected) {
          // If parent is selected, do not select this node
          continue;
        }
        const currentHasAccess = node?.data?.hasAccess;
        if (currentHasAccess) {
          this.selectNode(node);
          // Ensure hasAccess is true for selected node
          node.data.hasAccess = true;
          if (node.data?.availableActions) {
            node.data.assignedActions = Array.isArray(node.data.assignedActions)
              ? [...node.data.assignedActions]
              : [];
          }
          // Do not recurse into children if this node is selected
          continue;
        } else {
          // Ensure hasAccess is false for unselected node
          node.data.hasAccess = false;
        }
        // Only recurse into children if this node is not selected
        if (node.children?.length) {
          collectSelected(node.children, false);
        }
      }
    };
    collectSelected(nodes, false);
    this.syncSelectedNodesFromSet();
  }

  private addChildrenForVisualFeedback(parentNode: TreeNode) {
    const addChildren = (node: TreeNode) => {
      this.selectNode(node);
      if (node.children?.length) {
        node.children.forEach(addChildren);
      }
    };

    if (parentNode.children?.length) {
      parentNode.children.forEach(addChildren);
    }
  }

  getActionOptions(actions: string[]): { label: string; value: string }[] {
    const cacheKey = actions.join('|');
    const cached = this.actionOptionsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const mapped = actions.map(action => ({ label: action, value: action }));
    this.actionOptionsCache.set(cacheKey, mapped);
    return mapped;
  }
  onReset(): void {
    this.form.get('mapcontrole')?.setValue(null); // Clear dropdown
    this.treeStructure = [];                      // Clear tree
    this.selectedNodes = [];                      // Clear selection
    this.selectedNodeKeySet.clear();
    this.disabledNodeKeySet.clear();
    this.nodeLookup.clear();
    this.actionOptionsCache.clear();
    this.parentSelectedCache.clear();
    this.cdr.markForCheck();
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

    if (!payload.roleId) {
      this.utilityService.showWarn('Please select a role.');
      return;
    }

    if (!components.length) {
      this.utilityService.showWarn('Select at least one menu item.');
      return;
    }

    if (this.embedMode) {
      this.payloadSelected.emit(payload);
      return;
    }

    // Call your service here
    this.orgService.saveRoleComponentMap(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message);
        this.router.navigate(['/dashboards/analytics']);
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || 'Error saving role component map.');
      }
    });
  }

  onCancel(): void {
    if (this.embedMode) {
      this.cancel.emit();
    }
  }

  private isNodeSelected(node: TreeNode): boolean {
    return node?.key !== undefined && this.selectedNodeKeySet.has(node.key);
  }

  private selectNode(node: TreeNode): void {
    if (node?.key === undefined || this.selectedNodeKeySet.has(node.key)) {
      return;
    }

    this.selectedNodeKeySet.add(node.key);
    this.nodeLookup.set(node.key, node);
  }

  private deselectNode(node: TreeNode): void {
    if (node?.key === undefined || !this.selectedNodeKeySet.has(node.key)) {
      return;
    }

    this.selectedNodeKeySet.delete(node.key);
  }

  private syncSelectedNodesFromSet(): void {
    this.parentSelectedCache.clear();
    this.disabledNodeKeySet.clear();
    this.selectedNodes = Array.from(this.selectedNodeKeySet)
      .map((key) => this.nodeLookup.get(key))
      .filter((node): node is TreeNode => !!node);
    for (const node of this.selectedNodes) {
      this.markDescendantsDisabled(node);
    }
    this.cdr.markForCheck();
  }

  private markDescendantsDisabled(node: TreeNode): void {
    if (!node.children?.length) return;
    for (const child of node.children) {
      if (child.key !== undefined) {
        this.disabledNodeKeySet.add(child.key);
      }
      this.markDescendantsDisabled(child);
    }
  }

}
