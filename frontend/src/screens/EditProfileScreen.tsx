import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/apiErrors";
import { showToastError, showToastSuccess } from "../lib/toast";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import type { User } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "EditProfile">;

export function EditProfileScreen({ navigation }: Props) {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSave() {
    setBusy(true);
    try {
      const payload: Record<string, string> = { name: name.trim(), email: email.trim() };
      if (newPassword) {
        payload.newPassword = newPassword;
        payload.currentPassword = currentPassword;
      }
      const res = await api.put<{ user: User }>("/users/me", payload);
      await updateUser(res.data.user);
      showToastSuccess("Perfil atualizado.");
      navigation.goBack();
    } catch (e) {
      showToastError(getApiErrorMessage(e, "Não foi possível atualizar o perfil."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nome" />
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="E-mail" autoCapitalize="none" />
      <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword} placeholder="Senha atual" secureTextEntry />
      <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} placeholder="Nova senha (mín. 8)" secureTextEntry />
      <Pressable style={[styles.btn, busy && styles.disabled]} disabled={busy} onPress={() => void onSave()}>
        <Text style={styles.btnText}>{busy ? "Salvando..." : "Salvar"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 20, gap: 10 },
  input: { borderWidth: 1, borderColor: "#cbd5e1", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#fff" },
  btn: { backgroundColor: "#0f172a", borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  disabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "600" },
});
