import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "./firebase";
import { localOnly } from "./mode";

const localUser = { uid: "local", email: "local@device" } as unknown as User;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  linkGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(localOnly ? localUser : null);
  const [loading, setLoading] = useState(!localOnly);

  useEffect(() => {
    if (localOnly) return;
    return onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
  }, []);

  async function login(email: string, password: string) {
    if (localOnly) return;
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function loginWithGoogle() {
    if (localOnly) return;
    await signInWithPopup(auth, new GoogleAuthProvider());
  }

  async function linkGoogle() {
    if (localOnly || !auth.currentUser) return;
    const credential = await linkWithPopup(auth.currentUser, new GoogleAuthProvider());
    setUser(credential.user);
  }

  async function logout() {
    if (localOnly) return;
    await signOut(auth);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithGoogle, linkGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
