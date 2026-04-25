import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { formatBRL } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";
import type { Product } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "ProductDetails">;

export function ProductDetailsScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [qty, setQty] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const res = await api.get<{ product: Product }>(`/products/${productId}`);
      return res.data.product;
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await api.post("/cart/add", { productId, quantity: qty });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      Alert.alert("Carrinho", "Produto adicionado ao carrinho.", [
        { text: "Continuar", style: "cancel" },
        { text: "Ver carrinho", onPress: () => navigation.navigate("Cart") },
      ]);
    },
    onError: () => {
      Alert.alert("Erro", "Não foi possível adicionar ao carrinho.");
    },
  });

  function onAddPress() {
    if (!token) {
      Alert.alert("Conta necessária", "Entre ou cadastre-se para adicionar ao carrinho.", [
        { text: "Cancelar", style: "cancel" },
        { text: "Entrar", onPress: () => navigation.navigate("Login") },
      ]);
      return;
    }
    addMutation.mutate();
  }

  if (isLoading || !data) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{data.name}</Text>
      {data.category_name ? <Text style={styles.meta}>{data.category_name}</Text> : null}
      <Text style={styles.price}>{formatBRL(data.price)}</Text>
      {data.description ? <Text style={styles.desc}>{data.description}</Text> : null}

      <View style={styles.qtyRow}>
        <Text style={styles.qtyLabel}>Quantidade</Text>
        <View style={styles.qtyControls}>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => setQty((q) => Math.max(1, q - 1))}
            accessibilityRole="button"
          >
            <Text style={styles.qtyBtnText}>−</Text>
          </Pressable>
          <Text style={styles.qtyValue}>{qty}</Text>
          <Pressable
            style={styles.qtyBtn}
            onPress={() => setQty((q) => q + 1)}
            accessibilityRole="button"
          >
            <Text style={styles.qtyBtnText}>+</Text>
          </Pressable>
        </View>
      </View>

      <Pressable
        style={[styles.primaryBtn, addMutation.isPending && styles.btnDisabled]}
        onPress={onAddPress}
        disabled={addMutation.isPending}
      >
        <Text style={styles.primaryBtnText}>
          {addMutation.isPending ? "Adicionando…" : "Adicionar ao carrinho"}
        </Text>
      </Pressable>
      {!token ? (
        <Text style={styles.hint}>Entre para comprar. O catálogo é público.</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12, paddingBottom: 40 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "800", color: "#0f172a" },
  meta: { color: "#64748b", fontSize: 15 },
  price: { fontSize: 22, fontWeight: "700", color: "#0f172a", marginTop: 4 },
  desc: { fontSize: 16, color: "#334155", lineHeight: 22, marginTop: 8 },
  qtyRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qtyLabel: { fontSize: 16, fontWeight: "600", color: "#334155" },
  qtyControls: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: { fontSize: 20, fontWeight: "700", color: "#0f172a" },
  qtyValue: { fontSize: 18, fontWeight: "700", minWidth: 32, textAlign: "center" },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  hint: { marginTop: 12, fontSize: 14, color: "#64748b", textAlign: "center" },
});
