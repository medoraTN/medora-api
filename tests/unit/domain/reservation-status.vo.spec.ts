import {
  canTransitionReservationStatus,
  isTerminalReservationStatus,
} from "../../../src/domain/value-objects/reservation-status.vo";

describe("reservation status transitions", () => {
  it.each([
    ["PENDING", "CONFIRMED"],
    ["PENDING", "CANCELLED"],
    ["PENDING", "POSTPONED"],
    ["CONFIRMED", "IN_PROGRESS"],
    ["CONFIRMED", "CANCELLED"],
    ["CONFIRMED", "COMPLETED"],
    ["CONFIRMED", "POSTPONED"],
    ["IN_PROGRESS", "COMPLETED"],
    ["IN_PROGRESS", "CANCELLED"],
    ["POSTPONED", "CONFIRMED"],
    ["POSTPONED", "CANCELLED"],
  ] as const)("allows %s to %s", (from, to) => {
    expect(canTransitionReservationStatus(from, to)).toBe(true);
  });

  it.each([
    ["PENDING", "COMPLETED"],
    ["PENDING", "IN_PROGRESS"],
    ["CANCELLED", "CONFIRMED"],
    ["COMPLETED", "CANCELLED"],
    ["POSTPONED", "IN_PROGRESS"],
  ] as const)("rejects %s to %s", (from, to) => {
    expect(canTransitionReservationStatus(from, to)).toBe(false);
  });

  it.each(["CANCELLED", "COMPLETED"] as const)("treats %s as terminal", (status) => {
    expect(isTerminalReservationStatus(status)).toBe(true);
  });
});
