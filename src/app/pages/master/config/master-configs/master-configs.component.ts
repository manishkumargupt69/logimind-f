// master/config/master-configs.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabViewModule } from 'primeng/tabview';
import { ActivatedRoute } from '@angular/router';

import { SystemLevelComponent } from '../system-level/system-level.component';
import { ConfigFormComponent } from '../../../operations/config-form/config-form.component';
import { LanguageComponent } from '../language/language.component';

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
    ConfigFormComponent,
    LanguageComponent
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
    { title: 'Form Configs', selector: 'config-form', component: ConfigFormComponent, loaded: false },
    { title: 'Language', selector: 'language', component: LanguageComponent, loaded: false },
  ];

  ngOnInit(): void {
    console.log('Master Tabs:', this.masterTabs); // Debug log
    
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