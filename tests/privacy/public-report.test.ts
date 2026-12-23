import { describe, expect, it, vi } from "vitest";
import { getPublicReportBySlug } from "@/lib/db/report-queries";

const findUnique = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db/prisma", () => ({
  prisma: { report: { findUnique } },
}));

describe("public report privacy", () => {
  it("never queries or returns lead details", async () => {
    findUnique.mockResolvedValue({
      slug: "abc12345",
      createdAt: new Date("2026-12-23T00:00:00Z"),
      workloads: [],
      resultsSnapshotJson: {},
      // Extra private data the serializer must drop
      leads: [{ email: "private@example.com", companyName: "Secret Co" }],
    });

    const report = await getPublicReportBySlug("abc12345");

    const query = findUnique.mock.calls[0]?.[0];
    expect(query.select).not.toHaveProperty("leads");

    const json = JSON.stringify(report);
    expect(json).not.toContain("private@example.com");
    expect(json).not.toContain("Secret Co");
  });
});