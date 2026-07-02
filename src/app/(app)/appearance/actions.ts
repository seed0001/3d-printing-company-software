"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-helpers";
import { createTheme, updateTheme, activateTheme, deleteTheme } from "@/lib/theme/theme";

export async function saveTheme(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string;
  const name = (formData.get("name") as string)?.trim();
  const tokensJson = formData.get("tokens") as string;
  const activateNow = formData.get("activateNow") === "on";

  if (!name) throw new Error("Theme name is required");
  const tokens = JSON.parse(tokensJson) as Record<string, string>;

  let themeId = id;
  if (id && id !== "new") {
    await updateTheme(id, name, tokens);
  } else {
    const created = await createTheme(name, tokens);
    themeId = created.id;
  }

  if (activateNow) {
    await activateTheme(themeId);
  }

  revalidatePath("/appearance");
  revalidatePath("/", "layout");
  redirect("/appearance");
}

export async function activateThemeAction(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string;
  await activateTheme(id);
  revalidatePath("/appearance");
  revalidatePath("/", "layout");
}

export async function deleteThemeAction(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string;
  await deleteTheme(id);
  revalidatePath("/appearance");
  revalidatePath("/", "layout");
}
