import "server-only";
import path from "node:path";

export const PROJECTS_DIR = path.join(process.cwd(), "var", "projects");

// Resolves a relative path against the sandbox root and guarantees the result
// can't escape it (blocks "../" traversal etc). Throws rather than silently
// clamping, since a silent clamp could write to an unexpected location.
export function resolveSafePath(relativePath: string): string {
  const normalized = relativePath.replace(/^[/\\]+/, "");
  const resolved = path.resolve(PROJECTS_DIR, normalized);
  const rootWithSep = PROJECTS_DIR.endsWith(path.sep) ? PROJECTS_DIR : PROJECTS_DIR + path.sep;

  if (resolved !== PROJECTS_DIR && !resolved.startsWith(rootWithSep)) {
    throw new Error(
      `Path "${relativePath}" resolves outside the sandboxed projects workspace and was blocked.`
    );
  }

  return resolved;
}
