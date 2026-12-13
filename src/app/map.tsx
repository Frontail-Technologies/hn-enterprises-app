import { router } from "expo-router";
import { ArrowLeft, Crosshair, Layers, Maximize2, Navigation, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { buildCustomerMapHtml } from "@/components/map/mapHtml";
import { PIN_STYLE } from "@/components/map/mapPins";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { AppHeader } from "@/components/shared/AppHeader";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useCurrentLocation } from "@/hooks/useCurrentLocation";
import { guardNavigation } from "@/lib/navigation";
import { useCustomerMapQuery, useCustomerTotalQuery } from "@/queries";
import { MAP_STAGES, type CustomerMapPoint } from "@/services/customerMap.service";

const LAYERS = ["clean", "street", "satellite"] as const;
const LAYER_LABEL: Record<(typeof LAYERS)[number], string> = { clean: "Clean", street: "Detailed", satellite: "Satellite" };
const ALL = "all";

/**
 * Customers of the user's projects that have a saved location. Pick one stage
 * to see done (green) / pending (grey); tap a pin for its stages, directions
 * and the customer page.
 */
export default function CustomerMapScreen() {
  const authGuard = useAuthGuard();
  const { colors } = useTheme();
  const { showToast } = useToast();
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [stageKey, setStageKey] = useState("");
  const [stageOpen, setStageOpen] = useState(false);
  const [showDone, setShowDone] = useState(true);
  const [showPending, setShowPending] = useState(true);
  const [layer, setLayer] = useState<(typeof LAYERS)[number]>("clean");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { captureLocation, loading: locating } = useCurrentLocation();
  const hasNoProjects = useHasNoProjects();

  const query = useCustomerMapQuery();
  const { data: total } = useCustomerTotalQuery();
  const points = useMemo(() => query.data ?? [], [query.data]);
  const html = useMemo(() => buildCustomerMapHtml(), []);
  const selected = points.find((point) => point.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const done = stageKey ? points.filter((point) => point.done.includes(stageKey)).length : 0;
    return { done, pending: points.length - done };
  }, [points, stageKey]);

  const run = useCallback((script: string) => {
    webRef.current?.injectJavaScript(`try { ${script} } catch (e) {} true;`);
  }, []);

  // Push pins whenever data or filters change; re-fit only when the data or stage changes.
  const lastFitKey = useRef("");
  useEffect(() => {
    if (!ready) return;
    const fitKey = `${points.length}|${stageKey}`;
    const fit = fitKey !== lastFitKey.current;
    lastFitKey.current = fitKey;
    run(`window.hnMap.setPoints(${JSON.stringify(points)}, ${JSON.stringify(stageKey)}, ${showDone}, ${showPending}, ${fit});`);
  }, [ready, points, stageKey, showDone, showPending, run]);

  useEffect(() => {
    if (ready) run(`window.hnMap.setLayer(${JSON.stringify(layer)});`);
  }, [ready, layer, run]);

  const onMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as { type: string; id?: string };
      if (message.type === "ready") setReady(true);
      if (message.type === "select" && message.id) setSelectedId(message.id);
    } catch {
      // Ignore anything that isn't ours.
    }
  };

  const locateMe = async () => {
    const location = await captureLocation();
    if (location) run(`window.hnMap.showMe(${location.latitude}, ${location.longitude});`);
    else showToast("Couldn't get your location. Check that location is on.", "error");
  };

  if (authGuard.blocked) return authGuard.element;

  const stageOptions = [{ label: "All customers", value: ALL }, ...MAP_STAGES.map((stage) => ({ label: stage.label, value: stage.key }))];

  return (
    <Screen scroll={false} edges={[]} contentInset="none" contentStyle={styles.screen} revealContent={false}>
      <AppHeader
        title="Map"
        subtitle={query.isLoading ? "Loading..." : `${points.length}${total === undefined ? "" : ` of ${total}`} customers have a location`}
        left={
          <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerButton} accessibilityLabel="Go back">
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
        }
      />

      {hasNoProjects ? (
        <NoProjectsState fill />
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : (
        <View style={styles.flex}>
          <View style={styles.filters}>
            <View style={styles.stageRow}>
              <SimpleSelect
                label="Stage"
                value={stageKey || ALL}
                options={stageOptions}
                open={stageOpen}
                onOpenChange={setStageOpen}
                onChange={(value) => {
                  setStageKey(value === ALL ? "" : value);
                  setShowDone(true);
                  setShowPending(true);
                }}
                searchable
                compact
              />
            </View>
            {stageKey ? (
              <View style={styles.toggles}>
                {(
                  [
                    { kind: "done", on: showDone, toggle: () => setShowDone((value) => !value), count: counts.done },
                    { kind: "pending", on: showPending, toggle: () => setShowPending((value) => !value), count: counts.pending },
                  ] as const
                ).map((item) => (
                  <Pressable
                    key={item.kind}
                    onPress={item.toggle}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: item.on }}
                    style={[
                      styles.toggle,
                      { borderColor: colors.border, backgroundColor: item.on ? colors.card : colors.background, opacity: item.on ? 1 : 0.55 },
                    ]}
                  >
                    <View style={[styles.dot, { backgroundColor: PIN_STYLE[item.kind].color }]} />
                    <Text style={[styles.toggleText, { color: colors.text, textDecorationLine: item.on ? "none" : "line-through" }]}>
                      {PIN_STYLE[item.kind].label} {item.count}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.mapWrap}>
            <WebView
              ref={webRef}
              originWhitelist={["*"]}
              source={{ html }}
              onMessage={onMessage}
              style={styles.flex}
              setSupportMultipleWindows={false}
            />
            {!ready || query.isLoading ? (
              <View style={[styles.loading, { backgroundColor: colors.background }]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null}
            {ready && !query.isLoading && points.length === 0 ? (
              <View style={[styles.notice, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[typography.caption, { color: colors.muted, textAlign: "center" }]}>
                  No customer has a location yet. Use Capture GPS in a customer&apos;s survey to add one.
                </Text>
              </View>
            ) : null}

            <View style={styles.tools}>
              <MapTool label="My location" onPress={() => void locateMe()} busy={locating}>
                <Crosshair size={18} color={colors.text} />
              </MapTool>
              <MapTool label="Fit all pins" onPress={() => run("window.hnMap.fitAll();")}>
                <Maximize2 size={17} color={colors.text} />
              </MapTool>
              <MapTool
                label={`Map: ${LAYER_LABEL[layer]}`}
                onPress={() => setLayer((current) => LAYERS[(LAYERS.indexOf(current) + 1) % LAYERS.length])}
              >
                <Layers size={18} color={colors.text} />
              </MapTool>
            </View>
          </View>

          {selected ? <CustomerCard point={selected} stageKey={stageKey} onClose={() => setSelectedId(null)} /> : null}
        </View>
      )}
    </Screen>
  );
}

function MapTool({ label, onPress, busy, children }: { label: string; onPress: () => void; busy?: boolean; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.tool, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.75 }]}
    >
      {busy ? <ActivityIndicator size="small" color={colors.primary} /> : children}
    </Pressable>
  );
}

function CustomerCard({ point, stageKey, onClose }: { point: CustomerMapPoint; stageKey: string; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const doneCount = MAP_STAGES.filter((stage) => point.done.includes(stage.key)).length;
  const openDirections = () =>
    void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: insets.bottom + spacing.sm }]}>
      <View style={[styles.handle, { backgroundColor: colors.border }]} />
      <View style={styles.cardHead}>
        <View style={styles.flexShrink}>
          <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
            {point.name || "Unnamed customer"}
          </Text>
          <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
            BP: {point.bpNo || "-"}
            {point.projectName ? ` · ${point.projectName}` : ""}
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
          <X size={20} color={colors.muted} />
        </Pressable>
      </View>

      <View style={styles.progressRow}>
        <Text style={[typography.caption, { color: colors.text }]}>Work done</Text>
        <Text style={[typography.caption, { color: colors.muted }]}>
          {doneCount} / {MAP_STAGES.length}
        </Text>
      </View>
      <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
        <View style={[styles.barFill, { width: `${(doneCount / MAP_STAGES.length) * 100}%`, backgroundColor: PIN_STYLE.done.color }]} />
      </View>

      <View style={styles.stageGrid} collapsable={false}>
        {MAP_STAGES.map((stage) => {
          const done = point.done.includes(stage.key);
          return (
            <View key={stage.key} style={styles.stageCell} collapsable={false}>
              <View
                style={[
                  styles.stageDot,
                  done
                    ? { backgroundColor: PIN_STYLE.done.color, borderColor: PIN_STYLE.done.color }
                    : { backgroundColor: "transparent", borderColor: colors.border },
                ]}
              >
                {done ? <Text style={styles.stageTick}>✓</Text> : null}
              </View>
              <Text
                style={[
                  styles.stageText,
                  { color: done ? colors.text : colors.muted },
                  stage.key === stageKey && { color: colors.primary, fontWeight: "700" },
                ]}
                numberOfLines={1}
              >
                {stage.label}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.cardActions}>
        <Button
          size="compact"
          label="Directions"
          variant="outline"
          icon={<Navigation size={16} color={colors.text} />}
          onPress={openDirections}
          style={styles.flex}
        />
        <Button
          size="compact"
          label="Open customer"
          onPress={() => guardNavigation(() => router.push({ pathname: "/customers/[id]", params: { id: point.id } }))}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 0 },
  flex: { flex: 1 },
  flexShrink: { flex: 1, minWidth: 0 },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  filters: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  stageRow: { flexDirection: "row" },
  toggles: { flexDirection: "row", gap: spacing.xs },
  toggle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  toggleText: { ...typography.caption, fontSize: 13 },
  mapWrap: { flex: 1, overflow: "hidden" },
  loading: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  notice: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.xl,
    right: spacing.xl + 44,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  tools: { position: "absolute", top: spacing.sm, right: spacing.sm, gap: spacing.xs },
  tool: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  card: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    elevation: 12,
  },
  handle: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginBottom: spacing.xs },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  cardTitle: { ...typography.bodyMedium, fontSize: 16 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  bar: { height: 6, borderRadius: 3, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3 },
  stageGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 6, paddingVertical: spacing.xs },
  stageCell: { width: "33.33%", flexDirection: "row", alignItems: "center", gap: 5, paddingRight: 4 },
  stageDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  stageTick: { color: "#FFFFFF", fontSize: 9, lineHeight: 11, fontWeight: "700" },
  stageText: { ...typography.caption, fontSize: 11, flexShrink: 1 },
  // Separated from the scrolling stage chips so they never look cut under the buttons.
  cardActions: { flexDirection: "row", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(148,163,184,0.35)" },
});
