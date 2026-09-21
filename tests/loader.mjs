// Lets the data layer run under plain Node, with no device and no build.
//
// Two jobs:
//   1. Swap the native-only imports (react-native, expo-file-system/legacy)
//      for the stubs in tests/stubs.
//   2. Resolve extensionless relative imports like "./mockData" to the .ts
//      file on disk, the way Metro does and Node does not.
import { pathToFileURL, fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));

const STUBS = {
  "react-native": path.join(here, "stubs", "react-native.mjs"),
  "expo-file-system/legacy": path.join(here, "stubs", "expo-file-system-legacy.mjs"),
  "expo-secure-store": path.join(here, "stubs", "expo-secure-store.mjs"),
  "expo-constants": path.join(here, "stubs", "expo-constants.mjs"),
};

const EXTENSIONS = [".ts", ".tsx", ".mjs", ".js"];

export async function resolve(specifier, context, next) {
  const stub = STUBS[specifier];
  if (stub) {
    return { url: pathToFileURL(stub).href, shortCircuit: true };
  }

  if (specifier.startsWith(".") && !path.extname(specifier)) {
    const parentPath = context.parentURL ? fileURLToPath(context.parentURL) : here;
    const base = path.resolve(path.dirname(parentPath), specifier);
    for (const ext of EXTENSIONS) {
      if (fs.existsSync(base + ext)) {
        return { url: pathToFileURL(base + ext).href, shortCircuit: true };
      }
    }
    const index = path.join(base, "index");
    for (const ext of EXTENSIONS) {
      if (fs.existsSync(index + ext)) {
        return { url: pathToFileURL(index + ext).href, shortCircuit: true };
      }
    }
  }

  return next(specifier, context);
}
