import { PrismaClient } from "@prisma/client";
import { DEFAULT_CONFIG } from "../src/lib/nepse/config";

const prisma = new PrismaClient();

async function main() {
  const cfg = await prisma.chargeConfig.create({
    data: {
      label: "2025/26 post-2081 BS revision",
      active: true,
      minCommission: DEFAULT_CONFIG.minCommission,
      sebonFeeRate: DEFAULT_CONFIG.sebonFeeRate,
      dpCharge: DEFAULT_CONFIG.dpCharge,
      cgtIndividualLong: DEFAULT_CONFIG.cgt.individualLongTerm,
      cgtIndividualShort: DEFAULT_CONFIG.cgt.individualShortTerm,
      cgtInstitutional: DEFAULT_CONFIG.cgt.institutional,
      longTermHoldingDays: DEFAULT_CONFIG.longTermHoldingDays,
      slabs: {
        create: DEFAULT_CONFIG.equityCommissionSlabs.map((s, i) => ({
          upTo: s.upTo ?? null,
          rate: s.rate,
          sortOrder: i,
        })),
      },
    },
  });
  console.log("Seeded charge config:", cfg.id);
}

main().finally(() => prisma.$disconnect());
