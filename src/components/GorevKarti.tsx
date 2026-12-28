import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/colors";
import type { Gorev, Oncelik } from "../types/gorev";
import { getRouteConfigSorter } from "expo-router/build/fork/getStateFromPath-forks.js";

const ONCELIK_BILGISI: Record<Oncelik, { etiket: string; renk: string }> = {
  yuksek: { etiket: "Yüksek", renk: Colors.priorityHigh },
  orta: { etiket: "Orta", renk: Colors.priorityMedium },
  dusuk: { etiket: "Düşük", renk: Colors.priorityLow },
};

interface GorevKartiProps {
  gorev: Gorev;
  onDurumDegistir?: (gorev: Gorev) => void;
  onPress?: (gorev: Gorev) => void;
}

function sonTarihBilgisi(sonTarih: string, completed: boolean) {
  const tarihParcasi = sonTarih.split("T")[0];
  const parcalar = tarihParcasi.split("-").map(Number);

  if (parcalar.length !== 3 || parcalar.some(Number.isNaN)) {
    return { metin: sonTarih, gecikti: false };
  }

  const [yil, ay, gun] = parcalar;
  const hedef = new Date(yil, ay - 1, gun);

  const simdi = new Date();
  const bugun = new Date(
    simdi.getFullYear(),
    simdi.getMonth(),
    simdi.getDate(),
  );

  const farkMs = hedef.getTime() - bugun.getTime();
  const farkGun = Math.round(farkMs / (1000 * 60 * 60 * 24));

  const kısaTarih = `${String(gun).padStart(2, "0")}.${String(ay).padStart(2, "0")}.${yil}`;

  if (completed) {
    return { metin: kısaTarih, gecikti: false };
  }
  if (farkGun < 0) {
    return {
      metin: `${kısaTarih} (${Math.abs(farkGun)} gün gecikti)`,
      gecikti: true,
    };
  }
  if (farkGun === 0) {
    return { metin: `${kısaTarih} (Bugün)`, gecikti: false };
  }
  if (farkGun === 1) {
    return { metin: `${kısaTarih} (Yarın)`, gecikti: false };
  }
  return { metin: `${kısaTarih} (${farkGun} gün kaldı)`, gecikti: false };
}

export function GorevKarti({
  gorev,
  onDurumDegistir,
  onPress,
}: GorevKartiProps) {
  const oncelik = ONCELIK_BILGISI[gorev.oncelik];
  const Tarih = gorev.sonTarih
    ? sonTarihBilgisi(gorev.sonTarih, gorev.completed)
    : null;

  return (
    <Pressable
      onPress={() => onPress?.(gorev)}
      style={({ pressed }) => [
        styles.kart,
        { borderLeftColor: oncelik.renk },
        gorev.completed && styles.kartTamamlandi,
        pressed && Boolean(onPress) && styles.kartBasildi,
      ]}
    >
      <Pressable
        onPress={() => onDurumDegistir?.(gorev)}
        hitSlop={10}
        style={styles.onayButonu}
      >
        <Ionicons
          name={gorev.completed ? "checkmark-circle" : "ellipse-outline"}
          size={24}
          color={gorev.completed ? Colors.priorityLow : Colors.textSecondary}
        />
      </Pressable>

      <View style={styles.icerik}>
        <Text
          style={(styles.baslik, gorev.completed && styles.baslikTamamlandi)}
        >
          {gorev.title}
        </Text>
        {gorev.aciklama ? (
          <Text style={styles.aciklama} numberOfLines={2}>
            {gorev.aciklama}
          </Text>
        ) : null}
        <View style={styles.altSatir}>
          <View
            style={[
              styles.rozet,
              {
                backgroundColor: `${oncelik.renk}22`,
                borderColor: `${oncelik.renk}55`,
              },
            ]}
          >
            <Text style={[styles.rozetMetni, { color: oncelik.renk }]}>
              {oncelik.etiket}
            </Text>
          </View>
          {Tarih ? (
            <View style={styles.tarihSatiri}>
              <Ionicons
                name={
                  Tarih.gecikti ? "alert-circle-outline" : "calendar-outline"
                }
                size={13}
                color={
                  Tarih.gecikti ? Colors.priorityHigh : Colors.textSecondary
                }
              />

              <Text
                style={[
                  styles.tarihMetni,
                  Tarih.gecikti && styles.tarihGecikti,
                ]}
              >
                {Tarih.metin}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.card,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    gap: 12,
  },
  kartTamamlandi: {
    opacity: 0.72,
    backgroundColor: Colors.cardAlt,
  },
  kartBasildi: {
    opacity: 0.85,
  },
  onayButonu: {
    paddingTop: 1,
  },
  icerik: {
    flex: 1,
    gap: 6,
  },
  baslik: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  baslikTamamlandi: {
    textDecorationLine: "line-through",
    color: Colors.textSecondary,
  },
  aciklama: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  altSatir: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 2,
  },
  rozet: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  rozetMetni: {
    fontSize: 12,
    fontWeight: "600",
  },
  tarihSatiri: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tarihMetni: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  tarihGecikti: {
    color: Colors.priorityHigh,
    fontWeight: "600",
  },
});
