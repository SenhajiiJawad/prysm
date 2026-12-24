import React, { useEffect } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { TVFocusablePressable } from "./TVFocusablePressable";

export interface ServerSwitcherProps {
  sdServers: string[];
  hdServers?: string[];
  quality: "SD" | "HD";
  onChangeQuality: (q: "SD" | "HD") => void;
  activeIndex: number;
  onSelectServer: (index: number) => void;
  isSubscribed: boolean;
  onLockedPress?: () => void;
  isBuffering?: boolean;
  failoverTimeoutMs?: number;
}

export function ServerSwitcher({
  sdServers,
  hdServers = [],
  quality,
  onChangeQuality,
  activeIndex,
  onSelectServer,
  isSubscribed,
  onLockedPress,
  isBuffering = false,
  failoverTimeoutMs = 8000,
}: ServerSwitcherProps) {
  const servers = quality === "HD" ? hdServers : sdServers;
  const maxServers = servers.slice(0, 6);

  // تحويل أوتوماتيكي إلا بقات القناة كتدور (buffering) أكثر من 8 ثواني
  useEffect(() => {
    if (!isBuffering || maxServers.length <= 1) return;
    const timer = setTimeout(() => {
      if (activeIndex + 1 < maxServers.length) {
        onSelectServer(activeIndex + 1);
      }
    }, failoverTimeoutMs);
    return () => clearTimeout(timer);
  }, [isBuffering, activeIndex, maxServers.length, failoverTimeoutMs, onSelectServer]);

  return (
    <View style={styles.container}>
      {/* أزرار الجودة SD / HD */}
      <View style={styles.qualityGroup}>
        <TVFocusablePressable
          style={[styles.qualityBtn, quality === "SD" && styles.qualityActive]}
          onPress={() => onChangeQuality("SD")}
        >
          <Text style={styles.qualityText}>SD</Text>
        </TVFocusablePressable>

        {hdServers.length > 0 && (
          <TVFocusablePressable
            style={[
              styles.qualityBtn,
              quality === "HD" && styles.qualityActive,
              !isSubscribed && styles.lockedBtn,
            ]}
            onPress={() => {
              if (!isSubscribed) {
                onLockedPress?.();
              } else {
                onChangeQuality("HD");
              }
            }}
          >
            <Text style={styles.qualityText}>
              {isSubscribed ? "HD" : "HD 🔒"}
            </Text>
          </TVFocusablePressable>
        )}
      </View>

      {/* شريط السيرفرات 1 - 2 - 3 - 4 - 5 - 6 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.serverRow}
      >
        {maxServers.map((_, idx) => {
          const active = idx === activeIndex;
          return (
            <TVFocusablePressable
              key={`srv_${idx}`}
              style={[styles.serverBtn, active && styles.serverActive]}
              onPress={() => onSelectServer(idx)}
            >
              <Text style={[styles.serverText, active && styles.serverTextActive]}>
                {idx + 1}
              </Text>
            </TVFocusablePressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(10, 10, 10, 0.72)",
    borderRadius: 12,
    gap: 10,
  },
  qualityGroup: {
    flexDirection: "row",
    gap: 6,
  },
  qualityBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#1F1F1F",
    borderWidth: 1,
    borderColor: "#333333",
  },
  qualityActive: {
    backgroundColor: "#E50914",
    borderColor: "#FF2A36",
  },
  lockedBtn: {
    opacity: 0.75,
  },
  qualityText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  serverRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  serverBtn: {
    minWidth: 34,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#1F1F1F",
    borderWidth: 1,
    borderColor: "#333333",
    alignItems: "center",
    justifyContent: "center",
  },
  serverActive: {
    backgroundColor: "#E50914",
    borderColor: "#FF2A36",
  },
  serverText: {
    color: "#D4D4D4",
    fontSize: 13,
    fontWeight: "700",
  },
  serverTextActive: {
    color: "#FFFFFF",
  },
});
