import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function LeaderboardScreen({ leaderboard, currentUserId }) {
  return (
    <View>
      <Text style={styles.sectionTitle}>🏆 Leaderboard Global</Text>
      {leaderboard.length === 0 && (
        <Text style={styles.emptyText}>Ainda não há utilizadores no ranking.</Text>
      )}
      {leaderboard.map((u, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}º`;
        const isMe = u.id === currentUserId;
        return (
          <View key={u.id} style={[styles.listItem, isMe && styles.listItemSelected]}>
            <Text style={styles.itemTitle}>
              {medal} {u.username} — {u.total_points ?? 0} pts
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
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  listItemSelected: { borderColor: '#16a34a', backgroundColor: '#f0fdf4' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#14231a' },
  emptyText: { textAlign: 'center', color: '#6b7c70', marginTop: 10 },
});
