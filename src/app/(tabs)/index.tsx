import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  Pressable,
  Alert,
} from "react-native";
import { GorevKarti } from "../../components/GorevKarti";
import { gorevleriGetir, gorevGuncelle } from "../../lib/gorevService";
import type { Gorev } from "../../types/gorev";
import { Colors } from "../../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Color, router, useFocusEffect } from "expo-router";

type filtreTipi = "tumu" | "aktif" | "tamamlanan";

export default function GorevEkrani() {
  const [gorevler, setGorevler] = useState<Gorev[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);
  const [yenileniyor, SetYenileniyor] = useState(false);
  const [filtre, setFiltre] = useState<filtreTipi>("tumu");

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

  useFocusEffect(
    useCallback(() => {
      gorevleriYukle();
    }, [gorevleriYukle]),
  );

  async function durumDegistir(gorev: Gorev) {
    const yeniDurum = !gorev.completed;
    const yeniTamamlanma = yeniDurum ? new Date().toISOString() : null;

    setGorevler((onceki) =>
      onceki.map((g) =>
        g.id === gorev.id
          ? { ...g, completed: yeniDurum, completed_at: yeniTamamlanma }
          : g,
      ),
    );

    try {
      const guncel = await gorevGuncelle(gorev.id, {
        completed: yeniDurum,
        completed_at: yeniTamamlanma,
      });
      setGorevler((onceki) =>
        onceki.map((g) => (g.id === guncel.id ? guncel : g)),
      );
    } catch (err) {
      setGorevler((onceki) =>
        onceki.map((g) => (g.id === gorev.id ? gorev : g)),
      );
      Alert.alert("Hata", "Görev durumu güncellenemedi");
      console.error(err);
    }
  }

  const aktifSayisi = gorevler.filter((g) => !g.completed).length;
  const tamamlananSayisi = gorevler.filter((g) => g.completed).length;

  const gorunenGorevler = gorevler.filter((g) => {
    if (filtre === "aktif") return !g.completed;
    if (filtre === "tamamlanan") return g.completed;
    return true;
  });

  const filtreSecenekleri: { id: filtreTipi; etiket: string; sayi: number }[] =
    [
      { id: "tumu", etiket: "Tümü", sayi: gorevler.length },
      { id: "aktif", etiket: "Aktif", sayi: aktifSayisi },
      { id: "tamamlanan", etiket: "Tamamlanan", sayi: tamamlananSayisi },
    ];

  const bosMesaj =
    filtre === "aktif"
      ? "Aktif görev yok"
      : filtre === "tamamlanan"
        ? "Henüz tamamlanan görev yok"
        : "Henüz kayıtlı görev yok";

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
      <View style={styles.filtreSatiri}>
        {filtreSecenekleri.map((secenek) => {
          const secili = filtre === secenek.id;
          return (
            <Pressable
              key={secenek.id}
              onPress={() => setFiltre(secenek.id)}
              style={[styles.filtreButon, secili && styles.filtreButonSecili]}
            >
              <Text
                style={[styles.filtreMetin, secili && styles.filtreMetinSecili]}
              >
                {secenek.etiket} ({secenek.sayi})
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={gorunenGorevler}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <GorevKarti
            gorev={item}
            onDurumDegistir={durumDegistir}
            onPress={(seciliGorev) => {
              router.push({
                pathname: "/gorev/[id]",
                params: { id: String(seciliGorev.id) },
              });
            }}
          />
        )}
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
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabBasili]}
        onPress={() => router.push("/yeni-gorev")}
        accessibilityLabel="Yeni görev ekle"
      >
        <Ionicons name="add" size={28} color={Colors.textPrimary} />
      </Pressable>
    </View>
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
    paddingBottom: 92,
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
  filtreSatiri: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  filtreButon: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filtreButonSecili: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filtreMetin: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filtreMetinSecili: {
    color: Colors.textPrimary,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabBasili: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
});
