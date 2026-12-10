export interface DriverProfileSummary {
  id: string;
  fullName: string;
  agencyName?: string;
  verificationState: 'APPROVED' | 'UNDER_REVIEW' | 'AGENCY_PENDING';
}

