import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { showAlert } from "./dialog";

export const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const printHtmlOnWeb = (html: string) => {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const cleanup = () => window.setTimeout(() => iframe.remove(), 1000);
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print(); // User chooses "Save as PDF" in browser dialog.
    } finally {
      cleanup();
    }
  };
  iframe.srcdoc = html;
};

export const exportPdf = async (html: string) => {
  try {
    if (Platform.OS === "web") {
      if (typeof document === "undefined") throw new Error("Web print is unavailable");
      printHtmlOnWeb(html);
      return;
    }

    const file = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri);
    } else {
      showAlert("PDF Created", file.uri);
    }
  } catch (error) {
    showAlert("PDF Error", "Failed to export PDF");
    console.log(error);
  }
};
