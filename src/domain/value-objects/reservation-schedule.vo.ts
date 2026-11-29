import { overlaps as intervalsOverlap } from "./intervention-status.vo";

export function reservationIntervalsOverlap(
  startA: Date,
  durationA: number,
  startB: Date,
  durationB: number,
): boolean {
  return intervalsOverlap(startA, durationA, startB, durationB);
}

/** Simple day slots: 08:00–18:00 UTC, every 30 minutes (half-open). */
export function buildDaySlotStarts(date: string): Date[] {
  const day = new Date(`${date}T08:00:00.000Z`);
  if (Number.isNaN(day.getTime())) return [];
  const starts: Date[] = [];
  for (let minutes = 0; minutes <= 10 * 60; minutes += 30) {
    starts.push(new Date(day.getTime() + minutes * 60_000));
  }
  return starts;
}

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  CONSULTATION: "Consultation",
  EXAM: "Examen",
  LAB: "Laboratoire",
  IMAGING: "Imagerie",
  OR: "Bloc",
};
