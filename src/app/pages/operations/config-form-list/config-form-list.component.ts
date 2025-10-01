import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ActionToolbarComponent } from '@/shared/action-toolbar.component';
import { GlobalSearchComponent } from '@/shared/global-search.component';
import { MasterDataService } from '@/pages/booking-request/services/master-data.service';
import { FORM_FIELD_LABELS } from '@/shared/constant-data';

@Component({
  selector: 'app-config-form-list',
  templateUrl: './config-form-list.component.html',
  styleUrls: ['./config-form-list.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, ActionToolbarComponent, FormsModule, GlobalSearchComponent]
})
export class ConfigFormListComponent implements OnInit {
  onSearch(term: string) {
    this.searchTerm = term;
  }
  configList: any[] = [];
  searchTerm: string = '';
  filteredConfigList(): any[] {
    if (!this.searchTerm?.trim()) return this.configList;
    const term = this.searchTerm.trim().toLowerCase();
    return this.configList.filter(cfg => {
      const fieldLabel = this.getLabel(cfg)?.toLowerCase() || '';
      const label = (cfg.label || '').toLowerCase();
      return fieldLabel.includes(term) || label.includes(term);
    });
  }
  expandedIndex: number | null = null;
  selectedConfig: any = null;
  selectConfig(config: any): void {
    this.selectedConfig = config;
  }
  
  constructor(private masterDataService: MasterDataService, private router: Router) {}

  ngOnInit(): void {
    this.fetchConfigList();
  }

  fetchConfigList(): void {
    this.masterDataService.getConfigFormList({}).subscribe({
      next: (data: any) => {
        this.configList = data?.data?.data || [];
        console.log('configList:', this.configList); // Debug log
      },
      error: () => {
      }
    });
  }


  editData(row: any): void {
    if (!row) {
      // Show a message or snack bar if desired
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/config-form'], {
      state: {
        initialConfig: selected,
        returnUrl: this.router.url
      }
    });
  }

  createConfig(): void {
    this.router.navigate(['/operations/config-form']);
  }

  readableCondition(condition: any): string {
    // Simple readable string for condition tree
    if (!condition) return '';
    if (condition.operator && Array.isArray(condition.rules)) {
      return `${condition.operator} [${condition.rules.map((res:any) => this.readableCondition(res)).join(', ')}]`;
    }
    if (condition.field) {
      return `${condition.field} ${condition.operator} ${Array.isArray(condition.value) ? condition.value.join(', ') : condition.value}`;
    }
    return JSON.stringify(condition);
  }

  isArray(val: any): boolean {
    return Array.isArray(val);
  }

  getLabel(config: any): string {
    const formType = config.formName || 'BookingForm';
    const key = config.key;
    return FORM_FIELD_LABELS[formType]?.[key] || key;
  }

  getConditionLabel(formType: string, key: string): string {
    return FORM_FIELD_LABELS[formType]?.[key] || key;
  }

  toggleExpand(index: number): void {
    this.expandedIndex = this.expandedIndex === index ? null : index;
  }
}
