import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { resolveSafePath } from "@/lib/projects/sandbox";

async function isAutonomous(): Promise<boolean> {
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  return settings?.autonomousProjectWrites ?? false;
}

async function writeToDisk(filePath: string, content: string) {
  const absolute = resolveSafePath(filePath);
  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await fs.writeFile(absolute, content, "utf-8");
}

async function deleteFromDisk(filePath: string) {
  const absolute = resolveSafePath(filePath);
  await fs.rm(absolute, { force: true });
}

export async function listArtifacts() {
  const artifacts = await prisma.artifact.findMany({
    where: { archivedAt: null },
    orderBy: { updatedAt: "desc" },
    include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
  });

  const pendingCounts = await prisma.artifactVersion.groupBy({
    by: ["artifactId"],
    where: { status: "PENDING" },
    _count: true,
  });
  const pendingMap = new Map(pendingCounts.map((p) => [p.artifactId, p._count]));

  return artifacts.map((a) => ({
    ...a,
    latestVersion: a.versions[0] ?? null,
    pendingCount: pendingMap.get(a.id) ?? 0,
  }));
}

export async function getArtifact(id: string) {
  return prisma.artifact.findUnique({
    where: { id },
    include: { versions: { orderBy: { versionNumber: "desc" } } },
  });
}

async function getApprovedContent(artifactId: string): Promise<string | null> {
  const latest = await prisma.artifactVersion.findFirst({
    where: { artifactId, status: "APPROVED" },
    orderBy: { versionNumber: "desc" },
  });
  return latest?.content ?? null;
}

export async function createArtifact(args: {
  title: string;
  filePath: string;
  language?: string;
  content: string;
  reason?: string;
}) {
  resolveSafePath(args.filePath); // validate before touching the DB

  const existing = await prisma.artifact.findUnique({ where: { filePath: args.filePath } });
  if (existing && !existing.archivedAt) {
    throw new Error(
      `An artifact already exists at "${args.filePath}". Use revise_artifact to change it instead.`
    );
  }

  const autonomous = await isAutonomous();
  const artifact = existing
    ? await prisma.artifact.update({
        where: { id: existing.id },
        data: { title: args.title, language: args.language, archivedAt: null },
      })
    : await prisma.artifact.create({
        data: { title: args.title, filePath: args.filePath, language: args.language },
      });

  const version = await prisma.artifactVersion.create({
    data: {
      artifactId: artifact.id,
      versionNumber: 1,
      content: args.content,
      reason: args.reason,
      status: autonomous ? "APPROVED" : "PENDING",
      reviewedAt: autonomous ? new Date() : null,
    },
  });

  if (autonomous) {
    await writeToDisk(artifact.filePath, args.content);
  }

  return { artifact, version, autonomous };
}

export async function reviseArtifact(args: {
  artifactId: string;
  reason?: string;
  mode: "replace" | "patch";
  content?: string;
  oldString?: string;
  newString?: string;
}) {
  const artifact = await prisma.artifact.findUniqueOrThrow({ where: { id: args.artifactId } });
  const currentContent = await getApprovedContent(artifact.id);
  if (currentContent === null) {
    throw new Error(
      "This artifact has no approved version yet — wait for the pending version to be approved before revising it."
    );
  }

  let newContent: string;
  if (args.mode === "replace") {
    if (args.content === undefined) throw new Error("content is required for mode 'replace'");
    newContent = args.content;
  } else {
    if (!args.oldString || args.newString === undefined) {
      throw new Error("oldString and newString are required for mode 'patch'");
    }
    const occurrences = currentContent.split(args.oldString).length - 1;
    if (occurrences === 0) {
      throw new Error("oldString was not found in the current content — read the artifact again to get exact text.");
    }
    if (occurrences > 1) {
      throw new Error(
        `oldString matched ${occurrences} times — it must be unique. Include more surrounding context.`
      );
    }
    newContent = currentContent.replace(args.oldString, args.newString);
  }

  const lastVersion = await prisma.artifactVersion.findFirst({
    where: { artifactId: artifact.id },
    orderBy: { versionNumber: "desc" },
  });
  const nextVersionNumber = (lastVersion?.versionNumber ?? 0) + 1;

  const autonomous = await isAutonomous();
  const version = await prisma.artifactVersion.create({
    data: {
      artifactId: artifact.id,
      versionNumber: nextVersionNumber,
      content: newContent,
      reason: args.reason,
      status: autonomous ? "APPROVED" : "PENDING",
      reviewedAt: autonomous ? new Date() : null,
    },
  });

  if (autonomous) {
    await writeToDisk(artifact.filePath, newContent);
    await prisma.artifact.update({ where: { id: artifact.id }, data: { updatedAt: new Date() } });
  }

  return { artifact, version, autonomous };
}

export async function approveVersion(versionId: string) {
  const version = await prisma.artifactVersion.findUniqueOrThrow({
    where: { id: versionId },
    include: { artifact: true },
  });
  if (version.status !== "PENDING") throw new Error("This version is not pending.");

  await writeToDisk(version.artifact.filePath, version.content);
  await prisma.artifactVersion.update({
    where: { id: versionId },
    data: { status: "APPROVED", reviewedAt: new Date() },
  });
  await prisma.artifact.update({ where: { id: version.artifact.id }, data: { updatedAt: new Date() } });
}

export async function rejectVersion(versionId: string) {
  const version = await prisma.artifactVersion.findUniqueOrThrow({ where: { id: versionId } });
  if (version.status !== "PENDING") throw new Error("This version is not pending.");

  await prisma.artifactVersion.update({
    where: { id: versionId },
    data: { status: "REJECTED", reviewedAt: new Date() },
  });
}

export async function archiveArtifact(id: string) {
  const artifact = await prisma.artifact.findUniqueOrThrow({ where: { id } });
  await deleteFromDisk(artifact.filePath);
  await prisma.artifact.update({ where: { id }, data: { archivedAt: new Date() } });
}
