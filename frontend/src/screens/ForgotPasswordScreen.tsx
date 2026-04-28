import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { getApiErrorMessage } from "../lib/apiErrors";
import { showToastError, showToastSuccess } from "../lib/toast";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPassword">;

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setBusy(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      showToastSuccess("Confira seu e-mail para redefinir a senha.");
      navigation.navigate("ResetPassword", {});
    } catch (e) {
      showToastError(getApiErrorMessage(e, "Não foi possível solicitar a redefinição."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Esqueci minha senha</Text>
      <TextInput
        style={styles.input}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        placeholder="voce@exemplo.com"
      />
      <Pressable style={[styles.btn, busy && styles.disabled]} disabled={busy} onPress={() => void onSubmit()}>
        <Text style={styles.btnText}>{busy ? "Enviando..." : "Enviar link"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: "#0f172a" },
  input: { borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#fff" },
  btn: { backgroundColor: "#0f172a", borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  disabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "600" },
});
