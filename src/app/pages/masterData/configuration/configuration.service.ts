import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';

@Injectable({
  providedIn: 'root'
})
export class ConfigurationService {
  private readonly apiClient = inject(ApiClientService);
}
