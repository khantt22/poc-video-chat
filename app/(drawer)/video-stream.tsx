import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
  ViewToken,
} from "react-native";
import Video from "react-native-video";

const API = "https://mocki.io/v1/fedca09c-1806-4dbf-ba53-96009de19210";
const { height, width } = Dimensions.get("screen");

// Define a type for the Video ref (with only seek)
type VideoRef = {
  seek: (seconds: number) => void;
};

export default function VideoStream() {
  const [videos, setVideos] = useState<{ name: string; url: string }[]>([]);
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
  useEffect(() => {
    const prefetchAdjacentManifests = async () => {
      const urlsToPrefetch = [
        videos[currentIndex + 1]?.url,
        videos[currentIndex - 1]?.url,
      ].filter(Boolean);

      urlsToPrefetch.forEach((url) => {
        fetch(url)
          .then(() => console.log("Prefetched manifest:", url))
          .catch((err) => console.warn("Prefetch error:", err));
      });
    };

    if (videos.length > 0) prefetchAdjacentManifests();
  }, [currentIndex, videos]);

  const fetchVideos = async (append = false) => {
    try {
      const response = await fetch(API);
      const json = await response.json();
      const newVideos: { name: string; url: string }[] = json.data;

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
          isPaused={pausedMap[index]}
          onTogglePause={() =>
            setPausedMap((prev) => ({ ...prev, [index]: !prev[index] }))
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
      windowSize={3}
    />
  );
}

type VideoItemProps = {
  item: { name: string; url: string };
  index: number;
  isCurrent: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  setRef: (ref: VideoRef | null) => void;
};

const VideoItem: React.FC<VideoItemProps> = ({
  item,
  index,
  isCurrent,
  isPaused,
  onTogglePause,
  setRef,
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  return (
    <TouchableWithoutFeedback onPress={onTogglePause}>
      <View style={{ width, height, backgroundColor: "black" }}>
        {!isVideoReady && (
          <View
            style={{
              ...StyleSheet.absoluteFillObject,
              backgroundColor: "#444", // gray background
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#fff", fontSize: 16 }}>
              Video is not ready
            </Text>
          </View>
        )}
        <Video
          ref={(ref) => setRef(ref)}
          source={{ uri: item.url }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
          repeat
          paused={!isCurrent || isPaused}
          controls={false}
          onLoad={() => setIsVideoReady(true)}
          onError={(e) => console.error("Video error:", e)}
          progressUpdateInterval={1000}
        />
      </View>
    </TouchableWithoutFeedback>
  );
};
