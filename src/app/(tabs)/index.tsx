import { useCallback, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GorevKarti } from "../../components/GorevKarti";
import { Colors } from "../../constants/colors";
import { gorevleriGetir, gorevGuncelle } from "../../lib/gorevService";
import type { Gorev, Oncelik } from "../../types/gorev";

type FiltreTipi = "tumu" | "aktif" | "tamamlanan";
type SiralamaTipi = "varsayilan" | "oncelik" | "sonTarih";

const ONCELIK_SIRASI: Record<Oncelik, number> = {
  yuksek: 0,
  orta: 1,
  dusuk: 2,
};

const SIRALAMA_SECENEKLERI: { id: SiralamaTipi; etiket: string }[] = [
  { id: "varsayilan", etiket: "Varsayılan" },
  { id: "oncelik", etiket: "Öncelik" },
  { id: "sonTarih", etiket: "Son Tarih" },
];

export default function GorevEkrani() {
  const [gorevler, setGorevler] = useState<Gorev[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [filtre, setFiltre] = useState<FiltreTipi>("tumu");
  const [siralama, setSiralama] = useState<SiralamaTipi>("varsayilan");
  const [aramaMetni, setAramaMetni] = useState("");

  const gorevleriYukle = useCallback(async (yenilemeMi = false) => {
    try {
      if (yenilemeMi) {
        setYenileniyor(true);
      }
      setHata(null);
      const veri = await gorevleriGetir();
      setGorevler(veri);
    } catch (err) {
      setHata("Görevler yüklenirken bir hata oluştu");
      console.error(err);
    } finally {
      setYukleniyor(false);
      setYenileniyor(false);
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
  const aranan = aramaMetni.trim().toLocaleLowerCase("tr-TR");

  const gorunenGorevler = gorevler
    .filter((g) => {
      if (filtre === "aktif" && g.completed) return false;
      if (filtre === "tamamlanan" && !g.completed) return false;

      if (aranan) {
        const baslikEslesiyor = g.title
          .toLocaleLowerCase("tr-TR")
          .includes(aranan);
        const aciklamaEslesiyor = (g.aciklama ?? "")
          .toLocaleLowerCase("tr-TR")
          .includes(aranan);
        return baslikEslesiyor || aciklamaEslesiyor;
      }

      return true;
    })
    .sort((a, b) => {
      if (siralama === "oncelik") {
        return ONCELIK_SIRASI[a.oncelik] - ONCELIK_SIRASI[b.oncelik];
      }

      if (siralama === "sonTarih") {
        const aTarih = a.sonTarih?.split("T")[0] ?? null;
        const bTarih = b.sonTarih?.split("T")[0] ?? null;

        if (!aTarih && !bTarih) return 0;
        if (!aTarih) return 1;
        if (!bTarih) return -1;
        return bTarih.localeCompare(aTarih);
      }

      return 0;
    });

  const bosMesaj = aranan
    ? "Aramayla eşleşen görev bulunamadı"
    : filtre === "aktif"
      ? "Aktif görev yok"
      : filtre === "tamamlanan"
        ? "Henüz tamamlanan görev yok"
        : "Henüz kayıtlı görev yok";

  const filtreSecenekleri: { id: FiltreTipi; etiket: string; sayi: number }[] =
    [
      { id: "tumu", etiket: "Tümü", sayi: gorevler.length },
      { id: "aktif", etiket: "Aktif", sayi: aktifSayisi },
      { id: "tamamlanan", etiket: "Tamamlanan", sayi: tamamlananSayisi },
    ];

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
      <View style={styles.aramaKutusu}>
        <Ionicons
          name="search-outline"
          size={18}
          color={Colors.textSecondary}
        />
        <TextInput
          style={styles.aramaInput}
          value={aramaMetni}
          onChangeText={setAramaMetni}
          placeholder="Başlık veya açıklama ara..."
          placeholderTextColor={Colors.textSecondary}
          returnKeyType="search"
          autoCorrect={false}
        />
        {aramaMetni.length > 0 && (
          <Pressable
            onPress={() => setAramaMetni("")}
            hitSlop={8}
            accessibilityLabel="Aramayı temizle"
          >
            <Ionicons
              name="close-circle"
              size={18}
              color={Colors.textSecondary}
            />
          </Pressable>
        )}
      </View>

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

      <View style={styles.siralamaSatiri}>
        <Ionicons
          name="swap-vertical-outline"
          size={15}
          color={Colors.textSecondary}
        />
        <Text style={styles.siralamaEtiket}>Sırala:</Text>
        {SIRALAMA_SECENEKLERI.map((secenek) => {
          const secili = siralama === secenek.id;
          return (
            <Pressable
              key={secenek.id}
              onPress={() => setSiralama(secenek.id)}
              style={[
                styles.siralamaButon,
                secili && styles.siralamaButonSecili,
              ]}
            >
              <Text
                style={[
                  styles.siralamaMetin,
                  secili && styles.siralamaMetinSecili,
                ]}
              >
                {secenek.etiket}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={gorunenGorevler}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderItem={({ item }) => (
          <GorevKarti
            gorev={item}
            onDurumDegistir={durumDegistir}
            onPress={(seciliGorev) =>
              router.push({
                pathname: "/gorev/[id]",
                params: { id: String(seciliGorev.id) },
              })
            }
          />
        )}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={<Text style={styles.bosMetin}>{bosMesaj}</Text>}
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
  aramaKutusu: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginTop: 12,
    gap: 8,
  },
  aramaInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 15,
    paddingVertical: 10,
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
  siralamaSatiri: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  siralamaEtiket: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    marginRight: 2,
  },
  siralamaButon: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  siralamaButonSecili: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}22`,
  },
  siralamaMetin: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  siralamaMetinSecili: {
    color: Colors.primary,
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
