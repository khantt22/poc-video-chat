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
import Modal from "react-native-modal";
import FontAwesome5 from "react-native-vector-icons/FontAwesome5";
import Video from "react-native-video";
import proxyUrl from "react-native-video-cache";
import { loadCachedVideos, saveCachedVideo } from "utils/cache-v3";

// const API = "https://mocki.io/v1/161cf0d9-c9f4-458e-8120-4fb77be35d50";
const API = "https://mocki.io/v1/9a40d4e8-ba08-43d4-a8b5-2ee684f02e58";

const { height, width } = Dimensions.get("screen");

type VideoRef = {
  seek: (seconds: number) => void;
};

export default function VideoStreamV3() {
  const [videos, setVideos] = useState<
    { name: string; m3u8: string; mp4: string }[]
  >([]);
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
      const newVideos: { name: string; m3u8: string; mp4: string }[] =
        json.data;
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

  useEffect(() => {
    const handleOfflineVideos = async () => {
      if (!isConnected) {
        const cachedMap = await loadCachedVideos();
        console.log("cachecmap", cachedMap);
        const filtered = videos
          .filter((v) => cachedMap[v.name])
          .map((v) => ({
            ...v,
            mp4: cachedMap[v.name], // Override with local path
          }));
        setVideos(filtered);
      }
    };

    handleOfflineVideos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

  const renderItem = useCallback(
    ({
      item,
      index,
    }: {
      item: { name: string; m3u8: string; mp4: string };
      index: number;
    }) => (
      <MemoizedVideoItem
        item={item}
        index={index}
        isConnected={isConnected}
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
    [currentIndex, pausedMap, isConnected]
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
  item: { name: string; m3u8: string; mp4: string };
  isConnected: boolean;
  index: number;
  isCurrent: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  setRef: (ref: VideoRef | null) => void;
};

const VideoItem: React.FC<VideoItemProps> = ({
  item,
  isConnected,
  isCurrent,
  isPaused,
  onTogglePause,
  setRef,
}) => {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [liked, setLiked] = useState(false);
  const [isCommentsVisible, setCommentsVisible] = useState(false);
  const [numLikes] = useState(() => Math.floor(Math.random() * 100) + 100);

  const videoUri = isConnected ? proxyUrl(item.m3u8) : item.mp4;
  console.log({ videoUri });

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
        onLoad={() => {
          setIsVideoReady(true);

          console.log("Loaded video:", item.name, item.mp4);
          if (isConnected) {
            saveCachedVideo(item.mp4, item.name);
          }
        }}
        onError={(e) => console.error("Video error:", e)}
        progressUpdateInterval={1000}
      />

      <TouchableOpacity
        style={styles.likeButton}
        onPress={() => setLiked(!liked)}
      >
        <FontAwesome5
          name="fire"
          size={25}
          color={liked ? "orange" : "white"}
        />
        <Text style={styles.iconTitle}>
          {liked ? numLikes + 1 : numLikes} likes
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.commentButton}
        onPress={() => setCommentsVisible(true)}
      >
        <FontAwesome5 name="comments" size={25} color={"white"} />
        <Text style={styles.iconTitle}>comment</Text>
      </TouchableOpacity>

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

      <Modal
        isVisible={isCommentsVisible}
        onBackdropPress={() => setCommentsVisible(false)}
        style={styles.bottomModal}
        swipeDirection="down"
        onSwipeComplete={() => setCommentsVisible(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Comments</Text>
          <Text style={{ color: "#fff" }}>No comments yet.</Text>
        </View>
      </Modal>

      <View style={styles.captionContainer}>
        <Text numberOfLines={2} style={styles.captionText}>
          {item.name} - Lorem ipsum dolor sit amet, consectetur adipiscing elit,
          sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
        </Text>
      </View>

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
  likeButton: {
    position: "absolute",
    bottom: 250,
    right: 20,
    zIndex: 15,

    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  commentButton: {
    position: "absolute",
    bottom: 180,
    right: 20,
    zIndex: 15,

    // Align icon + text vertically and center them
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  iconTitle: {
    color: "white",
    fontSize: 12,
    marginTop: 4, // space between icon and text
  },
  bottomModal: {
    justifyContent: "flex-end",
    margin: 0,
  },
  modalContent: {
    backgroundColor: "#1a1a1a",
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: 300,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
  },
  captionContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 120,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    zIndex: 10,
  },
  captionText: {
    color: "white",
    fontSize: 12,
    fontWeight: "400",
    textAlign: "justify",
  },
});
