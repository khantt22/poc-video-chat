import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { Button, StyleSheet, View } from "react-native";
import { compressVideo } from "../../utils/video-compression-module";

export default function VideoPicker() {
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [compressedUri, setCompressedUri] = useState<string | null>(null);

  const pickAndCompress = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      const pickedUri = result.assets[0].uri;
      setVideoUri(pickedUri);

      const compressed = await compressVideo(pickedUri, {
        compressionMethod: "manual", // or "auto"
        maxSize: 480, // compress to 480p
        bitrate: 500000, // ~1 Mbps
        minimumFileSizeForCompress: 0,
        onProgress: (progress) => {
          console.log("Compression progress:", progress);
        },
      });

      setCompressedUri(compressed);
      console.log("Compressed video at:", compressed);
    }
  };

  const checkSizes = async () => {
    if (!videoUri || !compressedUri) return;

    const originalInfo = await FileSystem.getInfoAsync(videoUri);
    const compressedInfo = await FileSystem.getInfoAsync(compressedUri);

    if (originalInfo.exists && compressedInfo.exists) {
      console.log(
        "Original size:",
        (originalInfo.size ?? 0) / 1024 / 1024,
        "MB"
      );
      console.log(
        "Compressed size:",
        (compressedInfo.size ?? 0) / 1024 / 1024,
        "MB"
      );
    } else {
      console.warn("One of the files does not exist");
    }
  };

  return (
    <View style={styles.container}>
      <Button title="Pick and Compress Video" onPress={pickAndCompress} />
      <View style={{ height: 20 }} />
      <Button
        title="Check Sizes"
        onPress={checkSizes}
        disabled={!videoUri || !compressedUri}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
