import React from "react";
import { View, StyleSheet, Image, Text } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

interface HeaderTitleProps {
  title: string;
}

export function HeaderTitle({ title }: HeaderTitleProps) {
  const { theme } = useTheme();
  const isBrandTitle = !title || title.toLowerCase() === "prysm";

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/images/icon.png")}
        style={styles.icon}
        resizeMode="contain"
      />
      {isBrandTitle ? (
        <Text style={styles.title}>
          <Text style={{ color: theme.text }}>jsen </Text>
          <Text style={{ color: "#E50914" }}>tv</Text>
        </Text>
      ) : (
        <Text style={[styles.title, { color: theme.primary }]}>{title}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  icon: {
    width: 28,
    height: 28,
    marginRight: Spacing.sm,
    borderRadius: 6,
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
});
