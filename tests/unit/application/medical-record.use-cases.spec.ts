import { randomUUID } from "node:crypto";
import { AddClinicalNoteUseCase } from "../../../src/application/use-cases/add-clinical-note.use-case";
import { GetMedicalRecordUseCase } from "../../../src/application/use-cases/get-medical-record.use-case";
import { UpdateMedicalRecordUseCase } from "../../../src/application/use-cases/update-medical-record.use-case";
import { InMemoryMedicalRecordRepository } from "../../support/in-memory-medical-record.repository";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";

function createPatientInput() {
  return {
    recordNumber: `MR-${randomUUID()}`,
    firstName: "Nora",
    lastName: "Record",
    dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
    sex: "UNKNOWN" as const,
    phone: `+1555${Math.floor(Math.random() * 1e9)}`,
    address: null,
    arrivalReason: "Douleur thoracique",
    urgencyLevel: 2,
    status: "WAITING" as const,
    internalNotes: null,
  };
}

describe("medical record use cases", () => {
  let patients: InMemoryPatientRepository;
  let records: InMemoryMedicalRecordRepository;

  beforeEach(() => {
    patients = new InMemoryPatientRepository();
    records = new InMemoryMedicalRecordRepository();
    records.registerAuthor({ id: "doctor-1", firstName: "Sam", lastName: "Médical" });
  });

  it("auto-creates a fiche from the patient arrival reason", async () => {
    const patient = await patients.create(createPatientInput());
    const record = await new GetMedicalRecordUseCase(records, patients).execute(patient.id);
    expect(record).toMatchObject({
      patientId: patient.id,
      admissionReason: "Douleur thoracique",
      allergies: null,
      notes: [],
    });
    const again = await new GetMedicalRecordUseCase(records, patients).execute(patient.id);
    expect(again.id).toBe(record.id);
  });

  it("updates fiche fields and appends clinical notes chronologically", async () => {
    const patient = await patients.create(createPatientInput());
    const updated = await new UpdateMedicalRecordUseCase(records, patients).execute(patient.id, {
      allergies: "Pénicilline",
      diagnosis: "Suspicion angor",
      essentialHistory: "HTA",
    });
    expect(updated).toMatchObject({
      allergies: "Pénicilline",
      diagnosis: "Suspicion angor",
      essentialHistory: "HTA",
    });

    const addNote = new AddClinicalNoteUseCase(records, patients);
    const first = await addNote.execute(patient.id, { content: "ECG en cours" }, "doctor-1");
    const second = await addNote.execute(patient.id, { content: "Troponines négatives" }, "doctor-1");
    expect(first.author).toMatchObject({ firstName: "Sam", lastName: "Médical" });
    expect(second.createdAt.getTime()).toBeGreaterThanOrEqual(first.createdAt.getTime());

    const withNotes = await new GetMedicalRecordUseCase(records, patients).execute(patient.id);
    expect(withNotes.notes.map((note) => note.content)).toEqual([
      "ECG en cours",
      "Troponines négatives",
    ]);
  });

  it("rejects unknown patients and empty notes", async () => {
    await expect(new GetMedicalRecordUseCase(records, patients).execute("missing"))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    const patient = await patients.create(createPatientInput());
    await expect(
      new AddClinicalNoteUseCase(records, patients).execute(patient.id, { content: "   " }, "doctor-1"),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
