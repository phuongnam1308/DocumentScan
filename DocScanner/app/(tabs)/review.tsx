import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import { PDFDocument } from "pdf-lib";
import * as Sharing from "expo-sharing";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
import { useImageStore } from "../../store/useImageStore";

const A4_WIDTH = 595;
const A4_HEIGHT = 842;

async function readImageAsBase64Safe(uri: string): Promise<{ base64: string; format: "jpg" | "png" }> {
  const ext = uri.split("?")[0].split(".").pop()?.toLowerCase();
  let guessFormat: "jpg" | "png" = ext === "png" ? "png" : "jpg";
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return { base64, format: guessFormat };
  } catch {
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      [],
      { base64: true, format: ImageManipulator.SaveFormat.JPEG, compress: 1 }
    );
    return { base64: manipulated.base64 || "", format: "jpg" };
  }
}

async function embedImageToA4(pdfDoc: PDFDocument, imgBase64: string, format: "jpg" | "png") {
  let img;
  if (format === "jpg") {
    try { img = await pdfDoc.embedJpg(imgBase64); }
    catch { img = await pdfDoc.embedPng(imgBase64); }
  } else {
    try { img = await pdfDoc.embedPng(imgBase64); }
    catch { img = await pdfDoc.embedJpg(imgBase64); }
  }
  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const scale = Math.min(A4_WIDTH / img.width, A4_HEIGHT / img.height);
  const imgW = img.width * scale;
  const imgH = img.height * scale;
  const x = (A4_WIDTH - imgW) / 2;
  const y = (A4_HEIGHT - imgH) / 2;
  page.drawImage(img, { x, y, width: imgW, height: imgH });
}

export default function Review() {
  const { images, addImages, removeImage, clearImages, setImages } = useImageStore();
  const [isExporting, setIsExporting] = useState(false);

  const pickImages = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!res.canceled) addImages(res.assets.map((a) => a.uri));
  };

  const sendPdfToZalo = async () => {
    if (!images.length) return Alert.alert("Chưa có ảnh để tạo PDF");
    setIsExporting(true);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const imgUri of images) {
        const { base64, format } = await readImageAsBase64Safe(imgUri);
        if (!base64) continue;
        await embedImageToA4(pdfDoc, base64, format);
      }
      const pdfBase64 = await pdfDoc.saveAsBase64({ dataUri: false });
      const pdfUri = FileSystem.cacheDirectory + `scan_${Date.now()}.pdf`;
      await FileSystem.writeAsStringAsync(pdfUri, pdfBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (!(await Sharing.isAvailableAsync())) {
        setIsExporting(false);
        return Alert.alert("Thiết bị không hỗ trợ chia sẻ");
      }
      await Sharing.shareAsync(pdfUri, {
        mimeType: "application/pdf",
        dialogTitle: "Chia sẻ qua Zalo",
      });
    } catch (e: any) {
      Alert.alert("❌ Lỗi tạo/gửi PDF", String(e?.message || e));
    } finally {
      setIsExporting(false);
    }
  };

  const renderItem = ({ item, index, drag, isActive }: RenderItemParams<string>) => (
    <TouchableOpacity
      style={[styles.imageBox, isActive && { opacity: 0.7 }]}
      onLongPress={drag}
    >
      <Image source={{ uri: item }} style={styles.image} />
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => removeImage(index)}
      >
        <Text style={{ color: "#fff" }}>X</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {isExporting && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 8 }}>Đang tạo PDF…</Text>
        </View>
      )}

      {/* Nút cố định */}
      <View style={styles.headerButtons}>
        <TouchableOpacity style={styles.btn} onPress={pickImages}>
          <Text style={styles.btnText}>📂 Chọn ảnh</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={sendPdfToZalo}>
          <Text style={styles.btnText}>📄 Gửi PDF qua Zalo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "red" }]}
          onPress={clearImages}
        >
          <Text style={styles.btnText}>🗑 Xóa tất cả</Text>
        </TouchableOpacity>
      </View>

      {/* Danh sách ảnh kéo thả */}
      <DraggableFlatList
        data={images}
        keyExtractor={(_, index) => index.toString()}
        onDragEnd={({ data }) => setImages(data)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerButtons: {
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  btn: {
    backgroundColor: "#0A84FF",
    padding: 14,
    marginBottom: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  imageBox: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "#ccc",
  },
  image: { width: "100%", height: 260, resizeMode: "cover" },
  deleteBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "red",
    padding: 8,
    borderRadius: 50,
  },
  overlay: {
    position: "absolute",
    zIndex: 10,
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(255,255,255,0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
});
