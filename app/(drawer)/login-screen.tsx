import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { ChatClient } from "react-native-agora-chat";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [token, setToken] = useState("");
  const router = useRouter();

  const login = async () => {
    try {
      await ChatClient.getInstance().loginWithToken(username, token);

      // Save credentials for later use
      await AsyncStorage.setItem("username", username);
      await AsyncStorage.setItem("token", token);

      Alert.alert("Logged in", `Welcome ${username}`);
      router.push({
        pathname: "/create-chat-room", // or go directly to recipient input screen if you want
        params: { username, token },
      });
    } catch (error) {
      console.error("Login failed:", error);
      Alert.alert("Login failed", "Check token or username");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Login</Text>
      <TextInput
        style={styles.input}
        placeholder="Username"
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Token"
        onChangeText={setToken}
      />
      <Button title="Login" onPress={login} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  header: { fontSize: 20, marginBottom: 20 },
  input: { borderWidth: 1, marginBottom: 10, padding: 10 },
});
