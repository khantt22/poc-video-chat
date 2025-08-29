import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Button, StyleSheet, TextInput, View } from "react-native";

export default function Login() {
  const router = useRouter();
  const [recipient, setRecipient] = useState("");
  const [username, setUsername] = useState("");
  const [token, setToken] = useState("");

  useEffect(() => {
    const loadCredentials = async () => {
      const storedUsername = await AsyncStorage.getItem("username");
      const storedToken = await AsyncStorage.getItem("token");

      if (!storedUsername || !storedToken) {
        Alert.alert("Not logged in", "Please login first.");
        router.push("/login-screen");
        return;
      }

      setUsername(storedUsername);
      setToken(storedToken);
    };

    loadCredentials();
  }, []);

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
  container: { flex: 1, padding: 20, justifyContent: "center" },
  input: { borderWidth: 1, marginBottom: 10, padding: 8, borderRadius: 4 },
});
