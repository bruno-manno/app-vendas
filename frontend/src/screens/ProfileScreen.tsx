import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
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
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { AppStackParamList } from "../navigation/types";
import type { OrderSummary } from "../types";

type Props = NativeStackScreenProps<AppStackParamList, "Profile">;

export function ProfileScreen({ navigation }: Props) {
  const { user, signOut } = useAuth();

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await api.get<{ orders: OrderSummary[] }>("/orders");
      return res.data.orders;
    },
  });

  return (
    <View style={styles.flex}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Pressable style={styles.outlineBtn} onPress={() => void signOut()}>
          <Text style={styles.outlineBtnText}>Sair</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Meus pedidos</Text>
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 12 }} />
      ) : (
        <FlatList
          data={ordersData ?? []}
          keyExtractor={(item) => String(item.id)}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum pedido ainda.</Text>}
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              <Text style={styles.orderId}>Pedido #{item.id}</Text>
              <Text style={styles.orderMeta}>{formatBRL(item.total)} · {item.status}</Text>
              <Text style={styles.orderDate}>
                {new Date(item.createdAt).toLocaleString("pt-BR")}
              </Text>
            </View>
          )}
        />
      )}

      <Pressable style={styles.linkWrap} onPress={() => navigation.navigate("Home")}>
        <Text style={styles.link}>Ir para produtos</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#f8fafc", padding: 16 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 4,
  },
  name: { fontSize: 20, fontWeight: "800", color: "#0f172a" },
  email: { fontSize: 15, color: "#64748b" },
  outlineBtn: {
    marginTop: 12,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  outlineBtnText: { color: "#0f172a", fontWeight: "600" },
  sectionTitle: { marginTop: 20, fontSize: 16, fontWeight: "700", color: "#0f172a" },
  empty: { color: "#64748b", marginTop: 8 },
  orderCard: {
    marginTop: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  orderId: { fontWeight: "700", color: "#0f172a" },
  orderMeta: { marginTop: 4, color: "#334155" },
  orderDate: { marginTop: 4, color: "#64748b", fontSize: 13 },
  linkWrap: { marginTop: 16 },
  link: { color: "#2563eb", fontSize: 15 },
});
