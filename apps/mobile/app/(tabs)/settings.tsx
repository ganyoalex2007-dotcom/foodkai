import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { getSetting, setSetting } from '@/db/database';
import { checkBackendHealth, saveOpenAiKey } from '@/services/api';

export default function SettingsScreen() {
  const [backendUrl, setBackendUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [statusText, setStatusText] = useState('Non vérifié');

  useEffect(() => {
    setBackendUrl(getSetting('backend_url', 'http://10.0.2.2:4000'));
  }, []);

  const handleSaveUrl = () => {
    setSetting('backend_url', backendUrl.trim());
    Alert.alert('Enregistré', 'URL du serveur mise à jour.');
  };

  const handleTest = async () => {
    setSetting('backend_url', backendUrl.trim());
    setStatusText('Test en cours...');
    try {
      const res = await checkBackendHealth();
      setStatusText(
        res.ok
          ? `Connecté · OpenAI : ${res.openaiConfigured ? 'Configuré' : 'Clé manquante'}`
          : 'Erreur de connexion'
      );
    } catch (e) {
      setStatusText(e instanceof Error ? e.message : 'Serveur inaccessible');
    }
  };

  const handleSaveApiKey = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      Alert.alert('Erreur', 'Veuillez entrer votre clé API OpenAI.');
      return;
    }
    try {
      await saveOpenAiKey(trimmed);
      setApiKey('');
      setStatusText('Connecté · OpenAI : Configuré');
      Alert.alert('Succès', 'Clé API envoyée et enregistrée sur le serveur FOODKAI.');
    } catch (e) {
      Alert.alert(
        'Erreur',
        e instanceof Error ? e.message : 'Impossible d’envoyer la clé au serveur.'
      );
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.label}>URL du Backend FOODKAI</Text>
        <TextInput
          style={styles.input}
          value={backendUrl}
          onChangeText={setBackendUrl}
          placeholder="http://10.0.2.2:4000"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.row}>
          <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveUrl}>
            <Text style={styles.btnPrimaryText}>Enregistrer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnOutline} onPress={handleTest}>
            <Text style={styles.btnOutlineText}>Tester la connexion</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.status}>État : {statusText}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Clé API OpenAI (envoyée au serveur)</Text>
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="sk-proj-..."
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveApiKey}>
          <Text style={styles.btnPrimaryText}>Enregistrer la clé sur le serveur</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Sécurité & Confidentialité</Text>
        <Text style={styles.infoText}>
          Votre clé API OpenAI n'est jamais stockée sur le téléphone. Elle est transmise
          uniquement au serveur FOODKAI qui l'enregistre côté backend.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  label: { fontSize: 14, fontWeight: '700', color: COLORS.graphite, marginBottom: SPACING.sm },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
    fontSize: 14,
    color: COLORS.graphite,
    marginBottom: SPACING.md,
  },
  row: { flexDirection: 'row', gap: SPACING.sm },
  btnPrimary: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnPrimaryText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  btnOutline: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnOutlineText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  status: { marginTop: SPACING.md, fontSize: 13, color: COLORS.graphiteMuted },
  infoText: { fontSize: 13, color: COLORS.graphiteMuted, lineHeight: 19 },
});
