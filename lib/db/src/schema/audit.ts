import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { incidentsTable } from "./incidents";

export const auditTable = pgTable("audit_entries", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id")
    .notNull()
    .references(() => incidentsTable.id, { onDelete: "cascade" }),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  field: text("field"),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AuditEntry = typeof auditTable.$inferSelect;
export type InsertAuditEntry = typeof auditTable.$inferInsert;
