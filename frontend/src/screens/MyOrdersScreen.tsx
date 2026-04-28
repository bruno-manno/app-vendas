import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text } from "react-native";

import { formatBRL } from "../lib/format";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import type { OrderSummary } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "MyOrders">;

export function MyOrdersScreen({ navigation }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["orders", "my"],
    queryFn: async () => (await api.get<{ orders: OrderSummary[] }>("/orders/my")).data.orders,
  });

  if (isLoading) {
    return <ActivityIndicator style={{ marginTop: 32 }} />;
  }

  return (
    <FlatList
      contentContainerStyle={{ padding: 16, gap: 10 }}
      data={data ?? []}
      keyExtractor={(item) => String(item.id)}
      ListEmptyComponent={<Text style={{ color: "#64748b" }}>Nenhum pedido encontrado.</Text>}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => navigation.navigate("OrderDetails", { orderId: item.id })}>
          <Text style={styles.title}>Pedido #{item.id}</Text>
          <Text>{formatBRL(item.total)}</Text>
          <Text>{item.status}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: "#e2e8f0", padding: 12 },
  title: { fontWeight: "700", color: "#0f172a" },
});
