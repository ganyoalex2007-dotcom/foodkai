import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { listDossiers, updateDossierOutcome } from '@/db/database';
import { SPORT_LABELS, type Dossier, type PredictionOutcome } from '@foodkai/shared';

const OUTCOMES: { key: PredictionOutcome; label: string }[] = [
  { key: 'PENDING', label: 'En attente' },
  { key: 'WON', label: 'Gagné' },
  { key: 'LOST', label: 'Perdu' },
  { key: 'VOID', label: 'Annulé' },
];

export default function HistoryScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Dossier[]>([]);

  const load = useCallback(() => {
    setItems(listDossiers().filter((d) => Boolean(d.conclusion)));
  }, []);

  useFocusEffect(load);

  const setOutcome = (id: string, outcome: PredictionOutcome) => {
    updateDossierOutcome(id, outcome);
    load();
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Aucune analyse terminée dans l'historique.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity onPress={() => router.push(`/dossier/${item.id}`)}>
              <Text style={styles.title}>{item.eventTitle}</Text>
              <Text style={styles.meta}>
                {SPORT_LABELS[item.sport]} · {item.conclusion?.decisionFinale}
              </Text>
              {item.conclusion?.decisionFinale === 'PARI RETENU' && (
                <Text style={styles.market}>
                  {item.conclusion.marcheFinalRetenu} — {item.conclusion.prediction} (Cote{' '}
                  {item.conclusion.coteBookmaker ?? 'N/A'})
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.outcomeRow}>
              {OUTCOMES.map((o) => {
                const active = item.outcome === o.key;
                return (
                  <TouchableOpacity
                    key={o.key}
                    style={[styles.outcomeBtn, active && styles.outcomeBtnActive]}
                    onPress={() => setOutcome(item.id, o.key)}
                  >
                    <Text style={[styles.outcomeText, active && styles.outcomeTextActive]}>
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md },
  emptyBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  emptyText: { color: COLORS.graphiteMuted, fontSize: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.graphite },
  meta: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginTop: 2 },
  market: { fontSize: 13, color: COLORS.graphite, marginTop: 4 },
  outcomeRow: { flexDirection: 'row', gap: 6, marginTop: SPACING.sm },
  outcomeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingVertical: 6,
    alignItems: 'center',
  },
  outcomeBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  outcomeText: { fontSize: 11, fontWeight: '600', color: COLORS.graphite },
  outcomeTextActive: { color: COLORS.white },
});
