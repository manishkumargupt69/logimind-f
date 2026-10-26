export interface BookingJobLeg {
  id: string;
  gcId?: string;
  gcNumber?: string;
  jobName: string;
  descriptions?: string;
  legBehavior?: string;
  from: string;
  to: string;
  status: string; // 'Completed' | 'In_Progress' | 'Assigned' | 'Due' | 'Not_Due'
  sequence: number;
  distance?: number;
  tripId?: string | null;
  totalPackages?: number;
  totalWeight?: number;
  totalVolume?: number;
  startDate?: string;
  endDate?: string;
  mode?: string;
}

export interface BookingCnCard {
  id: string;
  gcNumber: string;
  status: string;
  statusBadgeClass: string;
  progressPercent: number;
  totalPackages: number;
  totalWeight: number;
  weightUom: string;
  totalVolume: number;
  volumeUom: string;
  originLocation: string;
  destinationLocation: string;
  jobs: BookingJobLeg[];
  ghuItems: any[];
  articles: any[];
  invoices: any[];
  expanded: boolean;
}

export interface OverallMilestone {
  key: string;
  title: string;
  icon: string;
  status: 'completed' | 'current' | 'upcoming';
  statusBadge: string;
  dateText?: string;
  description?: string;
  metaBadge?: string;
}

export interface ActiveTripInfo {
  tripId: string;
  jobName: string;
  status: string;
  from: string;
  to: string;
  gcNumber?: string;
}

export interface JobExecutionSummary {
  totalJobs: number;
  completedJobs: number;
  inProgressJobs: number;
  assignedJobs: number;
  dueJobs: number;
  notDueJobs: number;
}

export interface BookingPartyInfo {
  name: string;
  code?: string;
  address: string;
  city: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
}

export interface BookingTrackingDetails {
  id: string;
  bookingNo: string;
  brDateTime: string;
  customerName: string;
  customerCode: string;
  customerId: string;
  billingPartyName?: string;
  billingPartyCode?: string;
  status: string;
  statusBadgeClass: string;
  serviceType: string;
  bookingBranchName: string;
  servingBranchName: string;
  deliveryBranchName: string;
  originName: string;
  destinationName: string;
  consignor: BookingPartyInfo;
  consignee: BookingPartyInfo;
  totalPackages: number;
  totalWeight: number;
  weightUom: string;
  totalVolume: number;
  volumeUom: string;
  totalDistance: number | string;
  rdd?: string;
  edd?: string;
  pickupDateTime?: string;
  overallProgress: number;
  milestones: OverallMilestone[];
  jobSummary: JobExecutionSummary;
  activeTrips: ActiveTripInfo[];
  allJobs: BookingJobLeg[];
  cns: BookingCnCard[];
  totalCnsCount: number;
  completedCnsCount: number;
  inTransitCnsCount: number;
  dueCnsCount: number;
  shipmentDetails: any[];
  articles: any[];
  invoices: any[];
  charges: any[];
  instructions: any[];
}

export type BookingDetailsTab = 'parties' | 'ghu' | 'articles' | 'charges' | 'instructions';
