import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { incidentsTable, auditTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";

const router: IRouter = Router();

const STATUSES = ["Open", "In Progress", "Resolved", "Closed"] as const;
const SEVERITIES = ["P1", "P2", "P3", "P4"] as const;

// Dashboard summary aggregates
router.get("/dashboard/summary", async (_req, res) => {
  const rows = await db
    .select({
      severity: incidentsTable.severity,
      status: incidentsTable.status,
    })
    .from(incidentsTable);

  const statusCounts: Record<string, number> = {
    Open: 0,
    "In Progress": 0,
    Resolved: 0,
    Closed: 0,
  };
  const severityCounts: Record<string, number> = {
    P1: 0,
    P2: 0,
    P3: 0,
    P4: 0,
  };

  for (const row of rows) {
    if (row.status in statusCounts) statusCounts[row.status]! += 1;
    if (row.severity in severityCounts) severityCounts[row.severity]! += 1;
  }

  res.json({
    total: rows.length,
    open: statusCounts["Open"],
    inProgress: statusCounts["In Progress"],
    resolved: statusCounts["Resolved"],
    closed: statusCounts["Closed"],
    p1: severityCounts["P1"],
    p2: severityCounts["P2"],
    p3: severityCounts["P3"],
    p4: severityCounts["P4"],
    byStatus: STATUSES.map((status) => ({ status, count: statusCounts[status] })),
    bySeverity: SEVERITIES.map((severity) => ({
      severity,
      count: severityCounts[severity],
    })),
  });
});

// Recent activity feed across all incidents
router.get("/activity", async (req, res) => {
  const rawLimit = Number(req.query.limit);
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

  const rows = await db
    .select({
      id: auditTable.id,
      incidentId: auditTable.incidentId,
      incidentCode: incidentsTable.code,
      incidentTitle: incidentsTable.title,
      actor: auditTable.actor,
      action: auditTable.action,
      field: auditTable.field,
      oldValue: auditTable.oldValue,
      newValue: auditTable.newValue,
      createdAt: auditTable.createdAt,
    })
    .from(auditTable)
    .innerJoin(incidentsTable, eq(auditTable.incidentId, incidentsTable.id))
    .orderBy(desc(auditTable.createdAt), desc(auditTable.id))
    .limit(limit);

  res.json(
    rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
  );
});

export default router;
