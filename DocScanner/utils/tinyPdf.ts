import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { PDFDocument } from "pdf-lib";

export async function saveTinyPdf(imageUris: string[]) {
  try {
    const validUris = imageUris.filter(uri => uri && uri.startsWith("file://"));
    if (!validUris.length) {
      alert("Không có ảnh hợp lệ để tạo PDF.");
      return;
    }

    const pdfDoc = await PDFDocument.create();

    for (let uri of validUris) {
      const jpgBase64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const jpgBytes = Uint8Array.from(atob(jpgBase64), c => c.charCodeAt(0));
      const jpgImage = await pdfDoc.embedJpg(jpgBytes);
      const page = pdfDoc.addPage([jpgImage.width, jpgImage.height]);
      page.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: jpgImage.width,
        height: jpgImage.height,
      });
    }

    const pdfBytes = await pdfDoc.save();
    const pdfBase64 = btoa(String.fromCharCode(...pdfBytes));
    const pdfUri = FileSystem.cacheDirectory + `scan_${Date.now()}.pdf`;

    await FileSystem.writeAsStringAsync(pdfUri, pdfBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(pdfUri, { mimeType: "application/pdf" });
    } else {
      alert("Thiết bị không hỗ trợ chia sẻ PDF.");
    }
  } catch (err) {
    console.error("Lỗi tạo PDF:", err);
    alert("Không thể tạo PDF.");
  }
}
