import RNFS from "react-native-fs";

const CACHE_DIR = `${RNFS.CachesDirectoryPath}/videos`;

export async function cacheVideo(url: string): Promise<string> {
  // Let react-native-video-cache handle this in-memory
  return url;
}

export async function enforceCacheLimit(maxCount: number) {
  const files = await RNFS.readDir(CACHE_DIR);
  const sorted = files.sort((a, b) => {
    const timeA = a.mtime?.getTime?.() ?? 0;
    const timeB = b.mtime?.getTime?.() ?? 0;
    return timeA - timeB;
  });

  while (sorted.length > maxCount) {
    const oldest = sorted.shift();
    if (oldest) await RNFS.unlink(oldest.path);
  }
}

const sanitizeFileName = (url: string) => {
  console.log({ url });
  return encodeURIComponent(url) + ".m3u8";
};

export const isVideoCached = async (url: string): Promise<boolean> => {
  try {
    const fileName = sanitizeFileName(url);
    const path = `${RNFS.CachesDirectoryPath}/videos/${fileName}`;
    const exists = await RNFS.exists(path);
    return exists;
  } catch (error) {
    console.warn("Cache check failed:", error);
    return false;
  }
};

const sanitizeCachePath = (url: string): string => {
  return url.replace(/[^a-zA-Z0-9]/g, "_");
};

export const getPlayableUrl = async (url: string): Promise<string> => {
  const fileName = sanitizeCachePath(url);
  const localPath = `${RNFS.CachesDirectoryPath}/videos/${fileName}`;
  const exists = await RNFS.exists(localPath);
  return exists ? `file://${localPath}` : url;
};
