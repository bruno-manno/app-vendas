import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { getApiErrorMessage } from "../lib/apiErrors";
import { showToastError, showToastSuccess } from "../lib/toast";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

export function ResetPasswordScreen({ route, navigation }: Props) {
  const [token, setToken] = useState(route.params?.token ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    if (newPassword.length < 8) {
      showToastError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword });
      showToastSuccess("Senha atualizada com sucesso.");
      navigation.navigate("Login");
    } catch (e) {
      showToastError(getApiErrorMessage(e, "Não foi possível redefinir a senha."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Redefinir senha</Text>
      <TextInput style={styles.input} value={token} onChangeText={setToken} placeholder="Token" />
      <TextInput
        style={styles.input}
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder="Nova senha (mín. 8)"
        secureTextEntry
      />
      <Pressable style={[styles.btn, busy && styles.disabled]} disabled={busy} onPress={() => void onSubmit()}>
        <Text style={styles.btnText}>{busy ? "Salvando..." : "Salvar nova senha"}</Text>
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
