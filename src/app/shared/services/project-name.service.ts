import { Injectable, inject } from '@angular/core';
import { MasterDataService } from '@/pages/booking-request/services/master-data.service';

@Injectable({ providedIn: 'root' })
export class ProjectNameService {
  private masterDataService = inject(MasterDataService);
  private _projectName = 'LOGIMIND';
  private _loaded = false;

  get projectName() {
    return this._projectName;
  }

  loadProjectName(): Promise<string> {
    if (this._loaded) return Promise.resolve(this._projectName);
   const payload = { filters: { codeType: 'WebsiteName' } };
    return new Promise((resolve) => {
      this.masterDataService.getQuickCode(payload).subscribe({
        next: (res) => {
          const name = res?.data?.data[0]?.codeValue;
          this._projectName = name && name.trim() ? name : 'LOGIMIND';
          this._loaded = true;
          resolve(this._projectName);
        },
        error: () => {
          this._projectName = 'LOGIMIND';
          this._loaded = true;
          resolve(this._projectName);
        }
      });
    });
  }
}
