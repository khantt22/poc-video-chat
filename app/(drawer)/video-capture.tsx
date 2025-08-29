// import {
//   CameraRecordingOptions,
//   CameraType,
//   CameraView,
//   useCameraPermissions,
//   useMicrophonePermissions,
// } from "expo-camera";
// import React, { useRef, useState } from "react";
// import { Alert, Button, NativeModules, StyleSheet, View } from "react-native";
// import { ProcessingManager } from "react-native-video-processing";
// const { Media3Transformer } = NativeModules;

// type CameraRecordingOptionsWithQuality = CameraRecordingOptions & {
//   quality?: "2160p" | "1080p" | "720p" | "480p" | "4:3";
// };

// export default function VideoRecorder() {
//   const [camPermission, requestCamPermission] = useCameraPermissions();
//   const [micPermission, requestMicPermission] = useMicrophonePermissions();
//   const [type, setType] = useState<CameraType>("back");
//   const [isRecording, setIsRecording] = useState(false);
//   const cameraRef = useRef<CameraView>(null);

//   if (!camPermission || !micPermission) {
//     return <View />;
//   }

//   if (!camPermission.granted || !micPermission.granted) {
//     return (
//       <View style={styles.container}>
//         <Button
//           title="Grant Camera & Mic Permission"
//           onPress={async () => {
//             await requestCamPermission();
//             await requestMicPermission();
//           }}
//         />
//       </View>
//     );
//   }

//   // Compress & resize video to 360p
//   const compressTo360p = async (inputUri: string): Promise<string> => {
//     try {
//       // Compress video with target width 640, height 360
//       const compressedVideo = await ProcessingManager.compress(inputUri, {
//         width: 640,
//         height: 360,
//         bitrateMultiplier: 0.5, // adjust for quality
//         minimumBitrate: 300000,
//         removeAudio: false,
//       });

//       console.log("Compressed video info:", compressedVideo);
//       // compressedVideo.source is the path of compressed file
//       return compressedVideo.source;
//     } catch (error) {
//       console.error("Compression error with ProcessingManager:", error);
//       throw error;
//     }
//   };

//   const startRecording = async (
//     quality: "480p" | "720p",
//     compressAfter?: boolean
//   ) => {
//     if (!cameraRef.current) return;

//     try {
//       setIsRecording(true);

//       const video = await cameraRef.current.recordAsync({
//         maxDuration: 5, // seconds
//         quality,
//       } as CameraRecordingOptionsWithQuality);

//       if (video?.uri) {
//         console.log("Original video saved at:", video.uri);

//         if (compressAfter) {
//           const compressedUri = await compressTo360p(video.uri);
//           console.log("Compressed file:", compressedUri);
//         }
//       }
//     } catch (error) {
//       console.error("Recording error:", error);
//     } finally {
//       setIsRecording(false);
//     }
//   };

//   const stopRecording = () => {
//     if (isRecording) {
//       cameraRef.current?.stopRecording();
//     }
//   };

//   const chooseQualityAndRecord = () => {
//     Alert.alert("Select Video Option", "Choose your recording option:", [
//       { text: "480p", onPress: () => startRecording("480p") },
//       {
//         text: "720p → Compress to 360p",
//         onPress: () => startRecording("720p", true),
//       },
//       {
//         text: "480p → Compress to 360p",
//         onPress: () => startRecording("480p", true),
//       },
//       { text: "Cancel", style: "cancel" },
//     ]);
//   };

//   return (
//     <View style={styles.container}>
//       <CameraView
//         style={styles.camera}
//         facing={type}
//         mode="video"
//         ref={cameraRef}
//       />
//       <Button
//         title={isRecording ? "Stop Recording" : "Start Recording"}
//         onPress={isRecording ? stopRecording : chooseQualityAndRecord}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1 },
//   camera: { flex: 1 },
// });
