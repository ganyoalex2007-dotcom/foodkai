import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { Copy, ImagePlus, Plus, RefreshCw, CheckCircle, Play } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { getDossierById, saveDossier } from '@/db/database';
import { runDossierAnalysis } from '@/services/api';
import {
  SPORT_LABELS,
  type CaptureItem,
  type Dossier,
  type FinalConclusion,
  type ProgressiveCommand,
} from '@foodkai/shared';

function formatConclusionText(c: FinalConclusion): string {
  return [
    `ÉVÉNEMENT : ${c.evenement}`,
    `SPORT : ${c.sport}`,
    `COMPÉTITION : ${c.competition}`,
    `MODE : ${c.mode}`,
    '',
    `MARCHÉ FINAL RETENU : ${c.marcheFinalRetenu}`,
    `PRÉDICTION : ${c.prediction}`,
    `COTE DU BOOKMAKER : ${c.coteBookmaker ?? 'N/A'}`,
    `PROBABILITÉ ESTIMÉE : ${c.probabiliteEstimee !== null ? `${c.probabiliteEstimee}%` : 'N/A'}`,
    `COTE MINIMALE ACCEPTABLE : ${c.coteMinimaleAcceptable ?? 'N/A'}`,
    '',
    'ARGUMENTS PRINCIPAUX :',
    ...c.argumentsPrincipaux.map((a) => `- ${a}`),
    '',
    'RISQUES :',
    ...c.risques.map((r) => `- ${r}`),
    '',
    `CONTRE-ANALYSE :\n${c.contreAnalyse}`,
    '',
    `DÉCISION FINALE :\n${c.decisionFinale}`,
  ].join('\n');
}

export default function DossierDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [newInfo, setNewInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    if (!id) return;
    setDossier(getDossierById(id));
  }, [id]);

  useFocusEffect(load);

  if (!dossier) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Dossier introuvable.</Text>
      </View>
    );
  }

  const handleAddInfo = () => {
    const trimmed = newInfo.trim();
    if (!trimmed) return;
    const updated: Dossier = {
      ...dossier,
      providedInfo: [...dossier.providedInfo, trimmed],
      updatedAt: new Date().toISOString(),
    };
    saveDossier(updated);
    setDossier(updated);
    setNewInfo('');
  };

  const handleAddCapture = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission requise', "Autorisez l'accès à la galerie.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!result.canceled && result.assets[0]) {
      const cap: CaptureItem = {
        id: `cap_${Date.now()}`,
        uri: result.assets[0].uri,
        createdAt: new Date().toISOString(),
      };
      const updated: Dossier = {
        ...dossier,
        captures: [...dossier.captures, cap],
        updatedAt: new Date().toISOString(),
      };
      saveDossier(updated);
      setDossier(updated);
    }
  };

  const executeCommand = async (command: ProgressiveCommand) => {
    setLoading(true);
    try {
      const updated = await runDossierAnalysis(dossier, command);
      saveDossier(updated);
      setDossier(updated);
    } catch (e) {
      Alert.alert(
        'Analyse impossible',
        e instanceof Error ? e.message : 'Vérifiez la connexion au backend FOODKAI.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!dossier.conclusion) return;
    await Clipboard.setStringAsync(formatConclusionText(dossier.conclusion));
    Alert.alert('Copié', 'La conclusion finale a été copiée dans le presse-papiers.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Event Header */}
      <View style={styles.card}>
        <Text style={styles.title}>{dossier.eventTitle}</Text>
        <Text style={styles.meta}>
          {SPORT_LABELS[dossier.sport]} · {dossier.competition} · {dossier.mode}
        </Text>
        <Text style={styles.statusBadge}>État : {dossier.status}</Text>
      </View>

      {/* Progressive Commands */}
      <Text style={styles.sectionTitle}>Commandes d'analyse</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ajouter une information..."
          value={newInfo}
          onChangeText={setNewInfo}
        />
        <TouchableOpacity style={styles.iconBtn} onPress={handleAddInfo}>
          <Plus color={COLORS.white} size={18} />
        </TouchableOpacity>
      </View>

      <View style={styles.actionsGrid}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleAddCapture}>
          <ImagePlus color={COLORS.primary} size={16} />
          <Text style={styles.actionBtnText}>Ajouter capture</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => executeCommand('REFRESH_SEARCH')}
          disabled={loading}
        >
          <RefreshCw color={COLORS.primary} size={16} />
          <Text style={styles.actionBtnText}>Actualiser recherches</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => executeCommand('CONTINUE_ANALYSIS')}
          disabled={loading}
        >
          <Play color={COLORS.primary} size={16} />
          <Text style={styles.actionBtnText}>Continuer l'analyse</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnPrimary]}
          onPress={() => executeCommand('FINISH_ANALYSIS')}
          disabled={loading}
        >
          <CheckCircle color={COLORS.white} size={16} />
          <Text style={styles.actionBtnPrimaryText}>Terminer l'analyse</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.loadingText}>Analyse FOODKAI en cours...</Text>
        </View>
      )}

      {/* Captures */}
      {dossier.captures.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Captures ({dossier.captures.length})</Text>
          <ScrollView horizontal>
            {dossier.captures.map((c) => (
              <Image key={c.id} source={{ uri: c.uri }} style={styles.thumb} />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Provided Info */}
      {dossier.providedInfo.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informations fournies</Text>
          {dossier.providedInfo.map((info, i) => (
            <Text key={i} style={styles.bullet}>
              • {info}
            </Text>
          ))}
        </View>
      )}

      {/* Sources */}
      {dossier.sources.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sources consultées ({dossier.sources.length})</Text>
          {dossier.sources.map((s) => (
            <View key={s.id} style={styles.sourceItem}>
              <Text style={styles.sourceName}>
                {s.source} ({s.reliability})
              </Text>
              <Text style={styles.sourceInfo}>{s.information}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Final Conclusion */}
      {dossier.conclusion && (
        <View style={[styles.card, styles.conclusionCard]}>
          <View style={styles.conclusionHeader}>
            <Text style={styles.cardTitle}>Conclusion finale</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
              <Copy color={COLORS.primary} size={16} />
              <Text style={styles.copyText}>Copier</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.conclusionText}>
            {formatConclusionText(dossier.conclusion)}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: COLORS.graphiteMuted, fontSize: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.graphite },
  meta: { fontSize: 13, color: COLORS.graphiteMuted, marginTop: 4 },
  statusBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.graphite,
    textTransform: 'uppercase',
    marginBottom: SPACING.sm,
  },
  inputRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  input: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 10,
    fontSize: 14,
  },
  iconBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  actionBtn: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 10,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  actionBtnPrimaryText: { fontSize: 12, fontWeight: '700', color: COLORS.white },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: SPACING.md,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.sm,
    marginBottom: SPACING.md,
  },
  loadingText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.graphite, marginBottom: 8 },
  thumb: { width: 72, height: 72, borderRadius: RADIUS.sm, marginRight: 8 },
  bullet: { fontSize: 13, color: COLORS.graphite, marginBottom: 4 },
  sourceItem: { marginBottom: 8 },
  sourceName: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  sourceInfo: { fontSize: 13, color: COLORS.graphite },
  conclusionCard: { borderColor: COLORS.primary, borderWidth: 1.5 },
  conclusionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  copyText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  conclusionText: { fontSize: 13, color: COLORS.graphite, lineHeight: 20 },
});
