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
      <Drawer.Screen name="login-screen" options={{ title: "Login" }} />

      <Drawer.Screen name="chat-creds" options={{ title: "Chat" }} />
      <Drawer.Screen name="chat-room-creds" options={{ title: "Chat Room" }} />

      <Drawer.Screen
        name="chat-screen"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="chat-room-screen"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="user-a"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="user-b"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="user-a-offline"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="user-b-offline"
        options={{ drawerItemStyle: { display: "none" } }}
      />
      <Drawer.Screen
        name="create-chat-room"
        options={{ drawerItemStyle: { display: "none" } }}
      />
    </Drawer>
  );
}
