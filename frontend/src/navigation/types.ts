export type RootStackParamList = {
  Home: undefined;
  ProductDetails: { productId: number };
  Cart: undefined;
  Checkout: undefined;
  Profile: undefined;
  EditProfile: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token?: string };
  MyOrders: undefined;
  OrderDetails: { orderId: number };
  Login: undefined;
  Register: undefined;
  ManageProducts: undefined;
  ManageResellers: undefined;
  ProductForm: { productId?: number };
};
