import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { formatBRL } from "../lib/format";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";
import type { Product } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export function HomeScreen({ navigation }: Props) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", debouncedSearch],
    queryFn: async () => {
      const res = await api.get<{ products: Product[] }>("/products", {
        params: debouncedSearch ? { search: debouncedSearch } : undefined,
      });
      return res.data.products;
    },
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <Pressable onPress={() => navigation.navigate("Cart")} hitSlop={8}>
            <Text style={styles.headerLink}>Carrinho</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("Profile")} hitSlop={8}>
            <Text style={styles.headerLink}>Perfil</Text>
          </Pressable>
        </View>
      ),
    });
  }, [navigation]);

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
    <FlatList
      contentContainerStyle={styles.list}
      data={data ?? []}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <TextInput
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar produto..."
        />
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() => navigation.navigate("ProductDetails", { productId: item.id })}
        >
          <Text style={styles.title}>{item.name}</Text>
          {item.category_name ? (
            <Text style={styles.meta}>{item.category_name}</Text>
          ) : null}
          <Text style={styles.price}>{formatBRL(item.price)}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  title: { fontSize: 18, fontWeight: "700", color: "#0f172a" },
  meta: { marginTop: 4, color: "#64748b", fontSize: 14 },
  price: { marginTop: 8, fontSize: 16, fontWeight: "600", color: "#0f172a" },
  search: { marginBottom: 12, backgroundColor: "#fff", borderRadius: 8, borderWidth: 1, borderColor: "#cbd5e1", paddingHorizontal: 12, paddingVertical: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  errorText: { color: "#b91c1c", textAlign: "center" },
  headerActions: { flexDirection: "row", gap: 16, marginRight: 8 },
  headerLink: { color: "#2563eb", fontSize: 16, fontWeight: "600" },
});
