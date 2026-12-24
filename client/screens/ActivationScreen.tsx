import React, { useEffect, useState } from "react";
import { View, Text, TextInput, StyleSheet, Linking, ActivityIndicator } from "react-native";
import { TVFocusablePressable } from "@/components/TVFocusablePressable";
import {
  getSavedActivationKey,
  loadJsenSettings,
  verifyActivationKey,
  JsenSettings,
} from "@/lib/jsenFirebase";

const SUBSCRIBE_URL = "https://senhajiijawad.github.io/jsen-tv-web/subscribe.html";

export default function ActivationScreen() {
  const [keyInput, setKeyInput] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusType, setStatusType] = useState<"ok" | "err" | "">("");
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<JsenSettings | null>(null);

  useEffect(() => {
    (async () => {
      const saved = await getSavedActivationKey();
      if (saved) setKeyInput(saved);
      const s = await loadJsenSettings();
      if (s) setSettings(s);
    })();
  }, []);

  const handleActivate = async () => {
    setLoading(true);
    setStatusMsg("");
    const res = await verifyActivationKey(keyInput);
    setLoading(false);
    if (res.valid) {
      setStatusType("ok");
      setStatusMsg(`تم التفعيل بنجاح! الأيام المتبقية: ${res.daysLeft} يوم ✓`);
    } else {
      setStatusType("err");
      setStatusMsg(res.reason || "مفتاح غير صالح");
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.brand}>
        jsen <Text style={styles.brandRed}>tv</Text>
      </Text>
      <Text style={styles.subtitle}>
        أدخل مفتاح التفعيل لفتح جميع الشبكات المدفوعة وجودة HD
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>مفتاح التفعيل (لجهاز واحد فقط)</Text>
        <TextInput
          style={styles.input}
          value={keyInput}
          onChangeText={setKeyInput}
          placeholder="JSEN-XXXX-XXXX"
          placeholderTextColor="#666"
          autoCapitalize="characters"
        />

        {statusMsg ? (
          <Text style={[styles.msg, statusType === "ok" ? styles.msgOk : styles.msgErr]}>
            {statusMsg}
          </Text>
        ) : null}

        <TVFocusablePressable style={styles.btnPrimary} onPress={handleActivate}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.btnText}>تفعيل الاشتراك</Text>
          )}
        </TVFocusablePressable>

        {settings && (
          <Text style={styles.priceHint}>
            الباقة الشهرية: {settings.monthlyPrice} {settings.currency} • السنوية: {settings.yearlyPrice} {settings.currency}
          </Text>
        )}

        <TVFocusablePressable
          style={styles.btnOutline}
          onPress={() => Linking.openURL(SUBSCRIBE_URL)}
        >
          <Text style={styles.btnOutlineText}>ما عندكش مفتاح؟ اشترك الآن</Text>
        </TVFocusablePressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0A0A0A",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  brand: {
    fontSize: 34,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  brandRed: {
    color: "#E50914",
  },
  subtitle: {
    fontSize: 14,
    color: "#A0A0A0",
    textAlign: "center",
    marginBottom: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#141414",
    borderWidth: 1,
    borderColor: "#2A2A2A",
    borderRadius: 16,
    padding: 20,
  },
  label: {
    color: "#D4D4D4",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "right",
  },
  input: {
    backgroundColor: "#0A0A0A",
    borderWidth: 1,
    borderColor: "#333333",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#FFFFFF",
    fontSize: 16,
    textAlign: "center",
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  msg: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  msgOk: { color: "#4ADE80" },
  msgErr: { color: "#F87171" },
  btnPrimary: {
    backgroundColor: "#E50914",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  priceHint: {
    color: "#A0A0A0",
    fontSize: 12,
    textAlign: "center",
    marginTop: 14,
  },
  btnOutline: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#333333",
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  btnOutlineText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
