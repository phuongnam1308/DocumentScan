import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { useImageStore } from "../../store/useImageStore";

let launchDocumentScannerAsync: any;
try {
  const scanner = require("@infinitered/react-native-mlkit-document-scanner");
  launchDocumentScannerAsync = scanner.launchDocumentScannerAsync;
} catch {
  launchDocumentScannerAsync = null;
}

async function autoCropA4(uri: string) {
  return await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 1080, height: 1528 } }],
    { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
  );
}

export default function Capture() {
  const router = useRouter();
  const addImages = useImageStore((s) => s.addImages);
  const imageCount = useImageStore((s) => s.images.length);

  const fallbackCamera = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        quality: 1,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });
      if (!result.canceled && result.assets?.length) {
        const cropped = await Promise.all(
          result.assets.map(async (a) => (await autoCropA4(a.uri)).uri)
        );
        addImages(cropped);
        return cropped.length;
      }
      return 0;
    } catch (err) {
      Alert.alert("Lỗi camera", String(err));
      return 0;
    }
  };

  const scanOnce = async () => {
    if (!launchDocumentScannerAsync) {
      return await fallbackCamera();
    }
    try {
      const result = await launchDocumentScannerAsync({
        pageLimit: 1, // mỗi lần quét 1 tấm để lặp
        galleryImportAllowed: true,
        scannerMode: "FULL",
      });

      const uris = Array.isArray(result?.croppedImage)
        ? result.croppedImage
        : [result?.croppedImage].filter(Boolean);

      if (uris.length) {
        const cropped = await Promise.all(
          uris.map(async (u) => (await autoCropA4(u)).uri)
        );
        addImages(cropped);
        return cropped.length;
      }
      return 0;
    } catch (e) {
      return await fallbackCamera();
    }
  };

  const startContinuousScan = async () => {
    let keepGoing = true;
    while (keepGoing) {
      const addedCount = await scanOnce();
      if (addedCount > 0) {
        Alert.alert(
          "✅ Đã thêm ảnh",
          `Tổng ảnh hiện có: ${useImageStore.getState().images.length}`,
          [
            { text: "Dừng", onPress: () => (keepGoing = false) },
            { text: "Tiếp tục", onPress: () => (keepGoing = true) },
          ]
        );
      } else {
        keepGoing = false; // nếu không chụp được ảnh thì dừng
      }
      // Chờ người dùng chọn trước khi lặp tiếp
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.counter}>📸 Đã chụp: {imageCount}</Text>
      <TouchableOpacity style={styles.btn} onPress={startContinuousScan}>
        <Text style={styles.btnText}>📷 Chụp / Quét liên tục</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.btn, { backgroundColor: "green" }]}
        onPress={() => router.push("/review")}
      >
        <Text style={styles.btnText}>✅ Hoàn tất & Xem ảnh</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff" },
  counter: { fontSize: 16, marginBottom: 20 },
  btn: { backgroundColor: "#0A84FF", paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12, marginVertical: 10 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
