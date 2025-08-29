import {
  CameraRecordingOptions,
  CameraType,
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
} from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import React, { useRef, useState } from "react";
import { Button, StyleSheet, View } from "react-native";
import { compressVideo } from "utils/video-compression-module";

type CameraRecordingOptionsWithQuality = CameraRecordingOptions & {
  quality?: "2160p" | "1080p" | "720p" | "480p" | "4:3";
};

export default function VideoRecorder() {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [galleryPermission, requestGalleryPermission] =
    MediaLibrary.usePermissions();

  const [type] = useState<CameraType>("back");
  const [isRecording, setIsRecording] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  if (!camPermission || !micPermission || !galleryPermission) {
    return <View />;
  }

  if (
    !camPermission.granted ||
    !micPermission.granted ||
    !galleryPermission.granted
  ) {
    return (
      <View style={styles.container}>
        <Button
          title="Grant Permissions"
          onPress={async () => {
            await requestCamPermission();
            await requestMicPermission();
            await requestGalleryPermission();
          }}
        />
      </View>
    );
  }

  const startRecording = async () => {
    if (!cameraRef.current) return;

    try {
      setIsRecording(true);

      const video = await cameraRef.current.recordAsync({
        maxDuration: 30,
        quality: "720p",
      } as CameraRecordingOptionsWithQuality);

      if (video?.uri) {
        console.log("Video recorded:", video.uri);

        const compressedVideo = await compressVideo(video.uri, {
          compressionMethod: "manual", // or "auto"
          maxSize: 480, // compress to 480p
          bitrate: 1500000, // ~1 Mbps
          minimumFileSizeForCompress: 0,
          onProgress: (progress) => {
            console.log("Compression progress:", progress);
          },
        });

        await MediaLibrary.saveToLibraryAsync(compressedVideo);
      }
    } catch (error) {
      console.error("Recording error:", error);
    } finally {
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (isRecording) {
      cameraRef.current?.stopRecording();
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing={type}
        mode="video"
        ref={cameraRef}
      />
      <Button
        title={isRecording ? "Stop Recording" : "Start Recording"}
        onPress={isRecording ? stopRecording : startRecording}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 1 },
});
