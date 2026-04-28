import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useAuth } from "../context/AuthContext";
import { CartScreen } from "../screens/CartScreen";
import { CheckoutScreen } from "../screens/CheckoutScreen";
import { EditProfileScreen } from "../screens/EditProfileScreen";
import { ForgotPasswordScreen } from "../screens/ForgotPasswordScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { ManageProductsScreen } from "../screens/ManageProductsScreen";
import { ManageResellersScreen } from "../screens/ManageResellersScreen";
import { MyOrdersScreen } from "../screens/MyOrdersScreen";
import { OrderDetailsScreen } from "../screens/OrderDetailsScreen";
import { ProductDetailsScreen } from "../screens/ProductDetailsScreen";
import { ProductFormScreen } from "../screens/ProductFormScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { ResetPasswordScreen } from "../screens/ResetPasswordScreen";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#f8fafc",
  },
};

export function RootNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: true,
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: "Produtos" }} />
        <Stack.Screen
          name="ProductDetails"
          component={ProductDetailsScreen}
          options={{ title: "Detalhes" }}
        />
        <Stack.Screen name="Cart" component={CartScreen} options={{ title: "Carrinho" }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: "Perfil" }} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: "Editar perfil" }} />
        <Stack.Screen name="MyOrders" component={MyOrdersScreen} options={{ title: "Meus pedidos" }} />
        <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} options={{ title: "Detalhes do pedido" }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Entrar" }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: "Criar conta" }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: "Recuperar senha" }} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ title: "Redefinir senha" }} />
        <Stack.Screen
          name="ManageProducts"
          component={ManageProductsScreen}
          options={{ title: "Catálogo (gestão)" }}
        />
        <Stack.Screen
          name="ManageResellers"
          component={ManageResellersScreen}
          options={{ title: "Equipe e revendedores" }}
        />
        <Stack.Screen
          name="ProductForm"
          component={ProductFormScreen}
          options={({ route }) => ({
            title: route.params?.productId ? "Editar produto" : "Novo produto",
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
  },
});
