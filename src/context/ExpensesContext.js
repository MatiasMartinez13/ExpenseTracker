import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  collection as liteCollection,
  getDocs as liteGetDocs,
  orderBy as liteOrderBy,
  query as liteQuery,
} from 'firebase/firestore/lite';
import { CATEGORIES } from '../data/categories';
import { db, liteDb } from '../services/firebase';
import { colors } from '../theme';

export const SETTINGS_STORAGE_KEY = '@expensetracker/settings';

const ExpensesContext = createContext(null);

function normalizeReceiptUrl(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function mapDocData(id, data, hasPendingWrites = false) {
  return {
    id,
    ...data,
    receiptUrl: normalizeReceiptUrl(data.receiptUrl),
    hasPendingWrites,
    createdAt: data.createdAt?.toDate
      ? data.createdAt.toDate().toISOString()
      : data.createdAt ?? new Date().toISOString(),
  };
}

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshExpenses = useCallback(async () => {
    if (!liteDb) return;
    setIsRefreshing(true);
    try {
      const qLite = liteQuery(
        liteCollection(liteDb, 'expenses'),
        liteOrderBy('createdAt', 'desc')
      );
      const snapshot = await liteGetDocs(qLite);
      const items = snapshot.docs.map((d) => mapDocData(d.id, d.data(), false));
      setExpenses(items);
      setIsLoaded(true);
    } catch (error) {
      console.warn('No se pudo refrescar gastos por REST:', error?.message || error);
      setIsLoaded(true);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    // 1) Hidratación inicial inmediata vía HTTPS REST (evita bloqueos de WebChannel en Expo Go).
    refreshExpenses();

    // 2) Suscripción en tiempo real vía long-polling (ciclos de 5s).
    const q = query(collection(db, 'expenses'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!isMounted) return;
        // No sobrescribir datos ya hidratados con una caché local vacía antes de sincronizar.
        if (snapshot.empty && snapshot.metadata.fromCache) {
          return;
        }

        const items = snapshot.docs.map((snapshotDoc) => {
          const data = snapshotDoc.data({ serverTimestamps: 'estimate' });
          return mapDocData(
            snapshotDoc.id,
            data,
            snapshotDoc.metadata.hasPendingWrites
          );
        });

        setExpenses(items);
        setIsLoaded(true);
      },
      (error) => {
        console.warn('Aviso al escuchar gastos en Firestore:', error?.message || error);
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [refreshExpenses]);

  const addExpense = (data) => {
    const title = String(data?.title ?? data?.name ?? data?.nombre ?? '').trim();
    const amount = Number(data?.amount);
    if (!title || Number.isNaN(amount) || amount <= 0) {
      return null;
    }

    const newExpense = {
      title,
      amount,
      category: data?.category ?? data?.categoria ?? CATEGORIES[0],
      notes: String(data?.notes ?? '').trim(),
      receiptUrl: normalizeReceiptUrl(data?.receiptUrl),
      createdAt: serverTimestamp(),
    };

    addDoc(collection(db, 'expenses'), newExpense)
      .then(() => refreshExpenses())
      .catch((error) => {
        console.error('Error al guardar el gasto en Firestore:', error);
      });

    return newExpense;
  };

  const updateExpense = (id, data) => {
    if (!id) return null;
    const title = String(data?.title ?? data?.name ?? data?.nombre ?? '').trim();
    const amount = Number(data?.amount);
    if (!title || Number.isNaN(amount) || amount <= 0) {
      return null;
    }

    const updatedFields = {
      title,
      amount,
      category: data?.category ?? data?.categoria ?? CATEGORIES[0],
      notes: String(data?.notes ?? '').trim(),
    };

    if (data?.receiptUrl !== undefined) {
      updatedFields.receiptUrl = normalizeReceiptUrl(data.receiptUrl);
    }

    updateDoc(doc(db, 'expenses', String(id)), updatedFields)
      .then(() => refreshExpenses())
      .catch((error) => {
        console.error('Error al actualizar el gasto en Firestore:', error);
      });

    return updatedFields;
  };

  const removeExpense = (id) => {
    if (!id) return;
    deleteDoc(doc(db, 'expenses', String(id)))
      .then(() => refreshExpenses())
      .catch((error) => {
        console.error('Error al eliminar el gasto en Firestore:', error);
      });
  };

  return (
    <ExpensesContext.Provider
      value={{
        expenses,
        isLoaded,
        isRefreshing,
        refreshExpenses,
        addExpense,
        updateExpense,
        removeExpense,
      }}
    >
      {!isLoaded && ActivityIndicator ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            testID="loading-indicator"
            size="large"
            color={colors.primary}
          />
        </View>
      ) : (
        children
      )}
    </ExpensesContext.Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});

export function useExpenses() {
  const context = useContext(ExpensesContext);
  if (!context) {
    throw new Error('useExpenses debe usarse dentro de un ExpensesProvider');
  }
  return context;
}

export default ExpensesContext;
