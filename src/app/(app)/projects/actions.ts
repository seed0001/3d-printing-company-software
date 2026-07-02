"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-helpers";
import { approveVersion, rejectVersion, archiveArtifact } from "@/lib/projects/artifacts";

export async function approveVersionAction(formData: FormData) {
  await requireUser();
  const versionId = formData.get("versionId") as string;
  const artifactId = formData.get("artifactId") as string;
  await approveVersion(versionId);
  revalidatePath("/projects");
  revalidatePath(`/projects/${artifactId}`);
}

export async function rejectVersionAction(formData: FormData) {
  await requireUser();
  const versionId = formData.get("versionId") as string;
  const artifactId = formData.get("artifactId") as string;
  await rejectVersion(versionId);
  revalidatePath("/projects");
  revalidatePath(`/projects/${artifactId}`);
}

export async function archiveArtifactAction(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await archiveArtifact(id);
  revalidatePath("/projects");
}
