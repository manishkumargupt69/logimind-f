import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MASTER_REGISTRY } from '../master-registry';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from '@/shared/dynamic-form/dynamic-form.component';
import { SkillService } from '../services/skill.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
    selector: 'app-skill-form',
    standalone: true,
    imports: [CommonModule, DynamicFormComponent],
    templateUrl: './skill-form.component.html'
})
export class SkillFormComponent implements OnInit {
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private skillService = inject(SkillService);
    private utilityService = inject(UtilityService);

    readonly fields = signal<any[]>([]);
    readonly masterType = 'skill';
    readonly isAddMode = signal(false);
    readonly isEditMode = signal(false);
    readonly isViewMode = signal(false);
    readonly initialValue = signal<any>({});

    constructor() {
        const nav: any = this.router.getCurrentNavigation();
        if (nav?.extras?.info) {
            const initVal = nav.extras.info['initialValue'] || {};
            this.initialValue.set(initVal);
            const viewOnly = !!nav.extras.info['viewOnly'];
            this.isViewMode.set(viewOnly);
            const isAdd = !initVal || !Object.keys(initVal).length;
            this.isAddMode.set(isAdd);
            this.isEditMode.set(!isAdd && !viewOnly);
        }
    }

    ngOnInit() {
        const path = this.route.snapshot.url[this.route.snapshot.url.length - 1]?.path;
        if (path === 'create') {
            this.isAddMode.set(true);
            this.isEditMode.set(false);
            this.isViewMode.set(false);
        } else if (path === 'view') {
            this.isAddMode.set(false);
            this.isEditMode.set(false);
            this.isViewMode.set(true);
        } else if (path === 'edit') {
            this.isAddMode.set(false);
            this.isEditMode.set(true);
            this.isViewMode.set(false);
        }

        // 1. Identify the Master Type
        const config = MASTER_REGISTRY[this.masterType] || [];

        // 2. Grab the config
        this.fields.set(config);
    }

    onFormSubmit(payload: any) {
        if (this.isAddMode()) {
            this.skillService.addSkill(payload).subscribe({
                next: () => {
                    this.utilityService.showSuccess('Skill created successfully');
                    this.router.navigate(['/master/skill']);
                },
                error: (err) => {
                    console.error(err);
                    this.utilityService.showError(err?.error?.message || 'Error creating skill');
                }
            });
        } else {
            const id = this.initialValue().id;
            this.skillService.updateSkill(id, payload).subscribe({
                next: () => {
                    this.utilityService.showSuccess('Skill updated successfully');
                    this.router.navigate(['/master/skill']);
                },
                error: (err) => {
                    console.error(err);
                    this.utilityService.showError(err?.error?.message || 'Error updating skill');
                }
            });
        }
    }
}
