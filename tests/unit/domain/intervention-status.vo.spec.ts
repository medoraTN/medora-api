import {
  canTransitionInterventionStatus,
  overlaps,
} from "../../../src/domain/value-objects/intervention-status.vo";

describe("intervention status and time rules", () => {
  it("allows only the planned to active/cancelled and in-progress to terminal transitions", () => {
    expect(canTransitionInterventionStatus("PLANNED", "IN_PROGRESS")).toBe(
      true,
    );
    expect(canTransitionInterventionStatus("PLANNED", "CANCELLED")).toBe(true);
    expect(canTransitionInterventionStatus("IN_PROGRESS", "COMPLETED")).toBe(
      true,
    );
    expect(canTransitionInterventionStatus("IN_PROGRESS", "CANCELLED")).toBe(
      true,
    );
    expect(canTransitionInterventionStatus("COMPLETED", "PLANNED")).toBe(false);
    expect(canTransitionInterventionStatus("CANCELLED", "IN_PROGRESS")).toBe(
      false,
    );
    expect(canTransitionInterventionStatus("PLANNED", "COMPLETED")).toBe(false);
  });

  it("rejects overlapping half-open intervals while allowing back-to-back slots", () => {
    const start = new Date("2030-01-01T09:00:00.000Z");
    expect(overlaps(start, 60, new Date("2030-01-01T09:59:00.000Z"), 30)).toBe(
      true,
    );
    expect(overlaps(start, 60, new Date("2030-01-01T10:00:00.000Z"), 30)).toBe(
      false,
    );
    expect(overlaps(start, 60, new Date("2030-01-01T08:00:00.000Z"), 60)).toBe(
      false,
    );
  });
});
