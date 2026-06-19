import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield, Terminal as TerminalIcon, Search, Filter, BookOpen, User as UserIcon, LogIn, LogOut, Code, AlertTriangle, Key, Mail, MessageSquare, ThumbsUp, HelpCircle, FileText, Send, Award, Compass, ArrowRight, UserPlus, Sparkles, Database, Plus, CheckCircle, Smartphone, Monitor, Info, Layers, Chrome, Menu, X
} from 'lucide-react';

import MatrixBackground from './components/MatrixBackground';
import Terminal from './components/Terminal';
import BlogCard, { CATEGORY_METADATA } from './components/BlogCard';
import AdminDashboard from './components/AdminDashboard';
import MarkdownRenderer from './components/MarkdownRenderer';
import LabsView from './components/LabsView';
import NetworkHoneypot from './components/NetworkHoneypot';
import AIAssistant from './components/AIAssistant';
import HackerDailyIntel from './components/HackerDailyIntel';

import { BlogPost, User, Comment, BlogCategory } from './types';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from './firebase';
import {
  getStoredPosts, saveStoredPosts, incrementPostViews,
  getStoredUsers, getCurrentUser, setCurrentUser, saveStoredUsers,
  getStoredComments, saveStoredComments,
  addLogEntry, syncWithFirestore, subscribeToSync
} from './db';

export default function App() {
  // Navigation Routing States
  const [currentView, setCurrentView] = useState<'home' | 'blog_listing' | 'blog_detail' | 'profile' | 'about' | 'contact' | 'login' | 'signup' | 'admin' | 'labs'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Data State
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [currentUser, setCurrentUserObj] = useState<User | null>(null);
  
  // Active selected post for blog_detail view
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  // Search & Filters on Blog Listing Page
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory | 'ALL'>('ALL');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Gamified CTF shell widget state
  const [ctfAnswer, setCtfAnswer] = useState('');
  const [ctfSolved, setCtfSolved] = useState(false);
  const [ctfError, setCtfError] = useState(false);

  // Comment Creation States on Blog Detail Page
  const [newCommentContent, setNewCommentContent] = useState('');
  const [commentNotice, setCommentNotice] = useState<string | null>(null);

  // Profile editing inputs
  const [profileUsername, setProfileUsername] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('');

  // Authentication Fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(text);
    setTimeout(() => {
      setCopiedUrl(null);
    }, 2000);
  };

  // Contact form submission
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  // Initial Boot loader
  useEffect(() => {
    setAllPosts(getStoredPosts());
    setAllComments(getStoredComments());
    
    const user = getCurrentUser();
    if (user) {
      setCurrentUserObj(user);
      setProfileUsername(user.username);
      setProfileAvatar(user.avatar);
    }

    // Subscribe to Firestore background synchronization updates
    const unsubscribe = subscribeToSync(() => {
      setAllPosts(getStoredPosts());
      setAllComments(getStoredComments());
      const updatedUser = getCurrentUser();
      if (updatedUser) {
        setCurrentUserObj(updatedUser);
        setProfileUsername(updatedUser.username);
        setProfileAvatar(updatedUser.avatar);
      }
    });

    // Execute background Cloud Firestore synchronization
    syncWithFirestore();

    return () => {
      unsubscribe();
    };
  }, []);

  // Reload handler from Admin Dashboard
  const handleReloadPostsFromAdmin = () => {
    setAllPosts(getStoredPosts());
    setAllComments(getStoredComments());
  };

  // Safe router navigation modifier
  const navigateTo = (view: typeof currentView, post: BlogPost | null = null) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (view === 'blog_detail' && post) {
      incrementPostViews(post.id);
      // Re-fetch latest posts sequence to keep views correct
      setAllPosts(getStoredPosts());
      setSelectedPost(post);
      localStorage.setItem('stat_blog_visited', 'true');
    }
    setCurrentView(view);
    setAuthError(null);
    setCommentNotice(null);
  };

  // Submit dynamic comment payload on article
  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newCommentContent.trim() || !selectedPost) return;

    const dbComments = getStoredComments();
    const isSpecialRole = currentUser.role === 'ADMIN' || currentUser.role === 'MODERATOR';

    const cleanComment: Comment = {
      id: `comm-${Date.now()}`,
      postId: selectedPost.id,
      userId: currentUser.id,
      username: currentUser.username,
      userRole: currentUser.role,
      userAvatar: currentUser.avatar,
      content: newCommentContent,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      approved: isSpecialRole, // Special roles pre-approved instantly
    };

    saveStoredComments([...dbComments, cleanComment]);
    setAllComments(getStoredComments());
    localStorage.setItem('stat_comment_posted', 'true');

    // Update posts total comment counter reference
    const latestPosts = getStoredPosts();
    const idx = latestPosts.findIndex(p => p.id === selectedPost.id);
    if (idx !== -1) {
      latestPosts[idx].commentsCount += 1;
      setAllPosts(latestPosts);
    }

    // Give standard comments pending alert
    if (!isSpecialRole) {
      setCommentNotice('⚡ Comment captured in firewall quarantine! Awaiting dynamic administrator validation.');
    } else {
      setCommentNotice('✓ Admin/Moderator identity validated. Comment bypasses firewall and goes live natively.');
    }

    setNewCommentContent('');
    addLogEntry('COMMENT_SUBMITTED', `User ${currentUser.username} submitted statement on "${selectedPost.title}"`, currentUser.email);
  };

  // Submit simulated CTF flag from live terminal
  const handleSolveCtf = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ctfAnswer.trim();
    if (trimmed === 'flag{H4ck_For_L34rn_1ntrus1on_Succ3ssful}' || trimmed === 'WPA3_Enterprise_Master_Key_2026') {
      setCtfSolved(true);
      setCtfError(false);
      setCtfAnswer('');
      
      // Grant reputation point reward in profile database
      if (currentUser) {
        const users = getStoredUsers();
        const updated = users.map(u => {
          if (u.id === currentUser.id) {
            return { ...u, reputation: u.reputation + 100 }; // 100 big points!
          }
          return u;
        });
        saveStoredUsers(updated);
        // Refresh local memory tracking
        const found = updated.find(u => u.id === currentUser.id);
        if (found) {
          setCurrentUser(found);
          setCurrentUserObj(found);
        }
        addLogEntry('CTF_SOLVED', `User resolved sandbox challenge code! Granted 100 RP.`, currentUser.email);
      }
    } else {
      setCtfError(true);
      setTimeout(() => setCtfError(false), 2000);
    }
  };

  // User Reputation modifier (for gamified quests & upgrades)
  const updateUserReputation = (addition: number) => {
    if (!currentUser) return;
    const users = getStoredUsers();
    const updated = users.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, reputation: Math.max(0, (u.reputation || 0) + addition) };
      }
      return u;
    });
    saveStoredUsers(updated);
    const found = updated.find(u => u.id === currentUser.id);
    if (found) {
      setCurrentUser(found);
      setCurrentUserObj(found);
    }
  };

  // Submit Contact Query
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactSubject.trim() || !contactMessage.trim()) return;
    setContactSuccess(true);
    setTimeout(() => {
      setContactSuccess(false);
      setContactSubject('');
      setContactMessage('');
    }, 4000);
  };

  // Authenticate user check logs
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setAuthError('Compliance Failure: Credentials cannot display null space.');
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      const firebaseUser = userCredential.user;
      const users = getStoredUsers();
         // Find if this user already exists in local registry (meaning role/reputation are saved)
      let target = users.find(u => u.email.toLowerCase() === loginEmail.toLowerCase());
      if (!target) {
        // If not, auto-create user record in local registry so role/reputation management is intact
        target = {
          id: firebaseUser.uid,
          username: loginEmail.split('@')[0],
          email: loginEmail,
          role: loginEmail.toLowerCase() === 'rajeshrangeela2005rr@gmail.com' ? 'ADMIN' : (loginEmail.toLowerCase() === 'mod@hack4learn.io' ? 'MODERATOR' : 'STUDENT'),
          avatar: `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120`,
          joinedDate: new Date().toISOString().split('T')[0],
          reputation: 50,
          articlesRead: [],
          likedArticles: [],
          commentsCount: 0,
        };
        saveStoredUsers([...users, target]);
      } else {
        // Sync local user id and force ADMIN role if rajeshrangeela2005rr@gmail.com is signing in
        let changed = false;
        if (target.id !== firebaseUser.uid) {
          target.id = firebaseUser.uid;
          changed = true;
        }
        if (loginEmail.toLowerCase() === 'rajeshrangeela2005rr@gmail.com' && target.role !== 'ADMIN') {
          target.role = 'ADMIN';
          changed = true;
        }
        if (changed) {
          saveStoredUsers(users);
        }
      }

      if (target.suspended) {
        setAuthError('CRITICAL_DENY: Your access credentials have been suspended by system administrator directives.');
        await signOut(auth);
        return;
      }

      // Capture standard matching prebuilts or register inputs
      setCurrentUser(target);
      setCurrentUserObj(target);
      setProfileUsername(target.username);
      setProfileAvatar(target.avatar);
      
      addLogEntry('USER_LOGIN', `User session initiated for handle: ${target.username} (Firebase Auth)`, target.email);
      navigateTo('home');
      setLoginEmail('');
      setLoginPassword('');
    } catch (error: any) {
      console.error("Firebase Login Error", error);
      let errMsg = 'Authentication Error: Registry failed to verify the supplied handle.';
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errMsg = 'Authentication Error: Invalid login credentials.';
      } else if (error.code === 'auth/user-not-found') {
        errMsg = 'Authentication Error: User handle not found.';
      } else if (error.message) {
        errMsg = `Authentication Error: ${error.message}`;
      }
      setAuthError(errMsg);
    }
  };

  // Trigger registration user handle
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!signupUsername.trim() || !signupEmail.trim() || !signupPassword.trim()) {
      setAuthError('Compliance Failure: Inputs cannot display null space.');
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, signupEmail, signupPassword);
      const firebaseUser = userCredential.user;
      const currentUsers = getStoredUsers();

      // Check if user already exists locally by email
      const existingIdx = currentUsers.findIndex(u => u.email.toLowerCase() === signupEmail.toLowerCase());
      let newUser: User;

      if (existingIdx !== -1) {
        // Update their local ID and username if applicable
        currentUsers[existingIdx].id = firebaseUser.uid;
        currentUsers[existingIdx].username = signupUsername;
        newUser = currentUsers[existingIdx];
        saveStoredUsers(currentUsers);
      } else {
        newUser = {
          id: firebaseUser.uid,
          username: signupUsername,
          email: signupEmail,
          role: signupEmail.toLowerCase() === 'rajeshrangeela2005rr@gmail.com' ? 'ADMIN' : (signupEmail.toLowerCase() === 'mod@hack4learn.io' ? 'MODERATOR' : 'STUDENT'),
          avatar: `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120`, // cool random default
          joinedDate: new Date().toISOString().split('T')[0],
          reputation: 50, // standard welcoming score
          articlesRead: [],
          likedArticles: [],
          commentsCount: 0,
        };
        saveStoredUsers([...currentUsers, newUser]);
      }

      setCurrentUser(newUser);
      setCurrentUserObj(newUser);
      setProfileUsername(newUser.username);
      setProfileAvatar(newUser.avatar);

      addLogEntry('USER_REGISTERED', `New cybersecurity user account created: ${signupUsername} (Firebase Auth)`, signupEmail);
      navigateTo('home');
      setSignupUsername('');
      setSignupEmail('');
      setSignupPassword('');
    } catch (error: any) {
      console.error("Firebase Signup Error", error);
      let errMsg = 'Registry Error: Supplied email channel coordinates already claim identity.';
      if (error.code === 'auth/email-already-in-use') {
        errMsg = 'Registry Error: This email address is already registered in Firebase.';
      } else if (error.code === 'auth/weak-password') {
        errMsg = 'Registry Error: Password must be at least 6 characters.';
      } else if (error.code === 'auth/invalid-email') {
        errMsg = 'Registry Error: Please enter a valid email address.';
      } else if (error.message) {
        errMsg = `Registry Error: ${error.message}`;
      }
      setAuthError(errMsg);
    }
  };

  // Google Authentication handler
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;
      
      if (!firebaseUser.email) {
        setAuthError('Registry Error: No email address returned from Google account.');
        return;
      }

      const users = getStoredUsers();
      
      // Check if user already exists in local storage by email
      let target = users.find(u => u.email.toLowerCase() === firebaseUser.email!.toLowerCase());
      if (!target) {
        // Auto-create user record in local registry
        target = {
          id: firebaseUser.uid,
          username: firebaseUser.displayName || firebaseUser.email.split('@')[0] || 'GoogleUser',
          email: firebaseUser.email,
          role: firebaseUser.email.toLowerCase() === 'rajeshrangeela2005rr@gmail.com' ? 'ADMIN' : 'STUDENT',
          avatar: firebaseUser.photoURL || `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120`,
          joinedDate: new Date().toISOString().split('T')[0],
          reputation: 50,
          articlesRead: [],
          likedArticles: [],
          commentsCount: 0,
        };
        saveStoredUsers([...users, target]);
      } else {
        // Sync the ID if they were registered under local storage differently or update details
        let updated = false;
        if (target.id !== firebaseUser.uid) {
          target.id = firebaseUser.uid;
          updated = true;
        }
        if (firebaseUser.email.toLowerCase() === 'rajeshrangeela2005rr@gmail.com' && target.role !== 'ADMIN') {
          target.role = 'ADMIN';
          updated = true;
        }
        if (firebaseUser.photoURL && target.avatar.includes('unsplash')) {
          target.avatar = firebaseUser.photoURL;
          updated = true;
        }
        if (updated) {
          saveStoredUsers(users);
        }
      }

      if (target.suspended) {
        setAuthError('CRITICAL_DENY: Your access credentials have been suspended by system administrator directives.');
        await signOut(auth);
        return;
      }

      setCurrentUser(target);
      setCurrentUserObj(target);
      setProfileUsername(target.username);
      setProfileAvatar(target.avatar);
      
      addLogEntry('USER_LOGIN', `User session initiated via Google: ${target.username}`, target.email);
      navigateTo('home');
    } catch (error: any) {
      console.error("Firebase Google Auth Error", error);
      let errMsg = 'Registry Error: Failed to complete Google Authentication.';
      if (error.code === 'auth/unauthorized-domain' || (error.message && error.message.includes('unauthorized-domain'))) {
        errMsg = 'auth/unauthorized-domain';
      } else if (error.code === 'auth/popup-closed-by-user') {
        errMsg = 'Authentication canceled: Popup closed before authentication completed.';
      } else if (error.code === 'auth/blocked-by-popup-toggler') {
        errMsg = 'Authentication blocked: Please enable popups for this site.';
      } else if (error.message) {
        errMsg = `Authentication Error: ${error.message}`;
      }
      setAuthError(errMsg);
    }
  };

  // Exit profile session
  const handleLogout = async () => {
    if (currentUser) {
      addLogEntry('USER_LOGOUT', `User session closed for handle: ${currentUser.username}`, currentUser.email);
    }
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Firebase Signout Error", error);
    }
    setCurrentUser(null);
    setCurrentUserObj(null);
    navigateTo('home');
  };

  // Commit profile edits
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const allUsers = getStoredUsers();
    const updated = allUsers.map(u => {
      if (u.id === currentUser.id) {
        return {
          ...u,
          username: profileUsername,
          avatar: profileAvatar,
        };
      }
      return u;
    });

    saveStoredUsers(updated);
    const matched = updated.find(u => u.id === currentUser.id);
    if (matched) {
      setCurrentUser(matched);
      setCurrentUserObj(matched);
      alert('✓ Profile security parameters synchronized successfully.');
    }
  };

  // Fast autofill mock test profiles on auth page
  const handleAutofillCredentials = (email: string, pass: string) => {
    setLoginEmail(email);
    setLoginPassword(pass);
  };

  // Upvote/Like blog post interaction
  const handleLikePost = () => {
    if (!currentUser || !selectedPost) return;
    const dbPosts = getStoredPosts();
    const updated = dbPosts.map(p => {
      if (p.id === selectedPost.id) {
        return { ...p, likes: p.likes + 1 };
      }
      return p;
    });
    saveStoredPosts(updated);
    setAllPosts(updated);
    // Refresh detailed object
    const matched = updated.find(p => p.id === selectedPost.id);
    if (matched) setSelectedPost(matched);

    // Track like array in user profile
    const dbUsers = getStoredUsers();
    const updatedUsers = dbUsers.map(u => {
      if (u.id === currentUser.id) {
        const set = new Set([...u.likedArticles, selectedPost.id]);
        return { ...u, likedArticles: Array.from(set) };
      }
      return u;
    });
    saveStoredUsers(updatedUsers);
    
    addLogEntry('POST_UPVOTED', `User upvoted/liked blog record: "${selectedPost.title}"`, currentUser.email);
  };

  // Compile active listing filter arrays
  const filteredPosts = allPosts.filter(post => {
    if (!post.published) return false; // Filter un-published drafts
    
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'ALL' || post.category === selectedCategory;
    const matchesTag = !selectedTag || post.tags.includes(selectedTag);

    return matchesSearch && matchesCategory && matchesTag;
  });

  return (
    <div className="min-h-screen flex flex-col justify-between cyber-grid relative selection:bg-[#00ff66] selection:text-black">
      {/* Absolute Matrix Flowing Code behind header/upper banner */}
      <div className="absolute top-0 inset-x-0 h-[480px] overflow-hidden opacity-30 select-none pointer-events-none z-0">
        <MatrixBackground />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030510] via-[#030510]/80 to-transparent" />
      </div>

      {/* CORE NAVBAR PANEL */}
      <nav className="sticky top-0 z-50 bg-[#060814]/80 backdrop-blur-md border-b border-[#16224f] select-none" id="main-nav-bar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Branding Logo */}
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigateTo('home')}>
              <div className="relative">
                <Shield className="w-8 h-8 text-[#00ff66] animate-pulse" />
                <div className="absolute -inset-1 bg-[#00ff66]/20 rounded-lg blur opacity-30" />
              </div>
              <div>
                <span className="font-display font-bold text-xl tracking-wide bg-gradient-to-r from-white via-cyan-300 to-[#00ff66] bg-clip-text text-transparent">
                  Hack4Learn
                </span>
                <span className="block text-[8px] font-mono tracking-widest text-[#00e5ff] uppercase">Ethical Training Matrix</span>
              </div>
            </div>

            {/* Central Navigation Actions */}
            <div className="hidden md:flex items-center space-x-6">
              {[
                { id: 'home', label: 'Dashboard', icon: Compass },
                { id: 'labs', label: 'Security Labs', icon: TerminalIcon },
                { id: 'blog_listing', label: 'Security Writeups', icon: BookOpen },
                { id: 'about', label: 'About Agency', icon: Info },
                { id: 'contact', label: 'Contact Portal', icon: Mail }
              ].map((link, idx) => {
                const LinkIcon = link.icon;
                const isActive = currentView === link.id;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (link.id === 'blog_listing') {
                        setSelectedCategory('ALL');
                        setSelectedTag(null);
                        setSearchQuery('');
                      }
                      navigateTo(link.id as any);
                    }}
                    id={`nav-link-${link.id}`}
                    className={`flex items-center space-x-1.5 font-mono text-xs tracking-wider transition-colors uppercase ${
                      isActive ? 'text-[#00ff66] glow-green font-semibold' : 'text-gray-400 hover:text-[#00e5ff]'
                    }`}
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>{link.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Authenticated user triggers & Mobile list toggle */}
            <div className="flex items-center space-x-3">
              {currentUser ? (
                <div className="flex items-center space-x-3">
                  {currentUser.role === 'ADMIN' && (
                    <button
                      onClick={() => navigateTo('admin')}
                      id="nav-admin-console-btn"
                      className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-[#00e5ff] border border-cyan-400/30 text-xs font-mono rounded-lg transition-all"
                    >
                      <TerminalIcon className="w-3.5 h-3.5 text-[#00e5ff]" />
                      <span>CONTROL CENTRE</span>
                    </button>
                  )}
                  
                  <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigateTo('profile')} id="nav-profile-trigger">
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.username}
                      className="w-8 h-8 rounded-full border border-cyan-500/40 hover:scale-105 transition-transform"
                    />
                    <div className="hidden lg:block text-left select-none max-w-[120px]">
                      <span className="block text-xs font-semibold text-gray-200 leading-tight truncate">{currentUser.username}</span>
                      <span className="block text-[9px] font-mono text-[#00ff66] uppercase">{currentUser.role}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateTo('login')}
                    id="nav-signin-btn"
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-[#16224f] text-gray-300 hover:text-white text-xs font-mono rounded-lg transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#00e5ff]" />
                    <span>SIGN IN</span>
                  </button>
                  <button
                    onClick={() => navigateTo('signup')}
                    id="nav-signup-btn"
                    className="hidden sm:flex items-center space-x-1 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-600 text-[#030510] text-xs font-mono font-bold rounded-lg hover:shadow-[0_0_15px_rgba(0,229,255,0.4)] transition-all"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>REGISTER</span>
                  </button>
                </div>
              )}

              {/* Mobile hamburger menu toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-gray-400 hover:text-[#00ff66] hover:bg-white/5 rounded-lg transition-colors border border-white/5"
                id="mobile-hud-menu-btn"
                aria-label="Toggle Navigation HUD"
              >
                {mobileMenuOpen ? <X className="w-5 h-5 text-[#00ff66]" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Mobile Navigation HUD */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-[#16224f] bg-[#060814]/95 backdrop-blur-md px-4 py-4 space-y-4 overflow-hidden"
              id="mobile-navigation-hud"
            >
              <div className="flex flex-col space-y-2.5">
                {[
                  { id: 'home', label: 'Dashboard', icon: Compass },
                  { id: 'labs', label: 'Security Labs', icon: TerminalIcon },
                  { id: 'blog_listing', label: 'Security Writeups', icon: BookOpen },
                  { id: 'about', label: 'About Agency', icon: Info },
                  { id: 'contact', label: 'Contact Portal', icon: Mail }
                ].map((link, idx) => {
                  const LinkIcon = link.icon;
                  const isActive = currentView === link.id;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (link.id === 'blog_listing') {
                          setSelectedCategory('ALL');
                          setSelectedTag(null);
                          setSearchQuery('');
                        }
                        navigateTo(link.id as any);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center space-x-3 px-3.5 py-2.5 w-full text-left font-mono text-xs tracking-wider transition-all uppercase rounded-lg ${
                        isActive 
                        ? 'text-[#00ff66] bg-[#00ff66]/10 font-semibold border-l-2 border-[#00ff66]' 
                        : 'text-gray-400 hover:text-[#00e5ff] hover:bg-white/5'
                      }`}
                    >
                      <LinkIcon className="w-4 h-4" />
                      <span>{link.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic status overview for mobile user standing */}
              {currentUser && (
                <div className="pt-4 border-t border-white/5 space-y-3 font-mono text-xs text-gray-400">
                  <div className="flex justify-between items-center px-2">
                    <span className="text-[10px] text-gray-500 uppercase">Operator Ident:</span>
                    <span className="text-white font-bold">{currentUser.username}</span>
                  </div>
                  <div className="flex justify-between items-center px-2">
                    <span className="text-[10px] text-gray-500 uppercase">Reputation:</span>
                    <span className="text-[#00ff66] font-bold">{currentUser.reputation || 0} RP</span>
                  </div>
                  
                  {currentUser.role === 'ADMIN' && (
                    <button
                      onClick={() => {
                        navigateTo('admin');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 bg-cyan-500/10 hover:bg-cyan-500/20 text-[#00e5ff] border border-cyan-400/30 rounded-lg text-xs"
                    >
                      <TerminalIcon className="w-3.5 h-3.5" />
                      <span>CONTROL CENTRE</span>
                    </button>
                  )}
                </div>
              )}

              {/* Dynamic control for guests registration invitation */}
              {!currentUser && (
                <div className="pt-3 border-t border-white/5">
                  <button
                    onClick={() => {
                      navigateTo('signup');
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center justify-center space-x-1.5 w-full py-2.5 bg-cyan-500 hover:bg-cyan-600 text-[#030510] text-xs font-mono font-bold rounded-lg uppercase tracking-wide hover:shadow-[0_0_15px_rgba(0,180,255,0.4)] transition-all"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>REGISTER NEW OPERATOR</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* REACTIONAL SCREEN WRAPPES WITH SMOOTH ANIME TRANSITIONS */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full z-10 relative">
        <AnimatePresence mode="wait">
          
          {/* HOME / DASHBOARD VIEW SCREEN */}
          {currentView === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
              id="home-view-viewport"
            >
              {/* Massive landing hero */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-4">
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* Cyber alert bubble */}
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-800/30 backdrop-blur-md">
                    <Award className="w-4 h-4 text-[#00e5ff] animate-bounce" />
                    <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-widest font-semibold">
                      Ranked #1 Ethical Exploitation Platform
                    </span>
                  </div>

                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight text-white leading-[1.1]">
                    Demystify Zero-Days.<br />
                    <span className="bg-gradient-to-r from-cyan-400 via-[#00e5ff] to-[#00ff66] bg-clip-text text-transparent">
                      Unshackle Threat Intel.
                    </span>
                  </h1>

                  <p className="text-gray-400 text-base sm:text-lg max-w-xl font-sans leading-relaxed">
                    Welcome to <span className="text-white font-semibold">Hack4Learn</span> — a next-generation interactive security intelligence portal. Explore core hardware memory corruptions, reverse trace binaries, and defend decentralized infrastructures.
                  </p>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <button
                      onClick={() => navigateTo('blog_listing')}
                      id="hero-explore-btn"
                      className="flex items-center space-x-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-[#030510] font-mono font-bold text-sm rounded-xl shadow-[0_0_20px_rgba(0,229,255,0.3)] hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] transition-all transform hover:-translate-y-0.5"
                    >
                      <span>ACCESS THE DATASET</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {!currentUser && (
                      <button
                        onClick={() => navigateTo('signup')}
                        id="hero-register-btn"
                        className="flex items-center space-x-2 px-6 py-3 bg-[#0b0f24] hover:bg-slate-900 border border-[#16224f] hover:border-[#00e5ff] text-white font-mono text-xs rounded-xl transition-all"
                      >
                        <UserPlus className="w-4 h-4 text-[#00ff66]" />
                        <span>REGISTER PROFILE HANDLES</span>
                      </button>
                    )}
                  </div>

                  {/* Trust statistics metrics banner */}
                  <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#16224f]/60 max-w-lg">
                    <div>
                      <span className="block text-2xl font-bold font-mono text-white tracking-tight">4.9M+</span>
                      <span className="text-[10px] uppercase font-mono text-gray-500 tracking-wider">Payload Traces</span>
                    </div>
                    <div>
                      <span className="block text-2xl font-bold font-mono text-[#00ff66] tracking-tight">100%</span>
                      <span className="text-[10px] uppercase font-mono text-gray-500 tracking-wider">Zero-Day Defense</span>
                    </div>
                    <div>
                      <span className="block text-2xl font-bold font-mono text-[#00e5ff] tracking-tight">50K+</span>
                      <span className="text-[10px] uppercase font-mono text-gray-500 tracking-wider">Active Students</span>
                    </div>
                  </div>

                </div>

                {/* Cyber interactive sandboxed terminal */}
                <div className="lg:col-span-12 xl:col-span-5 h-full">
                  <Terminal />
                </div>
              </div>

              {/* Gamified CTF shell solver panel */}
              <div className="bg-[#0b0f24]/80 border border-emerald-500/20 rounded-2xl p-6 shadow-[0_0_25px_rgba(0,255,102,0.05)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Award className="w-5 h-5 text-[#00ff66]" />
                      <h3 className="font-display font-bold text-lg text-white">Daily Intrusion CTF Sandbox</h3>
                    </div>
                    <p className="text-sm text-gray-400 font-sans max-w-xl">
                      Find the secret cryptographic flags hidden inside the interactive shell above (Hint: run <span className="font-mono text-cyan-400">"exploit"</span> or <span className="font-mono text-cyan-400">"decrypt"</span> in the console above) and enter it below to verify your cracking prowess for <span className="text-[#00ff66] font-semibold">+100 Reputation points</span>!
                    </p>
                  </div>

                  <form onSubmit={handleSolveCtf} className="flex-none w-full md:w-80 space-y-2" id="ctf-solve-form">
                    <div className="flex items-center bg-[#030611] border border-emerald-500/30 rounded-lg p-2 focus-within:border-emerald-400 transition-colors">
                      <span className="text-[10px] font-mono text-emerald-500/70 mr-1.5 uppercase select-none">FLAG:</span>
                      <input
                        id="ctf-flag-input"
                        type="text"
                        value={ctfAnswer}
                        onChange={e => setCtfAnswer(e.target.value)}
                        placeholder="flag{...} or decrypted master key"
                        className="flex-grow bg-transparent text-xs text-[#00ff66] focus:outline-none placeholder-emerald-800 font-mono"
                      />
                      <button
                        type="submit"
                        id="ctf-verify-btn"
                        className="px-3 py-1 bg-emerald-500/20 text-[#00ff66] hover:bg-emerald-500/30 border border-emerald-400/40 text-[10px] font-mono font-bold rounded"
                      >
                        SUBMIT
                      </button>
                    </div>

                    {ctfSolved && (
                      <p className="text-xs text-[#00ff66] font-mono font-semibold flex items-center space-x-1 animate-pulse">
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Intrusion Verified! Check your handle profile registry.</span>
                      </p>
                    )}

                    {ctfError && (
                      <p className="text-xs text-red-400 font-mono font-semibold flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>CHECKSUM REJECT: Invalid Flag String. Retry tracing.</span>
                      </p>
                    )}

                    {!currentUser && (
                      <p className="text-[10px] text-gray-500 font-mono italic">
                        Note: You must sign in or register to log points.
                      </p>
                    )}
                  </form>
                </div>
              </div>

              {/* Gamified Weekly/Daily Intel Hackquests Portal */}
              <HackerDailyIntel
                currentUser={currentUser}
                updateUserReputation={updateUserReputation}
                navigateTo={navigateTo}
              />

              {/* Real-time Defensive Telemetry Monitor */}
              <NetworkHoneypot />

              {/* Home Featured Publications Casing */}
              <div className="space-y-6">
                <div className="flex items-end justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">SECURED DATA RELEASES</span>
                    <h2 className="font-display font-extrabold text-2xl md:text-3xl text-white">
                      Featured Threat Intelligence
                    </h2>
                  </div>
                  <button
                    onClick={() => navigateTo('blog_listing')}
                    id="view-all-writeups-btn"
                    className="flex items-center space-x-1 font-mono text-xs text-[#00ff66] hover:text-[#00ff66]/80"
                  >
                    <span>View All Datasets</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Grid layout blog showcase */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {allPosts.slice(0, 3).map((post) => (
                    <BlogCard
                      key={post.id}
                      post={post}
                      onClick={() => navigateTo('blog_detail', post)}
                    />
                  ))}
                </div>
              </div>

              {/* Threat Matrix visual bento showcase */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#0b0f24] rounded-2xl border border-[#16224f] p-6 relative">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-[10px] font-mono text-cyan-300 uppercase block tracking-wider">Active Threat vectors</span>
                  <h3 className="font-display font-extrabold text-xl text-white">Global Vulnerability Coordinates</h3>
                  <p className="text-sm text-gray-400 font-sans leading-relaxed">
                    Our cyber intelligence loops constantly track vulnerabilities across web routers, wireless networks, and binary compilation structures. Click any core sector to examine current publication files.
                  </p>

                  <div className="space-y-2 pt-2">
                    {[
                      { id: 'WEB_SEC', label: 'Web Applications Sec', desc: 'Broken authentications, JWT key confusion', color: 'bg-cyan-500' },
                      { id: 'REVERSE', label: 'Memory Assembly Operations', desc: 'Heap corruptions, heap feng shui alignment', color: 'bg-[#00ff66]' },
                      { id: 'MALWARE', label: 'Malware Payloads', desc: 'Stripped Rust executables, API obfuscators', color: 'bg-[#ff0055]' }
                    ].map((sec, sidx) => (
                      <div
                        key={sidx}
                        onClick={() => {
                          setSelectedCategory(sec.id as BlogCategory);
                          navigateTo('blog_listing');
                        }}
                        className="p-3 bg-slate-950/60 hover:bg-slate-900 border border-white/5 rounded-lg text-left cursor-pointer transition-colors flex items-center space-x-3 group"
                      >
                        <div className={`w-2.5 h-2.5 rounded-full ${sec.color} animate-pulse`} />
                        <div>
                          <span className="block text-xs font-semibold text-gray-200 group-hover:text-cyan-300 font-mono">{sec.label}</span>
                          <span className="block text-[10px] text-gray-500 font-sans">{sec.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[#030611] rounded-xl border border-[#16224f] flex flex-col items-center justify-center p-6 h-80 relative overflow-hidden group select-none">
                  {/* Faux map chart coordinates */}
                  <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#00e5ff_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
                  
                  {/* Faux mapping radar */}
                  <div className="w-56 h-56 rounded-full border border-cyan-500/20 flex items-center justify-center relative animate-[spin_10s_linear_infinite] pointer-events-none">
                    <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 to-transparent rounded-full" />
                    <div className="w-40 h-40 rounded-full border border-cyan-500/40 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full border border-cyan-500/60" />
                    </div>
                  </div>

                  <div className="absolute inset-x-0 bottom-4 text-center font-mono text-[10px] text-gray-500">
                    STATUS COMPILING: 0x99_ANOMALY_REGISTERS_LOADED_OK
                  </div>

                  {/* Pulsing indicator targets with absolute grids */}
                  <div className="absolute top-1/4 left-1/3 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                  <div className="absolute top-2/3 right-1/4 w-2 h-2 rounded-full bg-[#00ff66] animate-pulse" />
                  <div className="absolute bottom-1/3 left-1/4 w-2 h-2 rounded-full bg-[#00e5ff] animate-pulse" />
                </div>
              </div>

            </motion.div>
          )}

          {/* SECURITY INTERACTIVE LABS VIEW */}
          {currentView === 'labs' && (
            <motion.div
              key="view-labs"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
              id="labs-view-viewport"
            >
              <LabsView
                currentUser={currentUser}
                onUpdateReputation={(points) => {
                  if (currentUser) {
                    const latestUsers = getStoredUsers();
                    const updated = latestUsers.map(u => {
                      if (u.id === currentUser.id) {
                        const newRep = (u.reputation || 0) + points;
                        return { ...u, reputation: newRep };
                      }
                      return u;
                    });
                    saveStoredUsers(updated);
                    const freshUser = updated.find(u => u.id === currentUser.id);
                    if (freshUser) {
                      setCurrentUserObj(freshUser);
                      setCurrentUser(freshUser);
                    }
                  } else {
                    alert(`⚡ Guest Badge Unlocked! You secured +${points} reputation points temporarily. Log in or register to lock your score to Cloud Firestore permanently!`);
                  }
                }}
                allPosts={allPosts}
              />
            </motion.div>
          )}

          {/* BLOG LISTING/DATABASE DIRECTORY VIEW */}
          {currentView === 'blog_listing' && (
            <motion.div
              key="view-blogs"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
              id="listing-view-viewport"
            >
              {/* Header banner */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-[#00ff66] uppercase tracking-widest block">INDEXED THREAT REGISTRY</span>
                <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white">
                  Security Intelligence Datasets
                </h1>
                <p className="text-gray-400 text-sm max-w-xl font-sans">
                  Use keywords or security category indexes to isolate standard exploits, GDB walkthroughs, cryptosystem reviews, and blue team logs.
                </p>
              </div>

              {/* Filtering Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                
                {/* Search query input */}
                <div className="lg:col-span-5 flex items-center bg-[#0b0f24] border border-[#16224f] rounded-xl p-3 focus-within:border-cyan-500 transition-colors">
                  <Search className="w-4 h-4 text-gray-500 mr-2.5" />
                  <input
                    id="blog-search-field"
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search keywords, hashes, or tags..."
                    className="bg-transparent text-sm text-gray-200 placeholder-gray-500 focus:outline-none w-full font-mono"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-xs text-gray-500 hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Category select filters */}
                <div className="lg:col-span-7 flex flex-wrap gap-2 items-center">
                  <span className="text-xs font-mono text-gray-500 uppercase mr-1">Tuning:</span>
                  {[
                    { id: 'ALL', label: 'All Fields' },
                    { id: 'WEB_SEC', label: 'Web Sec' },
                    { id: 'REVERSE', label: 'Reversing' },
                    { id: 'PENTEST', label: 'Pentesting' },
                    { id: 'BLUE_TEAM', label: 'Blue Team' },
                    { id: 'MALWARE', label: 'Malware' }
                  ].map(cat => {
                    const isActive = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.id as any);
                          setSelectedTag(null); // Reset tag filters
                        }}
                        id={`listing-cat-btn-${cat.id}`}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border transition-all ${
                          isActive
                            ? 'bg-cyan-500/10 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,229,255,0.1)]'
                            : 'bg-[#0b0f24] border-white/5 text-gray-400 hover:text-white hover:bg-slate-900'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tag filtering indicator */}
              {selectedTag && (
                <div className="bg-cyan-950/40 border border-cyan-800/30 px-4 py-2 rounded-xl flex items-center justify-between font-mono text-xs text-cyan-300">
                  <span>Isolating publication records mentioning tag: <span className="font-bold text-white">#{selectedTag}</span></span>
                  <button
                    onClick={() => setSelectedTag(null)}
                    className="hover:text-white font-bold bg-white/5 px-2 py-0.5 rounded"
                  >
                    REMOVE FILTER
                  </button>
                </div>
              )}

              {/* Grid listings */}
              {filteredPosts.length === 0 ? (
                <div className="text-center py-20 bg-[#0b0f24] rounded-2xl border border-[#16224f] space-y-4">
                  <div className="mx-auto w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-red-400 animate-bounce" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-gray-200">0 records returned</h3>
                    <p className="text-xs text-gray-500 font-mono">No matching threat intelligence files mapped to criteria.</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSelectedTag(null);
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 bg-[#16224f]/60 text-cyan-400 font-mono text-xs rounded border border-cyan-500/20"
                  >
                    RESET DATASET PARAMETERS
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredPosts.map(post => (
                    <BlogCard
                      key={post.id}
                      post={post}
                      onClick={() => navigateTo('blog_detail', post)}
                    />
                  ))}
                </div>
              )}

            </motion.div>
          )}

          {/* SINGLE BLOG READING VIEW SCREEN */}
          {currentView === 'blog_detail' && selectedPost && (
            <motion.div
              key="view-detail"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
              id="detail-view-viewport"
            >
              {/* Left-hand Floating back link / category tracker */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Back shortcut page link */}
                <button
                  onClick={() => navigateTo('blog_listing')}
                  id="detail-back-btn"
                  className="flex items-center space-x-2 text-xs font-mono text-gray-400 hover:text-cyan-400 bg-white/5 hover:bg-white/10 px-3.5 py-1.5 rounded transition-all"
                >
                  <span>← RETRACT BACK TO DATABASE INDEX</span>
                </button>

                {/* Article Header Card */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono text-[#00ff66] bg-[#00ff66]/10 border border-[#00ff66]/20 px-2.5 py-1 rounded">
                      {selectedPost.category}
                    </span>
                    <span className="text-xs text-gray-500 font-mono">• {selectedPost.readTime}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white tracking-tight leading-tight">
                    {selectedPost.title}
                  </h1>

                  {/* Author profile metrics line */}
                  <div className="flex items-center space-x-3 p-3 bg-[#0b0f24] rounded-xl border border-white/5">
                    <img
                      src={selectedPost.author.avatar}
                      alt=""
                      className="w-10 h-10 rounded-full border border-cyan-500/40"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-gray-200">{selectedPost.author.name}</span>
                      <span className="block text-[10px] font-mono text-gray-500 leading-tight">{selectedPost.author.role} • Published {selectedPost.date}</span>
                    </div>
                  </div>
                </div>

                {/* Immersive featured layout cover */}
                <div className="w-full h-80 rounded-2xl overflow-hidden border border-[#16224f] relative">
                  <img
                    src={selectedPost.coverImage}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-90" />
                </div>

                {/* Dynamic Styled content parser */}
                <div className="bg-[#0b0f24]/70 border border-[#16224f]/60 rounded-2xl p-6 md:p-8 space-y-6">
                  <MarkdownRenderer content={selectedPost.content} />

                  {/* Action upvote / share panel */}
                  <div className="pt-6 border-t border-[#16224f]/60 flex justify-between items-center bg-[#070b1e]/40 p-4 rounded-xl">
                    <div className="flex items-center space-x-4">
                      {currentUser ? (
                        <button
                          onClick={handleLikePost}
                          id="detail-upvote-btn"
                          className="flex items-center space-x-2 px-4 py-2 bg-[#00ff66]/10 hover:bg-[#00ff66]/20 border border-[#00ff66]/30 text-[#00ff66] font-mono text-xs font-semibold rounded-lg transition-all"
                        >
                          <ThumbsUp className="w-4 h-4 shrink-0" />
                          <span>UPVOTE INTEL (+{selectedPost.likes})</span>
                        </button>
                      ) : (
                        <p className="text-xs text-gray-400 font-mono italic">
                          💡 Sign in to upvote this threat publication.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-mono text-gray-500">Views tracked:</span>
                      <span className="text-sm font-bold font-mono text-[#00e5ff]">{selectedPost.views}</span>
                    </div>
                  </div>
                </div>

                {/* INTERACTIVE COMMENTS SECTION */}
                <div className="space-y-6 pt-6" id="comments-section-viewport">
                  <h3 className="font-display font-bold text-xl text-white flex items-center space-x-2">
                    <MessageSquare className="w-5 h-5 text-cyan-400" />
                    <span>Communications Matrix</span>
                  </h3>

                  {/* Comment trigger form */}
                  {currentUser ? (
                    <form onSubmit={handleSubmitComment} className="space-y-3 bg-[#0b0f24] p-4 rounded-xl border border-white/5" id="blog-comment-form">
                      <div className="flex items-center space-x-2 mb-2 font-mono text-xs text-[#00ff66]">
                        <UserIcon className="w-4 h-4" />
                        <span>Signed In: {currentUser.username} ({currentUser.role})</span>
                      </div>
                      
                      <textarea
                        id="comment-input-content"
                        rows={3}
                        required
                        value={newCommentContent}
                        onChange={e => setNewCommentContent(e.target.value)}
                        placeholder="Log your theoretical review, question, or diagnostic feedback on this post..."
                        className="w-full bg-[#030611] border border-white/10 rounded-lg p-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500 font-sans"
                      />

                      {commentNotice && (
                        <div className="p-3 bg-cyan-950/40 text-cyan-300 border border-cyan-800/30 rounded text-xs font-mono">
                          {commentNotice}
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-500 font-mono block">
                          Spam filters & moderator guidelines apply.
                        </span>
                        <button
                          type="submit"
                          id="comment-submit-btn"
                          className="flex items-center space-x-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-[#030510] text-xs font-mono font-bold rounded-lg transition-all"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>TRANSMIT STATEMENT</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-[#0b0f24] p-5 rounded-xl border border-dashed border-[#16224f] text-center space-y-3">
                      <p className="text-sm text-gray-400 font-sans">
                        🔒 Authenticate your security credentials to participate in comment communications.
                      </p>
                      <button
                        onClick={() => navigateTo('login')}
                        className="px-4 py-2 bg-cyan-500/10 border border-cyan-400/40 text-cyan-300 text-xs font-mono rounded"
                      >
                        LOG IN CREDENTIALS
                      </button>
                    </div>
                  )}

                  {/* Stored comments loop */}
                  <div className="space-y-4">
                    {allComments.filter(c => c.postId === selectedPost.id && c.approved).length === 0 ? (
                      <p className="text-xs text-gray-500 font-mono italic p-4 text-center">
                        No communications established yet on this publication. Keep ports stable.
                      </p>
                    ) : (
                      allComments
                        .filter(c => c.postId === selectedPost.id && c.approved)
                        .map((comm) => (
                          <div
                            key={comm.id}
                            className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 flex items-start space-x-3 hover:border-cyan-500/10 transition-colors"
                          >
                            <img
                              src={comm.userAvatar}
                              alt=""
                              className="w-10 h-10 rounded-full border border-cyan-500/20"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-gray-200 font-mono">{comm.username}</span>
                                <span className="text-[9px] bg-cyan-950/50 border border-cyan-800/30 text-cyan-400 px-1.5 rounded uppercase font-mono">
                                  {comm.userRole}
                                </span>
                                <span className="text-[10px] text-gray-500 font-mono">{comm.date}</span>
                              </div>
                              <p className="text-sm text-gray-300 mt-1.5 leading-relaxed font-sans">
                                {comm.content}
                              </p>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

              </div>

              {/* Right-hand Sidebar related posts / summary widgets */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Related post lists */}
                <div className="bg-[#0b0f24] p-5 rounded-2xl border border-white/5 space-y-4">
                  <h3 className="font-display font-semibold text-white text-base">Explore Related Threat Vectors</h3>
                  <div className="space-y-3.5">
                    {allPosts
                      .filter(p => p.id !== selectedPost.id && p.published)
                      .slice(0, 3)
                      .map((post, idx) => {
                        const meta = CATEGORY_METADATA[post.category] || CATEGORY_METADATA.WEB_SEC;
                        const Icon = meta.icon;
                        return (
                          <div
                            key={idx}
                            onClick={() => navigateTo('blog_detail', post)}
                            className="flex items-center space-x-3 cursor-pointer group"
                          >
                            <img
                              src={post.coverImage}
                              alt=""
                              className="w-16 h-12 object-cover rounded border border-white/10 shrink-0"
                            />
                            <div className="space-y-0.5">
                              <span className="text-[9px] font-mono text-cyan-400 uppercase tracking-wider block">
                                {post.category}
                              </span>
                              <span className="block text-xs font-semibold text-gray-300 group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                                {post.title}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Cyber Security awareness advice box */}
                <div className="bg-slate-950 border border-[#16224f] rounded-2xl p-5 shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
                  <div className="flex items-center space-x-2 text-amber-500">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span className="font-mono text-xs uppercase font-bold tracking-wider">SECURE ADVISORY WARNING</span>
                  </div>
                  <p className="text-xs text-gray-400 font-sans leading-relaxed mt-3">
                    All tools, commands, and code sequences disclosed on <span className="text-white">Hack4Learn</span> are for educational and academic sandbox security modeling only. Unauthorized intrusion is illegal under federal and international laws. Exercise strict professional ethics.
                  </p>
                </div>

              </div>
            </motion.div>
          )}

          {/* SIGN IN VIEW CONTROLLER */}
          {currentView === 'login' && (
            <motion.div
              key="view-login"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-md mx-auto"
              id="login-view-viewport"
            >
              <div className="bg-[#0b0f24] p-6 rounded-2xl border border-cyan-500/30 shadow-[0_0_40px_rgba(0,229,255,0.06)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-500/5 rounded-full blur-[80px]" />
                
                <div className="text-center space-y-2 mb-6">
                  <Shield className="w-10 h-10 text-[#00ff66] mx-auto animate-pulse" />
                  <h2 className="text-2xl font-display font-bold text-white tracking-tight">Access Gate Authentication</h2>
                  <p className="text-xs text-gray-500 font-mono">SECURE IDENTITY CHECKPOINT SEQUENCE</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4" id="login-form-submit">
                  {authError && (
                    authError === 'auth/unauthorized-domain' ? (
                      <div className="p-4 bg-red-950/40 border border-red-500/30 text-white rounded-xl space-y-3 font-mono text-[11px] mb-4 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                        <div className="flex items-center space-x-1.5 text-red-400 font-bold uppercase tracking-wider text-xs">
                          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                          <span>DOMAIN UNAUTHORIZED</span>
                        </div>
                        <p className="text-gray-300 font-sans leading-relaxed">
                          Firebase blocks Google Sign-in requests from unauthorized domains. Please add this app's domains to your <span className="text-cyan-400 font-mono font-bold">Authorized Domains</span> in Firebase settings:
                        </p>
                        
                        <div className="space-y-2 pt-1">
                          <div className="bg-[#030611] p-2 rounded border border-white/5 flex justify-between items-center gap-2">
                            <div className="truncate text-gray-400 font-mono text-[10px]">
                              {window.location.hostname}
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(window.location.hostname)}
                              className="px-2 py-1 text-[9px] font-mono rounded bg-cyan-950 border border-cyan-800 text-cyan-400 hover:bg-cyan-900 transition-colors shrink-0 font-bold"
                            >
                              {copiedUrl === window.location.hostname ? '✓ COPIED' : 'COPY'}
                            </button>
                          </div>

                          <div className="bg-[#030611] p-2 rounded border border-white/5 flex justify-between items-center gap-2">
                            <div className="truncate text-gray-400 font-mono text-[10px]">
                              {window.location.hostname.replace('-dev-', '-pre-')}
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(window.location.hostname.replace('-dev-', '-pre-'))}
                              className="px-2 py-1 text-[9px] font-mono rounded bg-cyan-950 border border-cyan-800 text-cyan-400 hover:bg-cyan-900 transition-colors shrink-0 font-bold"
                            >
                              {copiedUrl === window.location.hostname.replace('-dev-', '-pre-') ? '✓ COPIED' : 'COPY'}
                            </button>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                          <div className="text-[9px] text-gray-400 font-sans leading-relaxed">
                            1. Go to your <span className="text-white font-semibold">Firebase Console &gt; Authentication &gt; Settings</span>.<br/>
                            2. Click <span className="text-white font-semibold">Authorized domains</span> &gt; Add Domain.<br/>
                            3. Add both copied domains above.
                          </div>
                          <a
                            href="https://console.firebase.google.com/u/0/project/project-969140192226/authentication/settings"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2 rounded bg-cyan-500 hover:bg-cyan-600 text-center text-[#030510] font-sans font-bold text-[10px] uppercase tracking-wider block transition-all hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                          >
                            OPEN FIREBASE PROTOCOL CONSOLE ↗
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-red-950/40 border border-red-800/30 text-red-400 text-xs font-mono rounded">
                        {authError}
                      </div>
                    )
                  )}

                  <div className="space-y-2">
                    <label className="text-xs font-mono text-cyan-400/80 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      Registry Email Coordinates
                    </label>
                    <div className="flex items-center bg-[#020512] border border-[#1e295d]/60 rounded-xl p-3 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
                      <Mail className="w-4 h-4 text-cyan-500 mr-2.5 shrink-0" />
                      <input
                        id="login-field-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={e => setLoginEmail(e.target.value)}
                        placeholder="e.g., student@hack4learn.io"
                        className="bg-transparent text-sm text-white focus:outline-none placeholder-gray-600 w-full font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono text-cyan-400/80 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      Operational Key Code
                    </label>
                    <div className="flex items-center bg-[#020512] border border-[#1e295d]/60 rounded-xl p-3 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
                      <Key className="w-4 h-4 text-cyan-500 mr-2.5 shrink-0" />
                      <input
                        id="login-field-password"
                        type="password"
                        required
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                        placeholder="••••••••••••••••"
                        className="bg-transparent text-sm text-white focus:outline-none placeholder-gray-600 w-full font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="submit-login-btn"
                    className="w-full relative group overflow-hidden py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-[#030510] text-sm font-mono font-bold hover:shadow-[0_0_25px_rgba(0,229,255,0.5)] transition-all duration-300 mt-2 block text-center"
                  >
                    <span className="relative z-10 uppercase tracking-wider">RESOLVE ACCESS CREDENTIALS &gt;_</span>
                  </button>

                  <div className="relative my-5 flex items-center justify-center">
                    <div className="border-t border-[#1e295d]/40 w-full absolute" />
                    <span className="bg-[#0b0f24] px-4 text-[10px] font-mono text-gray-500 relative z-10 uppercase tracking-widest">SECURE FEDERATED PROTOCOL</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    id="google-signin-btn"
                    className="w-full py-3 rounded-xl border border-cyan-500/20 hover:border-cyan-400/80 bg-gradient-to-b from-[#0e1638] to-[#040817] hover:from-[#15235c] hover:to-[#091030] text-white text-xs font-mono font-semibold flex items-center justify-center space-x-2.5 transition-all duration-300 group hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                  >
                    <svg className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                    </svg>
                    <span className="tracking-wide uppercase text-cyan-200 group-hover:text-white">AUTHENTICATE VIA GOOGLE SECURE SIGN-IN</span>
                  </button>
                </form>

                <div className="text-center mt-5 pt-4 border-t border-[#1e295d]/30">
                  <span className="text-xs text-gray-500">Unrecognized Operational Identity?</span>
                  <button
                    onClick={() => navigateTo('signup')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline ml-1.5 font-mono font-bold"
                  >
                    Initialize Alias Protocol
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SIGN UP REGISTER VIEW */}
          {currentView === 'signup' && (
            <motion.div
              key="view-signup"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-md mx-auto"
              id="signup-view-viewport"
            >
              <div className="bg-[#0b0f24] p-6 rounded-2xl border border-cyan-500/30 shadow-[0_0_40px_rgba(0,229,255,0.06)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-500/5 rounded-full blur-[80px]" />
                
                <div className="text-center space-y-2 mb-6">
                  <UserPlus className="w-10 h-10 text-[#00ff66] mx-auto animate-pulse" />
                  <h2 className="text-2xl font-display font-bold text-white tracking-tight">Identity Initialization</h2>
                  <p className="text-xs text-gray-500 font-mono">REGISTER HOST CREDENTIAL TO PROTOCOL</p>
                </div>

                <form onSubmit={handleSignup} className="space-y-4" id="signup-form-submit">
                  {authError && (
                    authError === 'auth/unauthorized-domain' ? (
                      <div className="p-4 bg-red-950/40 border border-red-500/30 text-white rounded-xl space-y-3 font-mono text-[11px] mb-4 shadow-[0_0_15px_rgba(239,68,68,0.1)] font-mono">
                        <div className="flex items-center space-x-1.5 text-red-400 font-bold uppercase tracking-wider text-xs">
                          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                          <span>DOMAIN UNAUTHORIZED</span>
                        </div>
                        <p className="text-gray-300 font-sans leading-relaxed">
                          Firebase blocks Google Authentication requests from unauthorized domains. Please add this app's domains to your <span className="text-cyan-400 font-mono font-bold">Authorized Domains</span> in Firebase settings:
                        </p>
                        
                        <div className="space-y-2 pt-1 font-mono">
                          <div className="bg-[#030611] p-2 rounded border border-white/5 flex justify-between items-center gap-2">
                            <div className="truncate text-gray-400 font-mono text-[10px]">
                              {window.location.hostname}
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(window.location.hostname)}
                              className="px-2 py-1 text-[9px] font-mono rounded bg-cyan-950 border border-cyan-800 text-cyan-400 hover:bg-cyan-900 transition-colors shrink-0 font-bold"
                            >
                              {copiedUrl === window.location.hostname ? '✓ COPIED' : 'COPY'}
                            </button>
                          </div>

                          <div className="bg-[#030611] p-2 rounded border border-white/5 flex justify-between items-center gap-2">
                            <div className="truncate text-gray-400 font-mono text-[10px]">
                              {window.location.hostname.replace('-dev-', '-pre-')}
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(window.location.hostname.replace('-dev-', '-pre-'))}
                              className="px-2 py-1 text-[9px] font-mono rounded bg-cyan-950 border border-cyan-800 text-cyan-400 hover:bg-cyan-900 transition-colors shrink-0 font-bold"
                            >
                              {copiedUrl === window.location.hostname.replace('-dev-', '-pre-') ? '✓ COPIED' : 'COPY'}
                            </button>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                          <div className="text-[9px] text-gray-400 font-sans leading-relaxed">
                            1. Go to your <span className="text-white font-semibold">Firebase Console &gt; Authentication &gt; Settings</span>.<br/>
                            2. Click <span className="text-white font-semibold">Authorized domains</span> &gt; Add Domain.<br/>
                            3. Add both copied domains above.
                          </div>
                          <a
                            href="https://console.firebase.google.com/u/0/project/project-969140192226/authentication/settings"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2 rounded bg-cyan-500 hover:bg-cyan-600 text-center text-[#030510] font-sans font-bold text-[10px] uppercase tracking-wider block transition-all hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                          >
                            OPEN FIREBASE PROTOCOL CONSOLE ↗
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-red-950/40 border border-red-800/30 text-red-400 text-xs font-mono rounded">
                        {authError}
                      </div>
                    )
                  )}

                  <div className="space-y-2">
                    <label className="text-xs font-mono text-cyan-400/80 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00ff66] animate-pulse" />
                      Operator Alias / Handle
                    </label>
                    <div className="flex items-center bg-[#020512] border border-[#1e295d]/60 rounded-xl p-3 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
                      <UserIcon className="w-4 h-4 text-cyan-500 mr-2.5 shrink-0" />
                      <input
                        id="signup-field-username"
                        type="text"
                        required
                        value={signupUsername}
                        onChange={e => setSignupUsername(e.target.value)}
                        placeholder="e.g., NetRunner99"
                        className="bg-transparent text-sm text-white focus:outline-none placeholder-gray-600 w-full font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono text-cyan-400/80 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00ff66] animate-pulse" />
                      Secure Email Coordinates
                    </label>
                    <div className="flex items-center bg-[#020512] border border-[#1e295d]/60 rounded-xl p-3 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
                      <Mail className="w-4 h-4 text-cyan-500 mr-2.5 shrink-0" />
                      <input
                        id="signup-field-email"
                        type="email"
                        required
                        value={signupEmail}
                        onChange={e => setSignupEmail(e.target.value)}
                        placeholder="e.g., student@hack4learn.io"
                        className="bg-transparent text-sm text-white focus:outline-none placeholder-gray-600 w-full font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono text-cyan-400/80 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00ff66] animate-pulse" />
                      Operational Password
                    </label>
                    <div className="flex items-center bg-[#020512] border border-[#1e295d]/60 rounded-xl p-3 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(6,182,212,0.15)] transition-all duration-300">
                      <Key className="w-4 h-4 text-cyan-500 mr-2.5 shrink-0" />
                      <input
                        id="signup-field-password"
                        type="password"
                        required
                        value={signupPassword}
                        onChange={e => setSignupPassword(e.target.value)}
                        placeholder="Choose a strong passkey"
                        className="bg-transparent text-sm text-white focus:outline-none placeholder-gray-600 w-full font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="submit-signup-btn"
                    className="w-full relative group overflow-hidden py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-[#030510] text-sm font-mono font-bold hover:shadow-[0_0_25px_rgba(0,229,255,0.5)] transition-all duration-300 mt-2 block text-center"
                  >
                    <span className="relative z-10 uppercase tracking-wider">INITIALIZE CLIENT HANDLE &gt;_</span>
                  </button>

                  <div className="relative my-5 flex items-center justify-center">
                    <div className="border-t border-[#1e295d]/40 w-full absolute" />
                    <span className="bg-[#0b0f24] px-4 text-[10px] font-mono text-gray-500 relative z-10 uppercase tracking-widest">SECURE FEDERATED PROTOCOL</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    id="google-signup-btn"
                    className="w-full py-3 rounded-xl border border-cyan-500/20 hover:border-cyan-400/80 bg-gradient-to-b from-[#0e1638] to-[#040817] hover:from-[#15235c] hover:to-[#091030] text-white text-xs font-mono font-semibold flex items-center justify-center space-x-2.5 transition-all duration-300 group hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                  >
                    <svg className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                    </svg>
                    <span className="tracking-wide uppercase text-cyan-200 group-hover:text-white">REGISTER VIA GOOGLE PROTOCOL</span>
                  </button>
                </form>

                <div className="text-center mt-5 pt-4 border-t border-[#1e295d]/30">
                  <span className="text-xs text-gray-500">Already initialized credentials?</span>
                  <button
                    onClick={() => navigateTo('login')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline ml-1.5 font-mono font-bold"
                  >
                    Authenticate Session
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* USER PROFILE PAGE VIEW SCREEN */}
          {currentView === 'profile' && currentUser && (
            <motion.div
              key="view-profile"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
              id="profile-view-viewport"
            >
              {/* Left-hand column stats & rank details */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Profile Identity Card */}
                <div className="bg-[#0b0f24] border border-[#16224f] rounded-2xl p-6 text-center space-y-4 relative">
                  <div className="absolute top-4 right-4 bg-[#00ff66]/10 text-[#00ff66] text-[10px] font-mono px-2.5 py-1 rounded border border-[#00ff66]/30 uppercase">
                    {currentUser.role}
                  </div>

                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="w-24 h-24 rounded-full border-2 border-cyan-400 mx-auto"
                  />

                  <div className="space-y-1">
                    <h3 className="font-display font-extrabold text-xl text-white">{currentUser.username}</h3>
                    <p className="font-mono text-xs text-gray-500">{currentUser.email}</p>
                  </div>

                  {/* Gamer-like reputation level progress */}
                  <div className="p-3 bg-slate-950 rounded-xl space-y-2 border border-white/5">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-gray-400">Reputation Level</span>
                      <span className="text-[#00ff66] font-bold">{currentUser.reputation} RP</span>
                    </div>
                    <div className="w-full bg-[#030611] h-2.5 rounded-full overflow-hidden">
                      {/* Math percentage limits */}
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-[#00ff66] rounded-full"
                        style={{ width: `${Math.min((currentUser.reputation / 1000) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="block text-[9px] font-mono text-gray-500 italic pb-2">
                      Earn RP by writing helpful comments, participating in forum debates, or solving daily CTF codes.
                    </span>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 text-xs font-mono font-bold rounded-xl tracking-wider transition-all"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>TERMINATE LOGOUT PROTOCOL</span>
                    </button>
                  </div>
                </div>

                {/* Profile Achievements lists */}
                <div className="bg-[#0b0f24] border border-[#16224f] rounded-2xl p-5 space-y-4">
                  <h4 className="font-display font-semibold text-white text-base">Earned Certificates</h4>
                  
                  <div className="space-y-2.5">
                    {[
                      { title: 'Interactive CTF Breaker', unlocked: ctfSolved, desc: 'Decrypted master radio telemetry hashes.', points: '+100' },
                      { title: 'Registered Operator Handle', unlocked: true, desc: 'Identity logged into Hack4Learn servers.', points: '+50' },
                      { title: 'SQL-I Bypass Badge', unlocked: JSON.parse(localStorage.getItem('labs_completed_list') || '[]').includes('lab-sql'), desc: 'Completed SQL-Injection Auth Bypass Lab.', points: '+150' },
                      { title: 'Telemetry Decoder Certificate', unlocked: JSON.parse(localStorage.getItem('labs_completed_list') || '[]').includes('lab-crypto'), desc: 'Solved Telemetry Cipher Decoding Lab.', points: '+200' },
                      { title: 'Tactical Firewall Certificate', unlocked: JSON.parse(localStorage.getItem('labs_completed_list') || '[]').includes('lab-defense'), desc: 'Assembled Drop Rules for mitigation of active DDoS SYN Flood.', points: '+250' }
                    ].map((ach, aidx) => (
                      <div
                        key={aidx}
                        className={`p-3 rounded-lg border flex items-center justify-between ${
                          ach.unlocked
                            ? 'bg-emerald-950/20 border-emerald-500/20 text-gray-200'
                            : 'bg-slate-950/40 border-white/5 text-gray-500'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold font-mono">{ach.title}</p>
                          <p className="text-[10px] leading-tight mt-0.5">{ach.desc}</p>
                        </div>
                        {ach.unlocked ? (
                          <span className="text-[10px] font-mono text-[#00ff66] font-bold">{ach.points} RP</span>
                        ) : (
                          <span className="text-[10px] font-mono text-gray-500">LOCKED</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right-hand column Edit forms */}
              <div className="lg:col-span-8 space-y-6">
                
                <div className="bg-[#0b0f24] border border-[#16224f] rounded-2xl p-6">
                  <h3 className="font-display font-extrabold text-lg text-white mb-4">Edit Profile Parameters</h3>

                  <form onSubmit={handleSaveProfile} className="space-y-4" id="profile-edit-form">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-mono text-gray-400 uppercase">Operator Handle *</label>
                        <input
                          id="profile-field-username"
                          type="text"
                          required
                          value={profileUsername}
                          onChange={e => setProfileUsername(e.target.value)}
                          className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-mono text-gray-400 uppercase">Joined Stamp</label>
                        <input
                          type="text"
                          disabled
                          value={currentUser.joinedDate}
                          className="w-full bg-[#030611] border border-white/5 opacity-55 rounded-lg p-2.5 text-sm text-gray-400 focus:outline-none cursor-not-allowed font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-gray-400 uppercase">Avatar Picture URL</label>
                      <input
                        id="profile-field-avatar"
                        type="url"
                        value={profileAvatar}
                        onChange={e => setProfileAvatar(e.target.value)}
                        className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="flex justify-end pt-3">
                      <button
                        type="submit"
                        id="profile-save-btn"
                        className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-[#030510] text-xs font-mono font-bold rounded-lg hover:shadow-[0_0_15px_rgba(0,229,255,0.4)] transition-all"
                      >
                        SYNCHRONIZE PROFILE
                      </button>
                    </div>
                  </form>
                </div>

                {/* Account preferences checklist */}
                <div className="bg-[#0b0f24] border border-[#16224f] rounded-2xl p-6 space-y-4">
                  <h4 className="font-display font-bold text-base text-white">Security Preferences Protocol</h4>
                  
                  <div className="space-y-2.5">
                    {[
                      { label: 'Multifactor JWT payload verification', checked: true },
                      { label: 'Enforce Dragonfly constant-time coordinates handshake math', checked: true },
                      { label: 'Sign-off on unapproved telemetry browser cookies tracking', checked: false }
                    ].map((pref, pidx) => (
                      <div key={pidx} className="flex items-center space-x-3 text-sm text-gray-300 font-sans">
                        <input
                          type="checkbox"
                          defaultChecked={pref.checked}
                          className="w-4 h-4 accent-cyan-500"
                        />
                        <span>{pref.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* ABOUT PAGE VIEW SCREEN */}
          {currentView === 'about' && (
            <motion.div
              key="view-about"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
              id="about-view-viewport"
            >
              <div className="text-center max-w-xl mx-auto space-y-2">
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">LEARNING MISSION STATEMENT</span>
                <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white">
                  About Hack4Learn Agency
                </h1>
                <p className="text-gray-400 text-sm">
                  We are a decentralized community of security leads, reverse engineers, and malware researchers bridging corporate threat barriers for real students.
                </p>
              </div>

              {/* Bento about panel */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                <div className="bg-[#0b0f24] p-6 rounded-2xl border border-white/5 space-y-3">
                  <h3 className="font-display font-bold text-lg text-white">Ethical Sandbox Training</h3>
                  <p className="text-sm text-gray-400 font-sans leading-relaxed">
                    We believe cybersecurity should be accessible without paid licensing lockups. Hack4Learn was built to demystify complex exploitation mathematics (like Dragonfly coordinators or GDB stack manipulations) and encourage robust threat hunting compile-time frameworks.
                  </p>
                </div>

                <div className="bg-[#0b0f24] p-6 rounded-2xl border border-white/5 space-y-3">
                  <h3 className="font-display font-bold text-lg text-white">Active Threat Disclosures</h3>
                  <p className="text-sm text-gray-400 font-sans leading-relaxed">
                    By publishing rigorous analyses of CVSS-10 remote code corruptions, we assist security teams worldwide to defend standard applications. Our editors strictly observe responsible audit guidelines.
                  </p>
                </div>
              </div>

              {/* Team gallery */}
              <div className="space-y-6 pt-6">
                <h3 className="font-display font-bold text-xl text-white text-center">Operational Directory Operators</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {[
                    { name: 'RootOperator', role: 'Principal Security Lead', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120' },
                    { name: 'CyberShield', role: 'Lead Application Pentester', avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120' },
                    { name: 'ZeroCool', role: 'Malware Analyst Specialist', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120' }
                  ].map((item, idx) => (
                    <div key={idx} className="bg-[#0b0f24] border border-[#16224f] rounded-2xl p-5 text-center space-y-3">
                      <img src={item.avatar} alt="" className="w-16 h-16 rounded-full mx-auto border-2 border-cyan-400" />
                      <div>
                        <p className="font-display font-bold text-white text-sm">{item.name}</p>
                        <p className="font-mono text-[10px] text-gray-500 uppercase">{item.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* CONTACT PAGE VIEW SCREEN */}
          {currentView === 'contact' && (
            <motion.div
              key="view-contact"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-2xl mx-auto space-y-8"
              id="contact-view-viewport"
            >
              <div className="text-center space-y-2">
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block">TELEMETRY ENCRYPTED CHANNELS</span>
                <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white">
                  Contact Tactical Command
                </h1>
                <p className="text-gray-400 text-sm max-w-lg mx-auto">
                  Submit zero-day disclosure leaks, system feedback, or custom learning request queries safely to our operational inbox.
                </p>
              </div>

              <div className="bg-[#0b0f24] p-6 rounded-2xl border border-cyan-500/30 relative overflow-hidden shadow-lg">
                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
                
                <form onSubmit={handleContactSubmit} className="space-y-4" id="contact-form-submit">
                  {contactSuccess && (
                    <div className="p-4 bg-emerald-950/40 text-[#00ff66] border border-emerald-800/30 rounded text-xs font-mono">
                      ✓ ENCRYPTED DISCLOSURE PACKET SENT: Team leads notified under PGP coordination.
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-gray-400 uppercase">Return Email Coordinates</label>
                      <input
                        id="contact-field-email"
                        type="email"
                        required
                        disabled={currentUser !== null}
                        value={currentUser ? currentUser.email : ''}
                        placeholder="e.g., operator@protonmail.com"
                        className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-gray-400 uppercase">Subject Channel Topic *</label>
                      <input
                        id="contact-field-subject"
                        type="text"
                        required
                        value={contactSubject}
                        onChange={e => setContactSubject(e.target.value)}
                        placeholder="e.g., Cryptosystem Dragonfly discrepancy leak"
                        className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-gray-400 uppercase">Payload Message Block *</label>
                    <textarea
                      id="contact-field-message"
                      required
                      rows={6}
                      value={contactMessage}
                      onChange={e => setContactMessage(e.target.value)}
                      placeholder="Input the full telemetry coordinates or bug reports..."
                      className="w-full bg-[#030611] border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <button
                    type="submit"
                    id="contact-submit-btn"
                    className="w-full py-3 bg-cyan-500 hover:bg-cyan-600 text-[#030510] text-sm font-mono font-bold rounded-lg hover:shadow-[0_0_15px_rgba(0,229,255,0.4)] transition-all"
                  >
                    TRANSMIT PGP DATASET PACKET
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {/* ADMIN OPERATIONS PANEL VIEW */}
          {currentView === 'admin' && currentUser && currentUser.role === 'ADMIN' && (
            <motion.div
              key="view-admin"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full"
              id="admin-view-viewport"
            >
              <AdminDashboard
                currentAdminUser={currentUser}
                onPostUpdatedOrAdded={handleReloadPostsFromAdmin}
                onClose={() => navigateTo('home')}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER METRIC BRAND */}
      <footer className="bg-slate-950 border-t border-[#16224f] py-8 text-center text-xs text-gray-500 select-none">
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          <div className="flex justify-center items-center space-x-2">
            <Shield className="w-5 h-5 text-[#00ff66]" />
            <span className="font-display font-bold text-gray-300">Hack4Learn</span>
          </div>
          <p className="max-w-xl mx-auto leading-relaxed font-sans">
            A premium cyber intelligence repository designed and maintained under strict responsible disclosure guidelines. Learn ethically. Practice secure coding compiles. Defend local registers.
          </p>
          <div className="font-mono text-[10px] text-gray-600 flex justify-center space-x-4">
            <span>STATUS: ONLINE</span>
            <span>•</span>
            <span>PORT: 3000 (Vite)</span>
            <span>•</span>
            <span>DBMS: localStorage v1</span>
          </div>
          <p className="text-[10px] font-sans text-gray-600 pt-2">
            © 2026 Hack4Learn Security Agency. All packet payloads classified.
          </p>
        </div>
      </footer>

      {/* GLOBAL SECURE CYBER AI ASSISTANT PANEL */}
      <AIAssistant currentUser={currentUser} navigateTo={navigateTo} />
    </div>
  );
}
