import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DEPS_Type, SerialOption } from '../../../deps.model';

export interface DepsIncidentFormOptions {
  isReadOnly?: boolean;
  totalCnPackages?: number;
  defaultStatus?: string;
}

/** Parses backend datetime strings (including space-separated timestamps) into Date instances. */
export function parseIncidentDate(value: unknown, fallbackToNow: boolean = false): Date | null {
  if (!value) {
    return fallbackToNow ? new Date() : null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? (fallbackToNow ? new Date() : null) : value;
  }
  const raw = String(value).trim();
  if (!raw) {
    return fallbackToNow ? new Date() : null;
  }
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) ? raw.replace(' ', 'T') : raw;
  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  const fallback = new Date(raw);
  return !Number.isNaN(fallback.getTime()) ? fallback : (fallbackToNow ? new Date() : null);
}

/** Extracts selectable package serial options from CN shipment details and existing incident packages. */
export function extractIncidentSerialNumbers(shipmentDetails: unknown, existingIncidents?: unknown[]): SerialOption[] {
  const list: SerialOption[] = [];

  if (Array.isArray(shipmentDetails)) {
    shipmentDetails.forEach((item: any) => {
      const ghu = item?.ghuName || item?.ghuCode || '';
      if (Array.isArray(item?.labelSerials)) {
        item.labelSerials.forEach((ls: any) => {
          const num = ls?.serialNo != null ? String(ls.serialNo) : (ls?.serialNumber != null ? String(ls.serialNumber) : null);
          if (num && !list.some((s) => s.value === num)) {
            list.push({
              label: ghu ? `${num} (${ghu})` : num,
              value: num,
              ghuName: ghu
            });
          }
        });
      }
    });
  }

  if (Array.isArray(existingIncidents)) {
    existingIncidents.forEach((inc: any) => {
      if (Array.isArray(inc?.packageNumbers)) {
        inc.packageNumbers.forEach((p: unknown) => {
          if (p != null && String(p) !== '' && !list.some((s) => s.value === String(p))) {
            list.push({ label: String(p), value: String(p) });
          }
        });
      }
    });
  }

  return list;
}

/** Builds a reactive FormGroup for a single DEPS responsible person row. */
export function buildDepsResponsiblePersonGroup(fb: FormBuilder, data: any = {}, isReadOnly: boolean = false): FormGroup {
  return fb.group({
    id: [data.id || null],
    depsIncidentId: [data.depsIncidentId || null],
    roleId: [{ value: data.roleId || null, disabled: isReadOnly }, Validators.required],
    roleName: [{ value: data.roleName || '', disabled: isReadOnly }],
    roleOption: [data.roleOption || (data.roleId ? { id: data.roleId, roleName: data.roleName } : null)],
    userId: [{ value: data.userId || null, disabled: isReadOnly }, Validators.required],
    userName: [{ value: data.userName || '', disabled: isReadOnly }],
    userOption: [data.userOption || (data.userId ? { id: data.userId, nameCode: data.userName } : null)],
    recoveryPercentage: [{ value: data.recoveryPercentage ?? 0, disabled: isReadOnly }, [Validators.required, Validators.min(0), Validators.max(100)]],
    recoveryAmount: [{ value: data.recoveryAmount ?? 0, disabled: isReadOnly }, [Validators.required, Validators.min(0)]],
    remarks: [{ value: data.remarks || '', disabled: isReadOnly }]
  });
}

/** Builds a reactive FormGroup for a DEPS incident record used across DEPS form and standalone incident views. */
export function buildDepsIncidentFormGroup(
  fb: FormBuilder,
  data: any = {},
  options: DepsIncidentFormOptions = {}
): FormGroup {
  const isReadOnly = !!options.isReadOnly;
  const totalCnPackages = Number(options.totalCnPackages || 0);
  const defaultStatus = options.defaultStatus || 'Open';

  const depsReasonIdVal = data.depsReasonId || data.depsReason?.id || null;
  const depsReasonOpt =
    data.depsReason ||
    data.depsReasonOption ||
    (depsReasonIdVal ? { id: depsReasonIdVal, codeValue: data.depsReason?.codeValue || data.depsReasonCodeValue } : null);

  const incLocationVal =
    typeof data.incidentLocation === 'object'
      ? data.incidentLocation?.codeValue || data.incidentLocation?.id || null
      : data.incidentLocation || null;
  const incLocationOpt =
    data.incidentLocationOption ||
    (data.incidentLocation
      ? typeof data.incidentLocation === 'object'
        ? data.incidentLocation
        : { codeValue: data.incidentLocation }
      : null);

  const incEventVal =
    typeof data.incidentEvent === 'object'
      ? data.incidentEvent?.codeValue || data.incidentEvent?.id || null
      : data.incidentEvent || null;
  const incEventOpt =
    data.incidentEventOption ||
    (data.incidentEvent
      ? typeof data.incidentEvent === 'object'
        ? data.incidentEvent
        : { codeValue: data.incidentEvent }
      : null);

  const initialPkgQty = data.incidentPkgQty != null ? Number(data.incidentPkgQty) : null;
  const initialPkgs = Array.isArray(data.packageNumbers) ? [...data.packageNumbers] : [];
  const invoiceQty =
    totalCnPackages > 0
      ? totalCnPackages
      : data.cnInvoiceQty != null
        ? Number(data.cnInvoiceQty)
        : isReadOnly
          ? null
          : 0;

  const rawFiles = data.photosVideos || data.files || [];
  const parsedFiles: any[] = [];
  if (Array.isArray(rawFiles)) {
    rawFiles.forEach((f: any) => {
      const fileUrl =
        typeof f.attachmentUrl === 'string'
          ? f.attachmentUrl
          : f.attachmentUrl?.signedUrl || f.url?.signedUrl || f.url?.publicUrl || f.signedUrl || null;
      const fileObj = {
        id: f.id,
        name: f.name,
        size: f.size,
        type: f.type,
        documentType: f.documentType || '',
        documentNumber: f.documentNumber || '',
        description: f.description || '',
        attachmentUrl: fileUrl,
        signedUrl: fileUrl
      };
      const existingIdx = parsedFiles.findIndex(
        (pf) =>
          (f.id && pf.id === f.id) ||
          (f.name && (pf.name === f.name || pf.name?.endsWith(f.name) || f.name?.endsWith(pf.name)))
      );
      if (existingIdx >= 0) {
        if (!parsedFiles[existingIdx].signedUrl && fileUrl) {
          parsedFiles[existingIdx] = fileObj;
        }
      } else {
        parsedFiles.push(fileObj);
      }
    });
  }

  return fb.group({
    id: [data.id || null],
    depsCaseId: [data.depsCaseId || null],
    depsIncidentNumber: [data.depsIncidentNumber || null],
    status: [{ value: data.depsIncidentStatus?.codeValue || data.status || defaultStatus, disabled: isReadOnly }],
    depsType: [{ value: data.depsType || DEPS_Type.Damage, disabled: isReadOnly }, Validators.required],
    depsReasonId: [{ value: depsReasonIdVal, disabled: isReadOnly }],
    depsReasonOption: [depsReasonOpt],
    incidentLocation: [{ value: incLocationVal, disabled: isReadOnly }],
    incidentLocationOption: [incLocationOpt],
    incidentEvent: [{ value: incEventVal, disabled: isReadOnly }],
    incidentEventOption: [incEventOpt],
    incidentDateTime: [
      { value: parseIncidentDate(data.incidentDateTime, !isReadOnly), disabled: isReadOnly },
      Validators.required
    ],
    incidentReportingDateTime: [
      { value: parseIncidentDate(data.incidentReportingDateTime, !isReadOnly), disabled: isReadOnly }
    ],
    incidentDescription: [{ value: data.incidentDescription || '', disabled: isReadOnly }],
    incidentReportedBy: [{ value: data.incidentReportedBy || 'Internal', disabled: isReadOnly }],
    customerRefNo: [{ value: data.customerRefNo || '', disabled: isReadOnly }],
    incidentClaimAmount: [{ value: data.incidentClaimAmount ?? 0, disabled: isReadOnly }],
    incidentPkgQty: [{ value: initialPkgQty, disabled: isReadOnly }, [Validators.required, Validators.min(0)]],
    packageNumbers: [{ value: initialPkgs, disabled: isReadOnly }],
    cnInvoiceQty: [{ value: invoiceQty, disabled: true }],
    cnInvoiceValue: [{ value: data.cnInvoiceValue ?? null, disabled: isReadOnly }],
    sealStatus: [{ value: data.sealStatus || '', disabled: isReadOnly }],
    files: [parsedFiles],

    // Investigation Controls
    investigatorId: [{ value: data.investigatorId || null, disabled: isReadOnly }],
    investigatorName: [{ value: data.investigatorName || '', disabled: isReadOnly }],
    investigatorOption: [
      data.investigatorOption || (data.investigatorId ? { id: data.investigatorId, nameCode: data.investigatorName } : null)
    ],
    investigationFindingId: [{ value: data.investigationFindingId || data.investigationFinding?.id || null, disabled: isReadOnly }],
    investigationFindingOption: [data.investigationFinding || null],
    investigationFindingRemarks: [{ value: data.investigationFindingRemarks || '', disabled: isReadOnly }],
    assessedClaimAmount: [{ value: data.assessedClaimAmount ?? null, disabled: isReadOnly }],
    recoverySettledAmount: [{ value: data.recoverySettledAmount ?? null, disabled: isReadOnly }],
    recoverySettlementModeId: [
      { value: data.recoverySettlementModeId || data.recoverySettlementMode?.id || null, disabled: isReadOnly }
    ],
    recoverySettlementModeOption: [data.recoverySettlementMode || null],
    depsIncidentStatusId: [{ value: data.depsIncidentStatusId || data.depsIncidentStatus?.id || null, disabled: isReadOnly }],
    depsIncidentStatusOption: [data.depsIncidentStatus || null],
    supervisorRemarks: [{ value: data.supervisorRemarks || '', disabled: isReadOnly }],
    responsiblePersons: fb.array(
      (data.responsiblePersons || []).map((rp: any) => buildDepsResponsiblePersonGroup(fb, rp, isReadOnly))
    )
  });
}
