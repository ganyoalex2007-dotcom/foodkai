import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Plus, ChevronRight, Activity, FolderClock } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { computePerformanceSummary, listDossiers } from '@/db/database';
import { SPORT_LABELS, type Dossier, type PerformanceSummary, type SportType } from '@foodkai/shared';

const QUICK_SPORTS: { key: SportType; label: string }[] = [
  { key: 'football', label: 'Football' },
  { key: 'tennis', label: 'Tennis' },
  { key: 'basketball', label: 'Basketball' },
  { key: 'volleyball', label: 'Autres sports' },
];

export default function HomeScreen() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [stats, setStats] = useState<PerformanceSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      setDossiers(listDossiers());
      setStats(computePerformanceSummary());
    }, [])
  );

  const inProgress = dossiers.filter((d) => d.status === 'IN_PROGRESS' || d.status === 'DRAFT');
  const recent = dossiers.slice(0, 5);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header / Brand */}
      <View style={styles.brandCard}>
        <Text style={styles.logoText}>FOODKAI</Text>
        <Text style={styles.subtitle}>Sports Intelligence Platform</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/(tabs)/new-analysis')}
          activeOpacity={0.85}
        >
          <Plus color={COLORS.white} size={20} />
          <Text style={styles.primaryButtonText}>Nouvelle analyse</Text>
        </TouchableOpacity>
      </View>

      {/* Sports Grid */}
      <Text style={styles.sectionTitle}>Disciplines</Text>
      <View style={styles.sportsGrid}>
        {QUICK_SPORTS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.sportCard}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/new-analysis',
                params: { sport: item.key },
              })
            }
          >
            <Text style={styles.sportCardTitle}>{item.label}</Text>
            <ChevronRight color={COLORS.primary} size={18} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Performance Summary */}
      <Text style={styles.sectionTitle}>Résumé des performances</Text>
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats?.totalAnalyses ?? 0}</Text>
          <Text style={styles.statLabel}>Analyses</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: COLORS.primary }]}>
            {stats?.winRate ?? 0}%
          </Text>
          <Text style={styles.statLabel}>Réussite</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats?.roi ?? 0}%</Text>
          <Text style={styles.statLabel}>Rendement</Text>
        </View>
      </View>

      {/* In Progress */}
      <Text style={styles.sectionTitle}>Analyses en cours ({inProgress.length})</Text>
      {inProgress.length === 0 ? (
        <View style={styles.emptyCard}>
          <Activity color={COLORS.graphiteMuted} size={20} />
          <Text style={styles.emptyText}>Aucune analyse en cours.</Text>
        </View>
      ) : (
        inProgress.slice(0, 3).map((d) => (
          <TouchableOpacity
            key={d.id}
            style={styles.dossierCard}
            onPress={() => router.push(`/dossier/${d.id}`)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.dossierTitle}>{d.eventTitle}</Text>
              <Text style={styles.dossierMeta}>
                {SPORT_LABELS[d.sport]} · {d.mode} · {d.captures.length} capture(s)
              </Text>
            </View>
            <ChevronRight color={COLORS.graphiteMuted} size={18} />
          </TouchableOpacity>
        ))
      )}

      {/* Recent */}
      <Text style={styles.sectionTitle}>Analyses récentes</Text>
      {recent.length === 0 ? (
        <View style={styles.emptyCard}>
          <FolderClock color={COLORS.graphiteMuted} size={20} />
          <Text style={styles.emptyText}>Aucune analyse enregistrée.</Text>
        </View>
      ) : (
        recent.map((d) => (
          <TouchableOpacity
            key={d.id}
            style={styles.dossierCard}
            onPress={() => router.push(`/dossier/${d.id}`)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.dossierTitle}>{d.eventTitle}</Text>
              <Text style={styles.dossierMeta}>
                {SPORT_LABELS[d.sport]} · {d.status}
              </Text>
            </View>
            <ChevronRight color={COLORS.graphiteMuted} size={18} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  brandCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.graphiteMuted,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.graphite,
    marginBottom: SPACING.sm,
    marginTop: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sportCard: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sportCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.graphite,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.graphite,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.graphiteMuted,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  emptyText: {
    color: COLORS.graphiteMuted,
    fontSize: 13,
  },
  dossierCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  dossierTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.graphite,
  },
  dossierMeta: {
    fontSize: 12,
    color: COLORS.graphiteMuted,
    marginTop: 2,
  },
});
