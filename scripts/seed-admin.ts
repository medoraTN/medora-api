import { ScryptPasswordHasher } from "../src/infrastructure/auth/password.service";
import { prisma } from "../src/infrastructure/database/prisma/client";

const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@medora.test").trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD ?? "password-123";
const firstName = process.env.SEED_ADMIN_FIRST_NAME ?? "Ada";
const lastName = process.env.SEED_ADMIN_LAST_NAME ?? "Admin";

async function main(): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin already exists: ${existing.email} (${existing.id})`);
    return;
  }

  const passwordHash = await new ScryptPasswordHasher().hash(password);
  const admin = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName,
      lastName,
      role: "ADMIN",
      isActive: true,
    },
  });

  console.log(`Admin created: ${admin.email} (${admin.id})`);
  console.log(`Login with password: ${password}`);
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
