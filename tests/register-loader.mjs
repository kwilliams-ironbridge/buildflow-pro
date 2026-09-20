import { register } from "node:module";
import { pathToFileURL } from "node:url";

// Installs the resolve hook that swaps react-native and expo-file-system for
// the test stubs, so the data layer runs under plain Node.
register("./loader.mjs", pathToFileURL(import.meta.filename));
