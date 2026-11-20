import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// Shared components
import { ActionToolbarComponent } from './action-toolbar.component';
import { ColumnSettingsComponent } from './ColumnSetting.component';
import { ExportButtonsComponent } from './export-button.component';
import { GlobalSearchComponent } from './global-search.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActionToolbarComponent,
    ColumnSettingsComponent,
    ExportButtonsComponent,
    GlobalSearchComponent,
  ],
  exports: [
    ActionToolbarComponent,
    ColumnSettingsComponent,
    ExportButtonsComponent,
    GlobalSearchComponent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
  ]
})
export class SharedModule {} 