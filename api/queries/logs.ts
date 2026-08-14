import { getDb } from "./connection";
import { auditLogs } from "@db/schema";
import { desc } from "drizzle-orm";

export async function writeLog(entry: {
  userId?: number;
  userName?: string;
  module: string;
  action: string;
  detail?: string;
}) {
  await getDb()
    .insert(auditLogs)
    .values({
      userId: entry.userId,
      userName: entry.userName ?? "",
      module: entry.module,
      action: entry.action,
      detail: entry.detail ?? "",
    });
}

export async function listLogs(limit = 100) {
  return getDb()
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}
