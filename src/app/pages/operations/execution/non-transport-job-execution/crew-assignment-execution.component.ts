import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { VENDOR_ENDPOINTS, EMPLOYEE_ENDPOINTS } from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { environment } from 'src/environment/environment';
import {
  BookingJobRow,
  ResourceRoleSection,
  VendorOptionData,
  VendorTeamMember
} from './non-transport-job-execution.models';

type CrewMemberType = 'OWN' | 'PARTNER';

interface PartnerCrewRow {
  roleId: string;
  vendorTeamId: string | null;
  memberName: string;
  mobile: string;
}

@Component({
  selector: 'app-crew-assignment-execution',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, DialogModule, TableModule, TooltipModule, LazyDropdownComponent],
  templateUrl: './crew-assignment-execution.component.html'
})
export class CrewAssignmentExecutionComponent implements OnChanges {
  private bookingService = inject(BookingService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Input() selectedPlanningRow: BookingJobRow | null = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();
  @Output() refreshed = new EventEmitter<void>();

  readonly employeeEndpoint = environment.baseUrls.api + EMPLOYEE_ENDPOINTS.GET_ALL;
  readonly vendorEndpoint = environment.baseUrls.api + VENDOR_ENDPOINTS.GET_ALL;
  crewMemberType: CrewMemberType = 'OWN';
  resourceRoleSections: ResourceRoleSection[] = [];
  selectedVendorId: string | null = null;
  selectedVendorData: VendorOptionData | null = null;
  partnerCrewRows: PartnerCrewRow[] = [];
  isSubmittingResources = false;

  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    include: {
      vendorTeams: {
        select: {
          firstName: true,
          lastName: true,
          id: true,
          roleId: true,
          mobile: true,
          teamMember: true
        }
      },
      vendorTypes: { include: { type: { select: { codeValue: true } } } },
      status: { select: { codeValue: true } }
    },
    filters: {
      vendorTypes: { some: { type: { codeValue: 'Packing Services' } } },
      status: { codeValue: 'Approved' }
    }
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedPlanningRow'] || changes['visible']) {
      this.buildRoleWiseResourceSections();
      this.buildPartnerCrewRowsFromRoles();
    }
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }

  printDialog(): void {
    window.print();
  }

  setCrewMemberType(type: CrewMemberType): void {
    this.crewMemberType = type;
    if (type === 'PARTNER') {
      this.buildPartnerCrewRowsFromRoles();
    }
  }

  getInstructions(): string {
    const orderInstructions = this.selectedPlanningRow?.bookingRequest?.instructions || [];
    const jobInstructions = this.selectedPlanningRow?.jobInstructions || [];
    const values = [
      ...orderInstructions.map((item) => item.description || item.instructionName || ''),
      ...jobInstructions.map((item) => item.description || item.instruction?.nameCode || '')
    ].filter(Boolean);
    return values.length ? values.join(', ') : '-';
  }

  getTotalPackingSize(): string {
    const volume = this.selectedPlanningRow?.bookingRequest?.totalVolume ?? this.selectedPlanningRow?.totalVolume;
    return volume !== null && volume !== undefined ? `${volume} CFT` : '-';
  }

  onVendorSelected(vendorId: string): void {
    this.selectedVendorId = vendorId || null;
    this.selectedVendorData = null;
    this.partnerCrewRows.forEach((row) => this.clearPartnerCrewRow(row));
  }

  onVendorOptionSelect(option: VendorOptionData | null): void {
    if (option !== null && option?.id !== this.selectedVendorId) {
      return;
    }
    this.selectedVendorData = option;
    this.prefillPartnerCrewFromVendor();
  }

  getVendorTeamOptions(roleId: string): VendorTeamMember[] {
    const teams = this.selectedVendorData?.vendorTeams || [];
    const roleFilteredTeams = teams.filter((team) => team.roleId === roleId);
    return roleFilteredTeams.length ? roleFilteredTeams : teams;
  }

  onPartnerCrewMemberChange(row: PartnerCrewRow, memberId: string): void {
    row.vendorTeamId = memberId || null;
    const member = this.getVendorTeamOptions(row.roleId).find((team) => team.id === memberId);
    row.memberName = member ? this.formatVendorTeamMember(member) : '';
    row.mobile = member?.mobile || '';
  }

  addOwnCrewRow(sectionIndex: number): void {
    const section = this.resourceRoleSections[sectionIndex];
    if (!section) {
      return;
    }
    section.assignments.push({ employeeId: null, employeeNameCode: '', selectedEmployeeData: null });
    section.qty = section.assignments.length;
  }

  deleteOwnCrewRow(sectionIndex: number, rowIndex: number): void {
    const section = this.resourceRoleSections[sectionIndex];
    if (!section || section.assignments.length <= 1) {
      return;
    }
    section.assignments.splice(rowIndex, 1);
    section.qty = section.assignments.length;
  }

  addPartnerCrewRow(roleId?: string): void {
    const firstSection = this.resourceRoleSections[0];
    this.partnerCrewRows.push({
      roleId: roleId || firstSection?.roleId || '',
      vendorTeamId: null,
      memberName: '',
      mobile: ''
    });
  }

  deletePartnerCrewRow(rowIndex: number): void {
    if (this.partnerCrewRows.length <= 1) {
      return;
    }
    this.partnerCrewRows.splice(rowIndex, 1);
  }

  onEmployeeSelected(sectionIndex: number, rowIndex: number, employeeId: string): void {
    const section = this.resourceRoleSections[sectionIndex];
    const row = section?.assignments[rowIndex];
    if (!section || !row) {
      return;
    }

    if (!employeeId) {
      row.employeeId = null;
      row.selectedEmployeeData = null;
      row.employeeNameCode = '';
      return;
    }

    const isDuplicate = this.resourceRoleSections.some((s, si) =>
      s.assignments.some((a, ri) =>
        !!a.employeeId && a.employeeId === employeeId && !(si === sectionIndex && ri === rowIndex)
      )
    );

    if (isDuplicate) {
      this.utilityService.showWarn(this.t('errorMessages.duplicateEmployeeInAssignResource', 'Duplicate employee found. Each row must have a different employee.'));
      row.employeeId = null;
      row.selectedEmployeeData = null;
      row.employeeNameCode = '';
      return;
    }

    row.employeeId = employeeId;
  }

  onEmployeeOptionSelect(sectionIndex: number, rowIndex: number, option: { id: string; nameCode: string } | null): void {
    const row = this.resourceRoleSections[sectionIndex]?.assignments[rowIndex];
    if (!row) {
      return;
    }
    if (option !== null && option?.id !== row.employeeId) {
      return;
    }
    row.selectedEmployeeData = option ? { id: option.id, nameCode: option.nameCode } : null;
    row.employeeNameCode = option?.nameCode || '';
  }

  canSubmitAssignedResources(): boolean {
    if (this.crewMemberType === 'PARTNER') {
      return !!this.selectedVendorId && this.partnerCrewRows.every((row) => !!row.vendorTeamId);
    }
    return this.resourceRoleSections.length > 0
      && this.resourceRoleSections.every((section) => section.assignments.every((assignment) => !!assignment.employeeId));
  }

  submitAssignedResources(): void {
    if (!this.selectedPlanningRow?.id) {
      this.utilityService.showWarn(this.t('errorMessages.noDataFound', 'No data found'));
      return;
    }

    if (this.crewMemberType === 'PARTNER') {
      if (!this.canSubmitAssignedResources()) {
        this.utilityService.showWarn(this.t('errorMessages.allEmployeesMustBeAssigned', 'All employee rows must be filled before submitting.'));
        return;
      }
      const vendorTeamDetails = this.partnerCrewRows
        .filter((row) => !!row.vendorTeamId)
        .map((row) => ({
          roleId: row.roleId,
          vendorTeamId: row.vendorTeamId
        }));
      this.isSubmittingResources = true;
      this.bookingService.assignResourcesToBookingJob(this.selectedPlanningRow.id, {
        resourceType: 'PARTNER',
        vendorId: this.selectedVendorId,
        vendorTeamDetails
      }).subscribe({
        next: () => {
          this.isSubmittingResources = false;
          this.utilityService.showSuccess(this.t('success.resourceAssigned', 'Resource assigned successfully.'));
          this.refreshed.emit();
        },
        error: () => {
          this.isSubmittingResources = false;
        }
      });
      return;
    }

    if (!this.canSubmitAssignedResources()) {
      this.utilityService.showWarn(this.t('errorMessages.allEmployeesMustBeAssigned', 'All employee rows must be filled before submitting.'));
      return;
    }

    const allEmployeeIds = this.resourceRoleSections.flatMap((section) =>
      section.assignments.map((assignment) => assignment.employeeId).filter((id): id is string => !!id)
    );
    if (allEmployeeIds.length !== new Set(allEmployeeIds).size) {
      this.utilityService.showWarn(this.t('errorMessages.duplicateEmployeeInAssignResource', 'Duplicate employee found. Each row must have a different employee.'));
      return;
    }

    const employeeDetails = this.resourceRoleSections.flatMap((section) =>
      section.assignments
        .filter((assignment) => !!assignment.employeeId)
        .map((assignment) => ({
          roleId: section.roleId,
          employeeId: assignment.employeeId
        }))
    );

    this.isSubmittingResources = true;
    this.bookingService.assignResourcesToBookingJob(this.selectedPlanningRow.id, { employeeDetails }).subscribe({
      next: () => {
        this.isSubmittingResources = false;
        this.utilityService.showSuccess(this.t('success.resourceAssigned', 'Resource assigned successfully.'));
        this.refreshed.emit();
      },
      error: () => {
        this.isSubmittingResources = false;
      }
    });
  }

  toggleRoleSection(sectionIndex: number): void {
    const section = this.resourceRoleSections[sectionIndex];
    if (section) {
      section.collapsed = !section.collapsed;
    }
  }

  buildEmployeePayload(roleId: string): object {
    return {
      filters: { roleId },
      select: { id: true, nameCode: true },
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
  }

  private buildRoleWiseResourceSections(): void {
    const resources = this.selectedPlanningRow?.jobResources || [];
    const grouped = new Map<string, ResourceRoleSection>();

    resources.forEach((resource) => {
      const roleId = resource.roleId || '';
      if (!roleId) {
        return;
      }

      const assignmentData = resource.assignments || [];
      const qty = Number(resource.qty || 0);
      const prefilledAssignments = assignmentData.map((assignment) => {
        const empId = assignment?.employeeId || assignment?.employee?.id || null;
        const empName = assignment?.employee?.nameCode || '';
        return {
          employeeId: empId,
          employeeNameCode: empName,
          selectedEmployeeData: empId ? { id: empId, nameCode: empName } : null
        };
      });
      const existing = grouped.get(roleId);
      if (existing) {
        existing.qty += qty;
        existing.assignments = [...existing.assignments, ...prefilledAssignments];
        const requiredLength = Math.max(existing.qty, existing.assignments.length);
        existing.qty = requiredLength;
        existing.assignments = Array.from({ length: requiredLength }, (_, idx) =>
          existing.assignments[idx] || { employeeId: null, employeeNameCode: '', selectedEmployeeData: null }
        );
        return;
      }

      const effectiveQty = Math.max(qty, prefilledAssignments.length, 1);
      grouped.set(roleId, {
        roleId,
        roleName: resource.role?.nameCode || '-',
        qty: effectiveQty,
        employeePayload: this.buildEmployeePayload(roleId),
        collapsed: false,
        assignments: Array.from({ length: effectiveQty }, (_, idx) =>
          prefilledAssignments[idx] || { employeeId: null, employeeNameCode: '', selectedEmployeeData: null }
        )
      });
    });

    this.resourceRoleSections = Array.from(grouped.values()).filter((section) => section.qty > 0);
  }

  private buildPartnerCrewRowsFromRoles(): void {
    const rows = this.resourceRoleSections.flatMap((section) =>
      Array.from({ length: Math.max(section.qty, 1) }, () => ({
        roleId: section.roleId,
        vendorTeamId: null,
        memberName: '',
        mobile: ''
      }))
    );
    this.partnerCrewRows = rows.length ? rows : [{ roleId: '', vendorTeamId: null, memberName: '', mobile: '' }];
    this.prefillPartnerCrewFromVendor();
  }

  private prefillPartnerCrewFromVendor(): void {
    if (!this.selectedVendorData?.vendorTeams?.length) {
      return;
    }
    const usedIds = new Set<string>();
    this.partnerCrewRows.forEach((row) => {
      const match = this.getVendorTeamOptions(row.roleId).find((member) => !usedIds.has(member.id));
      if (!match) {
        this.clearPartnerCrewRow(row);
        return;
      }
      row.vendorTeamId = match.id;
      row.memberName = this.formatVendorTeamMember(match);
      row.mobile = match.mobile || '';
      usedIds.add(match.id);
    });
  }

  private clearPartnerCrewRow(row: PartnerCrewRow): void {
    row.vendorTeamId = null;
    row.memberName = '';
    row.mobile = '';
  }

  formatVendorTeamMember(member: VendorTeamMember): string {
    const name = `${member.firstName || ''} ${member.lastName || ''}`.trim();
    return name || member.teamMember || member.id;
  }
}
