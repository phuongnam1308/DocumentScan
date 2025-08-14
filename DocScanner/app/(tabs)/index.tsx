import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

export default function Home() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📑 Document Scanner</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.push("/capture")}>
        <Text style={styles.btnText}>📄 Chụp / Quét tài liệu</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={() => router.push("/review")}>
        <Text style={styles.btnText}>📂 Xem & Gửi PDF</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: "#fff", justifyContent: "center" },
  title: { fontSize: 26, fontWeight: "800", textAlign: "center", marginBottom: 40 },
  btn: { backgroundColor: "#0A84FF", padding: 16, borderRadius: 12, marginVertical: 8 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600", textAlign: "center" },
});
