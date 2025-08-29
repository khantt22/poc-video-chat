import { Slot } from "expo-router";
import { useEffect } from "react";
import { ChatClient, ChatOptions } from "react-native-agora-chat";

export default function RootLayout() {
  useEffect(() => {
    const initChatSDK = async () => {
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

      try {
        await ChatClient.getInstance().init(options);
        console.log("[Agora Chat] SDK initialized");
      } catch (err) {
        console.error("[Agora Chat] SDK init failed", err);
      }
    };

    initChatSDK();
  }, []);

  return <Slot />; // This renders the drawer group
}
