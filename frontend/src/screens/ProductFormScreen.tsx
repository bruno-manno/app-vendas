import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { getApiErrorMessage } from "../lib/apiErrors";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { RootStackParamList } from "../navigation/types";
import type { Category, Product } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "ProductForm">;

export function ProductFormScreen({ navigation, route }: Props) {
  const productId = route.params?.productId;
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await api.get<{ categories: Category[] }>("/categories");
      return res.data.categories;
    },
    enabled: !!token && (user?.role === "admin" || user?.role === "reseller"),
  });

  const { data: existing, isLoading: loadingProduct } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const res = await api.get<{ product: Product }>(`/products/${productId}`);
      return res.data.product;
    },
    enabled: !!productId && !!token,
  });

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description ?? "");
      setPrice(String(existing.price));
      setCategoryId(existing.category_id);
    }
  }, [existing]);

  useEffect(() => {
    if (!productId && categories && categories.length > 0 && categoryId === null) {
      setCategoryId(categories[0].id);
    }
  }, [categories, productId, categoryId]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const priceNum = Number.parseFloat(price.replace(",", "."));
      if (!Number.isFinite(priceNum) || priceNum < 0.01) {
        throw new Error("Preço inválido");
      }
      if (!categoryId) {
        throw new Error("Escolha uma categoria");
      }
      const body = {
        name: name.trim(),
        description: description.trim() || null,
        price: priceNum,
        categoryId,
      };
      if (productId) {
        await api.patch(`/products/${productId}`, body);
      } else {
        await api.post("/products", body);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      navigation.goBack();
    },
    onError: (e: unknown) => {
      const msg = getApiErrorMessage(e, "Não foi possível salvar.");
      Alert.alert("Erro", msg);
    },
  });

  if (!token || (user?.role !== "admin" && user?.role !== "reseller")) {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Sem permissão.</Text>
      </View>
    );
  }

  if (productId && loadingProduct && !existing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Nome</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nome" />

        <Text style={styles.label}>Descrição</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          placeholder="Descrição"
          multiline
        />

        <Text style={styles.label}>Preço</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
          placeholder="0,00"
        />

        <Text style={styles.label}>Categoria</Text>
        <View style={styles.chips}>
          {(categories ?? []).map((c) => {
            const selected = categoryId === c.id;
            return (
              <Pressable
                key={c.id}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setCategoryId(c.id)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.primaryBtn, saveMutation.isPending && styles.btnDisabled]}
          onPress={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
        >
          <Text style={styles.primaryBtnText}>
            {saveMutation.isPending ? "Salvando…" : productId ? "Salvar" : "Criar"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#f8fafc" },
  container: { padding: 20, paddingBottom: 40, gap: 8 },
  label: { fontSize: 14, fontWeight: "600", color: "#334155", marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#fff",
  },
  chipSelected: { borderColor: "#0f172a", backgroundColor: "#0f172a" },
  chipText: { color: "#334155", fontWeight: "600" },
  chipTextSelected: { color: "#fff" },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: "#0f172a",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  muted: { color: "#64748b" },
});
