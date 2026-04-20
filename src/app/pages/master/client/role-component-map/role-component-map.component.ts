import { environment } from 'src/environment/environment';

import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, AfterViewInit, OnDestroy, ElementRef, Renderer2 } from '@angular/core';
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

export class RoleComponentMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() embedMode: boolean = false;
  @Input() selectedRoleId: number | string | null = null;
  @Input() selectedClientId: any = null;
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
  private nodeLookup = new Map<string | number, TreeNode>();
  private actionOptionsCache = new Map<string, { label: string; value: string }[]>();
  private parentSelectedCache = new Map<string | number, boolean>();
  private layoutContentEl: HTMLElement | null = null;
  private previousLayoutOverflow: string | null = null;
  form!: FormGroup;
  clientId: any = null;



  constructor(
    private cdr: ChangeDetectorRef,
    private commonFunctionService: CommonFunctionService,
    private route: ActivatedRoute,
    private orgService: OrgService,
    private fb: FormBuilder,
    private router: Router,
    private utilityService: UtilityService,
    private hostElementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2,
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
      this.clientId = this.commonFunctionService.getCurrentUserClientId();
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

  ngAfterViewInit(): void {
    const layoutContent = this.hostElementRef.nativeElement.closest('.layout-content') as HTMLElement | null;
    if (!layoutContent) return;

    this.layoutContentEl = layoutContent;
    this.previousLayoutOverflow = layoutContent.style.overflow || null;
    this.renderer.setStyle(layoutContent, 'overflow', 'hidden');
  }

  ngOnDestroy(): void {
    if (!this.layoutContentEl) return;

    if (this.previousLayoutOverflow) {
      this.renderer.setStyle(this.layoutContentEl, 'overflow', this.previousLayoutOverflow);
    } else {
      this.renderer.removeStyle(this.layoutContentEl, 'overflow');
    }
  }

  getRoles() {
    let payload:any = { sortBy: 'roleName', sortOrder: 'asc', filters:  {
      }, include: { company: { select: { name: true } } } };

    if(this.selectedRoleId){
        payload.filters.id= this.selectedRoleId;
    } else{
        payload.filters.clientId= 1000;
        payload.filters.roleName = "Client Admin";
    }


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
    return false;
  }
  getRoleComponentMap(selectedRoleId: number) {
    this.orgService.getRoleComponentMap(selectedRoleId).subscribe((res: any) => {
      const rawData = res?.data;
      this.nodeLookup.clear();
      this.actionOptionsCache.clear();
      this.parentSelectedCache.clear();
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
    this.handleCheckboxSelection(node, checked);
  }

  isNodeChecked(node: TreeNode): boolean {
    return this.isNodeSelected(node);
  }

  // Handle checkbox selection with manual parent-child propagation
  handleCheckboxSelection(node: TreeNode, isSelected: boolean) {
    if (isSelected) {
      this.applySelection(node, true, true);
      this.updateAncestorsFrom(node);
    } else {
      this.applySelection(node, false, false);
      this.updateAncestorsFrom(node);
    }

    this.syncSelectedNodesFromSet();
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
    const collectSelected = (tree: TreeNode[]) => {
      for (let node of tree) {
        const currentHasAccess = node?.data?.hasAccess;
        if (currentHasAccess) {
          this.selectNode(node);
          node.data.hasAccess = true;
          node.data.assignedActions = Array.isArray(node.data.assignedActions) ? [...node.data.assignedActions] : [];
        } else if (node?.data) {
          node.data.hasAccess = false;
          node.data.assignedActions = Array.isArray(node.data.assignedActions) ? [...node.data.assignedActions] : [];
          this.deselectNode(node);
        } else {
          this.deselectNode(node);
        }
        if (node.children?.length) collectSelected(node.children);
      }
    };
    collectSelected(nodes);
    this.normalizeSelectedParentBranches(nodes);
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
    this.nodeLookup.clear();
    this.actionOptionsCache.clear();
    this.parentSelectedCache.clear();
    this.cdr.markForCheck();
  }
  submitForm() {
    const components = this.buildPayloadComponents(this.treeStructure);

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
    this.selectedNodes = Array.from(this.selectedNodeKeySet)
      .map((key) => this.nodeLookup.get(key))
      .filter((node): node is TreeNode => !!node);
    this.cdr.markForCheck();
  }

  private applySelection(node: TreeNode, selected: boolean, prefillFromAvailable: boolean): void {
    if (selected) {
      this.selectNode(node);
      if (node.data) {
        node.data.hasAccess = true;
        this.ensureAssignedActions(node, prefillFromAvailable);
      }
    } else {
      this.deselectNode(node);
      if (node.data) {
        node.data.hasAccess = false;
        node.data.assignedActions = [];
      }
    }

    if (node.children?.length) {
      for (const child of node.children) {
        this.applySelection(child, selected, prefillFromAvailable);
      }
    }
  }

  private ensureAssignedActions(node: TreeNode, prefillFromAvailable: boolean): void {
    if (!node.data) return;
    const currentActions = Array.isArray(node.data.assignedActions) ? [...node.data.assignedActions] : [];
    if (currentActions.length > 0 || !prefillFromAvailable) {
      node.data.assignedActions = currentActions;
      return;
    }

    const availableActions = Array.isArray(node.data.availableActions) ? [...node.data.availableActions] : [];
    node.data.assignedActions = availableActions;
  }

  onActionsChange(node: TreeNode): void {
    if (!node?.data) return;
    const available = new Set<string>(Array.isArray(node.data.availableActions) ? node.data.availableActions : []);
    const selectedActions = Array.isArray(node.data.assignedActions) ? node.data.assignedActions : [];
    node.data.assignedActions = selectedActions.filter((action: string) => available.has(action));

    if (this.isNodeSelected(node) && node.children?.length) {
      this.syncDescendantActionsToNode(node);
    }

    this.updateAncestorsFrom(node);
    this.syncSelectedNodesFromSet();
  }

  private updateAncestorsFrom(node: TreeNode): void {
    let current = node.parent;
    while (current) {
      const shouldBeSelected = this.areAllDescendantsFullySelected(current);
      if (shouldBeSelected) {
        this.selectNode(current);
        if (current.data) {
          current.data.hasAccess = true;
          this.ensureAssignedActions(current, true);
        }
      } else {
        this.deselectNode(current);
        if (current.data) {
          current.data.hasAccess = false;
          current.data.assignedActions = [];
        }
      }
      current = current.parent;
    }
  }

  private areAllDescendantsFullySelected(node: TreeNode): boolean {
    if (!node.children?.length) {
      return true;
    }

    return node.children.every((child) => this.isNodeFullySelected(child) && this.areAllDescendantsFullySelected(child));
  }

  private isNodeFullySelected(node: TreeNode): boolean {
    if (!this.isNodeSelected(node)) {
      return false;
    }

    const available = Array.isArray(node.data?.availableActions) ? node.data.availableActions : [];
    const assigned = Array.isArray(node.data?.assignedActions) ? node.data.assignedActions : [];
    if (!available.length) {
      return true;
    }

    const availableSet = new Set(available);
    const assignedSet = new Set(assigned);
    if (assignedSet.size !== availableSet.size) {
      return false;
    }

    for (const action of availableSet) {
      if (!assignedSet.has(action)) {
        return false;
      }
    }

    return true;
  }

  private buildPayloadComponents(nodes: TreeNode[]): { componentId: string | number; actions: string[] }[] {
    const components: { componentId: string | number; actions: string[] }[] = [];

    for (const node of nodes) {
      if (!this.isNodeSelected(node)) {
        if (node.children?.length) {
          components.push(...this.buildPayloadComponents(node.children));
        }
        continue;
      }

      if (node.children?.length && this.isSubtreeFullyMappedToParent(node)) {
        components.push({
          componentId: node.key as string | number,
          actions: Array.isArray(node.data?.assignedActions) ? [...node.data.assignedActions] : []
        });
        continue;
      }

      if (node.children?.length) {
        components.push(...this.collectSelectedDescendants(node.children));
        continue;
      }

      components.push({
        componentId: node.key as string | number,
        actions: Array.isArray(node.data?.assignedActions) ? [...node.data.assignedActions] : []
      });
    }

    return components;
  }

  private normalizeSelectedParentBranches(nodes: TreeNode[]): void {
    const traverse = (tree: TreeNode[]) => {
      for (const node of tree) {
        if (this.isNodeSelected(node) && node.children?.length) {
          this.syncDescendantActionsToNode(node);
        }
        if (node.children?.length) {
          traverse(node.children);
        }
      }
    };

    traverse(nodes);
  }

  private collectSelectedDescendants(nodes: TreeNode[]): { componentId: string | number; actions: string[] }[] {
    const components: { componentId: string | number; actions: string[] }[] = [];
    for (const node of nodes) {
      if (this.isNodeSelected(node)) {
        components.push({
          componentId: node.key as string | number,
          actions: Array.isArray(node.data?.assignedActions) ? [...node.data.assignedActions] : []
        });
      }
      if (node.children?.length) {
        components.push(...this.collectSelectedDescendants(node.children));
      }
    }
    return components;
  }

  private isSubtreeFullyMappedToParent(node: TreeNode): boolean {
    if (!node.children?.length || !this.isNodeSelected(node)) {
      return false;
    }

    const descendants = this.getDescendants(node);
    if (!descendants.length) {
      return true;
    }

    const parentActions = Array.isArray(node.data?.assignedActions) ? node.data.assignedActions : [];
    return descendants.every((descendant) => {
      if (!this.isNodeSelected(descendant)) {
        return false;
      }

      const expectedActions = this.projectActionsToNode(parentActions, descendant);
      const assignedActions = Array.isArray(descendant.data?.assignedActions) ? descendant.data.assignedActions : [];
      return this.areActionsEqual(expectedActions, assignedActions);
    });
  }

  private syncDescendantActionsToNode(node: TreeNode): void {
    const parentActions = Array.isArray(node.data?.assignedActions) ? node.data.assignedActions : [];
    const applyToChildren = (children: TreeNode[]) => {
      for (const child of children) {
        this.selectNode(child);
        if (child.data) {
          child.data.hasAccess = true;
          child.data.assignedActions = this.projectActionsToNode(parentActions, child);
        }
        if (child.children?.length) {
          applyToChildren(child.children);
        }
      }
    };

    if (node.children?.length) {
      applyToChildren(node.children);
    }
  }

  private getDescendants(node: TreeNode): TreeNode[] {
    const descendants: TreeNode[] = [];
    const collect = (current: TreeNode) => {
      if (!current.children?.length) return;
      for (const child of current.children) {
        descendants.push(child);
        collect(child);
      }
    };
    collect(node);
    return descendants;
  }

  private projectActionsToNode(sourceActions: string[], targetNode: TreeNode): string[] {
    const allowed = new Set<string>(Array.isArray(targetNode.data?.availableActions) ? targetNode.data.availableActions : []);
    return sourceActions.filter((action) => allowed.has(action));
  }

  private areActionsEqual(left: string[], right: string[]): boolean {
    const leftSet = new Set(left);
    const rightSet = new Set(right);
    if (leftSet.size !== rightSet.size) {
      return false;
    }

    for (const value of leftSet) {
      if (!rightSet.has(value)) {
        return false;
      }
    }
    return true;
  }

}
