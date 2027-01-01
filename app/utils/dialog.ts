import { Alert, Platform } from "react-native";

export type DialogButton = {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void | Promise<void>;
};

/**
 * Cross-platform replacement for Alert.alert.
 * Native keeps the exact system dialog. React Native Web's Alert is a
 * no-op, so web uses browser alert/confirm/prompt and still runs the
 * selected button callback (logout, delete, return, reset, ...).
 */
export const showAlert = (title: string, message?: string, buttons?: DialogButton[]) => {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = [title, message].filter(Boolean).join("\n\n");
  const choices = buttons?.length ? buttons : [{ text: "OK" }];

  if (choices.length === 1) {
    window.alert(text);
    void choices[0].onPress?.();
    return;
  }

  const cancel = choices.find((button) => button.style === "cancel");
  const actions = choices.filter((button) => button !== cancel);

  if (cancel && actions.length === 1) {
    const action = actions[0];
    const confirmed = window.confirm(`${text}\n\n${action.text || "OK"}?`);
    void (confirmed ? action.onPress?.() : cancel.onPress?.());
    return;
  }

  const list = choices.map((button, index) => `${index + 1}. ${button.text || "OK"}`).join("\n");
  const answer = window.prompt(`${text}\n\n${list}`, "1");
  const selected = answer ? choices[Number(answer) - 1] : cancel;
  void selected?.onPress?.();
};

export const notify = showAlert;
export const confirmDialog = showAlert;
