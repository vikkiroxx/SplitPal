import React, { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInAnonymously, deleteUser, updateProfile } from 'firebase/auth';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { startSync } from '../services/SyncService';
import { getDB } from '../database/db';
import { registerForPushNotificationsAsync } from '../services/NotificationService';
import { updateDoc } from 'firebase/firestore';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const localDB = getDB();



    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                // Ensure user exists in local DB
                try {
                    const email = user.email || 'Guest';
                    const displayName = user.displayName || null;

                    localDB.runSync(
                        'INSERT OR REPLACE INTO users (id, email, displayName, createdAt) VALUES (?, ?, ?, ?)',
                        [user.uid, email, displayName, new Date().toISOString()]
                    );

                    // Register for Push Notifications
                    const token = await registerForPushNotificationsAsync();
                    if (token) {
                        // Update user document in Firestore with the token
                        // We use updateDoc (or setDoc with merge) to avoid overwriting other fields
                        const userRef = doc(db, 'users', user.uid);
                        // We need to check if doc exists first or use setDoc with merge: true
                        await setDoc(userRef, { pushToken: token }, { merge: true });
                        console.log("Push Token saved to Firestore:", token);
                    }

                } catch (e) {
                    console.error("Error handling auth state change:", e);
                }
            }
            setUser(user);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    useEffect(() => {
        let stopSync;
        if (user) {
            stopSync = startSync(user.uid);
        }
        return () => {
            if (stopSync) stopSync();
        };
    }, [user]);

    const login = async (email, password) => {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return cred;
    };

    const signup = async (email, password, fullName) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const createdAt = new Date();

        // Update Auth Profile
        await updateProfile(userCredential.user, {
            displayName: fullName
        });
        // Create user document in Firestore
        await setDoc(doc(db, 'users', userCredential.user.uid), {
            email: email,
            displayName: fullName,
            createdAt: createdAt,
        });

        // Cache locally immediately
        localDB.runSync(
            'INSERT OR REPLACE INTO users (id, email, displayName, createdAt) VALUES (?, ?, ?, ?)',
            [userCredential.user.uid, email, fullName, createdAt.toISOString()]
        );

        return userCredential;
    };

    const guestLogin = () => {
        return signInAnonymously(auth);
    };

    const logout = () => {
        return signOut(auth);
    };

    const deleteAccount = async () => {
        if (user) {
            // Delete from Firestore users collection
            await deleteDoc(doc(db, 'users', user.uid));
            // Delete from Authentication
            await deleteUser(user);
        }
    };

    const updateUserProfile = async (displayName, photoURL) => {
        if (user) {
            // 1. Update Auth Profile
            await updateProfile(user, {
                displayName: displayName
                // photoURL: photoURL // Skip updating Auth photoURL as it's too long for Base64
            });

            // 2. Update Firestore
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: displayName,
                photoURL: photoURL
            });

            // 3. Update Local DB
            localDB.runSync(
                'UPDATE users SET displayName = ?, photoURL = ? WHERE id = ?',
                [displayName, photoURL, user.uid]
            );

            // Force refresh user state to reflect changes immediately
            setUser({ ...user, displayName, photoURL });
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, signup, guestLogin, logout, deleteAccount, updateUserProfile, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
