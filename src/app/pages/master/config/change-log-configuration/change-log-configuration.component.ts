import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { debounceTime, Subject } from 'rxjs';
import { DropdownModule } from 'primeng/dropdown';
import { TreeModule } from 'primeng/tree';
import { ButtonModule } from 'primeng/button';
import { TreeNode } from 'primeng/api';
import { OrgService } from '../../org/org.service';
import { UtilityService } from '@/layout/service/utility.service';
import { forkJoin, catchError } from 'rxjs';

@Component({
  selector: 'app-change-log-configuration',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DropdownModule, TreeModule, ButtonModule],
  templateUrl: './change-log-configuration.component.html',
  styleUrl: './change-log-configuration.component.scss'
})

export class ChangeLogConfigurationComponent implements OnInit {
  tableSettings: { tableName: string }[] = [];
  settingsTree: TreeNode[] = [];
  selectedSettings: TreeNode[] = [];
  filteredTableSettings: { tableName: string }[] = [];
  private tableSearch$ = new Subject<string>();
  form!: FormGroup;

  private orgService = inject(OrgService);
  private utilityService = inject(UtilityService);
  private fb = inject(FormBuilder);

  ngOnInit(): void {
    this.form = this.fb.group({
      table: [null, Validators.required],
      tree: [[]]
    });
    this.form.get('table')?.valueChanges.subscribe(val => {
      this.onTableSettingChange({ value: val });
    });
    this.tableSearch$.pipe(debounceTime(100)).subscribe(search => {
      this.onTableDropdownFilter({ filter: search });
    });
    this.onTableDropdownFilter({ filter: '' });
  }

  onReset(): void {
    this.form.reset();
    this.settingsTree = [];
    this.selectedSettings = [];
    // this.onTableDropdownFilter({ filter: '' });
  }

  /** TYPEAHEAD SEARCH FOR DROPDOWN (calls API) */
  onTableDropdownFilter(event: any) {
    const search = (event?.filter || '').trim();
    const payload: any = { select: { tableName: true }, sortBy: 'tableName', sortOrder: 'asc', page: 1, limit: 10 };
    if (search) payload.filters = { tableName: { contains: search } };
    this.orgService.getTableSettings(payload).subscribe((res: any) => {
      let data = Array.isArray(res?.data) ? res.data : res?.data?.items || res?.data?.data || [];
      this.tableSettings = data.map((i: any) => ({ tableName: i.tableName }));
      this.filteredTableSettings = [...this.tableSettings];
    });
  }

  /** WHEN USER SELECTS TABLE IN DROPDOWN */
  onTableSettingChange(event: any) {
    const tableName = event.value;
    if (!tableName) {
      this.onReset();
      return;
    }
    const effectivePayload = { tableName };
    const configPayload = { filters: { tableName } };
    forkJoin([
      this.orgService.getEffectiveTableSettings(effectivePayload),
      this.orgService.getConfig(configPayload)
    ]).pipe(
        catchError(() => {
          this.onReset();
          return [];
        })
      )
      .subscribe(([eff, conf]: any) => {
        const settings = eff?.data?.settings ?? [];
        const logFields = this.extractLogFields(conf?.data);
        this.settingsTree = this.buildSettingsTree(settings);
        this.selectedSettings = this.mapLogFieldsToTree(this.settingsTree, logFields);
        this.form.get('tree')?.setValue(this.selectedSettings);
        this.onTableDropdownFilter({ filter: '' });
      });
  }


  /** Extract logFields irrespective of backend response structure */
  private extractLogFields(data: any): any[] {
    if (!data) return [];

    if (Array.isArray(data)) return data[0]?.logFields || [];
    if (Array.isArray(data?.data)) return data.data[0]?.logFields || [];
    if (Array.isArray(data?.items)) return data.items[0]?.logFields || [];
    if (Array.isArray(data?.logFields)) return data.logFields;

    return [];
  }

  /** TREE BUILDER */
  private buildSettingsTree(settings: any[]): TreeNode[] {
    return settings.map(item => ({
      label: item.headerName,
      key: item.field,
      data: item,
      children: item.isNested ? item.nestedHeaders?.map((n: any) => ({
        label: n.headerName,
        key: n.field,
        data: n,
        children: []
      })) : []
    }));
  }

  /** MATCH & AUTO-TICK TREE NODES FROM SAVED CONFIG */
  private mapLogFieldsToTree(tree: TreeNode[], logFields: any[]): TreeNode[] {
    const selected: TreeNode[] = [];

    const logFieldMap = logFields.reduce((acc: any, f: any) => {
      acc[f.field] = f;
      return acc;
    }, {});

    const traverse = (node: TreeNode) => {
      const saved = logFieldMap[node.data.field];
      if (saved && !node.children?.length) {
        selected.push(node);
      }
      if (node.children?.length) {
        const savedChildren = saved?.nestedHeaders?.map((c: any) => c.field) || [];
        node.children.forEach(child => {
          if (savedChildren.includes(child.data.field)) selected.push(child);
        });
        const allChildrenSelected =
          node.children.every(child => selected.includes(child));
        if (allChildrenSelected && savedChildren.length > 0) {
          selected.push(node);
        }
      }
      node.children?.forEach(child => traverse(child));
    };
    tree.forEach(n => traverse(n))
    return selected;
  }


  /** SELECT PARENT → AUTO SELECT CHILD */

  onNodeSelect(event: any) {
    this.toggleChildNodes(event.node, true);
    this.form.get('tree')?.setValue(this.selectedSettings);
  }

  onNodeUnselect(event: any) {
    this.toggleChildNodes(event.node, false);
    this.form.get('tree')?.setValue(this.selectedSettings);
  }

  /** UTILITY FOR NODE TICK/UNTICK */
  private toggleChildNodes(node: TreeNode, state: boolean) {
    node.children?.forEach(child => {
      const exists = this.selectedSettings.includes(child);
      if (state && !exists) this.selectedSettings = [...this.selectedSettings, child];
      if (!state && exists) this.selectedSettings = this.selectedSettings.filter(n => n !== child);
      this.toggleChildNodes(child, state);
    });
  }

  /** BUILD PAYLOAD — EVEN IF ONLY ONE CHILD IS SELECTED */
  private buildLogFields(nodes: TreeNode[]): any[] {
    return nodes.flatMap(node => {
      const isTicked = this.selectedSettings.includes(node);

      // handle nested
      if (node.children?.length) {
        const selectedChildren = node.children.filter(c => this.selectedSettings.includes(c));
        if (!selectedChildren.length) return [];

        return {
          field: node.data.field,
          headerName: node.data.headerName,
          isNested: true,
          nestedHeaders: selectedChildren.map(c => ({
            field: c.data.field,
            headerName: c.data.headerName
          }))
        };
      }
      return isTicked
        ? { field: node.data.field, headerName: node.data.headerName, isNested: false }
        : [];
    });
  }

  /** SAVE FINAL PAYLOAD */
  onSubmit(): void {
    if (this.form.invalid) return;
    const tableName = this.form.get('table')?.value;
    const logFields = this.buildLogFields(this.settingsTree);
    const payload = { tableName, logFields };
    this.orgService.addConfig(payload).subscribe(
      (res: any) => {
        this.utilityService.showSuccess(res?.message);
        this.onReset();
      },
      err => this.utilityService.showError(err?.error?.message || 'Failed to save settings. Please try again.')
    );
  }
}
