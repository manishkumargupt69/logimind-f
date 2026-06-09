import { Component, Input, Output, EventEmitter, OnInit, OnChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
    selector: 'app-serial-no-dialog',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    template: `
        <div *ngIf="visible" class="modal-backdrop">
            <div class="serial-popup">
                <div class="serial-popup-header">
                    <span>{{ title }}</span>
                    <span class="close-btn" (click)="close()">&times;</span>
                </div>
                <form [formGroup]="serialForm" class="serial-popup-body">
                    <div class="serial-info">
                        Enter serial numbers as singles or ranges. Total must match <span>{{ serialQty }}</span>.
                    </div>
                    <div class="serial-actions" *ngIf="!readonly">
                        <button type="button" (click)="addSingleEntry()">+ {{ translationService.translate('buttons.single', 'Single') }}</button>
                        <button type="button" (click)="addRangeEntry()">+ {{ translationService.translate('buttons.range', 'Range') }}</button>
                        <button type="button" (click)="activateRandomMode()">+ {{ translationService.translate('buttons.random', 'Random') }}</button>
                    </div>
                    <div formArrayName="entries">
                        <div *ngFor="let entry of serialEntryControls; let idx = index" [formGroupName]="idx"
                            [ngClass]="{'serial-row': true, 'single': entry.value.type === 'SINGLE'}">
                            <ng-container *ngIf="randomMode">
                                <input class="serial-input serial-input-random" formControlName="value" placeholder="Serial No"
                                    [attr.tabindex]="idx+1"
                                    (keydown.enter)="focusNextRandom(idx)" [readonly]="readonly" />
                            </ng-container>
                            <ng-container *ngIf="!randomMode">
                                <ng-container *ngIf="entry.value.type === 'SINGLE'">
                                    <span class="serial-label">Single<span *ngIf="entry.value.value && entry.value.value !== ''" class="range-count"> (1)</span></span>
                                    <input class="serial-input" formControlName="value" placeholder="Serial No" [readonly]="readonly" />
                                    <button *ngIf="!readonly" type="button" class="icon-btn" (click)="removeSerialEntry(idx)"><i class="pi pi-trash mr-1"></i></button>
                            </ng-container>
                                <ng-container *ngIf="entry.value.type === 'RANGE'">
                                    <span class="serial-label">Range<span *ngIf="isValidRange(entry.value.from, entry.value.to)" class="range-count"> ({{ entry.value.to - entry.value.from + 1 }})</span></span>
                                    <input class="serial-input" formControlName="from" placeholder="From" [readonly]="readonly" />
                                    <input class="serial-input" formControlName="to" placeholder="To" [readonly]="readonly" />
                                    <button *ngIf="!readonly" type="button" class="icon-btn" (click)="removeSerialEntry(idx)"><i class="pi pi-trash mr-1"></i></button>
                                </ng-container>
                            </ng-container>
                        </div>
                    </div>
                    <div class="serial-total"
                        [ngClass]="{valid: getSerialCount() === serialQty, invalid: getSerialCount() !== serialQty}">
                        Count: {{ getSerialCount() }} / {{ serialQty }}
                        <span *ngIf="serialError" class="ml-2">{{ serialError }}</span>
                    </div>
                </form>
                <div class="serial-popup-footer" *ngIf="!readonly">
                    <button type="button" class="btn-delete" (click)="onDeleteAll()">{{ translationService.translate('buttons.delete', 'Delete') }}</button>
                    <div style="display: flex; gap: 10px;">
                        <button type="button" class="btn-cancel" (click)="close()">{{ translationService.translate('buttons.cancel', 'Cancel') }}</button>
                        <button type="button" class="btn-save" [disabled]="getSerialCount() !== serialQty" (click)="save()">{{ translationService.translate('buttons.save', 'Save') }}</button>
                    </div>
                </div>
            </div>
        </div>
`,
    styleUrls: ['./serialNo-dialog.component.scss']
})
export class SerialNoDialogComponent implements OnInit, OnChanges {
    readonly translationService = inject(TranslationService);
    @Input() visible: boolean = false;
    @Input() title: string = 'Serial Number Entry';
    @Input() serialQty: number = 0;
    @Input() initialSerials: string[] = [];
    @Input() readonly: boolean = false;
    @Output() onClose = new EventEmitter<void>();
    @Output() onSave = new EventEmitter<string[]>();

    serialForm: FormGroup;
    randomMode: boolean = false;
    serialError: string = '';

    constructor(private fb: FormBuilder) {
        this.serialForm = this.fb.group({ entries: this.fb.array([]) });
    }

    get serialEntryControls() {
        return (this.serialForm.get('entries') as FormArray)?.controls || [];
    }

    ngOnInit() {
        this.resetForm();
    }

    ngOnChanges() {
        this.resetForm();
    }

    onDeleteAll() {
        const arr = this.serialForm.get('entries') as FormArray;
        arr.clear();
        arr.push(this.createSerialEntry('RANGE'));
        this.serialError = '';
    }

    resetForm() {
        this.serialForm = this.fb.group({ entries: this.fb.array([]) });
        this.randomMode = false;
        const arr = this.serialForm.get('entries') as FormArray;
        if (this.initialSerials && this.initialSerials.length) {
            this.initialSerials.forEach(s => arr.push(this.createSerialEntry('SINGLE')));
            arr.controls.forEach((ctrl, idx) => ctrl.patchValue({ value: this.initialSerials[idx] }));
        } else {
            // By default, open one range entry
            arr.push(this.createSerialEntry('RANGE'));
        }
        this.serialError = '';
    }

    isValidRange(from: any, to: any): boolean {
        const fromNum = Number(from);
        const toNum = Number(to);
        return !isNaN(fromNum) && !isNaN(toNum) && toNum >= fromNum && from !== '' && to !== '';
    }

    addSingleEntry() {
        if (this.randomMode) {
            this.randomMode = false;
            const arr = this.serialForm.get('entries') as FormArray;
            arr.clear();
        }
        const arr = this.serialForm.get('entries') as FormArray;
        arr.push(this.createSerialEntry('SINGLE'));
    }

    addRangeEntry() {
        if (this.randomMode) {
            this.randomMode = false;
            const arr = this.serialForm.get('entries') as FormArray;
            arr.clear();
        }
        const arr = this.serialForm.get('entries') as FormArray;
        arr.push(this.createSerialEntry('RANGE'));
    }

    removeSerialEntry(idx: number) {
        if (this.randomMode) return;
        const arr = this.serialForm.get('entries') as FormArray;
        arr.removeAt(idx);
    }

    activateRandomMode() {
        this.randomMode = true;
        const arr = this.serialForm.get('entries') as FormArray;
        arr.clear();
        for (let i = 0; i < this.serialQty; i++) {
            arr.push(this.fb.group({ type: 'SINGLE', value: '' }));
        }
        setTimeout(() => {
            const firstInput = document.querySelector('.serial-input-random');
            if (firstInput) (firstInput as HTMLElement).focus();
        }, 50);
    }

    focusNextRandom(idx: number) {
        const next = document.querySelectorAll('.serial-input-random')[idx + 1] as HTMLElement;
        if (next) {
            next.focus();
        }
    }

    createSerialEntry(type: 'SINGLE' | 'RANGE'): FormGroup {
        if (type === 'SINGLE') {
            return this.fb.group({ type: 'SINGLE', value: '' });
        } else {
            return this.fb.group({ type: 'RANGE', from: '', to: '' });
        }
    }

    getSerialCount(): number {
        return this.generateSerials().length;
    }

    generateSerials(): string[] {
        const arr = this.serialForm.get('entries') as FormArray;
        const serials: string[] = [];
        arr.controls.forEach((ctrl: any) => {
            const val = ctrl.value;
            if (val.type === 'SINGLE' && val.value !== '' && val.value !== null) {
                serials.push(String(val.value));
            }
            if (val.type === 'RANGE' && val.from !== '' && val.to !== '' && !isNaN(+val.from) && !isNaN(+val.to)) {
                const from = +val.from;
                const to = +val.to;
                if (from <= to) {
                    for (let i = from; i <= to; i++) {
                        serials.push(String(i));
                    }
                }
            }
        });
        return serials;
    }

    close() {
        this.onClose.emit();
        this.resetForm();
    }

    save() {
        const serials = this.generateSerials().map((s: any) => String(s));
        if (serials.length !== this.serialQty) {
            this.serialError = `Serial count must be exactly ${this.serialQty}`;
            return;
        }
        // Check for duplicates
        const uniqueSerials = new Set(serials);
        if (uniqueSerials.size !== serials.length) {
            this.serialError = 'Duplicate serial numbers detected.';
            return;
        }
        this.onSave.emit(serials);
        this.resetForm();
    }
}
