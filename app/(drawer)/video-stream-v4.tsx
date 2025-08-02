import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  InteractionManager,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
} from "react-native";
import Video from "react-native-video";
import {
  cacheVideo,
  enforceCacheLimit,
  getPlayableUrl,
  isVideoCached,
} from "utils/cache-v2";

const isOnline = async (): Promise<boolean> => {
  return true;
};

// const API = "https://mocki.io/v1/7122a160-a707-490f-ab07-94d4e5b1066b";
const API = "https://mocki.io/v1/1bdefb3e-9820-4b14-a1ed-bba174a7b9c5";
const { height, width } = Dimensions.get("screen");

// Define a type for the Video ref (with only seek)
type VideoRef = {
  seek: (seconds: number) => void;
};

function throttle<F extends (...args: any[]) => any>(
  func: F,
  delay: number
): F {
  let lastCall = 0;
  return function (...args: any[]) {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      func(...args);
    }
  } as F;
}

export default function VideoStreamV4() {
  const [videos, setVideos] = useState<
    { name: string; m3u8: string; mp4: string }[]
  >([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pausedMap, setPausedMap] = useState<{ [index: number]: boolean }>({});
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const videoRefs = useRef<{ [index: number]: VideoRef | null }>({});
  const viewabilityConfig = {
    itemVisiblePercentThreshold: 60,
  };

  const onViewableItemsChanged = useRef<
    ({ viewableItems }: { viewableItems: ViewToken[] }) => void
  >(({ viewableItems }) => {
    if (viewableItems.length === 0) return;

    const newIndex = viewableItems[0].index;
    if (newIndex != null) {
      setCurrentIndex(newIndex);
      handleScrollToHalf(newIndex);
    }
  }).current;

  useEffect(() => {
    fetchVideos();
  }, []);

  // Prefetch manifests for upcoming videos
  // Prefetch next videos one by one to save RAM
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const prefetchSequentially = async () => {
        const urls = [
          videos[currentIndex + 1]?.mp4,
          videos[currentIndex + 2]?.mp4,
        ].filter(Boolean);

        for (const url of urls) {
          try {
            const alreadyCached = await isVideoCached(url);
            if (!alreadyCached) {
              console.log("Prefetching:", url);
              await fetch(url); // You can also use: await cacheVideo(url)
            } else {
              console.log("Already cached:", url);
            }
          } catch (error) {
            console.warn("Error while prefetching:", url, error);
            break; // Stop if one fails (optional)
          }
        }
      };

      if (videos.length > 0) {
        prefetchSequentially();
      }
    }, 1000); // Delay for smoother experience

    return () => clearTimeout(timeoutId);
  }, [currentIndex, videos]);

  const fetchVideos = async (append = false) => {
    try {
      const response = await fetch(API);
      console.log("response", response);
      const json = await response.json();
      const newVideos: { name: string; m3u8: string; mp4: string }[] =
        json.data;
      console.log("newVideos", newVideos);
      setVideos((prev) => (append ? [...prev, ...newVideos] : newVideos));
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };

  const handleScrollToHalf = (index: number) => {
    if (!loadingMore && index >= Math.floor(videos.length / 2)) {
      setLoadingMore(true);
      setPage((prev) => prev + 1);
      fetchVideos(true).then(() => setLoadingMore(false));
    }
  };

  if (videos.length === 0) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "black",
        }}
      >
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <FlatList
      data={videos}
      keyExtractor={(_, i) => i.toString()}
      renderItem={({ item, index }) => (
        <VideoItem
          item={item}
          index={index}
          isCurrent={currentIndex === index}
          currentIndex={currentIndex}
          isPaused={pausedMap[index]}
          onTogglePause={() =>
            setPausedMap((prev) => {
              console.log("pressed");
              return { ...prev, [index]: !prev[index] };
            })
          }
          setRef={(ref) => {
            videoRefs.current[index] = ref;
          }}
        />
      )}
      pagingEnabled
      snapToAlignment="start"
      decelerationRate="fast"
      snapToInterval={height}
      showsVerticalScrollIndicator={false}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      initialNumToRender={1}
      maxToRenderPerBatch={2}
      windowSize={2}
    />
  );
}

type VideoItemProps = {
  item: { name: string; m3u8: string; mp4: string };
  index: number;
  isCurrent: boolean;
  isPaused: boolean;
  currentIndex: number;
  onTogglePause: () => void;
  setRef: (ref: VideoRef | null) => void;
};

const VideoItem: React.FC<VideoItemProps> = ({
  item,
  index,
  isCurrent,
  isPaused,
  currentIndex,
  onTogglePause,
  setRef,
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [localVideoUri, setLocalVideoUri] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const setupVideoUri = async () => {
      const isOffline = !(await isOnline());
      const cached = await isVideoCached(item.mp4);
      console.log({ isOffline });
      if (cached) {
        const localPath = await getPlayableUrl(item.mp4);
        if (isMounted) setLocalVideoUri(localPath);
      } else {
        // Always stream .m3u8 if online
        if (isMounted) setLocalVideoUri(item.m3u8);

        const shouldCache = isCurrent || Math.abs(currentIndex - index) === 1;
        if (shouldCache && !cached) {
          const cachedUri = await cacheVideo(item.mp4);
          await enforceCacheLimit(3);
          if (isMounted && isOffline) {
            console.log({ cachedUri });
            setLocalVideoUri(cachedUri);
          }
        }
      }
    };

    InteractionManager.runAfterInteractions(() => {
      setupVideoUri();
    });

    return () => {
      isMounted = false;
    };
  }, [item.mp4, isCurrent, currentIndex, index]);

  const videoUri = localVideoUri ?? item.m3u8;
  console.log({ videoUri });
  return (
    <View style={{ width, height, backgroundColor: "black" }}>
      <Video
        ref={(ref: VideoRef | null) => setRef(ref)}
        source={{ uri: videoUri }}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
        repeat
        paused={!isCurrent || isPaused}
        controls={false}
        onLoad={() => setIsVideoReady(true)}
        onError={(e) => {
          console.error("Video error:", e);
        }}
        progressUpdateInterval={1000}
        debug={{ enable: true }}
      />

      <TouchableOpacity
        onPress={onTogglePause}
        activeOpacity={1}
        style={[StyleSheet.absoluteFillObject, { zIndex: 10 }]}
      >
        {isPaused && (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: "rgba(0,0,0,0.3)",
            }}
          >
            <Text style={{ color: "#fff", fontSize: 24 }}>Paused</Text>
          </View>
        )}
      </TouchableOpacity>

      {!isVideoReady && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: "rgba(0,0,0,0.3)",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 5,
          }}
        >
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}
    </View>
  );
};
