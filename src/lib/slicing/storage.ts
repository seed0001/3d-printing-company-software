import "server-only";
import path from "node:path";

export const MODELS_DIR = path.join(process.cwd(), "var", "uploads", "models");
export const GCODE_DIR = path.join(process.cwd(), "var", "uploads", "gcode");

export const ALLOWED_MODEL_EXTENSIONS = [".stl", ".3mf", ".obj"];
