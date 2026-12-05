import { prisma } from "./prisma";

export async function getFlags() {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    dealWatchEnabled: (map.get("dealWatchEnabled") ?? "true") === "true",
    supportEmail: map.get("supportEmail") ?? "hello@dealfinder.test",
    workspaceName: map.get("workspaceName") ?? "Deal Finder",
  };
}

export async function upsertSetting(key: string, value: string) {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
