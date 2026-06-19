export interface User {
  id: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'MODERATOR' | 'STUDENT';
  avatar: string;
  joinedDate: string;
  reputation: number;
  articlesRead: string[]; // List of postIds
  likedArticles: string[]; // List of postIds
  commentsCount: number;
  suspended?: boolean;
}

export type BlogCategory = 'WEB_SEC' | 'REVERSE' | 'PENTEST' | 'BLUE_TEAM' | 'MALWARE';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // Markdown supported content
  coverImage: string;
  category: BlogCategory;
  tags: string[];
  readTime: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  date: string;
  views: number;
  likes: number;
  published: boolean;
  commentsCount: number;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userRole: 'ADMIN' | 'MODERATOR' | 'STUDENT';
  userAvatar: string;
  content: string;
  date: string;
  approved: boolean;
}

export interface ActivityLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  userEmail: string;
}

export interface SystemAnalytics {
  totalViews: number;
  totalPosts: number;
  activeUsers: number;
  commentCount: number;
  categoryDistribution: { name: string; value: number; color: string }[];
  viewsHistory: { date: string; value: number }[];
}
