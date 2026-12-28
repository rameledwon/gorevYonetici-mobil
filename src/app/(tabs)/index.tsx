import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GorevKarti } from "../../components/GorevKarti";
import { gorevleriGetir } from "../../lib/gorevService";
import type { Gorev } from "../../types/gorev";
import { Colors } from "../../constants/colors";

export default function GorevEkrani() {
  const [gorevler, setGorevler] = useState<Gorev[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);
  const [yenileniyor, SetYenileniyor] = useState(false);

  const gorevleriYukle = useCallback(async (yenilemeMi = false) => {
    try {
      if (yenilemeMi) {
        SetYenileniyor(true);
      }
      setHata(null);
      const veri = await gorevleriGetir();
      setGorevler(veri);
    } catch (err) {
      setHata("Görevler yüklenirken bir hata oluştu");
      console.error(err);
    } finally {
      setYukleniyor(false);
      SetYenileniyor(false);
    }
  }, []);

  useEffect(() => {
    gorevleriYukle();
  }, [gorevleriYukle]);

  if (yukleniyor) {
    return (
      <View style={styles.merkez}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }
  if (hata) {
    return (
      <View style={styles.merkez}>
        <Text style={styles.hataMetni}>{hata}</Text>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <FlatList
        data={gorevler}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => <GorevKarti gorev={item} />}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={
          <Text style={styles.bosMetin}>Henüz kayıtlı görev yok</Text>
        }
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            onRefresh={() => gorevleriYukle(true)}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      />
    </View>

    // <View style={styles.container}>
    //   <FlatList
    //     data={gorevler}
    //     keyExtractor={(item) => item.id.toString()}
    //     renderItem={({ item }) => (
    //       <View style={styles.kart}>
    //         <Text style={styles.baslik}>{item.title}</Text>
    //       </View>
    //     )}
    //     contentContainerStyle={styles.liste}
    //     ListEmptyComponent={
    //       <Text style={styles.bosMetin}>Henüz kayıtlı görev yok.</Text>
    //     }
    //   />
    // </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgPrimary,
  },
  merkez: {
    flex: 1,
    backgroundColor: Colors.bgPrimary,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  liste: {
    padding: 16,
    gap: 10,
  },
  kart: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  baslik: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  hataMetni: {
    color: Colors.priorityHigh,
    fontSize: 15,
    textAlign: "center",
  },
  bosMetin: {
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 32,
  },
});
