import { useState, useEffect, useContext, createContext, useCallback } from 'react';
import {
  onAuthStateChanged, signInWithPopup, signInWithRedirect,
  getRedirectResult, signOut
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase';

const AuthContext = createContext(null);

const ADMIN_PASSCODE = '444325';

async function ensureUserDoc(firebaseUser) {
  const userRef = doc(db, 'users', firebaseUser.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data();
    } else {
      const newUserDoc = {
        displayName: firebaseUser.displayName || '',
        email: firebaseUser.email || '',
        role: 'student',
        createdAt: serverTimestamp(),
      };
      await setDoc(userRef, newUserDoc);
      return { ...newUserDoc, createdAt: new Date() };
    }
  } catch (e) {
    console.warn('Firestore access failed (security rules may need updating):', e.message);
    return {
      displayName: firebaseUser.displayName || '',
      email: firebaseUser.email || '',
      role: 'student',
      createdAt: new Date(),
    };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getRedirectResult(auth).catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userData = await ensureUserDoc(firebaseUser);
        setUserDoc(userData);
      } else {
        setUser(null);
        setUserDoc(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = useCallback(async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/popup-closed-by-user' ||
          e.code === 'auth/cancelled-popup-request') {
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (e2) {
          setError('ログインに失敗しました: ' + e2.message);
        }
      } else {
        setError('ログインに失敗しました: ' + (e.code || e.message));
      }
    }
  }, []);

  const loginWithRedirect = useCallback(async () => {
    setError(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (e) {
      setError('ログインに失敗しました: ' + (e.code || e.message));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const becomeTeacher = useCallback(async (passcode) => {
    if (passcode !== ADMIN_PASSCODE) {
      return { success: false, message: 'パスコードが違います' };
    }
    if (!user) {
      return { success: false, message: 'ログインが必要です' };
    }
    // まずローカルで先生モードに切り替え（Firestore失敗時でも使える）
    setUserDoc(prev => ({ ...prev, role: 'teacher' }));
    // Firestoreにも保存を試みる（失敗しても先生モードは有効）
    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, { role: 'teacher' }, { merge: true });
    } catch (e) {
      console.warn('Firestore role update failed (local mode still active):', e.message);
    }
    return { success: true, message: '先生モードに切り替えました！' };
  }, [user]);

  const isTeacher = userDoc?.role === 'teacher';

  return (
    <AuthContext.Provider value={{
      user, userDoc, loading, error, login, loginWithRedirect,
      logout, isTeacher, becomeTeacher
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
