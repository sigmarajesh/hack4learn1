import React from 'react';
import { motion } from 'motion/react';
import { Eye, ThumbsUp, Calendar, Clock, Terminal, Shield, Cpu, Activity, AlertOctagon } from 'lucide-react';
import { BlogPost, BlogCategory } from '../types';

interface BlogCardProps {
  post: BlogPost;
  onClick: () => void;
  key?: string | number;
}

export const CATEGORY_METADATA: Record<BlogCategory, { label: string; color: string; icon: React.FC<any> }> = {
  WEB_SEC: { label: 'Web Security', color: 'from-[#00e5ff] to-cyan-500', icon: Terminal },
  REVERSE: { label: 'Reverse Engineering', color: 'from-[#00ff66] to-emerald-500', icon: Cpu },
  PENTEST: { label: 'Penetration Testing', color: 'from-[#ffaa00] to-amber-500', icon: Shield },
  BLUE_TEAM: { label: 'Incident Tracing', color: 'from-blue-500 to-indigo-600', icon: Activity },
  MALWARE: { label: 'Malware Analysis', color: 'from-[#ff0055] to-red-600', icon: AlertOctagon },
};

export default function BlogCard({ post, onClick }: BlogCardProps) {
  const meta = CATEGORY_METADATA[post.category] || CATEGORY_METADATA.WEB_SEC;
  const CategoryIcon = meta.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
      onClick={onClick}
      id={`blog-card-${post.id}`}
      className="bg-[#0b0f24]/80 backdrop-blur-md rounded-xl border border-[#16224f]/80 hover:border-cyan-500/50 shadow-[0_4px_30px_rgba(0,0,0,0.4)] hover:shadow-[0_0_20px_rgba(0,229,255,0.15)] overflow-hidden cursor-pointer flex flex-col group transition-all"
    >
      {/* Target Image Cover */}
      <div className="relative h-48 w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f24] via-transparent to-transparent z-10" />
        <img
          src={post.coverImage}
          alt={post.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Glowing badge */}
        <div className="absolute top-4 left-4 z-20 flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 border border-white/10 backdrop-blur-md">
          <CategoryIcon className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[10px] font-mono tracking-wider font-semibold uppercase text-white">
            {meta.label}
          </span>
        </div>

        {/* Read Time badge */}
        <div className="absolute bottom-3 right-4 z-20 flex items-center space-x-1 font-mono text-[10px] text-gray-400 bg-slate-950/50 px-2 py-0.5 rounded backdrop-blur-sm">
          <Clock className="w-3 h-3 text-cyan-400" />
          <span>{post.readTime}</span>
        </div>
      </div>

      {/* Content Space */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center space-x-3 text-[11px] font-mono text-gray-400">
            <span className="flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>{post.date}</span>
            </span>
            <span>•</span>
            <span className="text-gray-400">By {post.author.name}</span>
          </div>

          <h3 className="text-lg font-sans font-bold text-gray-100 tracking-tight leading-snug group-hover:text-cyan-400 transition-colors line-clamp-2">
            {post.title}
          </h3>

          <p className="text-sm text-gray-400 line-clamp-3 font-sans leading-relaxed">
            {post.excerpt}
          </p>
        </div>

        {/* Footer Meta Metrics */}
        <div className="pt-4 mt-4 border-t border-[#16224f]/60 flex items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="text-[10px] bg-[#16224f]/40 text-cyan-300 font-mono px-2 py-0.5 rounded border border-cyan-500/10"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="flex items-center space-x-3 font-mono text-xs text-gray-400">
            <span className="flex items-center space-x-1">
              <Eye className="w-3.5 h-3.5 text-gray-500 font-semibold" />
              <span>{post.views}</span>
            </span>
            <span className="flex items-center space-x-1">
              <ThumbsUp className="w-3.5 h-3.5 text-gray-ec" />
              <span>{post.likes}</span>
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
