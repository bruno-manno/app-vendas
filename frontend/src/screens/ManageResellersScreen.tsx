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

import { getApiErrorMessage } from "../lib/apiErrors";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { UserRole } from "../types";

type UserRow = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
};

const ROLES: UserRole[] = ["buyer", "reseller", "admin"];

function roleLabel(r: UserRole) {
  if (r === "admin") return "Admin";
  if (r === "reseller") return "Revendedor";
  return "Comprador";
}

export function ManageResellersScreen() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await api.get<{ users: UserRow[] }>("/users");
      return res.data.users;
    },
    enabled: !!token && user?.role === "admin",
  });

  const roleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: number; role: UserRole }) => {
      await api.patch(`/users/${id}/role`, { role });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: unknown) => {
      Alert.alert("Erro", getApiErrorMessage(e, "Não foi possível atualizar o papel."));
    },
  });

  if (user?.role !== "admin") {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Apenas administradores podem ver a equipe.</Text>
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
        <Text style={styles.errorText}>Não foi possível carregar os usuários.</Text>
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={data ?? []}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
          <Text style={styles.hint}>
            Cadastro: {new Date(item.createdAt).toLocaleString("pt-BR")}
          </Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <Pressable
                key={r}
                style={[styles.chip, item.role === r && styles.chipSelected]}
                onPress={() => {
                  if (item.role === r) return;
                  roleMutation.mutate({ id: item.id, role: r });
                }}
                disabled={roleMutation.isPending}
              >
                <Text style={[styles.chipText, item.role === r && styles.chipTextSelected]}>
                  {roleLabel(r)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 6,
  },
  name: { fontSize: 17, fontWeight: "700", color: "#0f172a" },
  email: { fontSize: 14, color: "#64748b" },
  hint: { fontSize: 12, color: "#94a3b8" },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#f8fafc",
  },
  chipSelected: { borderColor: "#0f172a", backgroundColor: "#0f172a" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#334155" },
  chipTextSelected: { color: "#fff" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  muted: { color: "#64748b", textAlign: "center" },
  errorText: { color: "#b91c1c" },
});
