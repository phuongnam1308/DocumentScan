// utils/cropApi.ts
export async function cropA4Image(uri: string): Promise<string> {
  try {
    // Chưa có API thì trả ảnh gốc
    const API_URL = ""; // Ví dụ: "http://localhost:3000/crop-a4"
    if (!API_URL) {
      console.warn("⚠️ Chưa cấu hình API crop A4, dùng ảnh gốc.");
      return uri;
    }

    const formData = new FormData();
    formData.append("file", {
      uri,
      type: "image/jpeg",
      name: "scan.jpg",
    } as any);

    const res = await fetch(API_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error("Crop thất bại");

    const blob = await res.blob();
    const localUri = `${uri.substring(0, uri.lastIndexOf("/"))}/cropped_${Date.now()}.jpg`;

    // Lưu blob ra file local nếu cần — ở đây chỉ mock đường dẫn
    return localUri;
  } catch (err: any) {
    console.error("Lỗi crop:", err?.message);
    return uri;
  }
}
