import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as Sentry from "@sentry/react-native";
import { Stack, usePathname } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { AppState, Dimensions, StatusBar as NativeStatusBar, StyleSheet, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AnimatedSplash } from "@/components/shared/AnimatedSplash";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { MaintenanceGate } from "@/components/shared/MaintenanceGate";
import { AttendanceProvider } from "@/context/AttendanceContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { useNotificationObserver } from "@/hooks/useNotificationObserver";
import { usePushRegistration } from "@/hooks/usePushRegistration";
import { installGlobalErrorHandlers } from "@/lib/errorReporting";
import { configureNotificationHandler } from "@/lib/pushNotifications";
import { addRouteBreadcrumb, initSentry } from "@/lib/sentry";
import { AppQueryProvider } from "@/queries";

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();
installGlobalErrorHandlers();
initSentry();
// Phones stay upright; tablets and big screens turn freely (Google Play asks that the app itself
// doesn't lock the orientation, and Android 16 ignores such a lock on large screens anyway).
{
  const { width, height } = Dimensions.get("screen");
  if (Math.min(width, height) < 600) void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => undefined);
}

function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <AppQueryProvider>
              <AuthProvider>
                <NotificationsProvider>
                  <AttendanceProvider>
                    <BottomSheetModalProvider>
                      <AppBootObservers />
                      <RouteBreadcrumbs />
                      <ThemedStatusBar />
                      <ThemedRootBackground />
                      <ThemedRootFill />
                      <ErrorBoundary label="root">
                        <ThemedStack />
                      </ErrorBoundary>
                      <MaintenanceGate />
                      <AnimatedSplash />
                    </BottomSheetModalProvider>
                  </AttendanceProvider>
                </NotificationsProvider>
              </AuthProvider>
            </AppQueryProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(RootLayout);

/**
 * App-wide status bar: light icons, because every signed-in screen starts with
 * the coloured (blue / dark) header; on the login pages (page background) by the
 * theme. The splash and maintenance screens mount their own on top while shown.
 *
 * Set again on every screen change and whenever the app comes back to the front:
 * the declared style alone was lost on phones (Android's theme put dark icons back
 * after the start, and React Native doesn't send a style it thinks is already set).
 */
function ThemedStatusBar() {
  const pathname = usePathname();
  const { isDark } = useTheme();
  const style = pathname.startsWith("/auth") ? (isDark ? "light" : "dark") : "light";
  useEffect(() => {
    const apply = () => NativeStatusBar.setBarStyle(style === "light" ? "light-content" : "dark-content");
    // Now, and again once the screen change (and anything native it sets off) has settled.
    const timers = [0, 400, 1500].map((ms) => setTimeout(apply, ms));
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") apply();
    });
    return () => {
      timers.forEach(clearTimeout);
      sub.remove();
    };
  }, [style, pathname]);
  return <StatusBar style={style} />;
}

function ThemedRootBackground() {
  const { colors } = useTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  return null;
}

function ThemedRootFill() {
  const { colors } = useTheme();

  return <View style={[styles.fill, { backgroundColor: colors.background }]} />;
}

function RouteBreadcrumbs() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) addRouteBreadcrumb(pathname);
  }, [pathname]);

  return null;
}

function AppBootObservers() {
  const { isAuthenticated } = useAuth();

  usePushRegistration(isAuthenticated);
  useNotificationObserver();

  return null;
}

function ThemedStack() {
  const { colors } = useTheme();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
