import { Router } from "express";
import type { PasswordHasher } from "../../../application/ports/password-hasher";
import type { TokenService } from "../../../application/ports/token-service";
import { GetCurrentUserUseCase } from "../../../application/use-cases/get-current-user.use-case";
import { LoginUseCase } from "../../../application/use-cases/login.use-case";
import { CreatePatientUseCase } from "../../../application/use-cases/create-patient.use-case";
import { GetPatientUseCase } from "../../../application/use-cases/get-patient.use-case";
import { ListPatientsUseCase } from "../../../application/use-cases/list-patients.use-case";
import { PatientCareSyncService } from "../../../application/services/patient-care-sync.service";
import { UpdatePatientStatusUseCase } from "../../../application/use-cases/update-patient-status.use-case";
import { CreateReservationUseCase } from "../../../application/use-cases/create-reservation.use-case";
import { CancelReservationUseCase } from "../../../application/use-cases/cancel-reservation.use-case";
import { ListReservationHistoryUseCase } from "../../../application/use-cases/list-reservation-history.use-case";
import { ListReservationRemindersUseCase } from "../../../application/use-cases/list-reservation-reminders.use-case";
import { ListReservationSlotsUseCase } from "../../../application/use-cases/list-reservation-slots.use-case";
import { ListReservationsUseCase } from "../../../application/use-cases/list-reservations.use-case";
import { RescheduleReservationUseCase } from "../../../application/use-cases/reschedule-reservation.use-case";
import { UpdateReservationUseCase } from "../../../application/use-cases/update-reservation.use-case";
import { AdmitIcuStayUseCase } from "../../../application/use-cases/admit-icu-stay.use-case";
import { AssignBedUseCase } from "../../../application/use-cases/assign-bed.use-case";
import { CreateBedUseCase } from "../../../application/use-cases/create-bed.use-case";
import { CreateUnitUseCase } from "../../../application/use-cases/create-unit.use-case";
import { CancelExamRequestUseCase } from "../../../application/use-cases/cancel-exam-request.use-case";
import { CreateExamRequestUseCase } from "../../../application/use-cases/create-exam-request.use-case";
import { ListExamRequestsUseCase } from "../../../application/use-cases/list-exam-requests.use-case";
import { ListPatientExamsUseCase } from "../../../application/use-cases/list-patient-exams.use-case";
import { MarkExamResultUseCase } from "../../../application/use-cases/mark-exam-result.use-case";
import { UpdateExamRequestUseCase } from "../../../application/use-cases/update-exam-request.use-case";
import { CreateUserUseCase } from "../../../application/use-cases/create-user.use-case";
import { DischargeIcuStayUseCase } from "../../../application/use-cases/discharge-icu-stay.use-case";
import { ListBedHistoryUseCase } from "../../../application/use-cases/list-bed-history.use-case";
import { ListBedsUseCase } from "../../../application/use-cases/list-beds.use-case";
import { ListIcuStayHistoryUseCase } from "../../../application/use-cases/list-icu-stay-history.use-case";
import { ListIcuStaysUseCase } from "../../../application/use-cases/list-icu-stays.use-case";
import { ListUnitsUseCase } from "../../../application/use-cases/list-units.use-case";
import { ListUsersUseCase } from "../../../application/use-cases/list-users.use-case";
import { ReleaseBedUseCase } from "../../../application/use-cases/release-bed.use-case";
import { ResetUserPasswordUseCase } from "../../../application/use-cases/reset-user-password.use-case";
import { SetUserActiveUseCase } from "../../../application/use-cases/set-user-active.use-case";
import { TransferBedUseCase } from "../../../application/use-cases/transfer-bed.use-case";
import { UpdateBedStatusUseCase } from "../../../application/use-cases/update-bed-status.use-case";
import { UpdateIcuConditionUseCase } from "../../../application/use-cases/update-icu-condition.use-case";
import { UpdateIcuNotesUseCase } from "../../../application/use-cases/update-icu-notes.use-case";
import { UpdateUserRoleUseCase } from "../../../application/use-cases/update-user-role.use-case";
import { CreateOperatingRoomUseCase } from "../../../application/use-cases/create-operating-room.use-case";
import { ListOperatingRoomsUseCase } from "../../../application/use-cases/list-operating-rooms.use-case";
import { UpdateOperatingRoomStatusUseCase } from "../../../application/use-cases/update-operating-room-status.use-case";
import { CreateInterventionUseCase } from "../../../application/use-cases/create-intervention.use-case";
import { ListInterventionsUseCase } from "../../../application/use-cases/list-interventions.use-case";
import { UpdateInterventionUseCase } from "../../../application/use-cases/update-intervention.use-case";
import { CancelInterventionUseCase } from "../../../application/use-cases/cancel-intervention.use-case";
import { ListInterventionHistoryUseCase } from "../../../application/use-cases/list-intervention-history.use-case";
import { CreatePharmacyItemUseCase } from "../../../application/use-cases/create-pharmacy-item.use-case";
import { DeactivatePharmacyItemUseCase } from "../../../application/use-cases/deactivate-pharmacy-item.use-case";
import { GetPharmacyItemUseCase } from "../../../application/use-cases/get-pharmacy-item.use-case";
import { ListPharmacyAlertsUseCase } from "../../../application/use-cases/list-pharmacy-alerts.use-case";
import { ListPharmacyItemsUseCase } from "../../../application/use-cases/list-pharmacy-items.use-case";
import { UpdatePharmacyItemUseCase } from "../../../application/use-cases/update-pharmacy-item.use-case";
import { CreatePharmacyStockMovementUseCase } from "../../../application/use-cases/create-pharmacy-stock-movement.use-case";
import { ListPharmacyItemMovementsUseCase } from "../../../application/use-cases/list-pharmacy-item-movements.use-case";
import { ListPharmacyStockMovementsUseCase } from "../../../application/use-cases/list-pharmacy-stock-movements.use-case";
import { AddExamResultCommentUseCase } from "../../../application/use-cases/add-exam-result-comment.use-case";
import { GetExamRequestUseCase } from "../../../application/use-cases/get-exam-request.use-case";
import { AddClinicalNoteUseCase } from "../../../application/use-cases/add-clinical-note.use-case";
import { GetMedicalRecordUseCase } from "../../../application/use-cases/get-medical-record.use-case";
import { UpdateMedicalRecordUseCase } from "../../../application/use-cases/update-medical-record.use-case";
import type { BedRepository } from "../../../domain/repositories/bed.repository";
import type { ExamRequestRepository } from "../../../domain/repositories/exam-request.repository";
import type { IcuStayRepository } from "../../../domain/repositories/icu-stay.repository";
import type { MedicalRecordRepository } from "../../../domain/repositories/medical-record.repository";
import type { PatientRepository } from "../../../domain/repositories/patient.repository";
import type { ReservationRepository } from "../../../domain/repositories/reservation.repository";
import type { UnitRepository } from "../../../domain/repositories/unit.repository";
import type { OperatingRoomRepository } from "../../../domain/repositories/operating-room.repository";
import type { InterventionRepository } from "../../../domain/repositories/intervention.repository";
import type { PharmacyItemRepository } from "../../../domain/repositories/pharmacy-item.repository";
import type { PharmacyStockMovementRepository } from "../../../domain/repositories/pharmacy-stock-movement.repository";
import type {
  UserManagementRepository,
  UserRepository,
} from "../../../domain/repositories/user.repository";
import { AuthController } from "../controllers/auth.controller";
import { BedController } from "../controllers/bed.controller";
import { ExamRequestController } from "../controllers/exam-request.controller";
import { IcuController } from "../controllers/icu.controller";
import { MedicalRecordController } from "../controllers/medical-record.controller";
import { PatientController } from "../controllers/patient.controller";
import { ReservationController } from "../controllers/reservation.controller";
import { UnitController } from "../controllers/unit.controller";
import { UserController } from "../controllers/user.controller";
import { OperatingRoomController } from "../controllers/operating-room.controller";
import { InterventionController } from "../controllers/intervention.controller";
import { PharmacyItemController } from "../controllers/pharmacy-item.controller";
import { PharmacyStockMovementController } from "../controllers/pharmacy-stock-movement.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { createAuthRouter } from "./auth.routes";
import { createBedRouter } from "./bed.routes";
import { createExamRequestRouter } from "./exam-request.routes";
import { createIcuRouter } from "./icu.routes";
import { createMedicalRecordRouter } from "./medical-record.routes";
import { createPatientRouter } from "./patient.routes";
import { createReservationRouter } from "./reservation.routes";
import { createUnitRouter } from "./unit.routes";
import { createUserRouter } from "./user.routes";
import { createOperatingRoomRouter } from "./operating-room.routes";
import { createInterventionRouter } from "./intervention.routes";
import { createPharmacyItemRouter } from "./pharmacy-item.routes";

export interface ApiDependencies {
  users: UserRepository;
  userManagement?: UserManagementRepository;
  patients: PatientRepository;
  reservations?: ReservationRepository;
  units?: UnitRepository;
  beds?: BedRepository;
  operatingRooms?: OperatingRoomRepository;
  interventions?: InterventionRepository;
  icuStays?: IcuStayRepository;
  pharmacyItems?: PharmacyItemRepository;
  pharmacyMovements?: PharmacyStockMovementRepository;
  examRequests?: ExamRequestRepository;
  medicalRecords?: MedicalRecordRepository;
  passwordHasher: PasswordHasher;
  tokens: TokenService;
}

export function createApiRouter({
  users,
  userManagement,
  patients,
  reservations,
  units,
  beds,
  operatingRooms,
  interventions,
  icuStays,
  pharmacyItems,
  pharmacyMovements,
  examRequests,
  medicalRecords,
  passwordHasher,
  tokens,
}: ApiDependencies): Router {
  const router = Router();
  const requireAuthentication = authenticate(tokens, users);
  const careSync = new PatientCareSyncService(patients, beds, examRequests, reservations, icuStays);
  const authController = new AuthController(
    new LoginUseCase(users, passwordHasher, tokens),
    new GetCurrentUserUseCase(users),
  );

  router.use("/auth", createAuthRouter(authController, requireAuthentication));
  if (userManagement) {
    const userController = new UserController(
      new ListUsersUseCase(userManagement),
      new CreateUserUseCase(userManagement, passwordHasher),
      new UpdateUserRoleUseCase(userManagement),
      new SetUserActiveUseCase(userManagement),
      new ResetUserPasswordUseCase(userManagement, passwordHasher),
    );
    router.use(
      "/users",
      createUserRouter(userController, requireAuthentication),
    );
  }
  const patientController = new PatientController(
    new CreatePatientUseCase(patients),
    new ListPatientsUseCase(patients),
    new GetPatientUseCase(patients),
    new UpdatePatientStatusUseCase(patients, careSync),
  );
  router.use(
    "/patients",
    createPatientRouter(patientController, requireAuthentication),
  );
  if (medicalRecords) {
    const medicalRecordController = new MedicalRecordController(
      new GetMedicalRecordUseCase(medicalRecords, patients),
      new UpdateMedicalRecordUseCase(medicalRecords, patients),
      new AddClinicalNoteUseCase(medicalRecords, patients),
    );
    router.use(
      "/patients/:patientId/medical-record",
      createMedicalRecordRouter(medicalRecordController, requireAuthentication),
    );
  }
  if (reservations) {
    const reservationController = new ReservationController(
      new CreateReservationUseCase(reservations, patients),
      new ListReservationsUseCase(reservations),
      new ListReservationRemindersUseCase(reservations),
      new ListReservationSlotsUseCase(reservations),
      new UpdateReservationUseCase(reservations),
      new RescheduleReservationUseCase(reservations),
      new CancelReservationUseCase(reservations),
      new ListReservationHistoryUseCase(reservations),
    );
    router.use(
      "/reservations",
      createReservationRouter(reservationController, requireAuthentication),
    );
  }
  if (units && beds) {
    const unitController = new UnitController(
      new CreateUnitUseCase(units),
      new ListUnitsUseCase(units),
    );
    const bedController = new BedController(
      new CreateBedUseCase(beds, units),
      new ListBedsUseCase(beds),
      new AssignBedUseCase(beds, patients, careSync),
      new TransferBedUseCase(beds),
      new ReleaseBedUseCase(beds),
      new UpdateBedStatusUseCase(beds),
      new ListBedHistoryUseCase(beds),
    );
    router.use(
      "/units",
      createUnitRouter(unitController, requireAuthentication),
    );
    router.use("/beds", createBedRouter(bedController, requireAuthentication));
    if (icuStays) {
      const icuController = new IcuController(
        new AdmitIcuStayUseCase(icuStays, beds, units, patients, careSync),
        new ListIcuStaysUseCase(icuStays),
        new UpdateIcuConditionUseCase(icuStays),
        new UpdateIcuNotesUseCase(icuStays),
        new DischargeIcuStayUseCase(icuStays, beds),
        new ListIcuStayHistoryUseCase(icuStays),
      );
      router.use("/icu", createIcuRouter(icuController, requireAuthentication));
    }
  }
  if (operatingRooms && interventions) {
    const roomController = new OperatingRoomController(
      new CreateOperatingRoomUseCase(operatingRooms),
      new ListOperatingRoomsUseCase(operatingRooms),
      new UpdateOperatingRoomStatusUseCase(operatingRooms),
    );
    const interventionController = new InterventionController(
      new CreateInterventionUseCase(interventions, patients),
      new ListInterventionsUseCase(interventions),
      new UpdateInterventionUseCase(interventions, patients),
      new CancelInterventionUseCase(interventions),
      new ListInterventionHistoryUseCase(interventions),
    );
    router.use(
      "/operating-rooms",
      createOperatingRoomRouter(roomController, requireAuthentication),
    );
    router.use(
      "/interventions",
      createInterventionRouter(interventionController, requireAuthentication),
    );
  }
  if (pharmacyItems && pharmacyMovements) {
    const pharmacyController = new PharmacyItemController(
      new CreatePharmacyItemUseCase(pharmacyItems),
      new ListPharmacyItemsUseCase(pharmacyItems),
      new ListPharmacyAlertsUseCase(pharmacyItems),
      new GetPharmacyItemUseCase(pharmacyItems),
      new UpdatePharmacyItemUseCase(pharmacyItems),
      new DeactivatePharmacyItemUseCase(pharmacyItems),
    );
    const movementController = new PharmacyStockMovementController(
      new CreatePharmacyStockMovementUseCase(pharmacyMovements, pharmacyItems),
      new ListPharmacyStockMovementsUseCase(pharmacyMovements),
      new ListPharmacyItemMovementsUseCase(pharmacyMovements, pharmacyItems),
    );
    router.use("/pharmacy/items", createPharmacyItemRouter(pharmacyController, movementController, requireAuthentication));
  }
  if (examRequests) {
    const examRequestController = new ExamRequestController(
      new CreateExamRequestUseCase(examRequests, patients, undefined, careSync),
      new ListExamRequestsUseCase(examRequests),
      new ListPatientExamsUseCase(examRequests, patients),
      new GetExamRequestUseCase(examRequests),
      new UpdateExamRequestUseCase(examRequests),
      new CancelExamRequestUseCase(examRequests, careSync),
      new MarkExamResultUseCase(examRequests, careSync),
      new AddExamResultCommentUseCase(examRequests),
    );
    router.use("/exams", createExamRequestRouter(examRequestController, requireAuthentication));
  }
  return router;
}
