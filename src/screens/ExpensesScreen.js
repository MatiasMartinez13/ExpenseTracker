import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useExpenses } from '../context/ExpensesContext';
import { getCategoryMeta } from '../data/categories';
import { getReceiptThumbnail } from '../services/cloudinary';
import { colors, spacing } from '../theme';

function ExpenseItem({ item, onPress, onDelete }) {
  const [failedThumbUrl, setFailedThumbUrl] = useState(null);
  const title = item.title ?? item.name ?? item.nombre;
  const category = item.category ?? item.categoria;
  const { color: dotColor } = getCategoryMeta(category);
  const thumbnailUrl = getReceiptThumbnail(item.receiptUrl, 200);
  const showThumbImage = Boolean(thumbnailUrl) && failedThumbUrl !== thumbnailUrl;

  return (
    <View style={styles.item}>
      <Pressable
        testID={`item-gasto-${item.id}`}
        onPress={() => onPress?.(item.id)}
        style={styles.itemContent}
      >
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <View style={styles.itemText}>
          <View style={styles.titleRow}>
            <Text style={styles.description}>{title}</Text>
            {item.hasPendingWrites ? (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>⏳ Pendiente</Text>
              </View>
            ) : null}
          </View>
          {category ? (
            <Text style={[styles.category, { color: dotColor }]}>{category}</Text>
          ) : null}
        </View>

        {thumbnailUrl ? (
          <View style={styles.receiptBox}>
            {showThumbImage && Image ? (
              <Image
                testID={`thumb-comprobante-${item.id}`}
                source={{ uri: thumbnailUrl }}
                style={styles.receiptThumb}
                resizeMode="cover"
                onError={() => setFailedThumbUrl(thumbnailUrl)}
              />
            ) : (
              <Text style={styles.receiptFallback}>📎</Text>
            )}
          </View>
        ) : null}

        <Text style={styles.amount}>${item.amount}</Text>
      </Pressable>
      <Pressable
        testID={`btn-borrar-${item.id}`}
        onPress={() => onDelete(item.id)}
        style={styles.trash}
      >
        <Text style={styles.trashText}>❌</Text>
      </Pressable>
    </View>
  );
}

export default function ExpensesScreen({ navigation }) {
  const { expenses, removeExpense, isRefreshing, refreshExpenses } = useExpenses();
  const total = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const handleOpenDetail = (id) => {
    navigation?.navigate('ExpenseDetail', { id });
  };

  const handleDelete = (id) => {
    const target = expenses.find((item) => String(item.id) === String(id));
    const title = target?.title ?? target?.name ?? target?.nombre ?? '';
    Alert.alert(
      'Eliminar gasto',
      `¿Estás seguro de que quieres eliminar "${title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => removeExpense(id),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis gastos</Text>
      </View>
      <FlatList
        data={expenses}
        keyExtractor={(item) => String(item.id)}
        refreshing={Boolean(isRefreshing)}
        onRefresh={refreshExpenses}
        renderItem={({ item }) => (
          <ExpenseItem item={item} onPress={handleOpenDetail} onDelete={handleDelete} />
        )}
        ListEmptyComponent={() => (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Todavía no registraste gastos</Text>
          </View>
        )}
        ListFooterComponent={() => (
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>Total ({expenses.length} gastos)</Text>
            <Text style={styles.totalValue}>${total}</Text>
          </View>
        )}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: spacing.l,
    paddingBottom: spacing.m,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  list: {
    padding: spacing.m,
    paddingTop: 0,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.m,
    marginBottom: spacing.s,
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.s,
  },
  itemText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  pendingBadge: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 9999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pendingText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#b45309',
  },
  description: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  category: {
    fontSize: 13,
    fontWeight: '600',
  },
  receiptBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.s,
  },
  receiptThumb: {
    width: 44,
    height: 44,
  },
  receiptFallback: {
    fontSize: 16,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  trash: {
    padding: spacing.s,
    marginLeft: spacing.s,
  },
  trashText: {
    fontSize: 20,
  },
  emptyBox: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    padding: spacing.l,
    alignItems: 'center',
    marginBottom: spacing.s,
  },
  emptyText: {
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
  },
  totalBox: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.m,
    alignItems: 'center',
    marginTop: spacing.s,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  totalValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
  },
});
