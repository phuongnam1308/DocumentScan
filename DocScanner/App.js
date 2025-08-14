import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Button, Alert, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as MediaLibrary from 'expo-media-library';
import * as Permissions from 'expo-permissions';
import { launchDocumentScannerAsync, ResultFormatOptions } from '@infinitered/react-native-mlkit-document-scanner';

export default function App() {
  const [scannedImage, setScannedImage] = useState(null); // Để hiển thị preview hình ảnh đã quét

  // Yêu cầu permissions khi app khởi động
  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await Permissions.askAsync(Permissions.CAMERA);
    const { status: libraryStatus } = await MediaLibrary.requestPermissionsAsync();
    if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
      Alert.alert('Lỗi', 'Vui lòng cấp quyền camera và thư viện ảnh trong cài đặt.');
    }
  };

  const scanDocument = async () => {
    try {
      // Launch scanner với options: quét 1 trang, không cho import từ gallery, trả về tất cả formats (image, pdf, text)
      const result = await launchDocumentScannerAsync({
        pageLimit: 1, // Chỉ quét 1 trang (có thể tăng nếu cần multi-page)
        galleryImportAllowed: false, // Không cho chọn từ gallery
        resultFormats: ResultFormatOptions.ALL, // Trả về image, pdf, text nếu cần
      });

      if (result && result.images && result.images.length > 0) {
        const imageUri = result.images[0].uri; // Lấy URI của hình ảnh đã căn chỉnh
        setScannedImage({ uri: imageUri }); // Hiển thị preview (tùy chọn)

        // Lưu vào thư viện ảnh
        await MediaLibrary.saveToLibraryAsync(imageUri);
        Alert.alert('Thành công', 'Tài liệu đã được quét và lưu vào thư viện ảnh.');
      } else {
        Alert.alert('Thông báo', 'Không có tài liệu nào được quét.');
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Đã xảy ra lỗi khi quét: ' + error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ứng dụng Quét Tài Liệu</Text>
      <Button title="Quét Tài Liệu" onPress={scanDocument} />
      {scannedImage && (
        <Image source={scannedImage} style={styles.preview} />
      )}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    marginBottom: 20,
  },
  preview: {
    width: 300,
    height: 400,
    marginTop: 20,
    resizeMode: 'contain',
  },
});