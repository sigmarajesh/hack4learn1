import React, { useState, useEffect } from 'react';
import {
  BarChart, Layout, MessageSquare, Users, PlusCircle, Trash2, Eye, ThumbsUp, Check, X, ShieldAlert, Edit, Save, BookOpen, AlertCircle, Shield, Key, Loader, FileText, Settings, UserCheck, Database
} from 'lucide-react';
import { motion } from 'motion/react';
import { BlogPost, User, Comment, ActivityLog, BlogCategory } from '../types';
import {
  getStoredPosts, saveStoredPosts,
  getStoredUsers, saveStoredUsers,
  getStoredComments, saveStoredComments,
  getStoredLogs, addLogEntry, getSystemAnalytics,
  forcePushAllToFirestore, runFirestoreDiagnosticAndSeed, DiagnosticProgress
} from '../db';

interface AdminDashboardProps {
  currentAdminUser: User;
  onPostUpdatedOrAdded: () => void;
  onClose: () => void;
}

const COVER_PRESETS = [
  { url: 'https://images.unsplash.com/photo-1601597111158-2fceff270190?auto=format&fit=crop&q=80&w=800', label: 'Matrix Server Terminal' },
  { url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800', label: 'Circuit Hardware Glow' },
  { url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800', label: 'Digital Code Wall' },
  { url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=800', label: 'Networking Fiber Wires' },
  { url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=800', label: 'Security Operational SIEM Room' },
  { url: 'https://images.unsplash.com/photo-1510511459019-5dda7724fd87?auto=format&fit=crop&q=80&w=800', label: 'Cyber Dark Programming Setup' },
];

export default function AdminDashboard({ currentAdminUser, onPostUpdatedOrAdded, onClose }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'posts' | 'create' | 'comments' | 'users' | 'logs'>('analytics');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [analytics, setAnalytics] = useState(getSystemAnalytics());
  const [isPushing, setIsPushing] = useState(false);
  const [diagnosticsActive, setDiagnosticsActive] = useState(false);
  const [diagnosticSteps, setDiagnosticSteps] = useState<Record<string, DiagnosticProgress>>({});
  const [diagnosticSummary, setDiagnosticSummary] = useState<string | null>(null);

  // Input States for New/Edited Post
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<BlogCategory>('WEB_SEC');
  const [tagsInput, setTagsInput] = useState('');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].url);
  const [readTime, setReadTime] = useState('8 min read');
  const [published, setPublished] = useState(true);

  // Load backend stores on launch
  const loadDatabase = () => {
    setPosts(getStoredPosts());
    setUsers(getStoredUsers());
    setComments(getStoredComments());
    setLogs(getStoredLogs());
    setAnalytics(getSystemAnalytics());
  };

  useEffect(() => {
    loadDatabase();
  }, []);

  // Sync state helpers
  const refreshMainData = () => {
    loadDatabase();
    onPostUpdatedOrAdded();
  };

  // Switch to creating a fresh post
  const handleInitiateCreate = () => {
    setEditingPostId(null);
    setTitle('');
    setExcerpt('');
    setContent('');
    setCategory('WEB_SEC');
    setTagsInput('Security, Hack, Defense');
    setCoverImage(COVER_PRESETS[0].url);
    setReadTime('7 min read');
    setPublished(true);
    setActiveTab('create');
  };

  // Fill forms with pre-existing post details with full tracking
  const handleInitiateEdit = (post: BlogPost) => {
    setEditingPostId(post.id);
    setTitle(post.title);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setCategory(post.category);
    setTagsInput(post.tags.join(', '));
    setCoverImage(post.coverImage);
    setReadTime(post.readTime);
    setPublished(post.published);
    setActiveTab('create');
  };

  // Purge selected article
  const handleDeletePost = (id: string, postTitle: string) => {
    if (window.confirm(`Are you absolutely sure you want to delete "${postTitle}"?`)) {
      const updated = posts.filter(p => p.id !== id);
      saveStoredPosts(updated);
      addLogEntry('POST_DELETED', `Deleted blog post: "${postTitle}"`, currentAdminUser.email);
      refreshMainData();
    }
  };

  // Submit Post Creation / Update
  const handleSavePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim() || !content.trim()) {
      alert('Please fill out all security writing fields.');
      return;
    }

    const processedTags = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const dbPosts = getStoredPosts();

    if (editingPostId) {
      // Edit mode
      const updated = dbPosts.map(p => {
        if (p.id === editingPostId) {
          return {
            ...p,
            title,
            excerpt,
            content,
            category,
            tags: processedTags,
            coverImage,
            readTime,
            published,
          };
        }
        return p;
      });
      saveStoredPosts(updated);
      addLogEntry('POST_EDITED', `Updated blog post: "${title}"`, currentAdminUser.email);
      alert('Articles updated successfully!');
    } else {
      // Insert fresh mode
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

      const newPost: BlogPost = {
        id: `post-${Date.now()}`,
        title,
        slug,
        excerpt,
        content,
        coverImage,
        category,
        tags: processedTags,
        readTime,
        author: {
          name: currentAdminUser.username,
          role: 'Cyber Editor',
          avatar: currentAdminUser.avatar,
        },
        date: new Date().toISOString().split('T')[0],
        views: 32, // fresh counter start
        likes: 4,
        published,
        commentsCount: 0,
      };

      saveStoredPosts([newPost, ...dbPosts]);
      addLogEntry('POST_CREATED', `Created new blog post: "${title}"`, currentAdminUser.email);
      alert('New cyber post published/saved successfully!');
    }

    refreshMainData();
    setActiveTab('posts');
  };

  // Toggle dynamic blog publish flag
  const togglePublishStatus = (post: BlogPost) => {
    const updated = posts.map(p => {
      if (p.id === post.id) {
        return { ...p, published: !p.published };
      }
      return p;
    });
    saveStoredPosts(updated);
    addLogEntry('POST_STATUS_CHANGED', `Toggled publish state for "${post.title}" to ${!post.published}`, currentAdminUser.email);
    refreshMainData();
  };

  // Approve a pending comment
  const handleApproveComment = (commId: string) => {
    const updated = comments.map(c => {
      if (c.id === commId) {
        return { ...c, approved: true };
      }
      return c;
    });
    saveStoredComments(updated);

    // Give writer student points
    const approvedComm = comments.find(c => c.id === commId);
    if (approvedComm) {
      const allUsers = getStoredUsers();
      const updatedUsers = allUsers.map(u => {
        if (u.id === approvedComm.userId) {
          return { ...u, reputation: u.reputation + 15 }; // Reputation up!
        }
        return u;
      });
      saveStoredUsers(updatedUsers);
      addLogEntry('COMMENT_APPROVED', `Approved comment from "${approvedComm.username}"`, currentAdminUser.email);
    }

    refreshMainData();
  };

  // Erase comment
  const handleDeleteComment = (commId: string) => {
    const updated = comments.filter(c => c.id !== commId);
    saveStoredComments(updated);
    addLogEntry('COMMENT_DELETED', `Deleted comment registry record ID: ${commId}`, currentAdminUser.email);
    refreshMainData();
  };

  // Elevate user role privileges
  const handleChangeUserRole = (userId: string, newRole: User['role']) => {
    const updated = users.map(u => {
      if (u.id === userId) {
        return { ...u, role: newRole };
      }
      return u;
    });
    saveStoredUsers(updated);
    const targetUsr = users.find(u => u.id === userId);
    addLogEntry('USER_ROLE_ELEVATED', `Altered target user status "${targetUsr?.username}" to role ${newRole}`, currentAdminUser.email);
    refreshMainData();
  };

  // Suspend/Unsuspend active profile
  const handleToggleSuspendUser = (userId: string) => {
    const updated = users.map(u => {
      if (u.id === userId) {
        return { ...u, suspended: !u.suspended };
      }
      return u;
    });
    saveStoredUsers(updated);
    const targetUsr = users.find(u => u.id === userId);
    addLogEntry(
      targetUsr?.suspended ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
      `${targetUsr?.suspended ? 'Unbanned' : 'Suspended'} security user handle: "${targetUsr?.username}"`,
      currentAdminUser.email
    );
    refreshMainData();
  };

  return (
    <div
      id="admin-dashboard-container"
      className="bg-[#060814] border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_50px_rgba(0,229,255,0.1)] backdrop-blur-xl relative overflow-hidden"
    >
      {/* Background cyber ambient accent */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Admin Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#16224f] pb-6 mb-6">
        <div>
          <div className="flex items-center space-x-2">
            <Shield className="w-5 h-5 text-[#00ff66]" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#00ff66]">Classified Admin Console</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Hack4Learn Operations Center
          </h2>
        </div>
        <div className="flex items-center space-x-3 mt-4 md:mt-0 bg-slate-950/80 px-4 py-2 rounded-xl border border-white/5">
          <div className="w-2 h-2 rounded-full bg-[#00ff66] animate-pulse" />
          <span className="font-mono text-xs text-gray-300">
            Active: <span className="text-cyan-400 font-semibold">{currentAdminUser.username}</span> ({currentAdminUser.role})
          </span>
          <button
            onClick={onClose}
            id="close-admin-btn"
            className="text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded transition-colors"
          >
            EXIT MODULE
          </button>
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-[#16224f]/60 pb-4">
        {[
          { id: 'analytics', label: 'Security Metrics', icon: BarChart },
          { id: 'posts', label: 'Manage Articles', icon: Layout },
          { id: 'create', label: editingPostId ? 'Edit Article' : 'New Article', icon: PlusCircle, highlight: true },
          { id: 'comments', label: 'Monitor Comments', icon: MessageSquare },
          { id: 'users', label: 'Access Protocols/Users', icon: Users },
          { id: 'logs', label: 'Terminal Logs', icon: FileText }
        ].map(tab => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'create') handleInitiateCreate();
                else setActiveTab(tab.id as any);
              }}
              id={`tab-btn-${tab.id}`}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-mono text-xs transition-all border ${
                isActive
                  ? 'bg-cyan-500/10 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,229,255,0.1)]'
                  : 'bg-[#0b0f24] border-white/5 text-gray-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <TabIcon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-gray-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT SPACES */}
      {activeTab === 'analytics' && (
        <div className="space-y-6" id="analytics-tab-viewport">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Penetration Views', value: analytics.totalViews, desc: 'Across all articles', icon: Eye, color: 'text-cyan-400' },
              { label: 'Active Seed Posts', value: analytics.totalPosts, desc: 'Published or draft count', icon: BookOpen, color: 'text-emerald-400' },
              { label: 'Moderate Comments', value: analytics.commentCount, desc: 'Stored statements', icon: MessageSquare, color: 'text-purple-400' },
              { label: 'Registered Handles', value: analytics.activeUsers, desc: 'Identified accounts', icon: Users, color: 'text-[#00ff66]' }
            ].map((metric, idx) => {
              const MetricIcon = metric.icon;
              return (
                <div key={idx} className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 font-sans text-xs tracking-wide">{metric.label}</span>
                    <MetricIcon className={`w-4 h-4 ${metric.color}`} />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white mt-1.5">{metric.value}</div>
                  <span className="text-[10px] text-gray-500 font-mono italic">{metric.desc}</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category distribution charts */}
            <div className="bg-[#0b0f24] p-5 rounded-xl border border-[#16224f]/60 flex flex-col justify-between">
              <h3 className="font-semibold text-sm text-gray-200 mb-4 flex items-center space-x-2">
                <Layout className="w-4 h-4 text-cyan-400" />
                <span>Article Repository Distribution</span>
              </h3>
              <div className="space-y-3.5">
                {analytics.categoryDistribution.map((dist, idx) => {
                  const maxVal = Math.max(...analytics.categoryDistribution.map(d => d.value), 1);
                  const percentage = (dist.value / maxVal) * 100;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between font-mono text-xs text-gray-400">
                        <span>{dist.name}</span>
                        <span>{dist.value} articles</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-white/5">
                        <div
                          className="h-full rounded-full transition-all duration-1000"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: dist.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Simulated Live System Threat Log */}
            <div className="bg-[#0b0f24] p-5 rounded-xl border border-[#16224f]/60 flex flex-col justify-between">
              <h3 className="font-semibold text-sm text-gray-200 mb-4 flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span>Interactive Threat Telemetry</span>
                </span>
                <span className="text-[10px] font-mono text-[#00ff66] animate-pulse">● LIVE STATUS</span>
              </h3>
              <div className="bg-[#030611] border border-red-500/20 rounded p-4 font-mono text-xs space-y-2 h-44 overflow-y-auto">
                <div className="text-gray-400">
                  [<span className="text-cyan-400">INFO</span>] Sandbox memory scanning initiated...
                </div>
                <div className="text-gray-400">
                  [<span className="text-[#00ff66]">OK</span>] Firewall policies bound to 22, 80, and 3000.
                </div>
                <div className="text-amber-400">
                  [<span className="text-amber-500 flex-none font-bold">WARN</span>] Unauthenticated connection trace from 192.168.1.104
                </div>
                <div className="text-gray-400">
                  [<span className="text-cyan-400">INFO</span>] Scanning telemetry payload signatures...
                </div>
                <div className="text-red-400">
                  [<span className="text-red-500 font-bold">ALERT</span>] Blocked brute force attempt on local endpoint: admin@hack4learn.io
                </div>
                <div className="text-gray-500">
                  [<span className="text-gray-400">SYS</span>] Database buffer sync success. 0 anomalies detected in heap.
                </div>
              </div>
            </div>
          </div>

          {/* Cloud Firestore Control Panel & Schema Architect */}
          <div className="bg-[#0b0f24] p-5 rounded-xl border border-cyan-500/30 shadow-[0_0_20px_rgba(0,229,255,0.05)] relative overflow-hidden text-white" id="firestore-control-panel">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-semibold text-lg text-white flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-cyan-400" />
                  <span className="font-display">Firestore Schema Setup & Diagnostics</span>
                </h3>
                <p className="text-xs text-gray-400 max-w-2xl font-sans leading-relaxed">
                  Connect your Hack4Learn web portal directly with your secure Google Cloud Firestore database. This live debugger connects to your project to verify write access, design dynamic columns, and populate initial seed data for posts, comments, logs, and users.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    setDiagnosticsActive(true);
                    setDiagnosticSummary(null);
                    const stepsLog: Record<string, DiagnosticProgress> = {};
                    setDiagnosticSteps({});

                    try {
                      await runFirestoreDiagnosticAndSeed((progress) => {
                        stepsLog[progress.step] = { ...progress };
                        setDiagnosticSteps({ ...stepsLog });
                      });
                      setDiagnosticSummary("SUCCESS: Cloud Firestore is fully configured! Your database has been created and populated with distinct column values.");
                      loadDatabase();
                    } catch (e: any) {
                      console.error("Diagnostic error caught:", e);
                      const msg = e?.message || String(e);
                      if (msg.includes("permission-denied") || msg.toLowerCase().includes("permission")) {
                        setDiagnosticSummary("PERMISSION_DENIED: Firebase security rules are currently denying write access to this browser. Please modify your Firestore rules below to fix this!");
                      } else {
                        setDiagnosticSummary(`CONNECTION_ERROR: Failed to establish write stream. Details: ${msg}`);
                      }
                    }
                  }}
                  disabled={diagnosticsActive && (Object.values(diagnosticSteps) as DiagnosticProgress[]).some(s => s.status === 'running')}
                  className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg font-mono text-xs font-bold uppercase tracking-wider transition-all border ${
                    diagnosticsActive && (Object.values(diagnosticSteps) as DiagnosticProgress[]).some(s => s.status === 'running')
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 animate-pulse cursor-not-allowed'
                      : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 border-cyan-400 text-white shadow-[0_0_15px_rgba(0,229,255,0.25)] cursor-pointer'
                  }`}
                >
                  {diagnosticsActive && (Object.values(diagnosticSteps) as DiagnosticProgress[]).some(s => s.status === 'running') ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin text-cyan-400" />
                      <span>Writing Live Columns...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4 text-emerald-400" />
                      <span>RUN DIAGNOSTIC & SEED FIRESTORE</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Diagnostic Logs Screen */}
            {diagnosticsActive && (
              <div className="mt-5 p-4 rounded-lg bg-slate-950 border border-cyan-500/20 font-mono text-xs space-y-2.5 shadow-inner">
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-cyan-400 font-bold flex items-center space-x-1.5 animate-pulse">
                    <span className="inline-block w-2 h-2 rounded-full bg-cyan-400" />
                    <span>SECURE DIRECT CONNECTION PIPELINE TERMINAL</span>
                  </span>
                  <span className="text-gray-500">v1.2.9_telemetry</span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-2">
                  {(Object.values(diagnosticSteps) as DiagnosticProgress[]).map((step, idx) => (
                    <div key={idx} className="flex items-start space-x-2">
                      <span className="text-gray-500">[{idx + 1}]</span>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className={`font-semibold uppercase ${
                            step.status === 'success' ? 'text-emerald-400' :
                            step.status === 'error' ? 'text-red-400' :
                            step.status === 'running' ? 'text-cyan-300 animate-pulse' :
                            'text-gray-500'
                          }`}>
                            {step.status === 'success' ? '✓ DONE' :
                             step.status === 'error' ? '✗ FAIL' :
                             step.status === 'running' ? '⚡ RUN' :
                             'pending'}
                          </span>
                          <span className="text-white">{step.message}</span>
                        </div>
                        {step.error && (
                          <div className="text-red-400/80 pl-4 mt-0.5 text-[10px] break-all border-l border-red-500/30">
                            Error Payload: {step.error}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {diagnosticSummary && (
                  <div className={`mt-3 p-3 rounded border text-xs font-sans ${
                    diagnosticSummary.startsWith("SUCCESS") 
                      ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-300 flex items-start space-x-2"
                      : "bg-red-950/40 border-red-500/30 text-rose-300 flex flex-col space-y-1"
                  }`}>
                    <div className="flex items-center space-x-2">
                      <AlertCircle className={`w-4 h-4 flex-shrink-0 ${diagnosticSummary.startsWith("SUCCESS") ? 'text-emerald-400' : 'text-red-400'}`} />
                      <span className="font-semibold">{diagnosticSummary}</span>
                    </div>

                    {/* Highly descriptive setup help card if permission denied */}
                    {diagnosticSummary.includes("PERMISSION_DENIED") && (
                      <div className="mt-3 bg-slate-950 text-gray-300 p-3.5 rounded border border-white/10 font-sans text-xs space-y-3">
                        <div className="font-semibold text-white flex items-center space-x-1.5 border-b border-white/5 pb-1.5">
                          <Settings className="w-3.5 h-3.5 text-yellow-500" />
                          <span>SOLUTION: Update Firestore Rules to Allow Writes</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-gray-400">
                          Google Cloud Firestore blocks write traffic from web clients by default. To seed columns, you must switch your rules to development mode. follow these simple steps:
                        </p>
                        <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-gray-300">
                          <li>Go to your <a href={`https://console.firebase.google.com/u/0/project/project-969140192226/firestore/rules`} target="_blank" rel="noreferrer" className="text-cyan-400 underline font-semibold">Firebase Firestore Rules Tab</a>.</li>
                          <li>Delete the existing lines of rules.</li>
                          <li>Copy and paste the open rules block below:</li>
                        </ol>

                        {/* Copyable Rules Box */}
                        <div className="relative font-mono text-[10px] bg-slate-900 border border-white/5 p-2.5 rounded text-gray-300 select-all leading-normal whitespace-pre">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`}
                        </div>

                        <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-gray-300" start={4}>
                          <li>Click the blue <strong className="text-white">Publish</strong> button in the Firebase Console.</li>
                          <li>Wait 30 seconds for Cloud propagation, then click <strong className="text-cyan-400">RUN DIAGNOSTIC & SEED FIRESTORE</strong> again!</li>
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Simulated Table Spec Previewer */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#16224f]/40">
              {[
                { title: "users", desc: "Profile specs, roles & auth telemetry", count: users.length, fields: ["id", "username", "email", "role", "avatar", "joinedDate", "reputation"] },
                { title: "posts", desc: "Training tutorials & CVE writes", count: posts.length, fields: ["id", "title", "slug", "excerpt", "content", "category", "author", "views"] },
                { title: "comments", desc: "Moderated user posts feedback", count: comments.length, fields: ["id", "postId", "userId", "username", "content", "approved"] },
                { title: "logs", desc: "Audit trail threat telemetry", count: logs.length, fields: ["id", "action", "details", "timestamp", "userEmail"] }
              ].map((col, idx) => (
                <div key={idx} className="bg-slate-950/60 p-3.5 rounded-lg border border-white/5 font-mono text-xs">
                  <div className="flex justify-between items-center text-cyan-400 font-bold mb-1 col-header">
                    <span>collection: {col.title}</span>
                    <span className="text-[10px] text-gray-500">[{col.count} docs]</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-2 font-sans italic leading-tight">{col.desc}</p>
                  <div className="flex flex-wrap gap-1">
                    {col.fields.map((f, i) => (
                      <span key={i} className="bg-slate-900 border border-white/5 text-gray-400 px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider font-semibold">{f}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'posts' && (
        <div className="space-y-4" id="posts-tab-viewport">
          <div className="flex justify-between items-center bg-[#0b0f24] p-4 rounded-xl border border-[#16224f]/50">
            <span className="text-xs font-mono text-gray-400">
              Total Managed Publications: <span className="text-cyan-400 font-semibold">{posts.length}</span>
            </span>
            <button
              onClick={handleInitiateCreate}
              id="dash-create-shortcut-btn"
              className="px-3 py-1.5 bg-[#00ff66]/10 border border-[#00ff66]/40 hover:bg-[#00ff66]/20 text-[#00ff66] text-xs font-mono rounded transition-colors"
            >
              + COMPOSE NEW ARTICLE
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/5 bg-[#0b0f24]">
            <table className="w-full text-left font-sans text-sm border-collapse">
              <thead>
                <tr className="bg-slate-950 text-gray-400 font-mono text-xs border-b border-[#16224f]/60">
                  <th className="p-4">Cover / Title</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Stats</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#16224f]/30">
                {posts.map(post => (
                  <tr key={post.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <img
                          src={post.coverImage}
                          alt=""
                          className="w-12 h-10 object-cover rounded border border-white/10"
                        />
                        <div>
                          <p className="font-bold text-gray-200 line-clamp-1 max-w-xs">{post.title}</p>
                          <p className="text-xs text-gray-500 font-mono">By {post.author.name} on {post.date}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-800/30 px-2 py-0.5 rounded font-mono">
                        {post.category}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="font-mono text-xs text-gray-400 flex items-center space-x-3">
                        <span className="flex items-center space-x-1">
                          <Eye className="w-3.5 h-3.5 text-gray-500" />
                          <span>{post.views}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <ThumbsUp className="w-3.5 h-3.5 text-gray-500" />
                          <span>{post.likes}</span>
                        </span>
                      </span>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => togglePublishStatus(post)}
                        id={`post-status-toggle-${post.id}`}
                        className={`text-[10px] font-mono px-2 py-1 rounded border transition-all ${
                          post.published
                            ? 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#00ff66]'
                            : 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                        }`}
                      >
                        {post.published ? 'PUBLISHED' : 'DRAFT'}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleInitiateEdit(post)}
                          id={`post-edit-btn-${post.id}`}
                          title="Edit Post"
                          className="p-1.5 bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-800/20 text-cyan-400 rounded transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePost(post.id, post.title)}
                          id={`post-delete-btn-${post.id}`}
                          title="Delete Post"
                          className="p-1.5 bg-red-950/50 hover:bg-red-900/60 border border-red-800/20 text-red-400 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'create' && (
        <form onSubmit={handleSavePost} className="space-y-4 bg-[#0b0f24] p-5 rounded-xl border border-white/5" id="create-post-form">
          <div className="flex items-center justify-between border-b border-[#16224f] pb-3 mb-4">
            <h3 className="font-bold text-sm text-gray-200">
              {editingPostId ? '🔧 ALTERING PRE-EXISTING BLOG RECORD' : '✍️ COMPOSE AND PUBLISH FRESH WRITEUP'}
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className="text-xs text-gray-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Post Title *</label>
              <input
                id="post-form-title"
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Demystifying the WPA3 Dragonfly Cryptographic Sequence"
                className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Blog Category *</label>
              <select
                id="post-form-category"
                value={category}
                onChange={e => setCategory(e.target.value as BlogCategory)}
                className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="WEB_SEC">Web Application Security</option>
                <option value="REVERSE">Reverse Engineering</option>
                <option value="PENTEST">Network Penetration Testing</option>
                <option value="BLUE_TEAM">Blue Team Incident Defense</option>
                <option value="MALWARE">Malware & Payload Analysis</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Excerpt Subtext *</label>
            <input
              id="post-form-excerpt"
              type="text"
              required
              value={excerpt}
              onChange={e => setExcerpt(e.target.value)}
              placeholder="Short catchy summarizing phrase that will show on the blog listing preview cards..."
              className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Estimated Read Length *</label>
              <input
                id="post-form-readtime"
                type="text"
                required
                value={readTime}
                onChange={e => setReadTime(e.target.value)}
                placeholder="e.g., 9 min read"
                className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Comma-separated Tags *</label>
              <input
                id="post-form-tags"
                type="text"
                required
                value={tagsInput}
                onChange={e => setTagsInput(e.target.value)}
                placeholder="Pentesting, Hydra, WiFi"
                className="w-full bg-[#030611] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-gray-450 uppercase text-gray-400">Publish Immediately?</label>
              <div className="flex items-center space-x-3 mt-2">
                <input
                  id="post-form-published"
                  type="checkbox"
                  checked={published}
                  onChange={e => setPublished(e.target.checked)}
                  className="w-4.5 h-4.5 accent-cyan-500"
                />
                <span className="text-xs text-gray-300 font-sans">YES, push this live inside the registry immediately</span>
              </div>
            </div>
          </div>

          {/* Cover image select preset panel */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-450 uppercase text-gray-400 block">Select Cybersecurity Illustration Cover</label>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              {COVER_PRESETS.map((preset, pidx) => {
                const isSelected = coverImage === preset.url;
                return (
                  <div
                    key={pidx}
                    onClick={() => setCoverImage(preset.url)}
                    className={`relative h-14 rounded-lg cursor-pointer overflow-hidden border-2 transition-all ${
                      isSelected ? 'border-cyan-400 scale-95 shadow-lg' : 'border-white/10 grayscale hover:grayscale-0'
                    }`}
                  >
                    <img src={preset.url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-1 text-center">
                      <span className="text-[8px] font-mono leading-tight text-white select-none line-clamp-2">{preset.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-gray-450 uppercase text-gray-400 block">
              Core Publication Content (Full Markdown Layout allowed) *
            </label>
            <textarea
              id="post-form-content"
              required
              rows={12}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Structure your hacking writeup using standard header signs, tables, or generic inline code snippets..."
              className="w-full bg-[#030611] border border-white/10 rounded-lg p-3 text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className="px-4 py-2 rounded bg-slate-900 border border-[#16224f] hover:bg-slate-800 text-xs font-mono text-gray-400 hover:text-white"
            >
              DISCARD
            </button>
            <button
              type="submit"
              id="post-submit-save-btn"
              className="px-5 py-2 rounded bg-cyan-500 hover:bg-cyan-600 text-[#060814] text-xs font-mono font-bold tracking-wider hover:shadow-[0_0_15px_rgba(0,229,255,0.4)] transition-all"
            >
              SAVE WRITEUP RECORD
            </button>
          </div>
        </form>
      )}

      {activeTab === 'comments' && (
        <div className="space-y-4" id="comments-tab-viewport">
          <div className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 font-mono text-xs text-cyan-400 flex justify-between items-center">
            <span>UNRESOLVED COMMENTS MODERATION PROTOCOL</span>
            <span>Total comments on file: {comments.length}</span>
          </div>

          {comments.length === 0 ? (
            <div className="text-center py-10 bg-[#0b0f24] rounded-xl border border-white/5 text-gray-500 font-mono text-xs">
              NO COMMENTS SUBMITTED REGISTRATION ON FILE yet.
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map(comm => (
                <div
                  key={comm.id}
                  className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="flex items-start space-x-3">
                    <img
                      src={comm.userAvatar}
                      alt=""
                      className="w-10 h-10 rounded-full border border-[#16224f]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-200 text-sm font-mono">{comm.username}</span>
                        <span className="text-[10px] bg-cyan-950/40 text-cyan-400 border border-cyan-800/20 px-1.5 py-0.5 rounded uppercase">
                          {comm.userRole}
                        </span>
                        <span className="text-xs text-gray-500 font-mono">{comm.date}</span>
                      </div>
                      <p className="text-sm text-gray-300 mt-2 bg-slate-950/40 p-2.5 rounded border border-[#16224f]/40">
                        {comm.content}
                      </p>
                      <p className="text-[10px] font-mono text-gray-500 mt-1.5 italic">
                        Post Target Link ID: {comm.postId}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 md:self-center">
                    {!comm.approved ? (
                      <button
                        onClick={() => handleApproveComment(comm.id)}
                        id={`comment-approve-btn-${comm.id}`}
                        className="flex items-center space-x-1 px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-800/40 text-[#00ff66] text-xs font-mono rounded transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>APPROVE</span>
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono text-[#00ff66] bg-[#00ff66]/10 border border-[#00ff66]/20 px-2 py-1 rounded">
                        APPROVED
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteComment(comm.id)}
                      id={`comment-delete-btn-${comm.id}`}
                      className="flex items-center space-x-1 px-2.5 py-1 bg-red-950/60 hover:bg-red-900 border border-red-800/40 text-red-400 text-xs font-mono rounded transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>DELETE</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4" id="users-tab-viewport">
          <div className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 font-mono text-xs text-[#00ff66] flex justify-between">
            <span>OPERATING SYSTEMS ACCESS CONTROL: IDENTITIES PROTOCOL</span>
            <span>Unrestricted Admin Access Mode</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map(usr => {
              const isSelf = usr.email === currentAdminUser.email;
              return (
                <div
                  key={usr.id}
                  className={`bg-[#0b0f24] p-4 rounded-xl border transition-all ${
                    usr.suspended ? 'border-red-900/60 bg-red-950/5' : 'border-[#16224f]'
                  } flex flex-col justify-between`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="relative">
                      <img
                        src={usr.avatar}
                        alt=""
                        className="w-12 h-12 rounded-full border border-white/10"
                      />
                      {usr.suspended && (
                        <div className="absolute inset-0 bg-red-500/30 rounded-full flex items-center justify-center">
                          <X className="w-6 h-6 text-red-500" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-gray-200">{usr.username}</span>
                        {isSelf && (
                          <span className="text-[9px] font-mono bg-cyan-400/20 text-cyan-300 px-1 rounded border border-cyan-400/30">
                            YOU
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 font-mono">{usr.email}</p>
                      <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                        <span className="bg-slate-950 px-2 py-0.5 rounded text-gray-300">
                          Joined: {usr.joinedDate}
                        </span>
                        <span className="bg-[#00ff66]/10 border border-[#00ff66]/10 px-2 py-0.5 rounded text-[#00ff66]">
                          Points: {usr.reputation}
                        </span>
                        <span className="bg-purple-950/40 text-purple-400 px-2 py-0.5 rounded">
                          Level: {usr.role}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!isSelf && (
                    <div className="border-t border-[#16224f]/60 pt-3 mt-4 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono text-gray-500 uppercase">Change Role:</span>
                        <select
                          id={`user-role-select-${usr.id}`}
                          value={usr.role}
                          onChange={e => handleChangeUserRole(usr.id, e.target.value as any)}
                          className="bg-slate-950 border border-white/15 text-[10px] font-mono rounded text-cyan-300 px-1 py-0.5 focus:outline-none focus:border-cyan-500"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="MODERATOR">MODERATOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </div>

                      <button
                        onClick={() => handleToggleSuspendUser(usr.id)}
                        id={`user-ban-toggle-${usr.id}`}
                        className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                          usr.suspended
                            ? 'bg-emerald-950/80 hover:bg-emerald-900 text-[#00ff66] border-emerald-800/40'
                            : 'bg-red-950/80 hover:bg-red-900 text-red-400 border-red-800/40'
                        }`}
                      >
                        {usr.suspended ? 'UNSUSPEND' : 'SUSPEND'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="space-y-4" id="logs-tab-viewport">
          <div className="bg-[#0b0f24] p-4 rounded-xl border border-white/5 font-mono text-xs text-[#00e5ff] flex justify-between">
            <span>AUDIT TELEMETRY SYSTEM LOGGER</span>
            <span>Action logs persistent storage active</span>
          </div>

          <div className="bg-[#0b0f24] rounded-xl border border-white/5 overflow-hidden">
            <div className="p-4 font-mono text-xs bg-slate-950 text-gray-400 border-b border-[#16224f]/40 flex justify-between">
              <span>ACTION METRIC</span>
              <span>TIMESTAMP REGISTER</span>
            </div>
            
            <div className="divide-y divide-[#16224f]/30 max-h-96 overflow-y-auto">
              {logs.map(log => (
                <div key={log.id} className="p-4 flex flex-col md:flex-row justify-between gap-2 hover:bg-slate-900/30">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-cyan-400 font-mono">[{log.action}]</span>
                      <span className="text-xs text-gray-500 font-mono">by {log.userEmail}</span>
                    </div>
                    <p className="text-sm text-gray-300 font-sans">{log.details}</p>
                  </div>
                  <span className="text-xs text-gray-500 font-mono md:self-center bg-slate-950/70 p-1.5 rounded">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
