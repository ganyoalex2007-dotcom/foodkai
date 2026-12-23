import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Play, Plus, Trash2 } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { saveDossier } from '@/db/database';
import {
  SPORT_LABELS,
  type AnalysisMode,
  type CaptureItem,
  type Dossier,
  type SportType,
} from '@foodkai/shared';

const SPORTS: SportType[] = [
  'football',
  'tennis',
  'basketball',
  'volleyball',
  'hockey',
  'baseball',
  'rugby',
  'handball',
  'combat',
];

export default function NewAnalysisScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sport?: SportType }>();

  const [sport, setSport] = useState<SportType>(params.sport || 'football');
  const [mode, setMode] = useState<AnalysisMode>('PREMATCH');
  const [eventTitle, setEventTitle] = useState('');
  const [competition, setCompetition] = useState('');
  const [infoInput, setInfoInput] = useState('');
  const [providedInfo, setProvidedInfo] = useState<string[]>([]);
  const [captures, setCaptures] = useState<CaptureItem[]>([]);

  const handleAddInfo = () => {
    const trimmed = infoInput.trim();
    if (!trimmed) return;
    setProvidedInfo((prev) => [...prev, trimmed]);
    setInfoInput('');
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission requise', "Autorisez l'accès à la galerie pour importer une capture.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      base64: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const item: CaptureItem = {
        id: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        uri: asset.uri,
        createdAt: new Date().toISOString(),
      };
      setCaptures((prev) => [...prev, item]);
    }
  };

  const handleStart = () => {
    if (!eventTitle.trim() && captures.length === 0 && providedInfo.length === 0) {
      Alert.alert(
        'Information manquante',
        'Saisissez un événement, une information ou importez au moins une capture.'
      );
      return;
    }

    const now = new Date().toISOString();
    const id = `dos_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const dossier: Dossier = {
      id,
      sport,
      mode,
      eventTitle: eventTitle.trim() || 'Événement à identifier (capture)',
      competition: competition.trim() || 'À identifier',
      status: 'IN_PROGRESS',
      providedInfo: infoInput.trim() ? [...providedInfo, infoInput.trim()] : providedInfo,
      captures,
      collectedStats: {},
      sources: [],
      observedOdds: [],
      previousAnalyses: [],
      outcome: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };

    saveDossier(dossier);
    router.push(`/dossier/${id}`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Sport</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
        {SPORTS.map((s) => {
          const active = sport === s;
          return (
            <TouchableOpacity
              key={s}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSport(s)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {SPORT_LABELS[s]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.label}>Mode</Text>
      <View style={styles.segmentRow}>
        {(['PREMATCH', 'LIVE'] as AnalysisMode[]).map((m) => {
          const active = mode === m;
          return (
            <TouchableOpacity
              key={m}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setMode(m)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {m === 'PREMATCH' ? 'PRÉMATCH' : 'LIVE'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Identification de l'événement</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex : Real Madrid vs Barcelona, Alcaraz vs Sinner..."
        placeholderTextColor={COLORS.graphiteMuted}
        value={eventTitle}
        onChangeText={setEventTitle}
      />

      <Text style={styles.label}>Compétition (optionnel)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex : Ligue des Champions, ATP 1000..."
        placeholderTextColor={COLORS.graphiteMuted}
        value={competition}
        onChangeText={setCompetition}
      />

      <Text style={styles.label}>Captures (1xBet, Sofascore, Flashscore...)</Text>
      <TouchableOpacity style={styles.outlineBtn} onPress={handlePickImage}>
        <ImagePlus color={COLORS.primary} size={20} />
        <Text style={styles.outlineBtnText}>Importer une capture</Text>
      </TouchableOpacity>

      {captures.length > 0 && (
        <ScrollView horizontal style={styles.previewRow}>
          {captures.map((c) => (
            <View key={c.id} style={styles.previewItem}>
              <Image source={{ uri: c.uri }} style={styles.previewImage} />
              <TouchableOpacity
                style={styles.removeCapBtn}
                onPress={() => setCaptures((prev) => prev.filter((x) => x.id !== c.id))}
              >
                <Trash2 color={COLORS.white} size={14} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      <Text style={styles.label}>Informations complémentaires</Text>
      <View style={styles.infoRow}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Blessure, cote observée, contexte..."
          placeholderTextColor={COLORS.graphiteMuted}
          value={infoInput}
          onChangeText={setInfoInput}
          multiline
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAddInfo}>
          <Plus color={COLORS.white} size={20} />
        </TouchableOpacity>
      </View>

      {providedInfo.map((info, idx) => (
        <View key={idx} style={styles.infoChip}>
          <Text style={styles.infoChipText}>{info}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
        <Play color={COLORS.white} size={20} />
        <Text style={styles.startBtnText}>Démarrer l'analyse</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.graphite,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  chipsRow: { flexDirection: 'row', marginBottom: SPACING.xs },
  chip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: SPACING.sm,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.graphite },
  chipTextActive: { color: COLORS.white },
  segmentRow: { flexDirection: 'row', gap: SPACING.sm },
  segmentBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  segmentText: { fontSize: 13, fontWeight: '700', color: COLORS.graphite },
  segmentTextActive: { color: COLORS.white },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    fontSize: 14,
    color: COLORS.graphite,
    marginBottom: SPACING.xs,
  },
  outlineBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineBtnText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  previewRow: { flexDirection: 'row', marginTop: SPACING.sm },
  previewItem: { position: 'relative', marginRight: SPACING.sm },
  previewImage: { width: 84, height: 84, borderRadius: RADIUS.sm },
  removeCapBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.pill,
    padding: 4,
  },
  infoRow: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoChip: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginTop: SPACING.xs,
  },
  infoChipText: { color: COLORS.graphite, fontSize: 13 },
  startBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.lg,
  },
  startBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
