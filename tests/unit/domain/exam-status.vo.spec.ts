import {
  canTransitionExamStatus,
  isTerminalExamStatus,
} from "../../../src/domain/value-objects/exam-status.vo";

describe("exam status transitions", () => {
  it.each([
    ["REQUESTED", "SCHEDULED"],
    ["REQUESTED", "IN_PROGRESS"],
    ["REQUESTED", "RESULT_AVAILABLE"],
    ["REQUESTED", "CANCELLED"],
    ["SCHEDULED", "IN_PROGRESS"],
    ["SCHEDULED", "RESULT_AVAILABLE"],
    ["SCHEDULED", "CANCELLED"],
    ["IN_PROGRESS", "RESULT_AVAILABLE"],
    ["IN_PROGRESS", "CANCELLED"],
  ] as const)("allows %s to %s", (from, to) => {
    expect(canTransitionExamStatus(from, to)).toBe(true);
  });

  it.each([
    ["REQUESTED", "REQUESTED"],
    ["SCHEDULED", "REQUESTED"],
    ["IN_PROGRESS", "SCHEDULED"],
    ["RESULT_AVAILABLE", "CANCELLED"],
    ["CANCELLED", "REQUESTED"],
  ] as const)("rejects %s to %s", (from, to) => {
    expect(canTransitionExamStatus(from, to)).toBe(false);
  });

  it.each(["RESULT_AVAILABLE", "CANCELLED"] as const)("treats %s as terminal", (status) => {
    expect(isTerminalExamStatus(status)).toBe(true);
  });
});
