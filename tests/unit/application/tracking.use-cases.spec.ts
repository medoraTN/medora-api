import { AdmitIcuStayUseCase } from "../../../src/application/use-cases/admit-icu-stay.use-case";
import { CreateBedUseCase } from "../../../src/application/use-cases/create-bed.use-case";
import { CreateOrInterventionUseCase } from "../../../src/application/use-cases/create-or-intervention.use-case";
import { CreateUnitUseCase } from "../../../src/application/use-cases/create-unit.use-case";
import { DischargeIcuStayUseCase } from "../../../src/application/use-cases/discharge-icu-stay.use-case";
import { ListTrackingUseCase } from "../../../src/application/use-cases/list-tracking.use-case";
import { InMemoryBedRepository } from "../../support/in-memory-bed.repository";
import { InMemoryIcuStayRepository } from "../../support/in-memory-icu-stay.repository";
import { InMemoryOrInterventionRepository } from "../../support/in-memory-or-intervention.repository";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";
import { InMemoryUnitRepository } from "../../support/in-memory-unit.repository";

describe("tracking use cases", () => {
  const actorId = "actor-track";
  let units: InMemoryUnitRepository;
  let beds: InMemoryBedRepository;
  let patients: InMemoryPatientRepository;
  let stays: InMemoryIcuStayRepository;
  let interventions: InMemoryOrInterventionRepository;

  beforeEach(() => {
    units = new InMemoryUnitRepository();
    beds = new InMemoryBedRepository(units.records);
    patients = new InMemoryPatientRepository();
    stays = new InMemoryIcuStayRepository();
    interventions = new InMemoryOrInterventionRepository();
  });

  it("lists active ICU patients and today's OR interventions, excluding discharged/completed", async () => {
    const unit = await new CreateUnitUseCase(units).execute({ name: "ICU Track", kind: "ICU" });
    const bed = await new CreateBedUseCase(beds, units).execute({
      unitId: unit.id,
      code: "ICU-01",
      type: "MONITORING",
    });
    const icuPatient = await patients.create({
      recordNumber: "T-ICU",
      firstName: "Icu",
      lastName: "Pat",
      dateOfBirth: new Date("1990-01-01"),
      sex: "UNKNOWN",
      phone: "+33111111101",
      address: null,
      arrivalReason: "ICU",
      urgencyLevel: 1,
      status: "WAITING",
      internalNotes: null,
    });
    const orPatient = await patients.create({
      recordNumber: "T-OR",
      firstName: "Or",
      lastName: "Pat",
      dateOfBirth: new Date("1991-01-01"),
      sex: "UNKNOWN",
      phone: "+33111111102",
      address: null,
      arrivalReason: "OR",
      urgencyLevel: 2,
      status: "WAITING",
      internalNotes: null,
    });

    const stay = await new AdmitIcuStayUseCase(stays, beds, units, patients).execute(
      { patientId: icuPatient.id, bedId: bed.id, condition: "CRITICAL", internalNotes: "Réa" },
      actorId,
    );
    const today = new Date().toISOString().slice(0, 10);
    await new CreateOrInterventionUseCase(interventions, patients).execute({
      patientId: orPatient.id,
      roomName: "Bloc A",
      surgeon: "Dr Test",
      scheduledAt: `${today}T09:00:00.000Z`,
      durationMinutes: 90,
      internalNotes: "Appendicectomie",
    });
    const done = await interventions.create({
      patientId: orPatient.id,
      roomName: "Bloc B",
      surgeon: "Dr Done",
      scheduledAt: `${today}T14:00:00.000Z`,
      durationMinutes: 60,
      status: "COMPLETED",
      internalNotes: null,
    });
    expect(done.status).toBe("COMPLETED");

    const tracking = new ListTrackingUseCase(stays, interventions, beds);
    const items = await tracking.execute({ date: today });
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.kind).sort()).toEqual(["ICU", "OR"]);
    expect(items.find((item) => item.kind === "ICU")).toMatchObject({
      location: "ICU-01",
      status: "CRITICAL",
      lastComment: "Réa",
    });
    expect(items.find((item) => item.kind === "OR")).toMatchObject({
      location: "Bloc A",
      status: "PLANNED",
      lastComment: "Appendicectomie",
    });

    await new DischargeIcuStayUseCase(stays, beds).execute(stay.id, actorId);
    const afterDischarge = await tracking.execute({ date: today, service: "ICU" });
    expect(afterDischarge).toHaveLength(0);

    const orOnly = await tracking.execute({ date: today, service: "OR", status: "PLANNED" });
    expect(orOnly).toHaveLength(1);
  });
});
