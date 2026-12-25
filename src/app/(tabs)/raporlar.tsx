import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../../constants/colors";

export default function RaporlarEkrani() {
  return (
    <View style={styles.merkez}>
      <Text style={styles.baslik}>Raporlar</Text>
      <Text style={styles.aciklama}>
        Görev istatiskleri ve grafikler bu ekranda gözükecek
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  merkez: {
    flex: 1,
    backgroundColor: Colors.bgPrimary,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    gap: 8,
  },
  baslik: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: "600",
  },
  aciklama: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
});
