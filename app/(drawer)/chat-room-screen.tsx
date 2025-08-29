import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  ChatClient,
  ChatMessage,
  ChatMessageType,
  ChatTextMessageBody,
} from "react-native-agora-chat";

export default function ChatRoomScreen() {
  const { roomId } = useLocalSearchParams();
  const username = ChatClient.getInstance().currentUserName;
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [members, setMembers] = useState<string[]>([]);
  const [owner, setOwner] = useState<string>("");

  const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;
  const usernameStr = Array.isArray(username) ? username[0] : username;

  // ✅ Listener defined outside useEffect so it can be removed correctly
  const chatRoomMessageListener = {
    onMessagesReceived: (msgs: ChatMessage[]) => {
      msgs.forEach((msg) => {
        // ✅ Ensure only chat room messages are handled
        if (msg.chatType === 2 && msg.body.type === ChatMessageType.TXT) {
          const body = msg.body as ChatTextMessageBody;
          setMessages((prev) => [...prev, `${msg.from}: ${body.content}`]);
        }
      });
    },
  };

  useEffect(() => {
    const chatManager = ChatClient.getInstance().chatManager;
    chatManager.addMessageListener(chatRoomMessageListener);

    fetchRoomMembers(); // Load on mount

    return () => {
      chatManager.removeMessageListener(chatRoomMessageListener);
    };
  }, [roomIdStr]);

  const fetchRoomMembers = async () => {
    try {
      const room = await ChatClient.getInstance().roomManager.getChatRoomWithId(
        roomIdStr
      );

      if (!room) {
        Alert.alert("Error", "Room not found");
        return;
      }
      setMembers(room.memberList ?? []);
      setOwner(room.owner ?? "");
    } catch (error) {
      Alert.alert("Error", "Failed to fetch room info");
    }
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const msg = ChatMessage.createTextMessage(roomIdStr, trimmed, 2); // 2 = ChatRoom

    try {
      await ChatClient.getInstance().chatManager.sendMessage(msg);
      setMessages((prev) => [...prev, `${usernameStr}: ${trimmed}`]);
      setInput("");
    } catch (err) {
      console.error("Send error:", err);
      Alert.alert("Error", "Failed to send message");
    }
  };

  const kickUser = async (member: string) => {
    if (usernameStr !== owner) {
      Alert.alert("Access Denied", "Only the owner can kick members.");
      return;
    }

    try {
      await ChatClient.getInstance().roomManager.removeChatRoomMembers(
        roomIdStr,
        [member]
      );
      Alert.alert("Removed", `${member} kicked`);
      fetchRoomMembers();
    } catch (error) {
      console.error("Kick failed:", error);
      Alert.alert("Failed", "Could not remove user");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Room ID: {roomIdStr}</Text>

      <Text style={styles.subheader}>Members:</Text>
      {members.map((m) => (
        <Text key={m} onLongPress={() => kickUser(m)}>
          {m} {m === owner ? "(Owner)" : ""}
        </Text>
      ))}

      <FlatList
        data={messages}
        renderItem={({ item }) => <Text>{item}</Text>}
        keyExtractor={(_, i) => i.toString()}
        style={{ marginVertical: 10 }}
      />

      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder="Message"
      />
      <Button title="Send" onPress={sendMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { fontWeight: "bold", fontSize: 16, marginBottom: 10 },
  subheader: { fontWeight: "bold", marginTop: 10 },
  input: { borderWidth: 1, padding: 8, marginTop: 10 },
});
