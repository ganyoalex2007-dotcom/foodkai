import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Trash2, ChevronRight } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { deleteDossier, listDossiers } from '@/db/database';
import { SPORT_LABELS, type Dossier } from '@foodkai/shared';

export default function DossiersScreen() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<Dossier[]>([]);

  const load = useCallback(() => {
    setDossiers(listDossiers());
  }, []);

  useFocusEffect(load);

  const confirmDelete = (id: string, title: string) => {
    Alert.alert('Supprimer le dossier', `Supprimer "${title}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          deleteDossier(id);
          load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={dossiers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Aucun dossier enregistré.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/dossier/${item.id}`)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.eventTitle}</Text>
              <Text style={styles.meta}>
                {SPORT_LABELS[item.sport]} · {item.mode} · {item.status}
              </Text>
              <Text style={styles.submeta}>
                {item.captures.length} capture(s) · {item.sources.length} source(s)
              </Text>
            </View>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => confirmDelete(item.id, item.eventTitle)}
            >
              <Trash2 color={COLORS.danger} size={18} />
            </TouchableOpacity>
            <ChevronRight color={COLORS.graphiteMuted} size={18} />
          </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.graphite },
  meta: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginTop: 2 },
  submeta: { fontSize: 12, color: COLORS.graphiteMuted, marginTop: 2 },
  deleteBtn: { padding: 8, marginRight: 4 },
});
