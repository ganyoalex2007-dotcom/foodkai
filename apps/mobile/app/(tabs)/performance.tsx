import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { computePerformanceSummary } from '@/db/database';
import { SPORT_LABELS, type PerformanceSummary, type SportType } from '@foodkai/shared';

export default function PerformanceScreen() {
  const [stats, setStats] = useState<PerformanceSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      setStats(computePerformanceSummary());
    }, [])
  );

  if (!stats) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.grid}>
        <View style={styles.card}>
          <Text style={styles.val}>{stats.totalAnalyses}</Text>
          <Text style={styles.lbl}>Analyses</Text>
        </View>
        <View style={styles.card}>
          <Text style={[styles.val, { color: COLORS.primary }]}>{stats.won}</Text>
          <Text style={styles.lbl}>Gagnants</Text>
        </View>
        <View style={styles.card}>
          <Text style={[styles.val, { color: COLORS.danger }]}>{stats.lost}</Text>
          <Text style={styles.lbl}>Perdants</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.val}>{stats.voided}</Text>
          <Text style={styles.lbl}>Annulés</Text>
        </View>
        <View style={styles.card}>
          <Text style={[styles.val, { color: COLORS.primary }]}>{stats.winRate}%</Text>
          <Text style={styles.lbl}>Taux de réussite</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.val}>{stats.roi}%</Text>
          <Text style={styles.lbl}>Rendement</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Par sport</Text>
      {Object.keys(stats.bySport).length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Aucune donnée statistique disponible.</Text>
        </View>
      ) : (
        Object.entries(stats.bySport).map(([sport, data]) => (
          <View key={sport} style={styles.rowCard}>
            <Text style={styles.rowTitle}>
              {SPORT_LABELS[sport as SportType] || sport}
            </Text>
            <Text style={styles.rowMeta}>
              {data.won}G / {data.lost}P ({data.total} total)
            </Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Par marché</Text>
      {Object.keys(stats.byMarket).length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Aucune donnée par marché.</Text>
        </View>
      ) : (
        Object.entries(stats.byMarket).map(([market, data]) => (
          <View key={market} style={styles.rowCard}>
            <Text style={styles.rowTitle}>{market}</Text>
            <Text style={styles.rowMeta}>
              {data.won}G / {data.lost}P ({data.total} total)
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  card: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  val: { fontSize: 22, fontWeight: '800', color: COLORS.graphite },
  lbl: { fontSize: 12, color: COLORS.graphiteMuted, marginTop: 2 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.graphite,
    textTransform: 'uppercase',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { color: COLORS.graphiteMuted, fontSize: 13 },
  rowCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.graphite },
  rowMeta: { fontSize: 13, color: COLORS.graphiteMuted },
});
