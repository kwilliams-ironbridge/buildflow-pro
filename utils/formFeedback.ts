import { Alert, Keyboard } from "react-native";

/**
 * Says out loud why a button just refused.
 *
 * Every save screen in this app validated, set an errors object, and returned.
 * The red text landed beside a field that was scrolled off the top behind the
 * keyboard, or inside a sheet the user had already scrolled past. From where
 * the thumb is sitting that is indistinguishable from a broken button, and a
 * brand new user hit it on the very first customer they tried to create.
 *
 * A control that refuses has to refuse where the thumb already is.
 *
 * `scripts/audit-silent-failures.mjs` fails the build on any action handler
 * that gives up without calling something like this.
 */
export function reportMissing(problems: string[]): void {
  const items = problems.filter(Boolean);
  if (!items.length) return;
  Keyboard.dismiss();
  Alert.alert(
    items.length === 1 ? "One thing is missing" : "A few things are missing",
    items.map((i) => "• " + i).join("\n")
  );
}
