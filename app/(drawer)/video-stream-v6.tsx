import NetInfo from "@react-native-community/netinfo";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
} from "react-native";
import Video from "react-native-video";
import proxyUrl from "react-native-video-cache";

// const API = "https://mocki.io/v1/161cf0d9-c9f4-458e-8120-4fb77be35d50";
const API = "https://mocki.io/v1/709fd24f-2c9e-48ab-9a33-f06f83d966b2";

const { height, width } = Dimensions.get("screen");

type VideoRef = {
  seek: (seconds: number) => void;
};

export default function VideoStreamV3() {
  const [videos, setVideos] = useState<{ name: string; m3u8: string }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pausedMap, setPausedMap] = useState<{ [index: number]: boolean }>({});
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const videoRefs = useRef<{ [index: number]: VideoRef | null }>({});

  const viewabilityConfig = { itemVisiblePercentThreshold: 60 };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length === 0) return;
      const newIndex = viewableItems[0].index;
      if (newIndex != null) {
        setCurrentIndex(newIndex);
        handleScrollToHalf(newIndex);
      }
    }
  ).current;

  const fetchVideos = async (append = false) => {
    try {
      const response = await fetch(API);
      const json = await response.json();
      const newVideos: { name: string; m3u8: string }[] = json.data;
      setVideos((prev) => (append ? [...prev, ...newVideos] : newVideos));
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };

  const handleScrollToHalf = (index: number) => {
    if (!isConnected) return; // Don't load more if offline
    if (!loadingMore && index >= Math.floor(videos.length / 2)) {
      setLoadingMore(true);
      setPage((prev) => prev + 1);
      fetchVideos(true).then(() => setLoadingMore(false));
    }
  };

  useEffect(() => {
    if (isConnected) {
      fetchVideos();
    }
  }, [isConnected]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected ?? true);
    });

    return () => unsubscribe();
  }, []);

  const renderItem = useCallback(
    ({
      item,
      index,
    }: {
      item: { name: string; m3u8: string };
      index: number;
    }) => (
      <MemoizedVideoItem
        item={item}
        index={index}
        isCurrent={currentIndex === index}
        isPaused={pausedMap[index]}
        onTogglePause={() =>
          setPausedMap((prev) => ({
            ...prev,
            [index]: !prev[index],
          }))
        }
        setRef={(ref) => {
          videoRefs.current[index] = ref;
        }}
      />
    ),
    [currentIndex, pausedMap]
  );

  const getItemLayout = (_: any, index: number) => ({
    length: height,
    offset: height * index,
    index,
  });

  if (videos.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <FlatList
      data={videos}
      keyExtractor={(_, i) => i.toString()}
      renderItem={renderItem}
      pagingEnabled
      snapToAlignment="start"
      decelerationRate="fast"
      snapToInterval={height}
      showsVerticalScrollIndicator={false}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      initialNumToRender={2}
      maxToRenderPerBatch={2}
      windowSize={4}
      getItemLayout={getItemLayout}
      removeClippedSubviews
    />
  );
}

type VideoItemProps = {
  item: { name: string; m3u8: string };
  index: number;
  isCurrent: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  setRef: (ref: VideoRef | null) => void;
};

const VideoItem: React.FC<VideoItemProps> = ({
  item,
  isCurrent,
  isPaused,
  onTogglePause,
  setRef,
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const videoUri = proxyUrl(item.m3u8);

  return (
    <View style={{ width, height, backgroundColor: "black" }}>
      <Video
        ref={(ref) => setRef(ref)}
        source={{ uri: videoUri }}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
        repeat
        paused={!isCurrent || isPaused}
        controls={false}
        onLoad={() => setIsVideoReady(true)}
        onError={(e) => console.error("Video error:", e)}
        progressUpdateInterval={1000}
      />

      <TouchableOpacity
        onPress={onTogglePause}
        activeOpacity={1}
        style={[StyleSheet.absoluteFillObject, { zIndex: 10 }]}
      >
        {isPaused && (
          <View style={styles.pausedOverlay}>
            <Text style={styles.pausedText}>Paused</Text>
          </View>
        )}
      </TouchableOpacity>

      {!isVideoReady && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}
    </View>
  );
};

const MemoizedVideoItem = React.memo(VideoItem);

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "black",
  },
  pausedOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  pausedText: {
    color: "#fff",
    fontSize: 24,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 5,
  },
});
