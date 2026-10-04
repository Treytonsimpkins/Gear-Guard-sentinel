export type Severity = 'none' | 'warn' | 'alert';

export type GuardianStatus = 'disarmed' | 'monitoring' | 'warning' | 'alert';

export interface MaskZone {
  id: string;
  x: number; // percentage 0 to 100 from left
  y: number; // percentage 0 to 100 from top
  width: number; // percentage 0 to 100
  height: number; // percentage 0 to 100
  label?: string; // e.g. "Hallway", "Door", "Window"
}

export interface SecurityEvent {
  id: string;
  timestamp: number;
  severity: Severity;
  description: string;
  snapshot?: string;
  previousSnapshot?: string;
  pushSent?: boolean;
  pushStatus?: string;
  spoken?: boolean;
  baselineDiscrepancy?: boolean;
  itemDisplaced?: boolean;
  angleMoved?: boolean;
  newPerson?: boolean;
  isQuotaExceeded?: boolean;
}

export interface AnalysisResponse {
  severity: Severity;
  baselineDiscrepancy?: boolean;
  itemDisplaced?: boolean;
  angleMoved?: boolean;
  newPerson?: boolean;
  isQuotaExceeded?: boolean;
  description: string;
  error?: string;
}
