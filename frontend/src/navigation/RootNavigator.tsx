import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useAuth } from "../context/AuthContext";
import { CartScreen } from "../screens/CartScreen";
import { CheckoutScreen } from "../screens/CheckoutScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { ProductDetailsScreen } from "../screens/ProductDetailsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import type { AppStackParamList, AuthStackParamList } from "./types";

const Auth = createNativeStackNavigator<AuthStackParamList>();
const App = createNativeStackNavigator<AppStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#f8fafc",
  },
};

function AuthNavigator() {
  return (
    <Auth.Navigator screenOptions={{ headerShown: true, title: "App Vendas" }}>
      <Auth.Screen name="Login" component={LoginScreen} options={{ title: "Entrar" }} />
      <Auth.Screen name="Register" component={RegisterScreen} options={{ title: "Criar conta" }} />
    </Auth.Navigator>
  );
}

function AppNavigator() {
  return (
    <App.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: true,
      }}
    >
      <App.Screen name="Home" component={HomeScreen} options={{ title: "Produtos" }} />
      <App.Screen
        name="ProductDetails"
        component={ProductDetailsScreen}
        options={{ title: "Detalhes" }}
      />
      <App.Screen name="Cart" component={CartScreen} options={{ title: "Carrinho" }} />
      <App.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
      <App.Screen name="Profile" component={ProfileScreen} options={{ title: "Perfil" }} />
    </App.Navigator>
  );
}

export function RootNavigator() {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {token ? <AppNavigator /> : <AuthNavigator />}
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
