import { collection, addDoc, getDocs, query, where, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config'; // Firestore
import { getDB } from '../database/db'; // SQLite
import { getAuth } from 'firebase/auth'; // For getting current user ID

const localDB = getDB();

export const addFriend = async (emailOrPhone) => {
    // 1. Search for user in Firestore (users collection)
    const usersRef = collection(db, 'users');
    let q = query(usersRef, where('email', '==', emailOrPhone));
    let querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        // Try phone number
        q = query(usersRef, where('phoneNumber', '==', emailOrPhone));
        querySnapshot = await getDocs(q);
    }

    if (querySnapshot.empty) {
        throw new Error('User not found on SplitPal');
    }

    const friendDoc = querySnapshot.docs[0];
    const friendData = friendDoc.data();
    const friendId = friendDoc.id;
    const auth = getAuth();
    const currentUserId = auth.currentUser.uid;

    if (friendId === currentUserId) {
        throw new Error('You cannot add yourself as a friend');
    }

    // 2. Check if already friends (Local DB check is faster)
    // For simplicity, we'll just check if exists in 'friends' table
    try {
        const existing = localDB.getAllSync('SELECT * FROM friends WHERE userId = ? AND friendId = ?', [currentUserId, friendId]);
        if (existing.length > 0) {
            throw new Error('User is already your friend');
        }
    } catch (e) {
        console.log("Error checking existing friend:", e);
    }

    // 3. Add to 'friends' table locally
    const id = `${currentUserId}_${friendId}`;
    const createdAt = new Date().toISOString();

    try {
        localDB.runSync(
            'INSERT INTO friends (id, userId, friendId, status, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?)',
            [id, currentUserId, friendId, 'accepted', createdAt, 0]
        );

        // Also ensure the user details are cached in 'users' table if not already
        // This might be redundant if we sync users elsewhere, but safer
        try {
            localDB.runSync(
                'INSERT OR IGNORE INTO users (id, email, displayName, photoURL, phoneNumber) VALUES (?, ?, ?, ?, ?)',
                [friendId, friendData.email, friendData.displayName, friendData.photoURL, friendData.phoneNumber]
            );
        } catch (e) {
            console.log("Error inserting friend user details:", e);
        }

    } catch (e) {
        console.error("Error adding friend locally:", e);
        throw new Error('Failed to add friend locally');
    }

    // 4. Ideally sync with Firestore 'friends' subcollection or main collection
    // For now, we'll implement local-first. sync_queue should handle it if we add it there.
    // TODO: Add to sync_queue

    return { ...friendData, id: friendId };
};

export const getFriends = () => {
    const auth = getAuth();
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) return [];

    try {
        // Join with users table to get details
        const friends = localDB.getAllSync(`
            SELECT f.*, u.displayName, u.email, u.photoURL, u.phoneNumber 
            FROM friends f
            JOIN users u ON f.friendId = u.id
            WHERE f.userId = ?
        `, [currentUserId]);
        return friends;
    } catch (e) {
        console.error("Error getting friends:", e);
        return [];
    }
};

export const getFriendBalance = (friendId) => {
    const auth = getAuth();
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) return 0;

    // Calculate balance logic
    // + Amount I paid for them
    // - Amount they paid for me

    // 1. Expenses I paid, split involving them
    // We need to query expenses where (payerId = ME and splitDetails includes FRIEND)
    // OR (payerId = FRIEND and splitDetails includes ME)

    let balance = 0;

    try {
        // This is a naive implementation. Optimally we rely on a pre-calculated cache or optimized query.
        // For now, fetch relevant expenses.

        // Expenses involving both users.
        // Since sqlite doesn't support easy JSON parsing in older versions, we fetch all and filter in JS?
        // Actually, we can fetch all expenses where payerId is either me or friend.

        const expenses = localDB.getAllSync(`
            SELECT * FROM expenses 
            WHERE payerId = ? OR payerId = ?
        `, [currentUserId, friendId]);

        expenses.forEach(expense => {
            const splitDetails = JSON.parse(expense.splitDetails);

            // Case 1: I paid
            if (expense.payerId === currentUserId) {
                // Check if friend owes me
                if (splitDetails[friendId]) {
                    balance += parseFloat(splitDetails[friendId]);
                }
            }

            // Case 2: Friend paid
            if (expense.payerId === friendId) {
                // Check if I owe them
                if (splitDetails[currentUserId]) {
                    balance -= parseFloat(splitDetails[currentUserId]);
                }
            }
        });

    } catch (e) {
        console.error("Error calculating balance:", e);
    }

    return balance;
};
