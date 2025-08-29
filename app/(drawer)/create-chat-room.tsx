import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { ChatClient } from "react-native-agora-chat";

export default function CreateChatRoomScreen() {
  const { username, token } = useLocalSearchParams();
  const router = useRouter();

  const [roomName, setRoomName] = useState("");
  const [desc, setDesc] = useState("");
  const [maxUsers, setMaxUsers] = useState("100");
  const [recipient, setRecipient] = useState("");

  const createRoom = async () => {
    try {
      const res = await ChatClient.getInstance().roomManager.createChatRoom(
        roomName,
        desc,
        "", // welcome message
        [], // initial members
        parseInt(maxUsers)
      );
      Alert.alert("Room Created", `Room ID: ${res.roomId}`);
      router.push({
        pathname: "/chat-room-screen",
        params: { roomId: res.roomId, username },
      });
    } catch (error) {
      console.log(error);
      Alert.alert("Error", "Failed to create room");
    }
  };

  const startDirectMessage = () => {
    if (!recipient) {
      Alert.alert("Enter recipient username");
      return;
    }

    router.push({
      pathname: "/chat-screen",
      params: {
        username,
        token,
        recipient,
      },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Create Chat Room</Text>
      <TextInput
        style={styles.input}
        placeholder="Room Name"
        onChangeText={setRoomName}
      />
      <TextInput
        style={styles.input}
        placeholder="Description"
        onChangeText={setDesc}
      />
      <TextInput
        style={styles.input}
        placeholder="Max Users"
        onChangeText={setMaxUsers}
        keyboardType="numeric"
      />
      <Button title="Create Room" onPress={createRoom} />
      <Text style={{ marginTop: 20, textAlign: "center" }}>or</Text>
      <Button
        title="Join Existing Room"
        onPress={() => router.push("/chat-room-creds")}
      />

      <Text style={styles.orText}>or</Text>

      <TextInput
        style={styles.input}
        placeholder="Recipient Username (1-on-1)"
        onChangeText={setRecipient}
        value={recipient}
      />
      <Button title="Start Chat" onPress={startDirectMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  header: { fontSize: 20, marginBottom: 20 },
  input: { borderWidth: 1, marginBottom: 10, padding: 10 },
  orText: { textAlign: "center", marginVertical: 10 },
});
