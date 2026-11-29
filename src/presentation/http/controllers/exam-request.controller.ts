import type { Request, Response } from "express";
import type { AddExamResultCommentUseCase } from "../../../application/use-cases/add-exam-result-comment.use-case";
import type { CancelExamRequestUseCase } from "../../../application/use-cases/cancel-exam-request.use-case";
import type { CreateExamRequestUseCase } from "../../../application/use-cases/create-exam-request.use-case";
import type { GetExamRequestUseCase } from "../../../application/use-cases/get-exam-request.use-case";
import type { ListExamRequestsUseCase } from "../../../application/use-cases/list-exam-requests.use-case";
import type { ListPatientExamsUseCase } from "../../../application/use-cases/list-patient-exams.use-case";
import type { MarkExamResultUseCase } from "../../../application/use-cases/mark-exam-result.use-case";
import type { UpdateExamRequestUseCase } from "../../../application/use-cases/update-exam-request.use-case";
import type { UpdateExamRequestDto } from "../../../application/dto/update-exam-request.dto";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import {
  addExamResultCommentSchema,
  createExamRequestSchema,
  examRequestIdParamsSchema,
  listExamRequestsQuerySchema,
  markExamResultSchema,
  patientIdParamsSchema,
  updateExamRequestSchema,
} from "../validators/exam-request.validator";

export class ExamRequestController {
  constructor(
    private readonly createExamRequest: CreateExamRequestUseCase,
    private readonly listExamRequests: ListExamRequestsUseCase,
    private readonly listPatientExams: ListPatientExamsUseCase,
    private readonly getExamRequest: GetExamRequestUseCase,
    private readonly updateExamRequest: UpdateExamRequestUseCase,
    private readonly cancelExamRequest: CancelExamRequestUseCase,
    private readonly markExamResult: MarkExamResultUseCase,
    private readonly addExamResultComment: AddExamResultCommentUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const input = createExamRequestSchema.parse(req.body);
    const examRequest = await this.createExamRequest.execute(input, req.auth.userId);
    res.status(201).json({ examRequest });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const query = listExamRequestsQuerySchema.parse(req.query);
    const items = await this.listExamRequests.execute(query);
    res.status(200).json({ items });
  };

  listByPatient = async (req: Request, res: Response): Promise<void> => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    const items = await this.listPatientExams.execute(patientId);
    res.status(200).json({ items });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const { id } = examRequestIdParamsSchema.parse(req.params);
    const examRequest = await this.getExamRequest.execute(id);
    res.status(200).json({ examRequest });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = examRequestIdParamsSchema.parse(req.params);
    const update = updateExamRequestSchema.parse(req.body);
    const cleanUpdate = Object.fromEntries(
      Object.entries(update).filter(([, value]) => value !== undefined),
    ) as UpdateExamRequestDto;
    const examRequest = await this.updateExamRequest.execute(id, cleanUpdate);
    res.status(200).json({ examRequest });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const { id } = examRequestIdParamsSchema.parse(req.params);
    const examRequest = await this.cancelExamRequest.execute(id, req.auth.userId);
    res.status(200).json({ examRequest });
  };

  markResult = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const { id } = examRequestIdParamsSchema.parse(req.params);
    const body = markExamResultSchema.parse(req.body ?? {});
    const examRequest = await this.markExamResult.execute(id, body, req.auth.userId);
    res.status(200).json({ examRequest });
  };

  addComment = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const { id } = examRequestIdParamsSchema.parse(req.params);
    const { content } = addExamResultCommentSchema.parse(req.body);
    const comment = await this.addExamResultComment.execute(id, content, req.auth.userId);
    res.status(201).json({ comment });
  };
}