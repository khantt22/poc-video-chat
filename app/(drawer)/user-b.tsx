import React, { useEffect, useState } from "react";
import { Button, FlatList, Text, TextInput, View } from "react-native";
import {
  ChatClient,
  ChatMessage,
  ChatMessageType,
  ChatOptions,
  ChatTextMessageBody,
} from "react-native-agora-chat";

const USERNAME = "userb";
const TOKEN =
  "007eJxTYPjelrqvXzBjqduRqA8RiTm7Ps1eurPCrLCw5aEl//ytdVkKDMlJhqYmZqZpaRbmQNrYwMLE0sAyNckoNTHJxMDU0HxFQFdGQyAjA0fmKhZGBlYGRiAE8VUYDJMMDY0NDQx0zZIt0nQNDdMMdC2SzVN1zZPMLVMTzSxSLVMsAMHEJ38=";
const RECIPIENT = "usera";

type MessageItem = {
  from: string;
  text: string;
};

export default function UserA() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);

  useEffect(() => {
    const messageListener = {
      onMessagesReceived: (msgs: ChatMessage[]) => {
        const newMsgs = msgs
          .filter((msg) => msg.body.type === ChatMessageType.TXT)
          .map((msg) => {
            const textBody = msg.body as ChatTextMessageBody;
            return {
              from: msg.from,
              text: textBody.content,
            };
          });

        setMessages((prev) => [...prev, ...newMsgs]);
      },
    };

    const init = async () => {
      const options: ChatOptions = {
        appKey: "611376537#1582489",
        autoLogin: false,
        debugModel: true,
        acceptInvitationAlways: true,
        autoAcceptGroupInvitation: false,
        requireAck: true,
        requireDeliveryAck: false,
        deleteMessagesAsExitGroup: true,
        deleteMessagesAsExitChatRoom: true,
        isAutoDownload: true,
        sortMessageByServerTime: true,
        usingHttpsOnly: false,
        serverTransfer: true,
        enableDNSConfig: true,
        enableTLS: false,
        restServer: "",
        imServer: "",
        imPort: 0,
        dnsUrl: "",
        areaCode: 1,
        isChatRoomOwnerLeaveAllowed: true,
        messagesReceiveCallbackIncludeSend: false,
        regardImportMessagesAsRead: false,
        enableEmptyConversation: false,
        useReplacedMessageContents: false,
      };

      await ChatClient.getInstance().init(options);

      // Then login
      try {
        await ChatClient.getInstance().loginWithToken(USERNAME, TOKEN);
        ChatClient.getInstance().chatManager.addMessageListener(
          messageListener
        );
      } catch (error) {
        console.error("Login error:", error);
      }
    };

    init();

    return () => {
      ChatClient.getInstance().chatManager.removeMessageListener(
        messageListener
      );
    };
  }, []);

  const sendMessage = async () => {
    const message = ChatMessage.createTextMessage(
      RECIPIENT, // targetId
      input, // content
      0 // chatType: 0 = single chat
      // optional: 4th param = options object
    );

    await ChatClient.getInstance().chatManager.sendMessage(message);

    setMessages((prev) => [...prev, { from: USERNAME, text: input }]);
    setInput("");
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontWeight: "bold", marginBottom: 10 }}>User B Chat</Text>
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
