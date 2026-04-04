import { useState, useEffect, useCallback } from 'react';
import {
  doc, getDoc, setDoc, updateDoc, collection, getDocs,
  onSnapshot, query, orderBy, limit, serverTimestamp,
  increment, where
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './useAuth';

export function useConfig() {
  const [config, setConfig] = useState({ tolerance: 15, activeKanji: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'admin', 'config'), (snap) => {
      if (snap.exists()) {
        setConfig(snap.data());
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const updateConfig = useCallback(async (updates) => {
    const ref = doc(db, 'admin', 'config');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, updates);
    } else {
      await setDoc(ref, { tolerance: 15, activeKanji: [], ...updates });
    }
  }, []);

  return { config, loading, updateConfig };
}

export function useCurrentTest() {
  const [currentTest, setCurrentTest] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'admin', 'currentTest'), (snap) => {
      if (snap.exists()) {
        setCurrentTest(snap.data());
      } else {
        setCurrentTest(null);
      }
    });
    return () => unsubscribe();
  }, []);

  return currentTest;
}

export function useProgress() {
  const { user } = useAuth();

  const getProgress = useCallback(async (kanjiChar) => {
    if (!user) return null;
    const snap = await getDoc(doc(db, 'users', user.uid, 'progress', kanjiChar));
    return snap.exists() ? snap.data() : null;
  }, [user]);

  const updateProgress = useCallback(async (kanjiChar, score, mode) => {
    if (!user) return;
    const ref = doc(db, 'users', user.uid, 'progress', kanjiChar);
    const snap = await getDoc(ref);

    const today = new Date().toDateString();

    if (snap.exists()) {
      const data = snap.data();
      const lastDate = data.lastPracticed?.toDate?.()?.toDateString?.() || '';
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      let streakDays = data.streakDays || 0;

      if (lastDate === yesterday) {
        streakDays += 1;
      } else if (lastDate !== today) {
        streakDays = 1;
      }

      const updates = {
        lastPracticed: serverTimestamp(),
        streakDays,
      };

      if (mode === 'trace') {
        updates.traceCount = increment(1);
      } else {
        updates.testCount = increment(1);
        if (score >= 70) updates.correctCount = increment(1);
      }

      if (score > (data.bestScore || 0)) {
        updates.bestScore = score;
      }

      await updateDoc(ref, updates);
    } else {
      await setDoc(ref, {
        traceCount: mode === 'trace' ? 1 : 0,
        testCount: mode === 'trace' ? 0 : 1,
        correctCount: score >= 70 ? 1 : 0,
        bestScore: score,
        lastPracticed: serverTimestamp(),
        streakDays: 1,
      });
    }
  }, [user]);

  return { getProgress, updateProgress };
}

export function useStudentList() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      const q = query(collection(db, 'users'), where('role', '==', 'student'));
      const snap = await getDocs(q);
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setStudents(list);
      setLoading(false);
    };
    fetchStudents();
  }, []);

  return { students, loading };
}

export function useGallery() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsubscribe();
  }, []);

  return items;
}

export function useRankings() {
  const [rankings, setRankings] = useState([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'rankings', 'daily'), (snap) => {
      if (snap.exists()) {
        setRankings(snap.data().entries || []);
      }
    });
    return () => unsubscribe();
  }, []);

  return rankings;
}
