import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, Auth } from 'firebase/auth';
import { getFirestore, collection, addDoc, query, orderBy, limit, getDocs, Firestore } from 'firebase/firestore';

// This will be populated by the set_up_firebase tool
let firebaseConfig: any = null;
try {
  // @ts-ignore
  import config from '../../firebase-applet-config.json';
  firebaseConfig = config;
} catch (e) {
  console.warn("Firebase config not found. Running in offline mode.");
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    console.log("Firebase initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Firebase:", error);
  }
} else {
  console.warn("Invalid or missing Firebase config. Running in offline mode.");
}

export { auth, db };

export const loginAnonymously = async () => {
  if (!auth) return null;
  try {
    const userCredential = await signInAnonymously(auth);
    return userCredential.user;
  } catch (error) {
    console.error("Error signing in anonymously:", error);
    return null;
  }
};

export const saveScore = async (userId: string, score: number) => {
  if (!db) return;
  try {
    await addDoc(collection(db, 'leaderboard'), {
      userId,
      score,
      timestamp: new Date()
    });
  } catch (error) {
    console.error("Error saving score:", error);
  }
};

export const getLeaderboard = async () => {
  if (!db) return [];
  try {
    const q = query(collection(db, 'leaderboard'), orderBy('score', 'desc'), limit(10));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data());
  } catch (error) {
    console.error("Error getting leaderboard:", error);
    return [];
  }
};
