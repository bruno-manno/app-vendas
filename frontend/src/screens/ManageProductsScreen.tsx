import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { formatBRL } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";
import type { Product } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "ManageProducts">;

export function ManageProductsScreen({ navigation }: Props) {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";

  const { data, isLoading, error } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get<{ products: Product[] }>("/products");
      return res.data.products;
    },
    enabled: !!token && (user?.role === "admin" || user?.role === "reseller"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/products/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  if (!token || (user?.role !== "admin" && user?.role !== "reseller")) {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Sem permissão para gerenciar o catálogo.</Text>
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
        <Text style={styles.errorText}>Não foi possível carregar os produtos.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <Pressable
        style={styles.primaryBtn}
        onPress={() => navigation.navigate("ProductForm", {})}
      >
        <Text style={styles.primaryBtnText}>Novo produto</Text>
      </Pressable>
      <FlatList
        contentContainerStyle={styles.list}
        data={data ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowMain}>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.meta}>{formatBRL(item.price)}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                onPress={() =>
                  navigation.navigate("ProductForm", { productId: item.id })
                }
              >
                <Text style={styles.link}>Editar</Text>
              </Pressable>
              {isAdmin ? (
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      "Excluir produto",
                      `Remover "${item.name}"?`,
                      [
                        { text: "Cancelar", style: "cancel" },
                        {
                          text: "Excluir",
                          style: "destructive",
                          onPress: () => deleteMutation.mutate(item.id),
                        },
                      ],
                    )
                  }
                >
                  <Text style={styles.danger}>Excluir</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#f8fafc" },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 12,
  },
  rowMain: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: "#0f172a" },
  meta: { marginTop: 4, color: "#64748b" },
  actions: { alignItems: "flex-end", gap: 8 },
  link: { color: "#2563eb", fontWeight: "600" },
  danger: { color: "#b91c1c", fontWeight: "600" },
  primaryBtn: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: "#0f172a",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  muted: { color: "#64748b", textAlign: "center" },
  errorText: { color: "#b91c1c" },
});
