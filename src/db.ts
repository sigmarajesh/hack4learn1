import { BlogPost, User, Comment, ActivityLog, SystemAnalytics } from './types';
import { INITIAL_USERS, INITIAL_POSTS, INITIAL_COMMENTS, INITIAL_LOGS } from './data';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  writeBatch,
  deleteDoc
} from 'firebase/firestore';
import { db } from './firebase';

const STORAGE_KEYS = {
  USERS: 'h4l_users_v1',
  POSTS: 'h4l_posts_v1',
  COMMENTS: 'h4l_comments_v1',
  LOGS: 'h4l_logs_v1',
  CURRENT_USER: 'h4l_current_user_v1',
};

// React subscriber mechanism for async state hydration
type SyncCallback = () => void;
const listeners = new Set<SyncCallback>();

export function subscribeToSync(cb: SyncCallback) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifySyncFinished() {
  listeners.forEach(cb => cb());
}

// Background Firestore Synchronization Engine
export async function syncWithFirestore() {
  console.log("[Firestore Sync] Hydrating application schema from Cloud Firestore...");
  let usersOk = false;
  let postsOk = false;
  let commentsOk = false;
  let logsOk = false;

  // 1. Sync Users
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    if (usersSnap.empty) {
      console.log("[Firestore Sync] Remote Firestore 'users' collection is empty. Purging & seeding initial data...");
      const batch = writeBatch(db);
      INITIAL_USERS.forEach(user => {
        batch.set(doc(db, 'users', user.id), user);
      });
      await batch.commit();
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    } else {
      const remoteUsers: User[] = [];
      usersSnap.forEach(docSnap => {
        remoteUsers.push(docSnap.data() as User);
      });
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(remoteUsers));
    }
    usersOk = true;
  } catch (err) {
    console.error("[Firestore Sync] Failed to sync 'users' collection:", err);
  }

  // 2. Sync Posts
  try {
    const postsSnap = await getDocs(collection(db, 'posts'));
    if (postsSnap.empty) {
      console.log("[Firestore Sync] Remote Firestore 'posts' collection is empty. Seeding initial posts...");
      const batch = writeBatch(db);
      INITIAL_POSTS.forEach(post => {
        batch.set(doc(db, 'posts', post.id), post);
      });
      await batch.commit();
      localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(INITIAL_POSTS));
    } else {
      const remotePosts: BlogPost[] = [];
      postsSnap.forEach(docSnap => {
        remotePosts.push(docSnap.data() as BlogPost);
      });
      localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(remotePosts));
    }
    postsOk = true;
  } catch (err) {
    console.error("[Firestore Sync] Failed to sync 'posts' collection:", err);
  }

  // 3. Sync Comments
  try {
    const commentsSnap = await getDocs(collection(db, 'comments'));
    if (commentsSnap.empty) {
      console.log("[Firestore Sync] Remote Firestore 'comments' collection is empty. Seeding initial comments...");
      const batch = writeBatch(db);
      INITIAL_COMMENTS.forEach(comment => {
        batch.set(doc(db, 'comments', comment.id), comment);
      });
      await batch.commit();
      localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(INITIAL_COMMENTS));
    } else {
      const remoteComments: Comment[] = [];
      commentsSnap.forEach(docSnap => {
        remoteComments.push(docSnap.data() as Comment);
      });
      localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(remoteComments));
    }
    commentsOk = true;
  } catch (err) {
    console.error("[Firestore Sync] Failed to sync 'comments' collection:", err);
  }

  // 4. Sync Logs
  try {
    const logsSnap = await getDocs(collection(db, 'logs'));
    if (logsSnap.empty) {
      console.log("[Firestore Sync] Remote Firestore 'logs' collection is empty. Seeding initial logs...");
      const batch = writeBatch(db);
      INITIAL_LOGS.forEach(log => {
        batch.set(doc(db, 'logs', log.id), log);
      });
      await batch.commit();
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(INITIAL_LOGS));
    } else {
      const remoteLogs: ActivityLog[] = [];
      logsSnap.forEach(docSnap => {
        remoteLogs.push(docSnap.data() as ActivityLog);
      });
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(remoteLogs));
    }
    logsOk = true;
  } catch (err) {
    console.error("[Firestore Sync] Failed to sync 'logs' collection:", err);
  }

  console.log(`[Firestore Sync] Resilient Sync Status: Users: ${usersOk}, Posts: ${postsOk}, Comments: ${commentsOk}, Logs: ${logsOk}`);
  notifySyncFinished();
}

// Force Seed / Re-push all local data to Cloud Firestore to build schemas instantly
export async function forcePushAllToFirestore() {
  console.log("[Firestore] Manually forcing push of all local data to Cloud Firestore...");
  
  // 1. Force write Users
  const users = getStoredUsers();
  for (const user of users) {
    await setDoc(doc(db, 'users', user.id), user);
  }

  // 2. Force write Posts
  const posts = getStoredPosts();
  for (const post of posts) {
    await setDoc(doc(db, 'posts', post.id), post);
  }

  // 3. Force write Comments
  const comments = getStoredComments();
  for (const comment of comments) {
    await setDoc(doc(db, 'comments', comment.id), comment);
  }

  // 4. Force write Logs
  const logs = getStoredLogs();
  for (const log of logs) {
    await setDoc(doc(db, 'logs', log.id), log);
  }

  console.log("[Firestore] Force-push completed. All collections created with complete columns.");
}

export interface DiagnosticProgress {
  step: 'test_write' | 'seed_users' | 'seed_posts' | 'seed_comments' | 'seed_logs' | 'completed';
  status: 'idle' | 'running' | 'success' | 'error';
  message: string;
  count?: number;
  error?: string;
}

export async function runFirestoreDiagnosticAndSeed(onProgress: (p: DiagnosticProgress) => void) {
  const steps = {
    test_write: { step: 'test_write', status: 'running', message: 'Testing Firestore write permissions...' } as DiagnosticProgress,
    seed_users: { step: 'seed_users', status: 'idle', message: 'Seeding users collection...' } as DiagnosticProgress,
    seed_posts: { step: 'seed_posts', status: 'idle', message: 'Seeding posts collection...' } as DiagnosticProgress,
    seed_comments: { step: 'seed_comments', status: 'idle', message: 'Seeding comments collection...' } as DiagnosticProgress,
    seed_logs: { step: 'seed_logs', status: 'idle', message: 'Seeding logs collection...' } as DiagnosticProgress,
    completed: { step: 'completed', status: 'idle', message: 'Synchronization process complete.' } as DiagnosticProgress
  };

  // 1. Diagnostics (Test Write)
  onProgress(steps.test_write);
  const testDocId = `test-${Date.now()}`;
  const testDocRef = doc(db, '_test_connection', testDocId);
  try {
    // Attempt write
    await setDoc(testDocRef, { test: true, timestamp: Date.now() });
    // Attempt clean up
    try {
      await deleteDoc(testDocRef);
    } catch (e) {
      console.warn("Cleanup of test doc failed: ", e);
    }
    steps.test_write.status = 'success';
    steps.test_write.message = 'Firestore database verified! Read & write access is successfully active.';
    onProgress({ ...steps.test_write });
  } catch (err: any) {
    steps.test_write.status = 'error';
    steps.test_write.message = 'Connection tests failed! Cloud Firestore security rules are preventing write access.';
    steps.test_write.error = err?.message || String(err);
    onProgress({ ...steps.test_write });
    throw err; // Stop seeding if permission denied
  }

  // 2. Seed Users
  steps.seed_users.status = 'running';
  onProgress(steps.seed_users);
  try {
    const users = getStoredUsers();
    for (const u of users) {
      await setDoc(doc(db, 'users', u.id), u);
    }
    steps.seed_users.status = 'success';
    steps.seed_users.message = `Successfully pushed ${users.length} user records with separate columns.`;
    steps.seed_users.count = users.length;
    onProgress({ ...steps.seed_users });
  } catch (err: any) {
    steps.seed_users.status = 'error';
    steps.seed_users.message = 'Failed to seed users collection.';
    steps.seed_users.error = err?.message || String(err);
    onProgress({ ...steps.seed_users });
    throw err;
  }

  // 3. Seed Posts
  steps.seed_posts.status = 'running';
  onProgress(steps.seed_posts);
  try {
    const posts = getStoredPosts();
    for (const p of posts) {
      await setDoc(doc(db, 'posts', p.id), p);
    }
    steps.seed_posts.status = 'success';
    steps.seed_posts.message = `Successfully pushed ${posts.length} post records with separate columns.`;
    steps.seed_posts.count = posts.length;
    onProgress({ ...steps.seed_posts });
  } catch (err: any) {
    steps.seed_posts.status = 'error';
    steps.seed_posts.message = 'Failed to seed posts collection.';
    steps.seed_posts.error = err?.message || String(err);
    onProgress({ ...steps.seed_posts });
    throw err;
  }

  // 4. Seed Comments
  steps.seed_comments.status = 'running';
  onProgress(steps.seed_comments);
  try {
    const comments = getStoredComments();
    for (const c of comments) {
      await setDoc(doc(db, 'comments', c.id), c);
    }
    steps.seed_comments.status = 'success';
    steps.seed_comments.message = `Successfully pushed ${comments.length} comment records with separate columns.`;
    steps.seed_comments.count = comments.length;
    onProgress({ ...steps.seed_comments });
  } catch (err: any) {
    steps.seed_comments.status = 'error';
    steps.seed_comments.message = 'Failed to seed comments collection.';
    steps.seed_comments.error = err?.message || String(err);
    onProgress({ ...steps.seed_comments });
    throw err;
  }

  // 5. Seed Logs
  steps.seed_logs.status = 'running';
  onProgress(steps.seed_logs);
  try {
    const logs = getStoredLogs();
    for (const l of logs) {
      await setDoc(doc(db, 'logs', l.id), l);
    }
    steps.seed_logs.status = 'success';
    steps.seed_logs.message = `Successfully pushed ${logs.length} activity audit log entries.`;
    steps.seed_logs.count = logs.length;
    onProgress({ ...steps.seed_logs });
  } catch (err: any) {
    steps.seed_logs.status = 'error';
    steps.seed_logs.message = 'Failed to seed logs collection.';
    steps.seed_logs.error = err?.message || String(err);
    onProgress({ ...steps.seed_logs });
    throw err;
  }

  // 6. Complete
  steps.completed.status = 'success';
  steps.completed.message = 'All collections initialized & fully updated on Cloud Firestore!';
  onProgress(steps.completed);
}

// Local storage wrappers with concurrent Firestore saving
export function getStoredUsers(): User[] {
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    return INITIAL_USERS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_USERS;
  }
}

export function saveStoredUsers(users: User[]) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  // Write to Firestore asynchronously
  users.forEach(async (user) => {
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (err) {
      console.error(`[Firestore] Failed to save user ${user.id}:`, err);
    }
  });
}

export function getStoredPosts(): BlogPost[] {
  const data = localStorage.getItem(STORAGE_KEYS.POSTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(INITIAL_POSTS));
    return INITIAL_POSTS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_POSTS;
  }
}

export function saveStoredPosts(posts: BlogPost[]) {
  localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
  // Write to Firestore asynchronously
  posts.forEach(async (post) => {
    try {
      await setDoc(doc(db, 'posts', post.id), post);
    } catch (err) {
      console.error(`[Firestore] Failed to save post ${post.id}:`, err);
    }
  });
}

export function getStoredComments(): Comment[] {
  const data = localStorage.getItem(STORAGE_KEYS.COMMENTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(INITIAL_COMMENTS));
    return INITIAL_COMMENTS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_COMMENTS;
  }
}

export function saveStoredComments(comments: Comment[]) {
  localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(comments));
  // Write to Firestore asynchronously
  comments.forEach(async (comment) => {
    try {
      await setDoc(doc(db, 'comments', comment.id), comment);
    } catch (err) {
      console.error(`[Firestore] Failed to save comment ${comment.id}:`, err);
    }
  });
}

export function getStoredLogs(): ActivityLog[] {
  const data = localStorage.getItem(STORAGE_KEYS.LOGS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(INITIAL_LOGS));
    return INITIAL_LOGS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_LOGS;
  }
}

export function saveStoredLogs(logs: ActivityLog[]) {
  localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  // Write to Firestore asynchronously
  logs.forEach(async (log) => {
    try {
      await setDoc(doc(db, 'logs', log.id), log);
    } catch (err) {
      console.error(`[Firestore] Failed to save log ${log.id}:`, err);
    }
  });
}

export function getCurrentUser(): User | null {
  const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    const allUsers = getStoredUsers();
    const found = allUsers.find(u => u.id === parsed.id);
    if (found && !found.suspended) {
      return found;
    }
    if (found?.suspended) {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      return null;
    }
    return parsed;
  } catch (e) {
    return null;
  }
}

export function setCurrentUser(user: User | null) {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

export function addLogEntry(action: string, details: string, email: string) {
  const logs = getStoredLogs();
  const formatTime = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  };

  const newLog: ActivityLog = {
    id: `log-${Date.now()}`,
    action,
    details,
    timestamp: formatTime(),
    userEmail: email,
  };
  saveStoredLogs([newLog, ...logs]);
}

export function incrementPostViews(postId: string) {
  const posts = getStoredPosts();
  const idx = posts.findIndex(p => p.id === postId);
  if (idx !== -1) {
    posts[idx].views += 1;
    saveStoredPosts(posts);
  }
}

export function getSystemAnalytics(): SystemAnalytics {
  const posts = getStoredPosts();
  const comments = getStoredComments();
  const users = getStoredUsers();

  const totalViews = posts.reduce((acc, p) => acc + p.views, 0);
  const totalPosts = posts.length;
  const activeUsers = users.filter(u => !u.suspended).length;
  const commentCount = comments.length;

  const catColorMap = {
    WEB_SEC: { name: 'Web Security', color: '#00e5ff' },
    REVERSE: { name: 'Reverse Engineering', color: '#00ff66' },
    PENTEST: { name: 'Penetration Testing', color: '#ffaa00' },
    BLUE_TEAM: { name: 'Incident Tracing', color: '#3b82f6' },
    MALWARE: { name: 'Malware Analysis', color: '#ff0055' },
  };

  const distributions = Object.keys(catColorMap).map(key => {
    const categoryKey = key as keyof typeof catColorMap;
    const count = posts.filter(p => p.category === categoryKey).length;
    return {
      name: catColorMap[categoryKey].name,
      value: count,
      color: catColorMap[categoryKey].color,
    };
  });

  const viewsHistory = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    return {
      date: dayName,
      value: Math.floor(Math.random() * 200) + 120 + i * 40,
    };
  });

  return {
    totalViews,
    totalPosts,
    activeUsers,
    commentCount,
    categoryDistribution: distributions,
    viewsHistory,
  };
}
