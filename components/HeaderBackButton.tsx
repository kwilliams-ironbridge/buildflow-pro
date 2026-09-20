import React, { useCallback } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { IconSymbol } from "@/components/IconSymbol";
import { COLORS } from "@/constants/Colors";

/**
 * A back control for screens that live in their own root-level stack
 * (customers, jobs, estimates, invoices).
 *
 * Those screens are the FIRST screen inside their own navigator, so React
 * Navigation draws no back chevron for them even though the user arrived
 * from a tab. That left people stranded on a detail screen with no way out.
 *
 * router.back() is correct whenever there is history. When there is none
 * (cold launch straight into a deep link, or a stack that was reset), we
 * send them Home rather than leaving a dead button on screen.
 */
export function HeaderBackButton({ label = "Back" }: { label?: string }) {
  const router = useRouter();

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/(home)");
    }
  }, [router]);

  return (
    <Pressable
      onPress={goBack}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <IconSymbol
        ios_icon_name="chevron.left"
        android_material_icon_name="chevron-left"
        size={22}
        color={COLORS.primary}
      />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingRight: 8,
  },
  pressed: {
    opacity: 0.5,
  },
  label: {
    color: COLORS.primary,
    fontSize: 17,
    marginLeft: -2,
  },
});

export default HeaderBackButton;
