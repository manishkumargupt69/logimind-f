// master/config/master-configs.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabViewModule } from 'primeng/tabview';
import { ActivatedRoute } from '@angular/router';

import { SystemLevelComponent } from '../system-level/system-level.component';
import { ConfigFormListComponent } from '../../../operations/config-form-list/config-form-list.component';
import { LanguageComponent } from '../language/language.component';
import {ProcessLevelComponent} from '../process-level/process-level.component';
import { FinancialYearComponent } from "../financial-year/financial-year.component";
import { ChargeHierarchyComponent } from '../charge-hierarchy/charge-hierarchy.component';
import {StatusManagementComponent} from '../../process/status-management/status-management.component';
import {RoleBasedDataSecurityComponent} from '../role-based-data-security/role-based-data-security.component';
import { TransactionComponent } from '../transaction/transaction.component';
import { WorkEngineComponent } from '../../org/work-engine/work-engine.component';
import { ChangeLogConfigurationComponent } from '../change-log-configuration/change-log-configuration.component';


interface MasterTab {
  title: string;
  selector: string;
  component: any;
  loaded?: boolean;
}

@Component({
  selector: 'app-master-configs',
  standalone: true,
  imports: [
    CommonModule,
    TabViewModule,
    SystemLevelComponent,
    ConfigFormListComponent,
    LanguageComponent,
    ProcessLevelComponent,
    FinancialYearComponent,
    ChargeHierarchyComponent,
    StatusManagementComponent,
    RoleBasedDataSecurityComponent,
    TransactionComponent,
    WorkEngineComponent,
    ChangeLogConfigurationComponent
],
  templateUrl: './master-configs.component.html',
  styleUrl: './master-configs.component.scss'
})
export class MasterConfigsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  
  activeTabIndex: number = 0;
  moduleName = '';
  componentName = '';

  // Define tabs array
  masterTabs: MasterTab[] = [
    { title: 'System Parameters', selector: 'system-level', component: SystemLevelComponent, loaded: false },
    { title: 'Form Configs', selector: 'config-form', component: ConfigFormListComponent, loaded: false },
    { title: 'Language', selector: 'language', component: LanguageComponent, loaded: false },
    { title: 'Process Parameters', selector: 'process-level', component: ProcessLevelComponent, loaded: false },
    { title: 'Financial Year', selector: 'financial-year', component: FinancialYearComponent, loaded: false },
    { title: 'Charge Hierarchy', selector: 'charge-hierarchy', component: ChargeHierarchyComponent, loaded: false },
    { title: 'Status Management', selector: 'status-management', component: StatusManagementComponent, loaded: false },
    { title: 'Role Based Data Security', selector: 'role-based-data-security', component: RoleBasedDataSecurityComponent, loaded: false },
    { title: 'Transaction', selector: 'transaction', component: TransactionComponent, loaded: false },
    { title: 'Work Engine', selector: 'work-engine', component: WorkEngineComponent, loaded: false },
    { title: 'Change Log Configuration', selector: 'change-log-configuration', component: ChangeLogConfigurationComponent, loaded: false }
  ];

  ngOnInit(): void {    
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || 'Master';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    // Load saved tab index from localStorage or default to 0
    const savedTabIndex = localStorage.getItem('masterConfigActiveTab');
    this.activeTabIndex = savedTabIndex ? parseInt(savedTabIndex, 10) : 0;
    
    // Ensure index is valid
    if (this.activeTabIndex < 0 || this.activeTabIndex >= this.masterTabs.length) {
      this.activeTabIndex = 0;
    }

    // Load the active tab
    if (this.masterTabs.length > 0) {
      this.masterTabs[this.activeTabIndex].loaded = true;
    }
  }

  onTabChange(event: any) {
    console.log('Tab changed to index:', event.index); // Debug log
    const index = event.index;
    if (index >= 0 && index < this.masterTabs.length) {
      this.masterTabs[index].loaded = true;
      // Save active tab index to localStorage
      localStorage.setItem('masterConfigActiveTab', index.toString());
      this.activeTabIndex = index;
    }
  }
}