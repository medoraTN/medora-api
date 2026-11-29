import type { InterventionStatus } from "../entities/intervention.entity";

const transitions: Record<InterventionStatus, readonly InterventionStatus[]> = {
  PLANNED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionInterventionStatus(
  current: InterventionStatus,
  next: InterventionStatus,
): boolean {
  return transitions[current].includes(next);
}

export function overlaps(
  startA: Date,
  durationA: number,
  startB: Date,
  durationB: number,
): boolean {
  const endA = startA.getTime() + durationA * 60_000;
  const endB = startB.getTime() + durationB * 60_000;
  return startA.getTime() < endB && startB.getTime() < endA;
}
