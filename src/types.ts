export type UrgencyLevel = 'Mild' | 'Moderate' | 'Urgent';
export type ConfidenceLevel = 'High' | 'Moderate' | 'Low';

export interface OtherPossibility {
  name: string;
  reason: string;
}

export interface MedicationOption {
  name: string;
  purpose: string;
  usageNote: string;
}

export interface SkinAnalysisPayload {
  isSkinImage: boolean;
  conditionName: string;
  confidenceScore: number;
  confidenceLevel: ConfidenceLevel;
  urgencyLevel: UrgencyLevel;
  summary: string;
  possibleCauses: string[];
  otherPossibilities: OtherPossibility[];
  precautions: string[];
  otcMedications: MedicationOption[];
  doctorMedications: string[];
  whenToSeeDoctor: string[];
}

export interface SkinScanRecord {
  id: number;
  imageDataUrl: string;
  mimeType: string;
  bodyArea: string;
  duration: string;
  symptoms: string[];
  patientNote: string;
  conditionName: string;
  confidenceScore: number;
  confidenceLevel: ConfidenceLevel;
  urgencyLevel: UrgencyLevel;
  summary: string;
  possibleCauses: string[];
  otherPossibilities: OtherPossibility[];
  precautions: string[];
  otcMedications: MedicationOption[];
  doctorMedications: string[];
  whenToSeeDoctor: string[];
  createdAt: string;
}

export interface PatientProfile {
  uid: string;
  username: string;
  email: string;
  phone: string;
  displayName: string;
  authProvider: 'password' | 'google';
  totalScans: number;
}
