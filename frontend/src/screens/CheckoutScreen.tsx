import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { formatBRL } from "../lib/format";
import { getApiErrorMessage } from "../lib/apiErrors";
import { showToastError, showToastSuccess } from "../lib/toast";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "Checkout">;

export function CheckoutScreen({ navigation }: Props) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) {
      navigation.replace("Login");
    }
  }, [token, navigation]);

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ order: { id: number; total: number; status: string } }>(
        "/checkout",
      );
      return res.data.order;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      showToastSuccess("Pedido concluído com sucesso.");
    },
    onError: (e) => {
      showToastError(getApiErrorMessage(e, "Não foi possível finalizar o pedido."));
    },
  });

  if (!token) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (checkoutMutation.isSuccess && checkoutMutation.data) {
    const o = checkoutMutation.data;
    return (
      <View style={styles.container}>
        <Text style={styles.successTitle}>Pedido confirmado</Text>
        <Text style={styles.successMeta}>Pedido #{o.id}</Text>
        <Text style={styles.successMeta}>Total: {formatBRL(o.total)}</Text>
        <Text style={styles.successMeta}>Status: {o.status}</Text>
        <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate("Home")}>
          <Text style={styles.primaryBtnText}>Voltar aos produtos</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("Profile")}>
          <Text style={styles.link}>Ver pedidos no perfil</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        Confirme o pedido. O valor será cobrado conforme o total do carrinho (MVP).
      </Text>
      <Pressable
        style={[styles.primaryBtn, checkoutMutation.isPending && styles.btnDisabled]}
        onPress={() => checkoutMutation.mutate()}
        disabled={checkoutMutation.isPending}
      >
        {checkoutMutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>Confirmar pedido</Text>
        )}
      </Pressable>
      {checkoutMutation.isError ? (
        <Text style={styles.errorText}>
          Não foi possível finalizar. Verifique se o carrinho não está vazio.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 16, backgroundColor: "#f8fafc" },
  lead: { fontSize: 16, color: "#334155", lineHeight: 22 },
  primaryBtn: {
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  errorText: { color: "#b91c1c" },
  successTitle: { fontSize: 22, fontWeight: "800", color: "#0f172a" },
  successMeta: { fontSize: 16, color: "#334155" },
  link: { color: "#2563eb", fontSize: 15, marginTop: 8 },
});
