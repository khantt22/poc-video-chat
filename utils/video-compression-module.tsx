// videoCompression.ts
import { Video } from "react-native-compressor";

export type CompressionMethod = "manual" | "auto";

export interface VideoCompressionOptions {
  compressionMethod?: CompressionMethod; // default: "manual"
  maxSize?: number; // default: 640
  bitrate?: number; // ignored if compressionMethod = "auto"
  minimumFileSizeForCompress?: number; // default: 0
  onProgress?: (progress: number) => void; // progress callback
}

/**
 * Compress a video using react-native-compressor
 *
 * @param uri - Local video file URI or remote video URL
 * @param options - Compression options
 * @returns Compressed video path (string)
 */
export async function compressVideo(
  uri: string,
  options: VideoCompressionOptions = {}
): Promise<string> {
  const {
    compressionMethod = "manual",
    maxSize = 640,
    bitrate,
    minimumFileSizeForCompress = 0,
    onProgress,
  } = options;

  try {
    const compressedVideo = await Video.compress(
      uri,
      {
        compressionMethod,
        maxSize,
        bitrate,
        minimumFileSizeForCompress,
      },
      onProgress // ✅ pass callback here
    );

    return compressedVideo; // path of compressed file
  } catch (error) {
    console.error("Video compression failed:", error);
    throw error;
  }
}
