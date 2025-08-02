import RNFS from "react-native-fs";

const CACHE_DIR = `${RNFS.CachesDirectoryPath}/videos`;

export async function cacheVideo(url: string): Promise<string> {
  const fileName = encodeURIComponent(url) + ".mp4";
  const destPath = `${CACHE_DIR}/${fileName}`;

  const exists = await RNFS.exists(destPath);
  if (exists) {
    return `file://${destPath}`;
  }

  try {
    await RNFS.mkdir(CACHE_DIR); // ensure directory exists

    const downloadResult = await RNFS.downloadFile({
      fromUrl: url,
      toFile: destPath,
    }).promise;

    if (downloadResult.statusCode === 200) {
      return `file://${destPath}`;
    } else {
      throw new Error(
        `Failed to download with status ${downloadResult.statusCode}`
      );
    }
  } catch (err) {
    console.warn("Failed to cache video:", err);
    return url; // fallback to original URL
  }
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
  return encodeURIComponent(url) + ".mp4";
};

export const isVideoCached = async (url: string): Promise<boolean> => {
  try {
    const fileName = sanitizeFileName(url);
    const path = `${RNFS.CachesDirectoryPath}/videos/${fileName}`;
    console.log("may path?", path);
    const exists = await RNFS.exists(path);
    return exists;
  } catch (error) {
    console.warn("Cache check failed:", error);
    return false;
  }
};

const sanitizeCachePath = (mp4: string): string => {
  return mp4.replace(/[^a-zA-Z0-9]/g, "_");
};

export const getPlayableUrl = async (mp4: string): Promise<string> => {
  const fileName = sanitizeCachePath(mp4);
  const localPath = `${RNFS.CachesDirectoryPath}/videos/${fileName}`;
  const exists = await RNFS.exists(localPath);
  return exists ? `file://${localPath}` : mp4;
};
