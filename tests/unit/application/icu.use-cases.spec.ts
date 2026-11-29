import { AdmitIcuStayUseCase } from "../../../src/application/use-cases/admit-icu-stay.use-case";
import { CreateBedUseCase } from "../../../src/application/use-cases/create-bed.use-case";
import { CreateUnitUseCase } from "../../../src/application/use-cases/create-unit.use-case";
import { DischargeIcuStayUseCase } from "../../../src/application/use-cases/discharge-icu-stay.use-case";
import { ListIcuStayHistoryUseCase } from "../../../src/application/use-cases/list-icu-stay-history.use-case";
import { UpdateIcuConditionUseCase } from "../../../src/application/use-cases/update-icu-condition.use-case";
import { UpdateIcuNotesUseCase } from "../../../src/application/use-cases/update-icu-notes.use-case";
import { InMemoryBedRepository } from "../../support/in-memory-bed.repository";
import { InMemoryIcuStayRepository } from "../../support/in-memory-icu-stay.repository";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";
import { InMemoryUnitRepository } from "../../support/in-memory-unit.repository";

describe("ICU stay use cases", () => {
  const actorId = "actor-icu";
  let units: InMemoryUnitRepository;
  let beds: InMemoryBedRepository;
  let patients: InMemoryPatientRepository;
  let stays: InMemoryIcuStayRepository;

  beforeEach(() => {
    units = new InMemoryUnitRepository();
    beds = new InMemoryBedRepository(units.records);
    patients = new InMemoryPatientRepository();
    stays = new InMemoryIcuStayRepository();
  });

  async function seedIcu() {
    const unit = await new CreateUnitUseCase(units).execute({ name: "ICU Nord", kind: "ICU" });
    const emergency = await new CreateUnitUseCase(units).execute({ name: "Urgence", kind: "EMERGENCY" });
    const createBed = new CreateBedUseCase(beds, units);
    const icuBed = await createBed.execute({ unitId: unit.id, code: "ICU-01", type: "MONITORING" });
    const otherIcuBed = await createBed.execute({ unitId: unit.id, code: "ICU-02", type: "STANDARD" });
    const emergencyBed = await createBed.execute({ unitId: emergency.id, code: "U-01", type: "STANDARD" });
    const patient = await patients.create({
      recordNumber: "D-ICU-1",
      firstName: "Pat",
      lastName: "Icu",
      dateOfBirth: new Date("1988-01-01"),
      sex: "UNKNOWN",
      phone: "+33111111111",
      address: null,
      arrivalReason: "ICU",
      urgencyLevel: 1,
      status: "WAITING",
      internalNotes: null,
    });
    return { unit, icuBed, otherIcuBed, emergencyBed, patient };
  }

  it("admits a patient to an ICU bed, updates condition/notes, discharges and frees the bed", async () => {
    const { icuBed, patient } = await seedIcu();
    const admit = new AdmitIcuStayUseCase(stays, beds, units, patients);
    const stay = await admit.execute(
      { patientId: patient.id, bedId: icuBed.id, condition: "WATCH", internalNotes: "Surveillance" },
      actorId,
    );

    expect(stay).toMatchObject({
      patientId: patient.id,
      bedId: icuBed.id,
      condition: "WATCH",
      internalNotes: "Surveillance",
      dischargedAt: null,
    });
    await expect(beds.findById(icuBed.id)).resolves.toMatchObject({
      status: "OCCUPIED",
      currentPatientId: patient.id,
    });

    const updated = await new UpdateIcuConditionUseCase(stays).execute(stay.id, "CRITICAL", actorId);
    expect(updated.condition).toBe("CRITICAL");
    const withNotes = await new UpdateIcuNotesUseCase(stays).execute(stay.id, "Vasopresseurs", actorId);
    expect(withNotes.internalNotes).toBe("Vasopresseurs");

    const discharged = await new DischargeIcuStayUseCase(stays, beds).execute(stay.id, actorId);
    expect(discharged.dischargedAt).toBeInstanceOf(Date);
    await expect(beds.findById(icuBed.id)).resolves.toMatchObject({
      status: "FREE",
      currentPatientId: null,
    });

    const history = await new ListIcuStayHistoryUseCase(stays).execute(stay.id);
    expect(history.map((entry) => entry.event)).toEqual(
      expect.arrayContaining(["ADMITTED", "CONDITION_CHANGED", "NOTES_UPDATED", "DISCHARGED"]),
    );
  });

  it("rejects non-ICU beds and double admission", async () => {
    const { icuBed, emergencyBed, patient } = await seedIcu();
    const admit = new AdmitIcuStayUseCase(stays, beds, units, patients);

    await expect(admit.execute({ patientId: patient.id, bedId: emergencyBed.id }, actorId)).rejects.toMatchObject({
      code: "BED_NOT_ICU",
    });

    await admit.execute({ patientId: patient.id, bedId: icuBed.id }, actorId);
    await expect(admit.execute({ patientId: patient.id, bedId: icuBed.id }, actorId)).rejects.toMatchObject({
      code: "PATIENT_ALREADY_IN_ICU",
    });
  });
});
