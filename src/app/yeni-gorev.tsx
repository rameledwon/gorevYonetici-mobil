import { Colors } from "../constants/colors";
import React, { useState } from "react";
import { gorevEkle } from "@/lib/gorevService";
import type { Oncelik } from "@/types/gorev";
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
import { router } from "expo-router";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

const ONCELIK_SECENEKLERI: { id: Oncelik; etiket: string; renk: string }[] = [
  { id: "yuksek", etiket: "Yüksek", renk: Colors.priorityHigh },
  { id: "orta", etiket: "Orta", renk: Colors.priorityMedium },
  { id: "dusuk", etiket: "Düşük", renk: Colors.priorityLow },
];
/** veri tabanı için*/
function tarihiMetneCevir(tarih: Date): string {
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${yil}-${ay}-${gun}`;
}

function tarihiEkrandaGoster(tarih: Date): string {
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${gun}-${ay}-${yil}`;
}

export default function YeniGorevEkrani() {
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [oncelik, setOncelik] = useState<Oncelik>("orta");
  const [sonTarih, setSonTarih] = useState<Date | null>(null);
  const [tarihSeciciAcik, setTarihSeciciAcik] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  function tarihDegisti(event: DateTimePickerEvent, secilenTarih?: Date) {
    if (Platform.OS === "android") {
      setTarihSeciciAcik(false);
    }

    if (event.type === "set" && secilenTarih) {
      setSonTarih(secilenTarih);
    }
  }
  async function kaydet() {
    const temizBaslik = baslik.trim();
    if (!temizBaslik) {
      return Alert.alert("Eksik bilgi", "Lütfen görev başlığı girin");
    }
    setKaydediliyor(true);
    try {
      await gorevEkle({
        title: temizBaslik,
        aciklama: aciklama.trim() || null,
        oncelik,
        sonTarih: sonTarih ? tarihiMetneCevir(sonTarih) : null,
      });
      router.back();
    } catch (err) {
      Alert.alert("Hata", "Görev kaydedilemedi");
      console.error(err);
    } finally {
      setKaydediliyor(false);
    }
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
        <Text style={styles.etiket}>Başlık </Text>
        <TextInput
          style={styles.input}
          value={baslik}
          onChangeText={setBaslik}
          placeholder="Örn. Rapor ekranı tasarla"
          placeholderTextColor={Colors.textSecondary}
        />
        <Text style={styles.etiket}>Açıklama</Text>
        <TextInput
          style={[styles.input, styles.cokSatir]}
          multiline
          textAlignVertical="top"
          value={aciklama}
          onChangeText={setAciklama}
          placeholder="İsteğe bağlı detay..."
          placeholderTextColor={Colors.textSecondary}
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
                <Text style={styles.tarihMetin}>tamam</Text>
              </Pressable>
            )}
          </View>
        )}

        <Pressable
          style={[styles.kaydetButon, kaydediliyor && styles.butonPasif]}
          onPress={kaydet}
          disabled={kaydediliyor}
        >
          {kaydediliyor ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.kaydetMetin}>Göreevi kaydet</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgPrimary,
  },
  form: {
    padding: 16,
    gap: 8,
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
  butonPasif: {
    opacity: 0.7,
  },
  kaydetMetin: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
});
