import { prisma } from "../src/infrastructure/database/prisma/client";

const patients = [
  {
    recordNumber: "SEED-P001",
    firstName: "Amine",
    lastName: "Ben Salah",
    dateOfBirth: new Date("1988-03-12"),
    sex: "MALE" as const,
    phone: "+21620000001",
    address: "12 rue de la République, Tunis",
    arrivalReason: "Douleur thoracique",
    urgencyLevel: 2,
    status: "WAITING" as const,
    internalNotes: "Seed patient 1",
  },
  {
    recordNumber: "SEED-P002",
    firstName: "Sarra",
    lastName: "Trabelsi",
    dateOfBirth: new Date("1995-07-21"),
    sex: "FEMALE" as const,
    phone: "+21620000002",
    address: "5 avenue Habib Bourguiba, Sousse",
    arrivalReason: "Fièvre et toux",
    urgencyLevel: 3,
    status: "IN_PROGRESS" as const,
    internalNotes: "Seed patient 2",
  },
  {
    recordNumber: "SEED-P003",
    firstName: "Youssef",
    lastName: "Gharbi",
    dateOfBirth: new Date("1979-11-04"),
    sex: "MALE" as const,
    phone: "+21620000003",
    address: "8 cité El Menzah, Ariana",
    arrivalReason: "Traumatisme cheville",
    urgencyLevel: 3,
    status: "WAITING" as const,
    internalNotes: "Seed patient 3",
  },
  {
    recordNumber: "SEED-P004",
    firstName: "Nour",
    lastName: "Jebali",
    dateOfBirth: new Date("2001-01-30"),
    sex: "FEMALE" as const,
    phone: "+21620000004",
    address: "22 rue Ibn Khaldoun, Sfax",
    arrivalReason: "Migraine intense",
    urgencyLevel: 4,
    status: "IN_EXAMINATION" as const,
    internalNotes: "Seed patient 4",
  },
  {
    recordNumber: "SEED-P005",
    firstName: "Karim",
    lastName: "Mansouri",
    dateOfBirth: new Date("1967-09-15"),
    sex: "MALE" as const,
    phone: "+21620000005",
    address: "3 rue des Orangers, Bizerte",
    arrivalReason: "Dyspnée",
    urgencyLevel: 1,
    status: "WAITING" as const,
    internalNotes: "Seed patient 5",
  },
];

async function main(): Promise<void> {
  let created = 0;
  let skipped = 0;

  for (const patient of patients) {
    const existing = await prisma.patient.findFirst({
      where: {
        OR: [{ recordNumber: patient.recordNumber }, { phone: patient.phone }],
      },
    });

    if (existing) {
      console.log(`Skip ${patient.recordNumber}: already exists (${existing.id})`);
      skipped += 1;
      continue;
    }

    const saved = await prisma.patient.create({ data: patient });
    console.log(`Created ${saved.recordNumber}: ${saved.firstName} ${saved.lastName} (${saved.id})`);
    created += 1;
  }

  console.log(`Done. Created ${created}, skipped ${skipped}.`);
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed patients:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
