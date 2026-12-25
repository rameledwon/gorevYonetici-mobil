import { Color, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Colors } from "../constants/colors";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.bgDeep },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: Colors.bgPrimary },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Görevlerim" }} />
      </Stack>
    </>
  );
}
