import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('splitpal.db');

export const initDatabase = () => {
  try {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT,
        displayName TEXT,
        photoURL TEXT,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT,
        createdBy TEXT,
        createdAt TEXT,
        totalExpense REAL,
        members TEXT, -- JSON string of member IDs
        synced INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT,
        description TEXT,
        amount REAL,
        payerId TEXT,
        splitType TEXT,
        splitDetails TEXT, -- JSON string
        category TEXT, -- Added category column
        createdAt TEXT,
        synced INTEGER DEFAULT 0,
        FOREIGN KEY (groupId) REFERENCES groups (id)
      );

      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT,
        message TEXT,
        type TEXT, -- 'EXPENSE', 'MEMBER', 'GROUP'
        createdBy TEXT,
        createdAt TEXT,
        synced INTEGER DEFAULT 0,
        FOREIGN KEY (groupId) REFERENCES groups (id)
      );

      CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT, -- 'CREATE', 'UPDATE', 'DELETE'
        collection TEXT,
        docId TEXT,
        data TEXT, -- JSON string
        timestamp INTEGER
      );

      CREATE TABLE IF NOT EXISTS recurring_expenses (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT,
        description TEXT,
        amount REAL,
        payerId TEXT,
        splitType TEXT,
        splitDetails TEXT, -- JSON string
        category TEXT, -- Added category column
        frequency TEXT, -- 'DAILY', 'WEEKLY', 'MONTHLY'
        nextDueDate TEXT, -- ISO Date string
        createdAt TEXT,
        synced INTEGER DEFAULT 0,
        FOREIGN KEY (groupId) REFERENCES groups (id)
      );

      CREATE TABLE IF NOT EXISTS friends (
        id TEXT PRIMARY KEY NOT NULL,
        userId TEXT,
        friendId TEXT,
        status TEXT DEFAULT 'accepted',
        createdAt TEXT,
        synced INTEGER DEFAULT 0,
        FOREIGN KEY (userId) REFERENCES users (id),
        FOREIGN KEY (friendId) REFERENCES users (id)
      );
    `);

    // Migration for displayName
    try {
      db.execSync('ALTER TABLE users ADD COLUMN displayName TEXT;');
      console.log('Migrated users table: Added displayName column');
    } catch (e) {
      // Column likely exists, ignore error
    }

    // Migration for photoURL
    try {
      db.execSync('ALTER TABLE users ADD COLUMN photoURL TEXT;');
      console.log('Migrated users table: Added photoURL column');
    } catch (e) {
      // Column likely exists, ignore error
    }

    // Migration for category in expenses
    try {
      db.execSync('ALTER TABLE expenses ADD COLUMN category TEXT;');
      console.log('Migrated expenses table: Added category column');
    } catch (e) {
      // Column likely exists, ignore error
    }

    // Migration for category in recurring_expenses
    try {
      db.execSync('ALTER TABLE recurring_expenses ADD COLUMN category TEXT;');
      console.log('Migrated recurring_expenses table: Added category column');
    } catch (e) {
      // Column likely exists, ignore error
    }

    // Migration for phoneNumber
    try {
      db.execSync('ALTER TABLE users ADD COLUMN phoneNumber TEXT;');
      console.log('Migrated users table: Added phoneNumber column');
    } catch (e) {
      // Column likely exists, ignore error
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

export const getDB = () => db;
