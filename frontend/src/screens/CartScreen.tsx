import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { formatBRL } from "../lib/format";
import { getApiErrorMessage } from "../lib/apiErrors";
import { showToastError, showToastSuccess } from "../lib/toast";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";
import type { CartItem } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Cart">;

export function CartScreen({ navigation }: Props) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["cart"],
    queryFn: async () => {
      const res = await api.get<{
        items: CartItem[];
        subtotal: number;
      }>("/cart");
      return res.data;
    },
    enabled: !!token,
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: number) => {
      await api.post("/cart/remove", { productId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      showToastSuccess("Item removido do carrinho.");
    },
    onError: (e) => {
      showToastError(getApiErrorMessage(e, "Não foi possível remover o item."));
    },
  });

  if (!token) {
    return (
      <View style={styles.centered}>
        <Text style={styles.lead}>Entre para ver e usar seu carrinho.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate("Login")}>
          <Text style={styles.primaryBtnText}>Entrar</Text>
        </Pressable>
        <Pressable style={styles.linkWrap} onPress={() => navigation.navigate("Register")}>
          <Text style={styles.link}>Criar conta</Text>
        </Pressable>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Não foi possível carregar o carrinho.</Text>
      </View>
    );
  }

  const items = data?.items ?? [];
  const empty = items.length === 0;

  return (
    <View style={styles.flex}>
      <FlatList
        contentContainerStyle={empty ? styles.emptyList : styles.list}
        data={items}
        keyExtractor={(item) => String(item.cart_item_id)}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Seu carrinho está vazio.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowMain}>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.meta}>
                {formatBRL(item.price)} × {item.quantity}
              </Text>
            </View>
            <Pressable
              onPress={() => removeMutation.mutate(item.product_id)}
              disabled={removeMutation.isPending}
            >
              <Text style={styles.remove}>Remover</Text>
            </Pressable>
          </View>
        )}
      />
      {!empty ? (
        <View style={styles.footer}>
          <Text style={styles.subtotal}>
            Subtotal: {formatBRL(data?.subtotal ?? 0)}
          </Text>
          <Pressable
            style={styles.checkoutBtn}
            onPress={() => navigation.navigate("Checkout")}
          >
            <Text style={styles.checkoutBtnText}>Ir para checkout</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#f8fafc" },
  list: { padding: 16, gap: 12, paddingBottom: 120 },
  emptyList: { flexGrow: 1, padding: 24, justifyContent: "center" },
  emptyText: { textAlign: "center", color: "#64748b", fontSize: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  rowMain: { flex: 1, paddingRight: 12 },
  title: { fontSize: 16, fontWeight: "700", color: "#0f172a" },
  meta: { marginTop: 4, color: "#64748b" },
  remove: { color: "#b91c1c", fontWeight: "600" },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#e2e8f0",
    gap: 12,
  },
  subtotal: { fontSize: 18, fontWeight: "700", color: "#0f172a" },
  checkoutBtn: {
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  checkoutBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  lead: { fontSize: 16, color: "#334155", textAlign: "center", marginBottom: 16 },
  primaryBtn: {
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  linkWrap: { marginTop: 12 },
  link: { color: "#2563eb", fontSize: 15 },
  errorText: { color: "#b91c1c" },
});
