import type { ApplicationStage } from '@/graphql/generated/graphql';

export const STAGES: { value: ApplicationStage; label: string }[] = [
  { value: 'APPLIED', label: 'Applied' },
  { value: 'SCREENING', label: 'Screening' },
  { value: 'INTERVIEW', label: 'Interview' },
  { value: 'OFFER', label: 'Offer' },
  { value: 'HIRED', label: 'Hired' },
  { value: 'REJECTED', label: 'Rejected' },
];

/** Allowed moves; mirrors RecruitmentService::TRANSITIONS in Drupal. */
export const TRANSITIONS: Record<ApplicationStage, ApplicationStage[]> = {
  APPLIED: ['SCREENING', 'REJECTED'],
  SCREENING: ['INTERVIEW', 'APPLIED', 'REJECTED'],
  INTERVIEW: ['OFFER', 'SCREENING', 'REJECTED'],
  OFFER: ['HIRED', 'INTERVIEW', 'REJECTED'],
  HIRED: [],
  REJECTED: ['APPLIED'],
};

export function canMove(from: ApplicationStage, to: ApplicationStage): boolean {
  return TRANSITIONS[from].includes(to);
}
