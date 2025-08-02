import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { MasterService } from '../../master.service';
@Component({
  selector: 'app-article',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './article.component.html',
  styleUrl: './article.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ArticleComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
quick: { articleCategory?: any[], articleLocation?: any[] } = {};
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };

  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'article') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'article') {
        this.handleFormCancel();
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = payload;
    this.getData(payload);
  }

getData(payload: any) {
  const apiPayload = {
    page: payload.page,
    limit: payload.limit,
    ...(payload.search ? { search: { name: payload.search } } : {})
  };

  this.itemService.getArticle(apiPayload).subscribe(response => {
    this.rowData = response?.data?.data || [];
    this.totalItems = response?.data?.totalRecords || 0;
  });
  this.masterService.getOptions('quick/search-generalCode', {
    filters: { codeType: 'Article Category' },
    select: { codeValue: true },
      limit: 10000  
  }).subscribe(response => {
    this.quick.articleCategory = response?.data?.data || [];
  });
  this.masterService.getOptions('quick/search-generalCode', {
    filters: { codeType: 'Article Location' },
    select: { codeValue: true },
          limit: 10000  

  }).subscribe(response => {
    this.quick.articleLocation = response?.data?.data || [];
  });
}

  async addData() {
    this.router.navigate(['/master/item/article/article-form'], {
      info: {
        master: 'article',
        initialValue: {},
        options: { quick: this.quick },
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['/master/item/article/article-form'], {
      info: {
        master: 'article',
        initialValue: selected,
        options: { quick: this.quick },
        returnUrl: this.router.url
      }
    });
  }

confirmDelete(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} article(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.itemService.deleteArticle(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Article(s) deleted successfully.');
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting article(s).');
        }
      });
    }
  });
}

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.itemService.updateArticle(id, payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/article']);
        }
      });
    } else {
      // Add
      this.itemService.addArticle(payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/article']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/item/article']);
  }

}
