import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, FlatList, Text, TextInput, View } from "react-native";
import {
  ChatClient,
  ChatMessage,
  ChatMessageType,
  ChatOptions,
  ChatTextMessageBody,
} from "react-native-agora-chat";

const QUEUE_KEY = "offlineMessageQueue";

type MessageItem = { from: string; text: string };

export default function Chat() {
  const { username, token, recipient } = useLocalSearchParams<{
    username: string;
    token: string;
    recipient: string;
  }>();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isConnected, setIsConnected] = useState(true);

  const messageListenerRef = useRef<{ id: string; listener: any } | null>(null);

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
      enableTLS: false,
      messagesReceiveCallbackIncludeSend: false,
      regardImportMessagesAsRead: false,
      enableEmptyConversation: false,
      useReplacedMessageContents: false,
      areaCode: 1,
    };

    await ChatClient.getInstance().init(options);

    const currentUser = await ChatClient.getInstance().getCurrentUsername();

    if (!currentUser) {
      try {
        await ChatClient.getInstance().loginWithToken(username, token);
      } catch (error) {
        console.error("Login failed:", error);
        Alert.alert("Login failed", "Check username or token");
        return;
      }
    } else {
      console.log("User already logged in:", currentUser);
    }

    if (messageListenerRef.current) {
      ChatClient.getInstance().chatManager.addMessageListener(
        messageListenerRef.current.listener
      );
    }

    await flushQueuedMessages();
  };

  const sendMessage = async () => {
    const content = input.trim();
    if (!content) return;

    const localMessage: MessageItem = { from: username, text: content };
    setMessages((prev) => [...prev, localMessage]);
    setInput("");

    const chatMessage = ChatMessage.createTextMessage(recipient, content, 0);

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

  const loadHistory = async () => {
    try {
      const result =
        await ChatClient.getInstance().chatManager.fetchHistoryMessages(
          recipient,
          0,
          { pageSize: 50 }
        );

      const historicalMessages = result?.list ?? [];

      const formatted = historicalMessages
        .filter((msg) => msg.body.type === ChatMessageType.TXT)
        .map((msg) => {
          const textBody = msg.body as ChatTextMessageBody;
          return { from: msg.from, text: textBody.content };
        });

      setMessages(formatted); // reverse to show oldest first
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const setupListener = () => {
      if (messageListenerRef.current) {
        ChatClient.getInstance().chatManager.removeMessageListener(
          messageListenerRef.current.listener
        );
      }

      const newListener = {
        onMessagesReceived: (msgs: ChatMessage[]) => {
          const newMsgs = msgs
            .filter(
              (msg) =>
                msg.chatType === 0 &&
                msg.body.type === ChatMessageType.TXT &&
                msg.from === recipient
            )
            .map((msg) => {
              const textBody = msg.body as ChatTextMessageBody;
              return { from: msg.from, text: textBody.content };
            });

          if (newMsgs.length > 0 && isMounted) {
            setMessages((prev) => [...prev, ...newMsgs]);
          }
        },
      };

      messageListenerRef.current = {
        id: `dm-listener-${recipient}`,
        listener: newListener,
      };

      ChatClient.getInstance().chatManager.addMessageListener(newListener);
    };

    setMessages([]); // clear messages when recipient changes
    init().then(() => {
      setupListener();
      loadHistory();
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? false;
      setIsConnected(online);
      if (online) flushQueuedMessages();
    });

    return () => {
      isMounted = false;
      if (messageListenerRef.current) {
        ChatClient.getInstance().chatManager.removeMessageListener(
          messageListenerRef.current.listener
        );
      }
      unsubscribe();
    };
  }, [recipient]);

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontWeight: "bold", marginBottom: 10 }}>
        Chatting with: {recipient} ({isConnected ? "Online" : "Offline"})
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
