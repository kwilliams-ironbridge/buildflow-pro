/**
 * ProductionErrorBoundary
 *
 * A deliberately dumb error boundary that is safe to ship.
 *
 * Why this exists: the app currently has NO error boundary in production
 * (app/_layout.tsx swaps ErrorBoundary out for a passthrough when !__DEV__).
 * Any JavaScript throw during launch therefore kills the app instantly with
 * no message, which is why five builds in a row died silently.
 *
 * Rules this file follows on purpose:
 *   - No regular expressions. Hermes regex backtracking is a suspect in the
 *     current crash and a boundary must never be able to cause a crash.
 *   - No .split() on an unbounded string. Stacks are truncated to a fixed
 *     length BEFORE any string work, so a huge minified stack cannot blow
 *     the Hermes heap.
 *   - No network calls, no console patching, no timers.
 *   - Every read is wrapped so the fallback UI itself cannot throw.
 *
 * Drop this in as components/ProductionErrorBoundary.tsx
 */

import React, { Component, ReactNode } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";

const MAX_STACK_CHARS = 1200;
const MAX_STACK_LINES = 20;

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  name: string;
  message: string;
  stack: string;
}

/** Safely shorten a stack without regex and without unbounded allocation. */
function safeStack(raw: unknown): string {
  try {
    if (typeof raw !== "string" || raw.length === 0) return "";
    // Truncate FIRST. Never split a string of unknown size.
    const clipped = raw.length > MAX_STACK_CHARS ? raw.slice(0, MAX_STACK_CHARS) : raw;
    const lines = clipped.split("\n");
    const kept = lines.length > MAX_STACK_LINES ? lines.slice(0, MAX_STACK_LINES) : lines;
    return kept.join("\n");
  } catch (_) {
    return "";
  }
}

function safeString(value: unknown, fallback: string): string {
  try {
    if (typeof value === "string" && value.length > 0) {
      return value.length > 400 ? value.slice(0, 400) : value;
    }
    return fallback;
  } catch (_) {
    return fallback;
  }
}

export class ProductionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, name: "", message: "", stack: "" };

  static getDerivedStateFromError(error: any): State {
    return {
      hasError: true,
      name: safeString(error && error.name, "Error"),
      message: safeString(error && error.message, "Unknown error"),
      stack: safeStack(error && error.stack),
    };
  }

  componentDidCatch() {
    // Intentionally empty. Anything that runs here can itself throw during
    // launch, which is the failure mode this component exists to prevent.
  }

  handleRetry = () => {
    this.setState({ hasError: false, name: "", message: "", stack: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.headerText}>BuildFlow could not start</Text>
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyInner}>
          <Text style={styles.label}>What happened</Text>
          <Text selectable style={styles.name}>{this.state.name}</Text>
          <Text selectable style={styles.message}>{this.state.message}</Text>

          {this.state.stack.length > 0 && (
            <View style={styles.stackBlock}>
              <Text style={styles.label}>Details</Text>
              <Text selectable style={styles.stack}>{this.state.stack}</Text>
            </View>
          )}

          <Text style={styles.help}>
            Please send this screen to support@buildflow so we can fix it.
          </Text>

          <Pressable style={styles.button} onPress={this.handleRetry}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#12181C" },
  header: { paddingTop: 64, paddingBottom: 16, paddingHorizontal: 20, backgroundColor: "#1B242A" },
  headerText: { color: "#F2F5F6", fontSize: 20, fontWeight: "600" },
  body: { flex: 1 },
  bodyInner: { padding: 20, paddingBottom: 60 },
  label: {
    color: "#7E9198",
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 18,
  },
  name: { color: "#E86A5B", fontSize: 15, fontWeight: "600", marginBottom: 6 },
  message: { color: "#D7E0E3", fontSize: 15, lineHeight: 22 },
  stackBlock: { marginTop: 4 },
  stack: {
    color: "#9FB2B8",
    fontSize: 11,
    lineHeight: 17,
    fontFamily: "Courier",
  },
  help: { color: "#7E9198", fontSize: 13, lineHeight: 20, marginTop: 28 },
  button: {
    marginTop: 24,
    backgroundColor: "#2E7D74",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
});
