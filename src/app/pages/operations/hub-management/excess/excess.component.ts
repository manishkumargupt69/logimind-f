import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, signal } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { BayTransferFormComponent, BayTransferPrefillData, TransferGhuItem } from '../baytransfer/bay-transfer-form.component';
import { HubBayTypeListBase } from '../hub-bay-type-list.base';
import { EXCESS_HUB_CN_INV_ACTIVITY_TYPES } from '../hub.service';

export interface HubCnInvExcessTransaction {
    id?: string;
    hubCNInvId?: string;
    packageNumber?: string;
    weight?: number;
    volume?: number;
    activityType?: string;
    remarks?: string;
    goodsValue?: number;
    bayNumber?: {
        id?: string;
        bayNumber?: string;
    };
}

export interface HubCnInvExcessRow {
    id?: string;
    gcId?: string;
    docNumber?: string;
    gcNumber?: string;
    cnNumber?: string;
    transactions?: HubCnInvExcessTransaction[];
}

@Component({
    selector: 'app-excess',
    standalone: true,
    imports: [CommonModule, MasterListComponent, DialogModule, BayTransferFormComponent],
    templateUrl: './excess.component.html',
    styleUrl: './excess.component.scss',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExcessComponent extends HubBayTypeListBase {
    private readonly translationService = inject(TranslationService);
    private readonly utilityService = inject(UtilityService);

    readonly t = this.translationService.translate.bind(this.translationService);

    protected override readonly activityTypes = EXCESS_HUB_CN_INV_ACTIVITY_TYPES;

    readonly selectedRows = signal<HubCnInvExcessRow[]>([]);
    readonly showTransferModal = signal<boolean>(false);
    readonly transferPrefillData = signal<BayTransferPrefillData | null>(null);

    onSelectionChange(selection: unknown): void {
        this.selectedRows.set(this.normalizeSelectedRows(selection));
    }

    openTransferModal(selection?: unknown): void {
        const rows = selection !== undefined ? this.normalizeSelectedRows(selection) : this.selectedRows();

        if (!rows.length) {
            this.utilityService.showWarn(this.t('errorMessages.selectAtLeastOneRecord', 'Please select at least one record.'));
            return;
        }

        const prefill = this.buildTransferPrefill(rows);
        if (!prefill.items.length) {
            this.utilityService.showWarn(this.t('errorMessages.noTransferableExcessItems', 'No excess SKU transactions found in the selected record(s).'));
            return;
        }

        this.transferPrefillData.set(prefill);
        this.showTransferModal.set(true);
    }

    onTransferDialogVisibleChange(visible: boolean): void {
        if (!visible) {
            this.closeTransferModal();
        }
    }

    closeTransferModal(): void {
        this.showTransferModal.set(false);
        this.transferPrefillData.set(null);
    }

    onTransferCompleted(): void {
        this.closeTransferModal();
        this.selectedRows.set([]);
        this.getData(this.lastPayload);
    }

    private normalizeSelectedRows(selection: unknown): HubCnInvExcessRow[] {
        if (!selection) {
            return [];
        }
        return Array.isArray(selection) ? (selection.filter(Boolean) as HubCnInvExcessRow[]) : [selection as HubCnInvExcessRow];
    }

    private buildTransferPrefill(rows: HubCnInvExcessRow[]): BayTransferPrefillData {
        const items: Partial<TransferGhuItem>[] = [];

        for (const row of rows) {
            const cnId = String(row.gcId || row.id || '');
            const gcNumber = String(row.docNumber || row.gcNumber || row.cnNumber || cnId);
            const transactions = Array.isArray(row.transactions) ? row.transactions : [];

            for (const tx of transactions) {
                const packageNo = String(tx.packageNumber || '').trim();
                if (!packageNo && !tx.id) {
                    continue;
                }
                const bayLabel = tx.bayNumber?.bayNumber ? String(tx.bayNumber.bayNumber) : '';
                const description = [bayLabel, tx.remarks || tx.activityType || ''].filter(Boolean).join(' - ');

                items.push({
                    id: String(tx.id || `${cnId}-${packageNo}`),
                    cnId,
                    gcNumber,
                    ghuName: packageNo || String(tx.id || ''),
                    ghuDescription: description,
                    quantity: 1,
                    weight: Number(tx.weight ?? 0),
                    goodsValue: Number(tx.goodsValue ?? 0),
                    selected: true
                });
            }
        }

        return { items };
    }
}
