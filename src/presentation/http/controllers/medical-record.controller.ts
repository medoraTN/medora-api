import type { Request, Response } from "express";
import type { AddClinicalNoteUseCase } from "../../../application/use-cases/add-clinical-note.use-case";
import type { GetMedicalRecordUseCase } from "../../../application/use-cases/get-medical-record.use-case";
import type { UpdateMedicalRecordUseCase } from "../../../application/use-cases/update-medical-record.use-case";
import type { UpdateMedicalRecordDto } from "../../../application/dto/update-medical-record.dto";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import {
  addClinicalNoteSchema,
  patientIdParamsSchema,
  updateMedicalRecordSchema,
} from "../validators/medical-record.validator";

export class MedicalRecordController {
  constructor(
    private readonly getMedicalRecord: GetMedicalRecordUseCase,
    private readonly updateMedicalRecord: UpdateMedicalRecordUseCase,
    private readonly addClinicalNote: AddClinicalNoteUseCase,
  ) {}

  get = async (req: Request, res: Response): Promise<void> => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    const medicalRecord = await this.getMedicalRecord.execute(patientId);
    res.status(200).json({ medicalRecord });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    const update = updateMedicalRecordSchema.parse(req.body);
    const cleanUpdate = Object.fromEntries(
      Object.entries(update).filter(([, value]) => value !== undefined),
    ) as UpdateMedicalRecordDto;
    const medicalRecord = await this.updateMedicalRecord.execute(patientId, cleanUpdate);
    res.status(200).json({ medicalRecord });
  };

  addNote = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const { patientId } = patientIdParamsSchema.parse(req.params);
    const input = addClinicalNoteSchema.parse(req.body);
    const note = await this.addClinicalNote.execute(patientId, input, req.auth.userId);
    res.status(201).json({ note });
  };
}
