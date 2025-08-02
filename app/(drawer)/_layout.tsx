// app/(drawer)/_layout.tsx
import { Drawer } from "expo-router/drawer";

export default function DrawerLayout() {
  return (
    <Drawer>
      <Drawer.Screen name="index" options={{ title: "Home" }} />
      <Drawer.Screen name="video-stream" options={{ title: "Reels" }} />
      <Drawer.Screen name="video-stream-v2" options={{ title: "Reels V2" }} />
      <Drawer.Screen name="video-stream-v3" options={{ title: "Reels V3" }} />
      <Drawer.Screen name="video-stream-v4" options={{ title: "Reels V4" }} />
      <Drawer.Screen name="video-stream-v5" options={{ title: "Reels V5" }} />
      <Drawer.Screen name="video-stream-v6" options={{ title: "Reels V6" }} />
    </Drawer>
  );
}
