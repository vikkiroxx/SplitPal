import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

export const getUserData = async (userId) => {
    try {
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
            return userDoc.data();
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error fetching user data:", error);
        return null;
    }
};

export const getUserPushToken = async (userId) => {
    const userData = await getUserData(userId);
    return userData?.pushToken || null;
};
