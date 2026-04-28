import Toast from "react-native-toast-message";

export function showToastSuccess(message: string) {
  Toast.show({ type: "success", text1: "Sucesso", text2: message });
}

export function showToastError(message: string) {
  Toast.show({ type: "error", text1: "Erro", text2: message });
}
