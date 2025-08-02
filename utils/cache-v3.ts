import RNFS from "react-native-fs";

const CACHE_FILE_PATH = `${RNFS.DocumentDirectoryPath}/cachedVideos.json`;
const DOWNLOAD_DIR = `${RNFS.DocumentDirectoryPath}/video_cache`;
const MAX_CACHED = 5;
let cacheLock = Promise.resolve();

export const saveCachedVideo = (mp4Url: string, name: string) => {
  cacheLock = cacheLock.then(() => saveCachedVideoInternal(mp4Url, name));
};

const saveCachedVideoInternal = async (
  mp4Url: string,
  name: string
): Promise<void> => {
  try {
    if (!mp4Url || typeof mp4Url !== "string" || !mp4Url.startsWith("http")) {
      console.error("Invalid mp4Url passed to saveCachedVideo:", mp4Url);
      return;
    }

    await RNFS.mkdir(DOWNLOAD_DIR);

    let cacheList: { name: string; path: string }[] = [];

    if (await RNFS.exists(CACHE_FILE_PATH)) {
      const content = await RNFS.readFile(CACHE_FILE_PATH, "utf8");
      cacheList = JSON.parse(content);
    }

    // Check if already cached
    if (cacheList.find((entry) => entry.name === name)) return;

    const localPath = `${DOWNLOAD_DIR}/${name}.mp4`;
    console.log("Downloading to", localPath);

    await RNFS.downloadFile({
      fromUrl: mp4Url,
      toFile: localPath,
    }).promise;

    // Update cache
    cacheList.unshift({ name, path: localPath });

    while (cacheList.length > MAX_CACHED) {
      const removed = cacheList.pop();
      if (removed && (await RNFS.exists(removed.path))) {
        await RNFS.unlink(removed.path);
      }
    }

    await RNFS.writeFile(CACHE_FILE_PATH, JSON.stringify(cacheList), "utf8");
  } catch (err) {
    console.error("Failed to save mp4 video:", err);
  }
};

export const loadCachedVideos = async (): Promise<{
  [name: string]: string;
}> => {
  try {
    if (await RNFS.exists(CACHE_FILE_PATH)) {
      const content = await RNFS.readFile(CACHE_FILE_PATH, "utf8");
      console.log({ CACHE_FILE_PATH, content });

      const list: { name: string; path: string }[] = JSON.parse(content);
      console.log({ list });

      return Object.fromEntries(list.map((entry) => [entry.name, entry.path]));
    }
  } catch (err) {
    console.error("Failed to load cached videos:", err);
  }
  return {};
};
