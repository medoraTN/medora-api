import { createApp } from "./app";
import { JwtTokenService } from "./infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "./infrastructure/auth/password.service";
import { env } from "./infrastructure/config/env";
import { prisma } from "./infrastructure/database/prisma/client";
import { PrismaBedRepository } from "./infrastructure/database/repositories/prisma-bed.repository";
import { PrismaIcuStayRepository } from "./infrastructure/database/repositories/prisma-icu-stay.repository";
import { PrismaPatientRepository } from "./infrastructure/database/repositories/prisma-patient.repository";
import { PrismaReservationRepository } from "./infrastructure/database/repositories/prisma-reservation.repository";
import { PrismaUnitRepository } from "./infrastructure/database/repositories/prisma-unit.repository";
import { PrismaOperatingRoomRepository } from "./infrastructure/database/repositories/prisma-operating-room.repository";
import { PrismaInterventionRepository } from "./infrastructure/database/repositories/prisma-intervention.repository";
import { PrismaUserRepository } from "./infrastructure/database/repositories/prisma-user.repository";
import { PrismaPharmacyItemRepository } from "./infrastructure/database/repositories/prisma-pharmacy-item.repository";
import { PrismaPharmacyStockMovementRepository } from "./infrastructure/database/repositories/prisma-pharmacy-stock-movement.repository";
import { PrismaExamRequestRepository } from "./infrastructure/database/repositories/prisma-exam-request.repository";
import { PrismaMedicalRecordRepository } from "./infrastructure/database/repositories/prisma-medical-record.repository";
import { startServer } from "./presentation/server";

// Composition root: picks the concrete implementations behind each port.
const users = new PrismaUserRepository(prisma);
const app = createApp(
  {
    users,
    userManagement: users,
    patients: new PrismaPatientRepository(prisma),
    reservations: new PrismaReservationRepository(prisma),
    units: new PrismaUnitRepository(prisma),
    beds: new PrismaBedRepository(prisma),
    operatingRooms: new PrismaOperatingRoomRepository(prisma),
    interventions: new PrismaInterventionRepository(prisma),
    icuStays: new PrismaIcuStayRepository(prisma),
    pharmacyItems: new PrismaPharmacyItemRepository(prisma),
    pharmacyMovements: new PrismaPharmacyStockMovementRepository(prisma),
    examRequests: new PrismaExamRequestRepository(prisma),
    medicalRecords: new PrismaMedicalRecordRepository(prisma),
    passwordHasher: new ScryptPasswordHasher(),
    tokens: new JwtTokenService({
      secret: env.jwtSecret,
      expiresIn: env.jwtExpiresIn,
    }),
  },
  env.corsOrigins,
);

startServer(app, env.port);
