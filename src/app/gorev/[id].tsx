import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors } from "../../constants/colors";
import { gorevGetir, gorevGuncelle, gorevSil } from "../../lib/gorevService";
import type { Gorev, Oncelik } from "../../types/gorev";

const ONCELIK_SECENEKLERI: { id: Oncelik; etiket: string; renk: string }[] = [
  { id: "yuksek", etiket: "Yüksek", renk: Colors.priorityHigh },
  { id: "orta", etiket: "Orta", renk: Colors.priorityMedium },
  { id: "dusuk", etiket: "Düşük", renk: Colors.priorityLow },
];

/** Veritabanı için YYYY-AA-GG */
function tarihiMetneCevir(tarih: Date): string {
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${yil}-${ay}-${gun}`;
}

/** Ekranda göstermek için GG.AA.YYYY */
function tarihiEkrandaGoster(tarih: Date): string {
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${gun}.${ay}.${yil}`;
}

function metniTariheCevir(metin: string): Date | null {
  const tarihParcasi = metin.split("T")[0];
  const parcalar = tarihParcasi.split("-").map(Number);
  if (parcalar.length !== 3 || parcalar.some(Number.isNaN)) {
    return null;
  }
  const [yil, ay, gun] = parcalar;
  const tarih = new Date(yil, ay - 1, gun);
  return Number.isNaN(tarih.getTime()) ? null : tarih;
}

export default function GorevDetayEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const gorevId = Number(id);

  const [gorev, setGorev] = useState<Gorev | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState<string | null>(null);

  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [oncelik, setOncelik] = useState<Oncelik>("orta");
  const [sonTarih, setSonTarih] = useState<Date | null>(null);
  const [tarihSeciciAcik, setTarihSeciciAcik] = useState(false);

  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [siliniyor, setSiliniyor] = useState(false);

  const islemVar = kaydediliyor || siliniyor;

  useEffect(() => {
    if (!Number.isInteger(gorevId) || gorevId <= 0) {
      setHata("Geçersiz görev kimliği.");
      setYukleniyor(false);
      return;
    }

    let iptal = false;

    async function yukle() {
      try {
        const veri = await gorevGetir(gorevId);
        if (iptal) return;
        setGorev(veri);
        setBaslik(veri.title);
        setAciklama(veri.aciklama ?? "");
        setOncelik(veri.oncelik);
        setSonTarih(veri.sonTarih ? metniTariheCevir(veri.sonTarih) : null);
      } catch (err) {
        if (iptal) return;
        setHata("Görev yüklenemedi.");
        console.error(err);
      } finally {
        if (!iptal) {
          setYukleniyor(false);
        }
      }
    }

    yukle();

    return () => {
      iptal = true;
    };
  }, [gorevId]);

  function tarihDegisti(event: DateTimePickerEvent, secilenTarih?: Date) {
    if (Platform.OS === "android") {
      setTarihSeciciAcik(false);
    }

    if (event.type === "set" && secilenTarih) {
      setSonTarih(secilenTarih);
    }
  }

  async function durumDegistir() {
    if (!gorev || islemVar) return;

    const yeniDurum = !gorev.completed;
    const yeniTamamlanma = yeniDurum ? new Date().toISOString() : null;

    setKaydediliyor(true);
    try {
      const guncel = await gorevGuncelle(gorev.id, {
        completed: yeniDurum,
        completed_at: yeniTamamlanma,
      });
      setGorev(guncel);
    } catch (err) {
      Alert.alert("Hata", "Görev durumu güncellenemedi.");
      console.error(err);
    } finally {
      setKaydediliyor(false);
    }
  }

  async function kaydet() {
    if (!gorev || islemVar) return;
    const temizBaslik = baslik.trim();
    if (!temizBaslik) {
      Alert.alert("Eksik bilgi", "Lütfen görev başlığı girin.");
      return;
    }

    setKaydediliyor(true);
    try {
      await gorevGuncelle(gorev.id, {
        title: temizBaslik,
        aciklama: aciklama.trim() || null,
        oncelik,
        sonTarih: sonTarih ? tarihiMetneCevir(sonTarih) : null,
      });
      router.back();
    } catch (err) {
      Alert.alert("Hata", "Değişiklikler kaydedilemedi.");
      console.error(err);
    } finally {
      setKaydediliyor(false);
    }
  } // <-- kaydet burada kapanıyor

  async function sil() {
    if (!gorev) return;
    setSiliniyor(true);
    try {
      await gorevSil(gorev.id);
      router.back();
    } catch (err) {
      Alert.alert("Hata", "Görev silinemedi.");
      console.error(err);
      setSiliniyor(false);
    }
  }

  function silmeOnayiAc() {
    if (!gorev || islemVar) return;

    Alert.alert(
      "Görevi Sil",
      `"${gorev.title}" görevi kalıcı olarak silinecek. Emin misin?`,
      [
        { text: "İptal", style: "cancel" },
        { text: "Sil", style: "destructive", onPress: sil },
      ],
    );
  }

  if (yukleniyor) {
    return (
      <View style={styles.merkez}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (hata || !gorev) {
    return (
      <View style={styles.merkez}>
        <Text style={styles.hataMetni}>{hata ?? "Görev bulunamadı."}</Text>
        <Pressable style={styles.geriButon} onPress={() => router.back()}>
          <Text style={styles.geriMetin}>Geri Dön</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={[
            styles.durumKarti,
            gorev.completed && styles.durumKartiTamamlandi,
          ]}
          onPress={durumDegistir}
          disabled={islemVar}
        >
          <Ionicons
            name={gorev.completed ? "checkmark-circle" : "ellipse-outline"}
            size={22}
            color={gorev.completed ? Colors.priorityLow : Colors.textSecondary}
          />
          <Text style={styles.durumMetin}>
            {gorev.completed ? "Tamamlandı (Aktife al)" : "Aktif (Tamamla)"}
          </Text>
        </Pressable>
        <Text style={styles.etiket}>Başlık *</Text>
        <TextInput
          style={styles.input}
          value={baslik}
          onChangeText={setBaslik}
          placeholder="Görev başlığı"
          placeholderTextColor={Colors.textSecondary}
        />
        <Text style={styles.etiket}>Açıklama</Text>
        <TextInput
          style={[styles.input, styles.cokSatir]}
          value={aciklama}
          onChangeText={setAciklama}
          placeholder="İsteğe bağlı detay..."
          placeholderTextColor={Colors.textSecondary}
          multiline
          textAlignVertical="top"
        />
        <Text style={styles.etiket}>Öncelik</Text>
        <View style={styles.oncelikSatiri}>
          {ONCELIK_SECENEKLERI.map((secenek) => {
            const secili = oncelik === secenek.id;
            return (
              <Pressable
                key={secenek.id}
                onPress={() => setOncelik(secenek.id)}
                style={[
                  styles.oncelikButon,
                  secili && {
                    borderColor: secenek.renk,
                    backgroundColor: secenek.renk + "22",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.oncelikMetin,
                    secili && { color: secenek.renk },
                  ]}
                >
                  {secenek.etiket}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.etiket}>Son Tarih</Text>
        <View style={styles.tarihSatiri}>
          <Pressable
            style={styles.tarihButon}
            onPress={() => {
              Keyboard.dismiss();
              setTarihSeciciAcik(true);
            }}
          >
            <Ionicons
              name="calendar-outline"
              size={18}
              color={sonTarih ? Colors.textPrimary : Colors.textSecondary}
            />
            <Text
              style={[styles.tarihMetin, !sonTarih && styles.tarihYerTutucu]}
            >
              {sonTarih ? tarihiEkrandaGoster(sonTarih) : "Tarih seç"}
            </Text>
          </Pressable>

          {sonTarih && (
            <Pressable
              style={styles.temizleButon}
              onPress={() => {
                setSonTarih(null);
                setTarihSeciciAcik(false);
              }}
              accessibilityLabel="Tarihi temizle"
            >
              <Ionicons
                name="close-circle"
                size={22}
                color={Colors.textSecondary}
              />
            </Pressable>
          )}
        </View>

        {tarihSeciciAcik && (
          <View>
            <DateTimePicker
              value={sonTarih ?? new Date()}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={tarihDegisti}
              themeVariant="dark"
            />
            {Platform.OS === "ios" && (
              <Pressable
                style={styles.tarihTamamButon}
                onPress={() => setTarihSeciciAcik(false)}
              >
                <Text style={styles.tarihTamamMetin}>Tamam</Text>
              </Pressable>
            )}
          </View>
        )}
        <Pressable
          style={[styles.kaydetButon, islemVar && styles.butonPasif]}
          onPress={kaydet}
          disabled={islemVar}
        >
          {kaydediliyor ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.kaydetMetin}>Değişiklikleri Kaydet</Text>
          )}
        </Pressable>
        <Pressable
          style={[styles.silButon, islemVar && styles.butonPasif]}
          onPress={silmeOnayiAc}
          disabled={islemVar}
        >
          {siliniyor ? (
            <ActivityIndicator color={Colors.priorityHigh} />
          ) : (
            <>
              <Ionicons
                name="trash-outline"
                size={18}
                color={Colors.priorityHigh}
              />
              <Text style={styles.silMetin}>Görevi Sil</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
} // <-- GorevDetayEkrani burada kapanıyor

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
    gap: 16,
  },
  hataMetni: {
    color: Colors.priorityHigh,
    fontSize: 15,
    textAlign: "center",
  },
  geriButon: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  geriMetin: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  form: {
    padding: 16,
    paddingBottom: 36,
    gap: 8,
  },
  durumKarti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 4,
  },
  durumKartiTamamlandi: {
    borderColor: Colors.priorityLow,
  },
  durumMetin: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  etiket: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 8,
  },
  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  cokSatir: {
    minHeight: 96,
  },
  oncelikSatiri: {
    flexDirection: "row",
    gap: 8,
  },
  oncelikButon: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  oncelikMetin: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
  tarihSatiri: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tarihButon: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tarihMetin: {
    color: Colors.textPrimary,
    fontSize: 15,
  },
  tarihYerTutucu: {
    color: Colors.textSecondary,
  },
  temizleButon: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  tarihTamamButon: {
    alignSelf: "flex-end",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  tarihTamamMetin: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  kaydetButon: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  silButon: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.priorityHigh,
    paddingVertical: 13,
  },
  butonPasif: {
    opacity: 0.7,
  },
  kaydetMetin: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  silMetin: {
    color: Colors.priorityHigh,
    fontSize: 15,
    fontWeight: "600",
  },
});
