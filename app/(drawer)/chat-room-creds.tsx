import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { ChatClient } from "react-native-agora-chat";

export default function JoinChatRoom() {
  const [roomId, setRoomId] = useState("");
  const router = useRouter();

  const handleJoin = async () => {
    if (!roomId) {
      Alert.alert("Room ID is required");
      return;
    }

    try {
      await ChatClient.getInstance().roomManager.joinChatRoom(roomId);
      router.push({
        pathname: "/chat-room-screen",
        params: { roomId },
      });
    } catch (e) {
      console.error("Join failed:", e);
      Alert.alert("Error", "Failed to join chat room");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Join Chat Room</Text>
      <TextInput
        style={styles.input}
        placeholder="Room ID"
        value={roomId}
        onChangeText={setRoomId}
      />
      <Button title="Join Room" onPress={handleJoin} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  header: { fontSize: 18, fontWeight: "bold", marginBottom: 20 },
  input: { borderWidth: 1, marginBottom: 10, padding: 8, borderRadius: 4 },
});
