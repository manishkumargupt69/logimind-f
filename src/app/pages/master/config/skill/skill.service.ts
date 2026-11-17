import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { MASTER_ADMIN_SKILL } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class SkillService {
  private readonly apiClient = inject(ApiClientService);

  getSkillDetails(id: string): Observable<any> {
    const payload = {
      include: {
        itemGroup: true,
        workGroup: {
          select: {
            id: true,
            itemGroupName: true,
            nameCode: true
          }
        },
        details: {
          include: {
            itemSubGroup: true,
            workSubGroup: {
              select: {
                id: true,
                itemSubGroupName: true,
                nameCode: true
              }
            },
            skillSets: {
              include: {
                skillSet: true
              }
            }
          }
        }
      }
    };
    return this.apiClient.post<any>(`${MASTER_ADMIN_SKILL.GET_DETAIL}/${id}`, payload);
  }

  addSkill(payload: any): Observable<any> {
    return this.apiClient.post<any>(MASTER_ADMIN_SKILL.ADD, payload);
  }

  updateSkill(id: string, payload: any): Observable<any> {
    return this.apiClient.put<any>(`${MASTER_ADMIN_SKILL.UPDATE}/${id}`, payload);
  }
}
