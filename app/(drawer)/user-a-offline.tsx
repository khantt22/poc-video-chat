import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useState } from "react";
import { Alert, Button, FlatList, Text, TextInput, View } from "react-native";
import {
  ChatClient,
  ChatMessage,
  ChatMessageType,
  ChatOptions,
  ChatTextMessageBody,
} from "react-native-agora-chat";

const USERNAME = "usera";
const TOKEN =
  "007eJxTYLDbczcy88DMwECx07ILrGKPOj1syJRN99VbXdPceijn514FhuQkQ1MTM9O0NAtzIG1sYGFiaWCZmmSUmphkYmBqaH7/aV9GQyAjw8Qfz1gZGVgZGIEQxFdhMEi0TDJPNDTQNUu2SNM1NEwz0LU0NjfRNUwxNDUzNzFLTDQ2AQCj9Cf8";
const RECIPIENT = "userb";
const QUEUE_KEY = "offlineMessageQueue";

type MessageItem = { from: string; text: string };

export default function UserAOff() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const init = async () => {
      const options: ChatOptions = {
        appKey: "611376537#1582489",
        autoLogin: false,
        debugModel: true,
        requireAck: true,
        requireDeliveryAck: false,
        acceptInvitationAlways: false,
        autoAcceptGroupInvitation: false,
        deleteMessagesAsExitGroup: false,
        deleteMessagesAsExitChatRoom: false,
        isChatRoomOwnerLeaveAllowed: false,
        sortMessageByServerTime: false,
        serverTransfer: false,
        isAutoDownload: false,
        enableDNSConfig: true,
        usingHttpsOnly: true,
        dnsUrl: "",
        enableTLS: false,
        messagesReceiveCallbackIncludeSend: false,
        regardImportMessagesAsRead: false,
        enableEmptyConversation: false,
        useReplacedMessageContents: false,
        areaCode: 1,
        // restServer: "",
        // imServer: "",
        // imPort: 0,
      };

      await ChatClient.getInstance().init(options);
      try {
        await ChatClient.getInstance().loginWithToken(USERNAME, TOKEN);
        ChatClient.getInstance().chatManager.addMessageListener(
          messageListener
        );
        await flushQueuedMessages();
      } catch (error) {
        console.error("Login error:", error);
      }
    };

    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected ?? false);
      if (state.isConnected) {
        flushQueuedMessages();
      }
    });

    const messageListener = {
      onMessagesReceived: (msgs: ChatMessage[]) => {
        const newMsgs = msgs
          .filter((msg) => msg.body.type === ChatMessageType.TXT)
          .map((msg) => {
            const textBody = msg.body as ChatTextMessageBody;
            return { from: msg.from, text: textBody.content };
          });

        setMessages((prev) => [...prev, ...newMsgs]);
      },
    };

    init();

    return () => {
      unsubscribe();
      ChatClient.getInstance().chatManager.removeMessageListener(
        messageListener
      );
    };
  }, []);

  const sendMessage = async () => {
    const content = input.trim();
    if (!content) return;

    const localMessage: MessageItem = { from: USERNAME, text: content };
    setMessages((prev) => [...prev, localMessage]);
    setInput("");

    const chatMessage = ChatMessage.createTextMessage(RECIPIENT, content, 0);

    if (!isConnected) {
      await queueMessage(chatMessage);
      Alert.alert("Offline", "Message queued and will be sent once online.");
      return;
    }

    try {
      await ChatClient.getInstance().chatManager.sendMessage(chatMessage);
    } catch (err) {
      console.error("Send failed, queuing message:", err);
      await queueMessage(chatMessage);
    }
  };

  const queueMessage = async (message: ChatMessage) => {
    const queue = await AsyncStorage.getItem(QUEUE_KEY);
    const queued = queue ? JSON.parse(queue) : [];
    queued.push(message);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queued));
  };

  const flushQueuedMessages = async () => {
    const rawQueue = await AsyncStorage.getItem(QUEUE_KEY);
    if (!rawQueue) return;

    const queued: ChatMessage[] = JSON.parse(rawQueue);

    for (const msg of queued) {
      try {
        await ChatClient.getInstance().chatManager.sendMessage(msg);
      } catch (err) {
        console.error("Failed to flush message:", msg, err);
        continue;
      }
    }

    await AsyncStorage.removeItem(QUEUE_KEY);
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontWeight: "bold", marginBottom: 10 }}>
        User B Chat ({isConnected ? "Online" : "Offline"})
      </Text>
      <FlatList
        data={messages}
        keyExtractor={(_, i) => i.toString()}
        renderItem={({ item }) => (
          <Text>
            {item.from}: {item.text}
          </Text>
        )}
      />
      <TextInput
        style={{ borderWidth: 1, marginVertical: 10, padding: 8 }}
        placeholder="Type a message"
        value={input}
        onChangeText={setInput}
      />
      <Button title="Send" onPress={sendMessage} />
    </View>
  );
}
