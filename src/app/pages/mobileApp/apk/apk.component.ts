import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-apk',
  imports: [CommonModule],
  templateUrl: './apk.component.html',
  styleUrl: './apk.component.scss'
})
export class ApkComponent {
  private utilityService = inject(UtilityService);
  isDownloading = false;

  downloadApp(): void {
    this.isDownloading = true;
    this.utilityService.downloadApkFile();
    this.utilityService.openSnackBar('Download started! Check your downloads folder.', 'OK');
    setTimeout(() => this.isDownloading = false, 3000);
  }
}