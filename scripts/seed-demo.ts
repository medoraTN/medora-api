import { ScryptPasswordHasher } from "../src/infrastructure/auth/password.service";
import { prisma } from "../src/infrastructure/database/prisma/client";

const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "password-123";

function daysFromNow(days: number, hour = 10): Date {
  const date = new Date();
  date.setUTCHours(hour, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

async function ensureUser(input: {
  email: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "MEDICAL" | "ADMIN_STAFF" | "SUPERVISOR";
  passwordHash: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role,
      passwordHash: input.passwordHash,
      isActive: true,
    },
  });
}

async function ensurePatient(input: {
  recordNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  sex: "FEMALE" | "MALE" | "OTHER" | "UNKNOWN";
  phone: string;
  address: string;
  arrivalReason: string;
  urgencyLevel: number;
  status:
    | "WAITING"
    | "IN_PROGRESS"
    | "IN_EXAMINATION"
    | "WAITING_RESULT"
    | "READY_FOR_DISCHARGE"
    | "DISCHARGED"
    | "TRANSFERRED"
    | "CANCELLED";
  internalNotes: string;
}) {
  const existing = await prisma.patient.findUnique({ where: { recordNumber: input.recordNumber } });
  if (existing) return existing;
  return prisma.patient.create({ data: input });
}

async function main(): Promise<void> {
  console.log("Seeding Medora demo data…");
  const passwordHash = await new ScryptPasswordHasher().hash(PASSWORD);

  const admin = await ensureUser({
    email: "admin@medora.test",
    firstName: "Ada",
    lastName: "Admin",
    role: "ADMIN",
    passwordHash,
  });
  const medical = await ensureUser({
    email: "medical@medora.test",
    firstName: "Sami",
    lastName: "Médecin",
    role: "MEDICAL",
    passwordHash,
  });
  const staff = await ensureUser({
    email: "staff@medora.test",
    firstName: "Lina",
    lastName: "Accueil",
    role: "ADMIN_STAFF",
    passwordHash,
  });
  const supervisor = await ensureUser({
    email: "supervisor@medora.test",
    firstName: "Karim",
    lastName: "Superviseur",
    role: "SUPERVISOR",
    passwordHash,
  });
  console.log(`Users ready (password: ${PASSWORD})`);
  console.log(`  admin@medora.test / medical@medora.test / staff@medora.test / supervisor@medora.test`);

  const patients = [
    await ensurePatient({
      recordNumber: "DEMO-001",
      firstName: "Amine",
      lastName: "Ben Salah",
      dateOfBirth: new Date("1988-03-12"),
      sex: "MALE",
      phone: "+21621110001",
      address: "12 rue de la République, Tunis",
      arrivalReason: "Douleur thoracique",
      urgencyLevel: 1,
      status: "IN_PROGRESS",
      internalNotes: "Surveillance ECG",
    }),
    await ensurePatient({
      recordNumber: "DEMO-002",
      firstName: "Sarra",
      lastName: "Trabelsi",
      dateOfBirth: new Date("1995-07-21"),
      sex: "FEMALE",
      phone: "+21621110002",
      address: "5 avenue Habib Bourguiba, Sousse",
      arrivalReason: "Fièvre et toux",
      urgencyLevel: 3,
      status: "WAITING_RESULT",
      internalNotes: "Bilan biologique en cours",
    }),
    await ensurePatient({
      recordNumber: "DEMO-003",
      firstName: "Youssef",
      lastName: "Gharbi",
      dateOfBirth: new Date("1979-11-04"),
      sex: "MALE",
      phone: "+21621110003",
      address: "8 cité El Menzah, Ariana",
      arrivalReason: "Traumatisme cheville",
      urgencyLevel: 3,
      status: "WAITING",
      internalNotes: "Attente radio",
    }),
    await ensurePatient({
      recordNumber: "DEMO-004",
      firstName: "Nour",
      lastName: "Jebali",
      dateOfBirth: new Date("2001-01-30"),
      sex: "FEMALE",
      phone: "+21621110004",
      address: "22 rue Ibn Khaldoun, Sfax",
      arrivalReason: "Migraine intense",
      urgencyLevel: 4,
      status: "IN_EXAMINATION",
      internalNotes: "Scanner demandé",
    }),
    await ensurePatient({
      recordNumber: "DEMO-005",
      firstName: "Karim",
      lastName: "Mansouri",
      dateOfBirth: new Date("1967-09-15"),
      sex: "MALE",
      phone: "+21621110005",
      address: "3 rue des Orangers, Bizerte",
      arrivalReason: "Dyspnée",
      urgencyLevel: 1,
      status: "READY_FOR_DISCHARGE",
      internalNotes: "Traitement terminé",
    }),
    await ensurePatient({
      recordNumber: "DEMO-006",
      firstName: "Ines",
      lastName: "Khelifi",
      dateOfBirth: new Date("1992-04-08"),
      sex: "FEMALE",
      phone: "+21621110006",
      address: "14 rue de Carthage, Tunis",
      arrivalReason: "Douleur abdominale",
      urgencyLevel: 2,
      status: "IN_PROGRESS",
      internalNotes: "Échographie prévue",
    }),
    await ensurePatient({
      recordNumber: "DEMO-007",
      firstName: "Omar",
      lastName: "Bouazizi",
      dateOfBirth: new Date("1955-12-02"),
      sex: "MALE",
      phone: "+21621110007",
      address: "9 avenue de France, Tunis",
      arrivalReason: "Chute à domicile",
      urgencyLevel: 2,
      status: "WAITING",
      internalNotes: "Suspicion fracture",
    }),
    await ensurePatient({
      recordNumber: "DEMO-008",
      firstName: "Hana",
      lastName: "Riahi",
      dateOfBirth: new Date("1984-06-19"),
      sex: "FEMALE",
      phone: "+21621110008",
      address: "27 rue de Marseille, Tunis",
      arrivalReason: "Contrôle post-opératoire",
      urgencyLevel: 5,
      status: "DISCHARGED",
      internalNotes: "Sortie ce matin",
    }),
  ];
  console.log(`Patients ready: ${patients.length}`);

  const units = {
    emergency:
      (await prisma.unit.findUnique({ where: { name: "Urgence A" } })) ??
      (await prisma.unit.create({ data: { name: "Urgence A", kind: "EMERGENCY" } })),
    or:
      (await prisma.unit.findUnique({ where: { name: "Bloc 1" } })) ??
      (await prisma.unit.create({ data: { name: "Bloc 1", kind: "OR" } })),
    icu:
      (await prisma.unit.findUnique({ where: { name: "ICU 1" } })) ??
      (await prisma.unit.create({ data: { name: "ICU 1", kind: "ICU" } })),
  };

  async function ensureBed(unitId: string, code: string, type: "STANDARD" | "MONITORING" | "ISOLATION") {
    const existing = await prisma.bed.findUnique({
      where: { unitId_code: { unitId, code } },
    });
    if (existing) return existing;
    return prisma.bed.create({
      data: { unitId, code, type, status: "FREE" },
    });
  }

  const beds = {
    u01: await ensureBed(units.emergency.id, "U-01", "STANDARD"),
    u02: await ensureBed(units.emergency.id, "U-02", "MONITORING"),
    u03: await ensureBed(units.emergency.id, "U-03", "STANDARD"),
    u04: await ensureBed(units.emergency.id, "U-04", "ISOLATION"),
    icu01: await ensureBed(units.icu.id, "ICU-01", "MONITORING"),
    icu02: await ensureBed(units.icu.id, "ICU-02", "MONITORING"),
    or01: await ensureBed(units.or.id, "OR-PREP-1", "STANDARD"),
  };
  console.log("Units and beds ready");

  async function assignIfFree(bedId: string, patientId: string) {
    const bed = await prisma.bed.findUnique({ where: { id: bedId } });
    if (!bed || bed.currentPatientId) return;
    const occupied = await prisma.bed.findUnique({ where: { currentPatientId: patientId } });
    if (occupied) return;
    await prisma.bed.update({
      where: { id: bedId },
      data: { status: "OCCUPIED", currentPatientId: patientId },
    });
    await prisma.bedAssignmentHistory.create({
      data: {
        bedId,
        patientId,
        event: "ASSIGNED",
        toBedId: bedId,
        actorUserId: staff.id,
      },
    });
  }

  await assignIfFree(beds.u01.id, patients[0].id);
  await assignIfFree(beds.u02.id, patients[1].id);
  await assignIfFree(beds.u03.id, patients[5].id);
  await assignIfFree(beds.icu01.id, patients[3].id);
  console.log("Bed assignments ready");

  const activeIcu = await prisma.icuStay.findFirst({
    where: { patientId: patients[3].id, dischargedAt: null },
  });
  if (!activeIcu) {
    await prisma.icuStay.create({
      data: {
        patientId: patients[3].id,
        bedId: beds.icu01.id,
        condition: "WATCH",
        internalNotes: "Surveillance neurologique",
        admittedById: medical.id,
        history: {
          create: {
            event: "ADMITTED",
            condition: "WATCH",
            notes: "Admission ICU démo",
            actorUserId: medical.id,
          },
        },
      },
    });
  }
  console.log("ICU stay ready");

  const roomA =
    (await prisma.operatingRoom.findUnique({ where: { name: "Salle A" } })) ??
    (await prisma.operatingRoom.create({
      data: { name: "Salle A", service: "Chirurgie générale", status: "AVAILABLE" },
    }));
  const roomB =
    (await prisma.operatingRoom.findUnique({ where: { name: "Salle B" } })) ??
    (await prisma.operatingRoom.create({
      data: { name: "Salle B", service: "Orthopédie", status: "PREPARING" },
    }));

  const existingIntervention = await prisma.surgicalIntervention.findFirst({
    where: { patientId: patients[5].id, surgeon: "Dr. Haddad" },
  });
  if (!existingIntervention) {
    const intervention = await prisma.surgicalIntervention.create({
      data: {
        patientId: patients[5].id,
        operatingRoomId: roomA.id,
        surgeon: "Dr. Haddad",
        scheduledAt: daysFromNow(1, 9),
        durationMinutes: 90,
        status: "PLANNED",
      },
    });
    await prisma.surgicalInterventionHistory.create({
      data: {
        interventionId: intervention.id,
        action: "CREATED",
        snapshot: intervention,
        actorUserId: medical.id,
      },
    });
  }
  console.log("Operating rooms and intervention ready");

  async function ensureReservation(input: {
    patientId: string;
    serviceType: "CONSULTATION" | "EXAM" | "LAB" | "IMAGING" | "OR";
    service: string;
    practitioner?: string;
    examination?: string;
    roomId?: string;
    scheduledAt: Date;
    durationMinutes: number;
    status: "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "POSTPONED";
  }) {
    const existing = await prisma.reservation.findFirst({
      where: {
        patientId: input.patientId,
        service: input.service,
        scheduledAt: input.scheduledAt,
      },
    });
    if (existing) return existing;
    const reservation = await prisma.reservation.create({
      data: {
        patientId: input.patientId,
        serviceType: input.serviceType,
        service: input.service,
        practitioner: input.practitioner ?? null,
        examination: input.examination ?? null,
        roomId: input.roomId ?? null,
        scheduledAt: input.scheduledAt,
        durationMinutes: input.durationMinutes,
        status: input.status,
      },
    });
    await prisma.reservationHistory.create({
      data: {
        reservationId: reservation.id,
        action: "CREATED",
        snapshot: reservation,
        actorUserId: staff.id,
      },
    });
    return reservation;
  }

  await ensureReservation({
    patientId: patients[2].id,
    serviceType: "IMAGING",
    service: "Radio cheville",
    practitioner: "Dr. Sassi",
    examination: "Radio bilatérale",
    scheduledAt: daysFromNow(0, 11),
    durationMinutes: 30,
    status: "CONFIRMED",
  });
  await ensureReservation({
    patientId: patients[1].id,
    serviceType: "LAB",
    service: "Bilan sanguin",
    practitioner: "Labo central",
    scheduledAt: daysFromNow(0, 14),
    durationMinutes: 20,
    status: "IN_PROGRESS",
  });
  await ensureReservation({
    patientId: patients[6].id,
    serviceType: "CONSULTATION",
    service: "Consultation urgences",
    practitioner: "Dr. Médecin",
    scheduledAt: daysFromNow(1, 8),
    durationMinutes: 30,
    status: "PENDING",
  });
  await ensureReservation({
    patientId: patients[5].id,
    serviceType: "OR",
    service: "Intervention abdominale",
    practitioner: "Dr. Haddad",
    roomId: roomA.id,
    scheduledAt: daysFromNow(1, 9),
    durationMinutes: 90,
    status: "CONFIRMED",
  });
  console.log("Reservations ready");

  async function ensureExam(input: {
    patientId: string;
    type: "BIOLOGY" | "RADIOLOGY" | "ULTRASOUND" | "CT" | "MRI" | "OTHER";
    description: string;
    priority: "ROUTINE" | "URGENT" | "STAT";
    status: "REQUESTED" | "SCHEDULED" | "IN_PROGRESS" | "RESULT_AVAILABLE" | "CANCELLED";
    resultNote?: string;
    scheduledAt?: Date;
  }) {
    const existing = await prisma.examRequest.findFirst({
      where: { patientId: input.patientId, description: input.description },
    });
    if (existing) return existing;
    return prisma.examRequest.create({
      data: {
        patientId: input.patientId,
        type: input.type,
        description: input.description,
        requestedAt: daysFromNow(-1, 9),
        priority: input.priority,
        status: input.status,
        resultNote: input.resultNote ?? null,
        resultLink: input.status === "RESULT_AVAILABLE" ? "https://files.example/result-demo.pdf" : null,
        scheduledAt: input.scheduledAt ?? null,
        createdById: medical.id,
      },
    });
  }

  const biology = await ensureExam({
    patientId: patients[1].id,
    type: "BIOLOGY",
    description: "NFS + CRP",
    priority: "URGENT",
    status: "IN_PROGRESS",
    scheduledAt: daysFromNow(0, 12),
  });
  const radiology = await ensureExam({
    patientId: patients[2].id,
    type: "RADIOLOGY",
    description: "Radio cheville droite",
    priority: "ROUTINE",
    status: "REQUESTED",
  });
  const ct = await ensureExam({
    patientId: patients[3].id,
    type: "CT",
    description: "Scanner cérébral",
    priority: "STAT",
    status: "SCHEDULED",
    scheduledAt: daysFromNow(0, 16),
  });
  const done = await ensureExam({
    patientId: patients[4].id,
    type: "BIOLOGY",
    description: "Gaz du sang",
    priority: "URGENT",
    status: "RESULT_AVAILABLE",
    resultNote: "Gazométrie normalisée. Pas d’hypoxémie.",
  });
  const commentCount = await prisma.examResultComment.count({ where: { examRequestId: done.id } });
  if (commentCount === 0) {
    await prisma.examResultComment.create({
      data: {
        examRequestId: done.id,
        content: "Résultat validé, patient stable pour sortie.",
        authorId: medical.id,
      },
    });
  }
  console.log(`Exams ready (${biology.id.slice(0, 6)}…, ${radiology.id.slice(0, 6)}…, ${ct.id.slice(0, 6)}…)`);

  for (const patient of [patients[0], patients[1], patients[3]]) {
    const record = await prisma.medicalRecord.findUnique({ where: { patientId: patient.id } });
    if (record) continue;
    await prisma.medicalRecord.create({
      data: {
        patientId: patient.id,
        admissionReason: patient.arrivalReason,
        allergies: patient.id === patients[1].id ? "Pénicilline" : null,
        essentialHistory: "Antécédents renseignés pour la démo",
        diagnosis: patient.id === patients[0].id ? "Suspicion SCA" : null,
        notes: {
          create: {
            content: "Note clinique initiale — seed démo.",
            authorId: medical.id,
          },
        },
      },
    });
  }
  console.log("Medical records ready");

  const pharmacyItems = [
    { name: "Paracétamol 1g", category: "MEDICATION" as const, unit: "boîte", quantity: 40, alertThreshold: 10 },
    { name: "Amoxicilline 500mg", category: "MEDICATION" as const, unit: "boîte", quantity: 4, alertThreshold: 8 },
    { name: "Sérum physiologique", category: "CONSUMABLE" as const, unit: "flacon", quantity: 0, alertThreshold: 5 },
    { name: "Compresses stériles", category: "CONSUMABLE" as const, unit: "paquet", quantity: 25, alertThreshold: 10 },
    { name: "Oxymètre de pouls", category: "EQUIPMENT" as const, unit: "pièce", quantity: 6, alertThreshold: 2 },
    { name: "Gants nitrile M", category: "CONSUMABLE" as const, unit: "boîte", quantity: 12, alertThreshold: 5 },
  ];

  for (const item of pharmacyItems) {
    const existing = await prisma.pharmacyItem.findFirst({ where: { name: item.name } });
    if (existing) continue;
    const created = await prisma.pharmacyItem.create({ data: { ...item, isActive: true } });
    if (item.quantity > 0) {
      await prisma.pharmacyStockMovement.create({
        data: {
          itemId: created.id,
          userId: staff.id,
          type: "IN",
          quantity: item.quantity,
          occurredAt: daysFromNow(-2, 9),
          comment: "Stock initial démo",
        },
      });
    }
  }

  const amox = await prisma.pharmacyItem.findFirst({ where: { name: "Amoxicilline 500mg" } });
  if (amox) {
    const outCount = await prisma.pharmacyStockMovement.count({
      where: { itemId: amox.id, type: "OUT", comment: "Dispensation urgence démo" },
    });
    if (outCount === 0 && amox.quantity >= 2) {
      await prisma.$transaction([
        prisma.pharmacyStockMovement.create({
          data: {
            itemId: amox.id,
            userId: medical.id,
            type: "OUT",
            quantity: 2,
            reason: "DISPENSING",
            occurredAt: daysFromNow(-1, 15),
            comment: "Dispensation urgence démo",
          },
        }),
        prisma.pharmacyItem.update({
          where: { id: amox.id },
          data: { quantity: amox.quantity - 2 },
        }),
      ]);
    }
  }
  console.log("Pharmacy catalog and movements ready");

  console.log("\nDemo seed complete.");
  console.log("Login examples:");
  console.log(`  admin@medora.test / ${PASSWORD}`);
  console.log(`  medical@medora.test / ${PASSWORD}`);
  console.log(`  staff@medora.test / ${PASSWORD}`);
  void supervisor;
  void admin;
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed demo data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
