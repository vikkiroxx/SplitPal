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


                    // 1. Fetch latest user details from Local DB to ensure we have phoneNumber/photoURL
                    const localUser = localDB.getFirstSync('SELECT * FROM users WHERE id = ?', [user.uid]);

                    // 2. Insert or Update if missing (or just update last seen)
                    // We prioritize what's in local DB if it exists, otherwise use Auth provider data
                    const finalEmail = localUser?.email || email;
                    const finalDisplayName = localUser?.displayName || displayName;
                    const finalPhotoURL = localUser?.photoURL || user.photoURL;
                    const finalPhoneNumber = localUser?.phoneNumber || user.phoneNumber;

                    // If we didn't have a local user, or we want to ensure it's up to date with basic auth info
                    localDB.runSync(
                        'INSERT OR REPLACE INTO users (id, email, displayName, photoURL, phoneNumber, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
                        [user.uid, finalEmail, finalDisplayName, finalPhotoURL, finalPhoneNumber, localUser?.createdAt || new Date().toISOString()]
                    );

                    // 3. Register for Push Notifications
                    const token = await registerForPushNotificationsAsync();
                    if (token) {
                        const userRef = doc(db, 'users', user.uid);
                        await setDoc(userRef, { pushToken: token }, { merge: true });
                        console.log("Push Token saved to Firestore:", token);
                    }

                    // 4. Merge local data into the User object for the app state
                    // This ensures the UI sees the stored phone number immediately
                    const mergedUser = {
                        ...user,
                        displayName: finalDisplayName,
                        photoURL: finalPhotoURL,
                        phoneNumber: finalPhoneNumber,
                        email: finalEmail
                    };
                    setUser(mergedUser);
                    setLoading(false);
                    return; // Return early because we set user manually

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
            if (auth.currentUser) {
                await deleteUser(auth.currentUser);
            }
        }
    };

    const updateUserProfile = async (displayName, photoURL, phoneNumber) => {
        if (user && auth.currentUser) {
            // 1. Update Auth Profile (Phone number is not directly updatable in Auth profile this way usually, but we store in Firestore)
            await updateProfile(auth.currentUser, {
                displayName: displayName
                // photoURL: photoURL // Skip updating Auth photoURL as it's too long for Base64
            });

            // 2. Update Firestore
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: displayName,
                photoURL: photoURL,
                phoneNumber: phoneNumber
            });

            // 3. Update Local DB
            localDB.runSync(
                'UPDATE users SET displayName = ?, photoURL = ?, phoneNumber = ? WHERE id = ?',
                [displayName, photoURL, phoneNumber, user.uid]
            );

            // Force refresh user state to reflect changes immediately
            setUser({ ...user, displayName, photoURL, phoneNumber });
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, signup, guestLogin, logout, deleteAccount, updateUserProfile, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
