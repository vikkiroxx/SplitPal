import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDeHtxwWFXGBuiF50X_LKfJhn7u4qHLR20",
  authDomain: "splitpal-vikki-28.firebaseapp.com",
  projectId: "splitpal-vikki-28",
  storageBucket: "splitpal-vikki-28.firebasestorage.app",
  messagingSenderId: "835596651415",
  appId: "1:835596651415:web:db25948abdf868e86312d2",
  measurementId: "G-BFTD8JZ39T"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
export const db = getFirestore(app);
export const storage = getStorage(app);
