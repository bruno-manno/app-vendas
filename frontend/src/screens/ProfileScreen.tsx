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
import type { RootStackParamList } from "../navigation/types";
import type { OrderSummary } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Profile">;

function canManageCatalog(role: string | undefined) {
  return role === "admin" || role === "reseller";
}

export function ProfileScreen({ navigation }: Props) {
  const { user, token, signOut } = useAuth();

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await api.get<{ orders: OrderSummary[] }>("/orders");
      return res.data.orders;
    },
    enabled: !!token,
  });

  if (!token || !user) {
    return (
      <View style={styles.flex}>
        <Text style={styles.guestTitle}>Você não está logado</Text>
        <Text style={styles.guestLead}>
          Navegue pelo catálogo sem conta. Para carrinho e pedidos, entre ou cadastre-se.
        </Text>
        <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate("Login")}>
          <Text style={styles.primaryBtnText}>Entrar</Text>
        </Pressable>
        <Pressable style={styles.outlineBtn} onPress={() => navigation.navigate("Register")}>
          <Text style={styles.outlineBtnText}>Criar conta</Text>
        </Pressable>
        <Pressable style={styles.linkWrap} onPress={() => navigation.navigate("Home")}>
          <Text style={styles.link}>Ir para produtos</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.card}>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        {user.role ? (
          <Text style={styles.roleBadge}>
            {user.role === "admin"
              ? "Administrador"
              : user.role === "reseller"
                ? "Revendedor"
                : "Comprador"}
          </Text>
        ) : null}
        <Pressable style={styles.outlineBtn} onPress={() => void signOut()}>
          <Text style={styles.outlineBtnText}>Sair</Text>
        </Pressable>
      </View>

      {canManageCatalog(user.role) ? (
        <Pressable
          style={styles.manageBtn}
          onPress={() => navigation.navigate("ManageProducts")}
        >
          <Text style={styles.manageBtnText}>Gerenciar catálogo</Text>
        </Pressable>
      ) : null}

      {user.role === "admin" ? (
        <Pressable
          style={styles.teamBtn}
          onPress={() => navigation.navigate("ManageResellers")}
        >
          <Text style={styles.teamBtnText}>Equipe e revendedores</Text>
        </Pressable>
      ) : null}

      <Pressable style={styles.teamBtn} onPress={() => navigation.navigate("EditProfile")}>
        <Text style={styles.teamBtnText}>Editar perfil</Text>
      </Pressable>

      <Pressable style={styles.manageBtn} onPress={() => navigation.navigate("MyOrders")}>
        <Text style={styles.manageBtnText}>Ver meus pedidos</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Últimos pedidos</Text>
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 12 }} />
      ) : (
        <FlatList
          data={(ordersData ?? []).slice(0, 3)}
          keyExtractor={(item) => String(item.id)}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum pedido ainda.</Text>}
          renderItem={({ item }) => (
            <Pressable style={styles.orderCard} onPress={() => navigation.navigate("OrderDetails", { orderId: item.id })}>
              <Text style={styles.orderId}>Pedido #{item.id}</Text>
              <Text style={styles.orderMeta}>
                {formatBRL(item.total)} · {item.status}
              </Text>
              <Text style={styles.orderDate}>
                {new Date(item.createdAt).toLocaleString("pt-BR")}
              </Text>
            </Pressable>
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
  guestTitle: { fontSize: 22, fontWeight: "800", color: "#0f172a" },
  guestLead: { marginTop: 8, fontSize: 16, color: "#64748b", lineHeight: 22 },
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
  roleBadge: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
  },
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
  primaryBtn: {
    marginTop: 20,
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  manageBtn: {
    marginTop: 14,
    backgroundColor: "#1e293b",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  manageBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  teamBtn: {
    marginTop: 10,
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  teamBtnText: { color: "#0f172a", fontSize: 15, fontWeight: "600" },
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
