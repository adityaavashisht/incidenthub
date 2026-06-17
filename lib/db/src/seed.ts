import { sql } from "drizzle-orm";
import { pool, db } from "./index";
import { incidentsTable, commentsTable, auditTable } from "./schema";

type Severity = "P1" | "P2" | "P3" | "P4";
type Status = "Open" | "In Progress" | "Resolved" | "Closed";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();

function ago(ms: number): Date {
  return new Date(now - ms);
}

type CommentSeed = { author: string; body: string; offset: number };
type AuditSeed = {
  actor: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  offset: number;
};

type IncidentSeed = {
  title: string;
  description: string;
  severity: Severity;
  status: Status;
  owner: string;
  affectedSystem: string;
  raisedOffset: number;
  updatedOffset: number;
  comments: CommentSeed[];
  audit: AuditSeed[];
};

const incidents: IncidentSeed[] = [
  {
    title: "Checkout API returning 500 errors for all customers",
    description:
      "Payment processing endpoint is throwing intermittent 500 errors. Customers are unable to complete purchases. Error rate spiked to ~40% of requests.",
    severity: "P1",
    status: "In Progress",
    owner: "Priya Sharma",
    affectedSystem: "Payments Service",
    raisedOffset: 3 * HOUR,
    updatedOffset: 20 * 60 * 1000,
    comments: [
      {
        author: "Priya Sharma",
        body: "Investigating. Looks correlated with the Stripe SDK upgrade we shipped this morning.",
        offset: 2.5 * HOUR,
      },
      {
        author: "Marcus Chen",
        body: "Confirmed — the new SDK version changed the idempotency key format. Rolling back now.",
        offset: 1.5 * HOUR,
      },
      {
        author: "Priya Sharma",
        body: "Rollback deployed to 50% of fleet. Error rate dropping. Monitoring before full rollout.",
        offset: 20 * 60 * 1000,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to In Progress",
        field: "status",
        oldValue: "Open",
        newValue: "In Progress",
        offset: 2.7 * HOUR,
      },
    ],
  },
  {
    title: "Database replica lag exceeding 30 seconds",
    description:
      "Read replica in us-east-1 is lagging behind the primary by over 30 seconds, causing stale reads on the dashboard and reporting pages.",
    severity: "P2",
    status: "Open",
    owner: "Marcus Chen",
    affectedSystem: "PostgreSQL Cluster",
    raisedOffset: 5 * HOUR,
    updatedOffset: 5 * HOUR,
    comments: [
      {
        author: "Marcus Chen",
        body: "Likely caused by the nightly analytics batch job holding long transactions. Looking into query optimization.",
        offset: 4 * HOUR,
      },
    ],
    audit: [],
  },
  {
    title: "Login page slow to load on mobile devices",
    description:
      "Users on mobile report the login page taking 8-10 seconds to become interactive. Desktop is unaffected. Suspect a large unoptimized bundle.",
    severity: "P3",
    status: "In Progress",
    owner: "Aisha Okafor",
    affectedSystem: "Web Frontend",
    raisedOffset: 2 * DAY,
    updatedOffset: 6 * HOUR,
    comments: [
      {
        author: "Aisha Okafor",
        body: "Bundle analyzer shows a 1.2MB date library imported eagerly. Switching to dynamic import.",
        offset: 1 * DAY,
      },
      {
        author: "Tom Becker",
        body: "Nice find. Lighthouse mobile score should jump once that lands.",
        offset: 20 * HOUR,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to In Progress",
        field: "status",
        oldValue: "Open",
        newValue: "In Progress",
        offset: 1.2 * DAY,
      },
      {
        actor: "On-call Operator",
        action: "Owner updated",
        field: "owner",
        oldValue: "Tom Becker",
        newValue: "Aisha Okafor",
        offset: 1.3 * DAY,
      },
    ],
  },
  {
    title: "Email notifications delayed by several hours",
    description:
      "Transactional emails (password resets, receipts) are being delivered 2-4 hours late. SES queue is backing up.",
    severity: "P2",
    status: "Resolved",
    owner: "Tom Becker",
    affectedSystem: "Notification Service",
    raisedOffset: 4 * DAY,
    updatedOffset: 3 * DAY,
    comments: [
      {
        author: "Tom Becker",
        body: "Found it — a misconfigured rate limiter was throttling our own outbound queue. Raised the limit.",
        offset: 3.5 * DAY,
      },
      {
        author: "Tom Becker",
        body: "Queue fully drained, delivery times back to <30s. Marking resolved.",
        offset: 3 * DAY,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to In Progress",
        field: "status",
        oldValue: "Open",
        newValue: "In Progress",
        offset: 3.8 * DAY,
      },
      {
        actor: "On-call Operator",
        action: "Status changed from In Progress to Resolved",
        field: "status",
        oldValue: "In Progress",
        newValue: "Resolved",
        offset: 3 * DAY,
      },
    ],
  },
  {
    title: "Search results missing newly indexed products",
    description:
      "Products added in the last 24 hours are not appearing in search. The indexing pipeline appears to have silently failed overnight.",
    severity: "P3",
    status: "Open",
    owner: "Priya Sharma",
    affectedSystem: "Search Service",
    raisedOffset: 8 * HOUR,
    updatedOffset: 8 * HOUR,
    comments: [],
    audit: [],
  },
  {
    title: "CDN serving stale assets after deploy",
    description:
      "After the latest frontend deploy, some users see old JS/CSS due to a cache invalidation that did not propagate to all edge nodes.",
    severity: "P3",
    status: "Resolved",
    owner: "Aisha Okafor",
    affectedSystem: "CDN / Edge",
    raisedOffset: 6 * DAY,
    updatedOffset: 5.5 * DAY,
    comments: [
      {
        author: "Aisha Okafor",
        body: "Manually purged the affected paths and added a cache-busting hash to the build. Resolved.",
        offset: 5.5 * DAY,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to Resolved",
        field: "status",
        oldValue: "Open",
        newValue: "Resolved",
        offset: 5.5 * DAY,
      },
    ],
  },
  {
    title: "Scheduled report job failing silently",
    description:
      "The weekly executive report has not been generated for two weeks. The cron job exits 0 but produces no output.",
    severity: "P4",
    status: "Closed",
    owner: "Marcus Chen",
    affectedSystem: "Reporting Pipeline",
    raisedOffset: 14 * DAY,
    updatedOffset: 10 * DAY,
    comments: [
      {
        author: "Marcus Chen",
        body: "Root cause: a renamed S3 bucket. Updated the config and added an alert if the output file is empty.",
        offset: 11 * DAY,
      },
      {
        author: "Priya Sharma",
        body: "Verified this week's report generated correctly. Closing.",
        offset: 10 * DAY,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to Resolved",
        field: "status",
        oldValue: "Open",
        newValue: "Resolved",
        offset: 11 * DAY,
      },
      {
        actor: "On-call Operator",
        action: "Status changed from Resolved to Closed",
        field: "status",
        oldValue: "Resolved",
        newValue: "Closed",
        offset: 10 * DAY,
      },
    ],
  },
  {
    title: "Two-factor SMS codes not being delivered to some carriers",
    description:
      "A subset of users on specific mobile carriers are not receiving 2FA SMS codes, locking them out of their accounts.",
    severity: "P1",
    status: "Resolved",
    owner: "Tom Becker",
    affectedSystem: "Auth / SMS Gateway",
    raisedOffset: 7 * DAY,
    updatedOffset: 6.5 * DAY,
    comments: [
      {
        author: "Tom Becker",
        body: "Our SMS provider had a carrier routing outage. Failing over to the backup provider for affected regions.",
        offset: 6.8 * DAY,
      },
      {
        author: "Tom Becker",
        body: "Delivery confirmed across all carriers via the backup route. Provider has resolved their outage too.",
        offset: 6.5 * DAY,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to In Progress",
        field: "status",
        oldValue: "Open",
        newValue: "In Progress",
        offset: 6.9 * DAY,
      },
      {
        actor: "On-call Operator",
        action: "Status changed from In Progress to Resolved",
        field: "status",
        oldValue: "In Progress",
        newValue: "Resolved",
        offset: 6.5 * DAY,
      },
    ],
  },
  {
    title: "Image uploads failing for files over 5MB",
    description:
      "Users uploading high-resolution images get a generic error. The API gateway is rejecting bodies above 5MB despite the documented 20MB limit.",
    severity: "P4",
    status: "Open",
    owner: "Aisha Okafor",
    affectedSystem: "API Gateway",
    raisedOffset: 1 * DAY,
    updatedOffset: 1 * DAY,
    comments: [],
    audit: [],
  },
  {
    title: "Analytics dashboard showing zero events",
    description:
      "The product analytics dashboard has been showing zero events since midnight. Event collection endpoint appears healthy, so suspect the ingestion worker.",
    severity: "P2",
    status: "In Progress",
    owner: "Marcus Chen",
    affectedSystem: "Analytics Pipeline",
    raisedOffset: 10 * HOUR,
    updatedOffset: 2 * HOUR,
    comments: [
      {
        author: "Marcus Chen",
        body: "Ingestion worker is alive but stuck on a poison-pill message it can't deserialize. Adding a dead-letter queue.",
        offset: 4 * HOUR,
      },
    ],
    audit: [
      {
        actor: "On-call Operator",
        action: "Status changed from Open to In Progress",
        field: "status",
        oldValue: "Open",
        newValue: "In Progress",
        offset: 5 * HOUR,
      },
      {
        actor: "On-call Operator",
        action: "Severity updated",
        field: "severity",
        oldValue: "P3",
        newValue: "P2",
        offset: 6 * HOUR,
      },
    ],
  },
];

async function seed() {
  console.log("Clearing existing data...");
  await db.execute(
    sql`TRUNCATE TABLE ${auditTable}, ${commentsTable}, ${incidentsTable} RESTART IDENTITY CASCADE`,
  );

  console.log(`Seeding ${incidents.length} incidents...`);

  for (const seed of incidents) {
    const inserted = await db
      .insert(incidentsTable)
      .values({
        code: "PENDING",
        title: seed.title,
        description: seed.description,
        severity: seed.severity,
        status: seed.status,
        owner: seed.owner,
        affectedSystem: seed.affectedSystem,
        raisedAt: ago(seed.raisedOffset),
        updatedAt: ago(seed.updatedOffset),
      })
      .returning();

    const incident = inserted[0]!;
    const code = `INC-${String(incident.id).padStart(4, "0")}`;
    await db
      .update(incidentsTable)
      .set({ code, updatedAt: ago(seed.updatedOffset) })
      .where(eqId(incident.id));

    // creation audit entry
    await db.insert(auditTable).values({
      incidentId: incident.id,
      actor: seed.owner,
      action: `Incident ${code} created`,
      field: null,
      oldValue: null,
      newValue: "Open",
      createdAt: ago(seed.raisedOffset),
    });

    for (const c of seed.comments) {
      await db.insert(commentsTable).values({
        incidentId: incident.id,
        author: c.author,
        body: c.body,
        createdAt: ago(c.offset),
      });
      await db.insert(auditTable).values({
        incidentId: incident.id,
        actor: c.author,
        action: "Comment added",
        field: "comment",
        oldValue: null,
        newValue: c.body,
        createdAt: ago(c.offset),
      });
    }

    for (const a of seed.audit) {
      await db.insert(auditTable).values({
        incidentId: incident.id,
        actor: a.actor,
        action: a.action,
        field: a.field,
        oldValue: a.oldValue,
        newValue: a.newValue,
        createdAt: ago(a.offset),
      });
    }
  }

  console.log("Seed complete.");
  await pool.end();
}

import { eq } from "drizzle-orm";
function eqId(id: number) {
  return eq(incidentsTable.id, id);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
