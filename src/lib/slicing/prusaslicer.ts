import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

const CANDIDATE_PATHS = [
  process.env.PRUSA_SLICER_PATH,
  "C:\\Program Files\\Prusa3D\\PrusaSlicer\\prusa-slicer-console.exe",
  "C:\\Program Files (x86)\\Prusa3D\\PrusaSlicer\\prusa-slicer-console.exe",
].filter(Boolean) as string[];

let resolvedPath: string | null = null;

async function resolveBinary(): Promise<string> {
  if (resolvedPath) return resolvedPath;
  for (const candidate of CANDIDATE_PATHS) {
    try {
      await fs.access(candidate);
      resolvedPath = candidate;
      return candidate;
    } catch {
      // try next
    }
  }
  throw new Error(
    "PrusaSlicer console executable not found. Install PrusaSlicer or set PRUSA_SLICER_PATH in .env."
  );
}

export type SlicerProfileInput = {
  layerHeightMm: number;
  infillPercent: number;
  nozzleDiameterMm: number;
  filamentDiameterMm: number;
  filamentDensity: number;
  perimeters: number;
  supportsEnabled: boolean;
};

export type SliceResult = {
  gcodePath: string;
  weightGrams: number | null;
  printTimeMin: number | null;
};

function parseTimeToMinutes(raw: string): number | null {
  // e.g. "1h 2m 3s", "12m 29s", "45s"
  const hMatch = raw.match(/(\d+)h/);
  const mMatch = raw.match(/(\d+)m/);
  const sMatch = raw.match(/(\d+)s/);
  if (!hMatch && !mMatch && !sMatch) return null;

  const hours = hMatch ? Number(hMatch[1]) : 0;
  const minutes = mMatch ? Number(mMatch[1]) : 0;
  const seconds = sMatch ? Number(sMatch[1]) : 0;
  return Math.round(hours * 60 + minutes + seconds / 60);
}

function parseGcodeStats(gcode: string): { weightGrams: number | null; printTimeMin: number | null } {
  const weightMatch =
    gcode.match(/;\s*total filament used \[g\]\s*=\s*([\d.]+)/i) ??
    gcode.match(/;\s*filament used \[g\]\s*=\s*([\d.]+)/i);
  const timeMatch = gcode.match(/;\s*estimated printing time[^=]*=\s*(.+)/i);

  return {
    weightGrams: weightMatch ? Number(weightMatch[1]) : null,
    printTimeMin: timeMatch ? parseTimeToMinutes(timeMatch[1]) : null,
  };
}

export async function sliceModel(
  modelFilePath: string,
  outputDir: string,
  outputBaseName: string,
  profile: SlicerProfileInput
): Promise<SliceResult> {
  const binary = await resolveBinary();
  await fs.mkdir(outputDir, { recursive: true });
  const gcodePath = path.join(outputDir, `${outputBaseName}.gcode`);

  const args = [
    "--export-gcode",
    "--layer-height",
    String(profile.layerHeightMm),
    "--fill-density",
    `${profile.infillPercent}%`,
    "--nozzle-diameter",
    String(profile.nozzleDiameterMm),
    "--filament-diameter",
    String(profile.filamentDiameterMm),
    "--filament-density",
    String(profile.filamentDensity),
    "--perimeters",
    String(profile.perimeters),
    ...(profile.supportsEnabled ? ["--support-material"] : []),
    "-o",
    gcodePath,
    modelFilePath,
  ];

  try {
    await execFileAsync(binary, args, { timeout: 5 * 60 * 1000 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Slicing failed";
    throw new Error(`PrusaSlicer failed: ${message}`);
  }

  const gcode = await fs.readFile(gcodePath, "utf-8");
  const { weightGrams, printTimeMin } = parseGcodeStats(gcode);

  return { gcodePath, weightGrams, printTimeMin };
}
