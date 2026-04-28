import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { formatBRL } from "../lib/format";
import type { RootStackParamList } from "../navigation/types";
import { api } from "../services/api";
import type { OrderSummary } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "OrderDetails">;

export function OrderDetailsScreen({ route }: Props) {
  const { orderId } = route.params;
  const { data, isLoading } = useQuery({
    queryKey: ["orders", "details", orderId],
    queryFn: async () => (await api.get<{ orders: OrderSummary[] }>("/orders/my")).data.orders,
  });

  if (isLoading) {
    return <ActivityIndicator style={{ marginTop: 32 }} />;
  }
  const order = (data ?? []).find((o) => o.id === orderId);
  if (!order) {
    return <Text style={{ margin: 20 }}>Pedido não encontrado.</Text>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pedido #{order.id}</Text>
      <Text>Total: {formatBRL(order.total)}</Text>
      <Text>Status: {order.status}</Text>
      {order.items.map((item) => (
        <Text key={`${item.productId}-${item.name}`}>{`${item.name} x${item.quantity}`}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 8, backgroundColor: "#f8fafc" },
  title: { fontSize: 20, fontWeight: "700", color: "#0f172a" },
});
