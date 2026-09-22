/**
 * Paywall Screen
 *
 * Shows subscription options and handles purchases.
 * On web, displays features and prompts user to download the app.
 */

import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { PurchasesPackage } from "react-native-purchases";

import { useSubscription } from "@/contexts/SubscriptionContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

/**
 * What the paywall is allowed to say.
 *
 * The previous list promised "Cloud Sync & Backup: automatic backup and sync
 * across all your devices" and "automated reminders". BuildFlow stores
 * everything on the device. There is no server, no account and no network call
 * in the data layer, so neither of those exists and neither ever has. It also
 * claimed job profitability and client insights, which no screen computes.
 *
 * This app has already been rejected under Guideline 2.3.1 for describing
 * things it does not do, and a false claim attached to a paid subscription is
 * the worst place to make one. Every line below is something you can watch
 * happen on a device today. Nothing goes in this array that does not already
 * work.
 */
const FEATURES = [
  {
    icon: "∞",
    title: "No limits",
    description: "As many customers, estimates, jobs and invoices as the work takes",
  },
  {
    icon: "→",
    title: "Estimate to invoice in one flow",
    description: "Approve an estimate, turn it into a job, invoice it, record the payment",
  },
  {
    icon: "⏱",
    title: "Hours and photos on every job",
    description: "Log time as you work and attach before and after photos to the job",
  },
  {
    icon: "$",
    title: "Know what you are owed",
    description: "Revenue this month, outstanding balance, and the date every record was created",
  },
];

// BuildFlow brand colors
const BRAND_GRADIENT: [string, string, string] = ["#E8651A", "#C0440E", "#8B2E06"];

export default function PaywallScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string }>();
  // When navigated from settings, allow dismissal back to tabs
  const canDismiss = params.from === "settings";

  // Get subscription state and methods from context
  const {
    packages,
    loading,
    isSubscribed,
    isWeb,
    purchasePackage,
    restorePurchases,
    checkSubscription,
    mockWebPurchase,
    mockNativePurchase,
  } = useSubscription();

  const [selectedPackage, setSelectedPackage] =
    useState<PurchasesPackage | null>(packages[0] || null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [webMockState, setWebMockState] = useState<"idle" | "processing">("idle");
  const [webMockDialogState, setWebMockDialogState] = useState<"hidden" | "selecting" | "failed">("hidden");

  // Update selected package when packages load
  React.useEffect(() => {
    if (packages.length > 0 && !selectedPackage) {
      setSelectedPackage(packages[0]);
    }
  }, [packages, selectedPackage]);

  // Debug logging for dev button visibility issue
  React.useEffect(() => {
    const shouldShowDevButton = !isWeb && packages.length === 0 && !loading && __DEV__;
    console.log('[Paywall Debug] Render state:', {
      isWeb,
      packages_length: packages.length,
      loading,
      __DEV__,
      isSubscribed,
      should_show_dev_button: shouldShowDevButton,
      all_conditions: {
        not_isWeb: !isWeb,
        packages_empty: packages.length === 0,
        not_loading: !loading,
        dev_mode: __DEV__,
      },
    });
  }, [isWeb, packages.length, loading, isSubscribed]);

  // Handle purchase
  const handlePurchase = async () => {
    // silent-ok: the Subscribe button is disabled and styled disabled
    // whenever no package is selected, so a tap cannot reach this.
    if (!selectedPackage) return;
    console.log('[Paywall] Purchase initiated — package:', selectedPackage.identifier);

    try {
      setPurchasing(true);
      const success = await purchasePackage(selectedPackage);
      if (success) {
        Alert.alert("Welcome!", "Thank you for your purchase.", [
          { text: "OK", onPress: () => router.replace("/(tabs)/(home)") },
        ]);
      }
    } catch (error: any) {
      Alert.alert("Purchase Failed", error.message || "Please try again.");
    } finally {
      setPurchasing(false);
    }
  };

  // Handle restore
  const handleRestore = async () => {
    console.log('[Paywall] Restore purchases tapped');
    try {
      setRestoring(true);
      const restored = await restorePurchases();
      if (restored) {
        Alert.alert("Restored!", "Your subscription has been restored.", [
          { text: "OK", onPress: () => router.replace("/(tabs)/(home)") },
        ]);
      } else {
        Alert.alert(
          "No Purchases Found",
          "We couldn't find any previous purchases."
        );
      }
    } catch (error: any) {
      Alert.alert("Restore Failed", error.message || "Please try again.");
    } finally {
      setRestoring(false);
    }
  };

  const handleClose = () => {
    router.replace("/(tabs)/(home)");
  };

  // Handle web mock purchase (replicates RevenueCat test store flow for web preview)
  // Note: Alert.alert with multiple buttons silently fails on React Native Web,
  // so we use a custom View-based dialog overlay instead.
  const handleWebMockPurchase = async () => {
    // silent-ok: the Subscribe button is disabled and styled disabled
    // whenever no package is selected, so a tap cannot reach this.
    if (!selectedPackage) return;
    setWebMockState("processing");
    await new Promise((resolve) => setTimeout(resolve, 400));
    setWebMockState("idle");
    setWebMockDialogState("selecting");
  };

  // Handle app store links for web
  const handleDownloadApp = () => {
    const iosUrl = "https://apps.apple.com/app/buildflow/id6746788198";

    // On web, we can't detect which device the user has, so show both options
    Alert.alert(
      "Download the App",
      "To subscribe, please download our app from your device's app store.",
      [
        { text: "App Store", onPress: () => Linking.openURL(iosUrl) },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  // Already subscribed - show celebration confirmation
  if (isSubscribed) {
    return (
      <View style={styles.subscribedContainer}>
        <LinearGradient
          colors={BRAND_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.subscribedGradient}
        >
          {/* Decorative floating orbs */}
          <View style={[styles.floatingOrb, styles.orb1]} />
          <View style={[styles.floatingOrb, styles.orb2]} />
          <View style={[styles.floatingOrb, styles.orb3]} />

          <SafeAreaView edges={["top", "bottom"]} style={styles.subscribedSafeArea}>
            {/* Close button */}
            <TouchableOpacity style={styles.subscribedCloseButton} onPress={handleClose}>
              <Text style={styles.subscribedCloseText}>✕</Text>
            </TouchableOpacity>

            <View style={styles.subscribedContent}>
              {/* Celebration icon with glow */}
              <View style={styles.celebrationIconContainer}>
                <View style={styles.celebrationGlow} />
                <Text style={styles.celebrationIcon}>🎉</Text>
              </View>

              {/* PRO MEMBER badge */}
              <View style={styles.proMemberBadge}>
                <Text style={styles.proMemberText}>PRO MEMBER</Text>
              </View>

              {/* Title */}
              <Text style={styles.subscribedTitle}>You're All Set!</Text>
              <Text style={styles.subscribedSubtitle}>
                Welcome to the premium experience
              </Text>

              {/* Features card */}
              <View style={styles.featuresCard}>
                <Text style={styles.featuresCardTitle}>Unlocked Features</Text>
                {FEATURES.slice(0, 3).map((feature, index) => (
                  <View key={index} style={styles.featureCheckRow}>
                    <View style={styles.checkCircle}>
                      <Text style={styles.checkMark}>✓</Text>
                    </View>
                    <Text style={styles.featureCheckText}>{feature.title}</Text>
                  </View>
                ))}
              </View>

              {/* Start Exploring button */}
              <TouchableOpacity style={styles.exploreButton} onPress={handleClose}>
                <View style={styles.exploreButtonInner}>
                  <Text style={styles.exploreButtonText}>Start Exploring</Text>
                </View>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  // Feature icon background colors (rotating by index)
  const featureIconColors = [
    "rgba(255, 215, 0, 0.25)",   // Gold
    "rgba(76, 217, 100, 0.25)",  // Green
    "rgba(255, 149, 0, 0.25)",   // Orange
    "rgba(90, 200, 250, 0.25)",  // Blue
  ];

  // Loading state.
  // reachability-ok: a spinner with no exit is only safe because it cannot
  // last. SubscriptionContext arms a 10 second watchdog that clears `loading`
  // even if a store call never settles, so this branch always gives way to
  // one below that does have a way out.
  if (loading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={BRAND_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBackground}
        >
          {/* Decorative floating orbs */}
          <View style={[styles.floatingOrb, styles.orb1]} />
          <View style={[styles.floatingOrb, styles.orb2]} />
          <View style={[styles.floatingOrb, styles.orb3]} />

          <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
            <View style={styles.centeredContainer}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={BRAND_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Decorative floating orbs */}
        <View style={[styles.floatingOrb, styles.orb1]} />
        <View style={[styles.floatingOrb, styles.orb2]} />
        <View style={[styles.floatingOrb, styles.orb3]} />

        <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
          {/* Dismiss button when navigated from settings */}
          {canDismiss && (
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={() => {
                console.log('[Paywall] Dismissed — returning to settings');
                router.back();
              }}
            >
              <Text style={styles.dismissButtonText}>✕</Text>
            </TouchableOpacity>
          )}

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[styles.scrollContent, canDismiss && { paddingTop: 80 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              {/* Premium badge */}
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>BUILDFLOW PRO</Text>
              </View>
              <Text style={styles.title}>Upgrade to Pro</Text>
              <Text style={styles.subtitle}>
                Everything you need to run your contracting business
              </Text>
            </View>

            {/* Features List - Glass Card */}
            <View style={styles.featuresCard}>
              <Text style={styles.featuresCardTitle}>What You'll Get</Text>
              {FEATURES.map((feature, index) => (
                <View key={index} style={styles.featureRow}>
                  <View style={[styles.featureIcon, { backgroundColor: featureIconColors[index % featureIconColors.length] }]}>
                    <Text style={styles.featureIconText}>{feature.icon}</Text>
                  </View>
                  <View style={styles.featureText}>
                    <Text style={styles.featureTitle}>{feature.title}</Text>
                    <Text style={styles.featureDescription}>
                      {feature.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Package Selection */}
            {packages.length > 0 && (
              <View style={styles.packagesContainer}>
                {packages.map((pkg) => {
                  const isSelected = selectedPackage?.identifier === pkg.identifier;
                  return (
                    <TouchableOpacity
                      key={pkg.identifier}
                      style={[
                        styles.packageCard,
                        isSelected && styles.packageCardSelected,
                      ]}
                      onPress={() => setSelectedPackage(pkg)}
                    >
                      {isSelected && <View style={styles.selectedIndicator} />}
                      <View style={styles.packageHeader}>
                        <Text style={styles.packageTitle}>{pkg.product.title}</Text>
                        {isSelected && (
                          <View style={styles.checkmarkCircle}>
                            <Text style={styles.checkmark}>✓</Text>
                          </View>
                        )}
                      </View>
                      {pkg.product.priceString ? (
                        <Text style={styles.packagePrice}>
                          {pkg.product.priceString}
                        </Text>
                      ) : null}
                      {pkg.product.description && (
                        <Text style={styles.packageDescription}>
                          {pkg.product.description}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* No packages available. Developer-only copy must NEVER
                render in production. App Review saw it and filed 2.1(b). */}
            {!isWeb && packages.length === 0 && !loading && (
              __DEV__ ? (
                <View style={styles.noPackagesContainer}>
                  <Text style={styles.noPackagesText}>
                    Purchases are not available in standard Expo Go.
                  </Text>
                  <Text style={[styles.noPackagesText, { marginTop: 8, opacity: 0.7 }]}>
                    Use a development build or production build to test purchases.
                  </Text>
                  <TouchableOpacity
                    style={styles.devMockButton}
                    onPress={async () => {
                      await mockNativePurchase();
                      router.replace("/(tabs)/(home)");
                    }}
                  >
                    <Text style={styles.devMockButtonText}>Dev: Simulate Purchase</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.noPackagesContainer}>
                  <Text style={styles.noPackagesText}>
                    Plans could not be loaded.
                  </Text>
                  <Text style={[styles.noPackagesText, { marginTop: 8, opacity: 0.7 }]}>
                    Please check your connection and try again.
                  </Text>
                  <TouchableOpacity
                    style={styles.devMockButton}
                    onPress={() => { checkSubscription(); }}
                  >
                    <Text style={styles.devMockButtonText}>Retry</Text>
                  </TouchableOpacity>
                  {/* A first-run user arrives here with canDismiss false, so
                      there is no close control and no Maybe Later. If the
                      plans fail to load, Retry was the only thing on screen
                      and the app was unreachable forever. This is the way
                      out. */}
                  <TouchableOpacity
                    style={styles.continueFreeButton}
                    onPress={handleClose}
                  >
                    <Text style={styles.continueFreeText}>
                      Continue without a plan
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            )}
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            {/* Web: mock test-store flow that mirrors Expo Go behavior */}
            {isWeb ? (
              <>
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (!selectedPackage || webMockState === "processing") &&
                      styles.buttonDisabled,
                  ]}
                  onPress={handleWebMockPurchase}
                  disabled={!selectedPackage || webMockState === "processing"}
                >
                  {webMockState === "processing" ? (
                    <ActivityIndicator color="#E8651A" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {selectedPackage
                        ? selectedPackage.product.priceString
                          ? `Subscribe for ${selectedPackage.product.priceString}`
                          : "Subscribe"
                        : "Select a plan"}
                    </Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleRestore}
                  disabled={restoring}
                >
                  {restoring ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.secondaryButtonText}>
                      Restore Purchases
                    </Text>
                  )}
                </TouchableOpacity>
                <Text style={styles.legalText}>
                  Preview mode. Purchases are available in the mobile app.
                </Text>
              </>
            ) : (
              <>
                {/* Native: Subscribe Button */}
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (!selectedPackage || purchasing) && styles.buttonDisabled,
                  ]}
                  onPress={handlePurchase}
                  disabled={!selectedPackage || purchasing}
                >
                  {purchasing ? (
                    <ActivityIndicator color="#E8651A" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {selectedPackage
                        ? (selectedPackage.product.priceString
                            ? `Subscribe for ${selectedPackage.product.priceString}`
                            : "Subscribe")
                        : "Select a plan"}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Restore Button */}
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleRestore}
                  disabled={restoring}
                >
                  {restoring ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.secondaryButtonText}>Restore Purchases</Text>
                  )}
                </TouchableOpacity>

                {/* Legal Text - Required by App Store */}
                <Text style={styles.legalText}>
                  Payment will be charged to your Apple ID account at confirmation
                  of purchase. Subscription automatically renews unless canceled at
                  least 24 hours before the end of the current period. Manage or
                  cancel in your App Store account settings.{"\n"}
                  <Text
                    style={styles.legalLink}
                    onPress={() => router.push("/privacy")}
                  >
                    Privacy Policy
                  </Text>
                  {"  ·  "}
                  <Text
                    style={styles.legalLink}
                    onPress={() => router.push("/terms")}
                  >
                    Terms of Service
                  </Text>
                </Text>
              </>
            )}
            {/* Always present. This used to render only when the user
                arrived from Settings, which meant a brand new user finished
                onboarding, landed here, and had no control on the screen that
                led into the app. BuildFlow is freemium: the free tier is
                reachable, so the paywall is an offer, not a gate. */}
            <TouchableOpacity
              onPress={() => {
                if (canDismiss) {
                  router.back();
                } else {
                  handleClose();
                }
              }}
            >
              <Text style={styles.maybeLaterText}>
                {canDismiss ? "Maybe Later" : "Continue with the free plan"}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Web Mock Purchase Dialog - View-based overlay (Alert.alert with multiple buttons */}
      {/* silently fails on React Native Web - callbacks never fire) */}
      {isWeb && webMockDialogState !== "hidden" && (
        <View style={styles.webDialogOverlay}>
          <View style={styles.webDialogBox}>
            {webMockDialogState === "selecting" && (
              <>
                <Text style={styles.webDialogTitle}>Test Purchase</Text>
                <Text style={styles.webDialogBody}>
                  {`⚠️ This is a test purchase and should only be used during development. In production, use an Apple/Google API key from RevenueCat.

Package ID: ${selectedPackage?.identifier}
Title: ${selectedPackage?.product.title}
Price: ${selectedPackage?.product.priceString || "N/A"}`}
                </Text>
                <View style={styles.webDialogDivider} />
                <TouchableOpacity
                  style={styles.webDialogButton}
                  onPress={() => setWebMockDialogState("failed")}
                >
                  <Text style={[styles.webDialogButtonText, { color: "#FF3B30" }]}>
                    Test Failed Purchase
                  </Text>
                </TouchableOpacity>
                <View style={styles.webDialogDivider} />
                <TouchableOpacity
                  style={styles.webDialogButton}
                  onPress={() => {
                    setWebMockDialogState("hidden");
                    mockWebPurchase();
                    router.replace("/(tabs)/(home)");
                  }}
                >
                  <Text style={[styles.webDialogButtonText, { color: "#007AFF" }]}>
                    Test Valid Purchase
                  </Text>
                </TouchableOpacity>
                <View style={styles.webDialogDivider} />
                <TouchableOpacity
                  style={styles.webDialogButton}
                  onPress={() => setWebMockDialogState("hidden")}
                >
                  <Text style={[styles.webDialogButtonText, { color: "#007AFF" }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
              </>
            )}
            {webMockDialogState === "failed" && (
              <>
                <Text style={styles.webDialogTitle}>Purchase Failed</Text>
                <Text style={styles.webDialogBody}>
                  Test purchase failure: no real transaction occurred
                </Text>
                <View style={styles.webDialogDivider} />
                <TouchableOpacity
                  style={styles.webDialogButton}
                  onPress={() => setWebMockDialogState("hidden")}
                >
                  <Text style={[styles.webDialogButtonText, { color: "#007AFF" }]}>
                    OK
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height,
  },
  gradientBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  safeArea: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.85)",
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
    width: "100%",
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  premiumBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  premiumBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.85)",
    textAlign: "center",
    marginTop: 8,
  },
  featuresCard: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    width: "100%",
  },
  featuresCardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.7)",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 16,
    textAlign: "center",
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 12,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  featureIconText: {
    fontSize: 20,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  featureDescription: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.75)",
    marginTop: 2,
  },
  packagesContainer: {
    gap: 12,
    width: "100%",
  },
  packageCard: {
    borderRadius: 16,
    padding: 16,
    minHeight: 48,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden",
    width: "100%",
  },
  packageCardSelected: {
    borderColor: "#fff",
    borderWidth: 2,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  selectedIndicator: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "#fff",
  },
  packageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  checkmarkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  checkmark: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "bold",
  },
  packagePrice: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 8,
  },
  packageDescription: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.75)",
    marginTop: 4,
  },
  noPackagesContainer: {
    padding: 24,
    alignItems: "center",
  },
  noPackagesText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.85)",
    textAlign: "center",
  },
  devMockButton: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  devMockButtonText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 13,
    textAlign: "center",
  },
  continueFreeButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  continueFreeText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    textDecorationLine: "underline",
  },
  bottomActions: {
    padding: 24,
    paddingBottom: 32,
    gap: 12,
    width: "100%",
  },
  primaryButton: {
    backgroundColor: "#fff",
    paddingVertical: 16,
    minHeight: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryButtonText: {
    color: "#E8651A",
    fontSize: 18,
    fontWeight: "bold",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  secondaryButton: {
    paddingVertical: 16,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.9)",
  },
  legalText: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.6)",
    textAlign: "center",
    lineHeight: 16,
  },
  legalLink: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.85)",
    textDecorationLine: "underline",
  },

  maybeLaterText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.55)",
    textAlign: "center",
    paddingVertical: 8,
  },

  // Dismiss button (shown when navigated from settings)
  dismissButton: {
    position: "absolute",
    top: 56,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  dismissButtonText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },

  // Web mock purchase dialog (View-based, since Alert.alert with multiple buttons fails on web)
  webDialogOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  webDialogBox: {
    backgroundColor: "#f2f2f7",
    borderRadius: 14,
    width: "85%",
    maxWidth: 400,
    overflow: "hidden",
  },
  webDialogTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#000",
    textAlign: "center",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 4,
  },
  webDialogBody: {
    fontSize: 13,
    color: "#000",
    textAlign: "center",
    paddingHorizontal: 16,
    paddingBottom: 20,
    lineHeight: 18,
  },
  webDialogDivider: {
    height: 1,
    backgroundColor: "rgba(0,0,0,0.15)",
  },
  webDialogButton: {
    paddingVertical: 16,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  webDialogButtonText: {
    fontSize: 17,
  },

  // Subscribed celebration styles
  subscribedContainer: {
    flex: 1,
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height,
  },
  subscribedGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  subscribedSafeArea: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  floatingOrb: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  orb1: {
    width: 200,
    height: 200,
    top: -50,
    right: -50,
  },
  orb2: {
    width: 150,
    height: 150,
    bottom: 100,
    left: -40,
  },
  orb3: {
    width: 100,
    height: 100,
    top: SCREEN_HEIGHT * 0.3,
    right: 20,
  },
  subscribedCloseButton: {
    position: "absolute",
    top: 16,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  subscribedCloseText: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "600",
  },
  subscribedContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  celebrationIconContainer: {
    position: "relative",
    marginBottom: 20,
  },
  celebrationGlow: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    top: -20,
    left: -20,
  },
  celebrationIcon: {
    fontSize: 80,
  },
  proMemberBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  proMemberText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 1.5,
  },
  subscribedTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  subscribedSubtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.85)",
    textAlign: "center",
    marginBottom: 32,
  },
  featuresCard: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 20,
    padding: 20,
    width: "100%",
    marginBottom: 32,
  },
  featuresCardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.7)",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 16,
    textAlign: "center",
  },
  featureCheckRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  checkMark: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "bold",
  },
  featureCheckText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  exploreButton: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  exploreButtonInner: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 18,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 16,
  },
  exploreButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
