import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { db } from "@workspace/db";
import { incidentsTable, commentsTable, auditTable } from "@workspace/db";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  AddCommentBody,
  ListIncidentsQueryParams,
} from "@workspace/api-zod";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";

const router: IRouter = Router();

const DEFAULT_ACTOR = "On-call Operator";

type IncidentRow = typeof incidentsTable.$inferSelect;
type CommentRow = typeof commentsTable.$inferSelect;
type AuditRow = typeof auditTable.$inferSelect;

function serializeIncident(row: IncidentRow) {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    severity: row.severity,
    status: row.status,
    owner: row.owner,
    affectedSystem: row.affectedSystem,
    raisedAt: row.raisedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeComment(row: CommentRow) {
  return {
    id: row.id,
    incidentId: row.incidentId,
    author: row.author,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeAudit(row: AuditRow) {
  return {
    id: row.id,
    incidentId: row.incidentId,
    actor: row.actor,
    action: row.action,
    field: row.field,
    oldValue: row.oldValue,
    newValue: row.newValue,
    createdAt: row.createdAt.toISOString(),
  };
}

// List incidents (with optional filters)
router.get("/incidents", async (req, res) => {
  const parsed = ListIncidentsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }
  const { status, severity, owner, affectedSystem, search } = parsed.data;

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(incidentsTable.status, status));
  if (severity) conditions.push(eq(incidentsTable.severity, severity));
  if (owner) conditions.push(eq(incidentsTable.owner, owner));
  if (affectedSystem)
    conditions.push(eq(incidentsTable.affectedSystem, affectedSystem));
  if (search) {
    const term = `%${search}%`;
    const searchClause = or(
      ilike(incidentsTable.title, term),
      ilike(incidentsTable.description, term),
      ilike(incidentsTable.code, term),
      ilike(incidentsTable.owner, term),
      ilike(incidentsTable.affectedSystem, term),
    );
    if (searchClause) conditions.push(searchClause);
  }

  const rows = await db
    .select()
    .from(incidentsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(incidentsTable.raisedAt));

  res.json(rows.map(serializeIncident));
});

// Create incident
router.post("/incidents", async (req, res) => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid incident input" });
    return;
  }
  const data = parsed.data;

  const incident = await db.transaction(async (tx) => {
    // Insert with a guaranteed-unique temporary code to avoid races on the
    // unique `code` column, then derive the final INC-xxxx code from the id.
    const inserted = await tx
      .insert(incidentsTable)
      .values({
        code: `tmp-${randomUUID()}`,
        title: data.title,
        description: data.description,
        severity: data.severity,
        status: data.status ?? "Open",
        owner: data.owner,
        affectedSystem: data.affectedSystem,
      })
      .returning();

    const created = inserted[0]!;
    const code = `INC-${String(created.id).padStart(4, "0")}`;

    const updated = await tx
      .update(incidentsTable)
      .set({ code })
      .where(eq(incidentsTable.id, created.id))
      .returning();
    const row = updated[0]!;

    await tx.insert(auditTable).values({
      incidentId: row.id,
      actor: row.owner,
      action: `Incident ${row.code} created`,
      field: null,
      oldValue: null,
      newValue: row.status,
    });

    return row;
  });

  res.status(201).json(serializeIncident(incident));
});

// Get a single incident
router.get("/incidents/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid incident id" });
    return;
  }
  const rows = await db
    .select()
    .from(incidentsTable)
    .where(eq(incidentsTable.id, id));
  const incident = rows[0];
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }
  res.json(serializeIncident(incident));
});

// Update an incident (logs audit entries for each changed field)
router.patch("/incidents/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid incident id" });
    return;
  }
  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid incident update" });
    return;
  }
  const updates = parsed.data;

  const existingRows = await db
    .select()
    .from(incidentsTable)
    .where(eq(incidentsTable.id, id));
  const existing = existingRows[0];
  if (!existing) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  const fieldLabels: Record<string, string> = {
    title: "Title",
    description: "Description",
    severity: "Severity",
    status: "Status",
    owner: "Owner",
    affectedSystem: "Affected system",
  };

  const changes: {
    field: string;
    label: string;
    oldValue: string;
    newValue: string;
  }[] = [];

  for (const key of Object.keys(updates) as (keyof typeof updates)[]) {
    const newValue = updates[key];
    if (newValue === undefined) continue;
    const oldValue = existing[key as keyof IncidentRow];
    if (String(oldValue) !== String(newValue)) {
      changes.push({
        field: key,
        label: fieldLabels[key] ?? key,
        oldValue: String(oldValue),
        newValue: String(newValue),
      });
    }
  }

  if (changes.length === 0) {
    res.json(serializeIncident(existing));
    return;
  }

  const incident = await db.transaction(async (tx) => {
    const updatedRows = await tx
      .update(incidentsTable)
      .set({ ...updates })
      .where(eq(incidentsTable.id, id))
      .returning();
    const row = updatedRows[0]!;

    await tx.insert(auditTable).values(
      changes.map((c) => ({
        incidentId: id,
        actor: DEFAULT_ACTOR,
        action:
          c.field === "status"
            ? `Status changed from ${c.oldValue} to ${c.newValue}`
            : `${c.label} updated`,
        field: c.field,
        oldValue: c.oldValue,
        newValue: c.newValue,
      })),
    );

    return row;
  });

  res.json(serializeIncident(incident));
});

// List comments for an incident
router.get("/incidents/:id/comments", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid incident id" });
    return;
  }
  const rows = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.incidentId, id))
    .orderBy(commentsTable.createdAt);
  res.json(rows.map(serializeComment));
});

// Add a comment to an incident
router.post("/incidents/:id/comments", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid incident id" });
    return;
  }
  const parsed = AddCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid comment input" });
    return;
  }

  const incidentRows = await db
    .select()
    .from(incidentsTable)
    .where(eq(incidentsTable.id, id));
  if (!incidentRows[0]) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  const { author, body } = parsed.data;
  const comment = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(commentsTable)
      .values({ incidentId: id, author, body })
      .returning();
    const row = inserted[0]!;

    await tx.insert(auditTable).values({
      incidentId: id,
      actor: author,
      action: "Comment added",
      field: "comment",
      oldValue: null,
      newValue: body,
    });

    return row;
  });

  res.status(201).json(serializeComment(comment));
});

// List the read-only audit trail for an incident (newest first)
router.get("/incidents/:id/audit", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid incident id" });
    return;
  }
  const rows = await db
    .select()
    .from(auditTable)
    .where(eq(auditTable.incidentId, id))
    .orderBy(desc(auditTable.createdAt), desc(auditTable.id));
  res.json(rows.map(serializeAudit));
});

export default router;
