import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BADGES } from '../domain/ecoRules';

export function BadgesScreen({ totalPoints }) {
  const pts = Number(totalPoints) || 0;

  return (
    <View>
      <Text style={styles.sectionTitle}>🎖️ Medalhas e Conquistas</Text>
      {BADGES.map((badge) => {
        const unlocked = pts >= badge.minPoints;
        return (
          <View key={badge.level} style={[styles.listItem, unlocked && styles.badgeUnlocked]}>
            <Text style={styles.itemTitle}>
              {unlocked ? '✅ Desbloqueada:' : '🔒 Bloqueada:'} {badge.icon} Nível{' '}
              {badge.level}: {badge.title} ({badge.minPoints}+ pts)
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 19, fontWeight: '800', color: '#14532d', marginBottom: 12 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    opacity: 0.55,
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  badgeUnlocked: {
    borderLeftWidth: 6,
    borderLeftColor: '#22c55e',
    backgroundColor: '#f0fdf4',
    opacity: 1,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#14231a' },
});
