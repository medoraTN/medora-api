import { randomUUID } from "node:crypto";
import type {
  ClinicalNote,
  MedicalRecord,
  MedicalRecordWithNotes,
} from "../../src/domain/entities/medical-record.entity";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type {
  CreateClinicalNoteRecord,
  CreateMedicalRecordRecord,
  MedicalRecordRepository,
  UpdateMedicalRecordRecord,
} from "../../src/domain/repositories/medical-record.repository";

type StoredNote = ClinicalNote;

export class InMemoryMedicalRecordRepository implements MedicalRecordRepository {
  private readonly records = new Map<string, MedicalRecord>();
  private readonly byPatient = new Map<string, string>();
  private readonly notes = new Map<string, StoredNote[]>();
  private authors = new Map<string, { id: string; firstName: string; lastName: string }>();

  registerAuthor(author: { id: string; firstName: string; lastName: string }): void {
    this.authors.set(author.id, author);
  }

  async findByPatientId(patientId: string): Promise<MedicalRecord | null> {
    const id = this.byPatient.get(patientId);
    return id ? (this.records.get(id) ?? null) : null;
  }

  async findByPatientIdWithNotes(patientId: string): Promise<MedicalRecordWithNotes | null> {
    const record = await this.findByPatientId(patientId);
    if (!record) return null;
    return { ...record, notes: [...(this.notes.get(record.id) ?? [])] };
  }

  async create(input: CreateMedicalRecordRecord): Promise<MedicalRecord> {
    const now = new Date();
    const record: MedicalRecord = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
    this.records.set(record.id, record);
    this.byPatient.set(record.patientId, record.id);
    this.notes.set(record.id, []);
    return record;
  }

  async update(id: string, data: UpdateMedicalRecordRecord): Promise<MedicalRecord> {
    const current = this.records.get(id);
    if (!current) throw new NotFoundError("Dossier médical");
    const updated = { ...current, ...data, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }

  async addNote(input: CreateClinicalNoteRecord): Promise<ClinicalNote> {
    if (!this.records.has(input.medicalRecordId)) throw new NotFoundError("Dossier médical");
    const author = this.authors.get(input.authorId) ?? {
      id: input.authorId,
      firstName: "Auteur",
      lastName: "Inconnu",
    };
    const note: ClinicalNote = {
      id: randomUUID(),
      medicalRecordId: input.medicalRecordId,
      content: input.content,
      authorId: input.authorId,
      author,
      createdAt: new Date(),
    };
    const list = this.notes.get(input.medicalRecordId) ?? [];
    list.push(note);
    this.notes.set(input.medicalRecordId, list);
    return note;
  }

  async listNotes(medicalRecordId: string): Promise<ClinicalNote[]> {
    return [...(this.notes.get(medicalRecordId) ?? [])];
  }
}
