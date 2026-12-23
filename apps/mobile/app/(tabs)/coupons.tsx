import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, RefreshCw, Ticket } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '@/theme/colors';
import { fetchDailyCoupons } from '@/services/api';
import type { DailyCoupon, DailyCouponsResponse } from '@foodkai/shared';

function formatCouponText(coupon: DailyCoupon): string {
  if (coupon.status !== 'RECOMMANDÉ' || coupon.legs.length === 0) {
    return `${coupon.title} : AUCUN COUPON RECOMMANDÉ`;
  }
  const lines = [
    `${coupon.title} — COTE TOTALE : ${coupon.totalOdds.toFixed(2)}`,
    '--------------------------------',
    ...coupon.legs.map(
      (l, i) =>
        `${i + 1}. ${l.match} (${l.competition})\n   Marché : ${l.market} — ${l.selection} @ ${l.odds.toFixed(2)}`
    ),
  ];
  return lines.join('\n');
}

function CouponTicket({ coupon }: { coupon: DailyCoupon }) {
  const handleCopy = async () => {
    await Clipboard.setStringAsync(formatCouponText(coupon));
    Alert.alert('Copié', `${coupon.title} copié dans le presse-papiers.`);
  };

  return (
    <View style={styles.ticket}>
      <View style={styles.ticketHeader}>
        <View style={styles.ticketTitleRow}>
          <Ticket color={COLORS.white} size={18} />
          <Text style={styles.ticketTitle}>{coupon.title}</Text>
        </View>
        <View style={styles.oddsBadge}>
          <Text style={styles.oddsBadgeText}>
            Cote {coupon.status === 'RECOMMANDÉ' ? coupon.totalOdds.toFixed(2) : '—'}
          </Text>
        </View>
      </View>

      {coupon.status !== 'RECOMMANDÉ' || coupon.legs.length === 0 ? (
        <View style={styles.emptyBody}>
          <Text style={styles.emptyText}>AUCUN COUPON RECOMMANDÉ</Text>
        </View>
      ) : (
        <View style={styles.ticketBody}>
          {coupon.legs.map((leg, idx) => (
            <View key={idx} style={styles.legRow}>
              <View style={styles.legLeft}>
                <Text style={styles.legComp}>{leg.competition}</Text>
                <Text style={styles.legMatch}>{leg.match}</Text>
                <Text style={styles.legMarket}>
                  {leg.market} : <Text style={styles.legSelection}>{leg.selection}</Text>
                </Text>
                <Text style={styles.legJustif}>{leg.justification}</Text>
              </View>
              <View style={styles.legOddsBox}>
                <Text style={styles.legOdds}>{leg.odds.toFixed(2)}</Text>
              </View>
            </View>
          ))}

          {coupon.risks.length > 0 && (
            <View style={styles.riskBox}>
              <Text style={styles.riskTitle}>Risques :</Text>
              {coupon.risks.map((r, i) => (
                <Text key={i} style={styles.riskItem}>
                  • {r}
                </Text>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
            <Copy color={COLORS.primary} size={16} />
            <Text style={styles.copyBtnText}>Copier le coupon</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function CouponsScreen() {
  const [data, setData] = useState<DailyCouponsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetchDailyCoupons();
      setData(res);
    } catch (e) {
      Alert.alert(
        'Erreur',
        e instanceof Error ? e.message : 'Impossible de générer les coupons du jour.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity
        style={styles.generateBtn}
        onPress={handleGenerate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <RefreshCw color={COLORS.white} size={18} />
        )}
        <Text style={styles.generateBtnText}>
          {loading ? 'Analyse des matchs du jour...' : 'Générer les coupons du jour'}
        </Text>
      </TouchableOpacity>

      {!data ? (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            Appuyez sur le bouton ci-dessus pour analyser automatiquement les événements du jour
            et générer le Coupon Cote 2 et le Coupon Cote 3 (style 1xBet).
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.dateLabel}>Sélections du {data.date}</Text>
          <CouponTicket coupon={data.coupon2} />
          <CouponTicket coupon={data.coupon3} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  generateBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  generateBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  placeholder: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  placeholderText: { color: COLORS.graphiteMuted, fontSize: 13, lineHeight: 20 },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.graphiteMuted,
    marginBottom: SPACING.sm,
  },
  ticket: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  ticketHeader: {
    backgroundColor: COLORS.graphite,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ticketTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  oddsBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  oddsBadgeText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  emptyBody: { padding: SPACING.lg, alignItems: 'center' },
  emptyText: { color: COLORS.graphiteMuted, fontWeight: '700', fontSize: 13 },
  ticketBody: { padding: SPACING.md },
  legRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  legLeft: { flex: 1, paddingRight: SPACING.sm },
  legComp: { fontSize: 11, color: COLORS.graphiteMuted, fontWeight: '600' },
  legMatch: { fontSize: 14, fontWeight: '700', color: COLORS.graphite, marginTop: 2 },
  legMarket: { fontSize: 13, color: COLORS.graphite, marginTop: 4 },
  legSelection: { color: COLORS.primary, fontWeight: '700' },
  legJustif: { fontSize: 12, color: COLORS.graphiteMuted, marginTop: 4 },
  legOddsBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  legOdds: { color: COLORS.primary, fontWeight: '800', fontSize: 14 },
  riskBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  riskTitle: { fontSize: 12, fontWeight: '700', color: COLORS.graphite, marginBottom: 2 },
  riskItem: { fontSize: 12, color: COLORS.graphiteMuted },
  copyBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  copyBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
});
