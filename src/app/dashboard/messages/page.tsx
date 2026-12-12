// src/app/dashboard/messages/page.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Send, Loader2, User as UserIcon, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { apiService } from '@/lib/api';
import { connectSocket, getSocket } from '@/lib/socket';
import GlassCard from '@/components/ui/GlassCard';

interface ConversationPartner {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  role: string;
  online: boolean;
}

interface Conversation {
  partner: ConversationPartner;
  lastMessage: { content: string; createdAt: string; isRead: boolean };
  unreadCount: number;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeChat, setActiveChat] = useState<ConversationPartner | null>(null);
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch conversations list
  const { data: convData, isLoading: loadingConvs } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await apiService.getConversations();
      return res.data as { conversations: Conversation[]; totalUnread: number };
    },
    enabled: Boolean(user),
  });

  // 2. Fetch active chat messages
  const { data: chatData, isLoading: loadingChat } = useQuery({
    queryKey: ['chat', activeChat?.id],
    queryFn: async () => {
      const res = await apiService.getConversation(activeChat!.id);
      return res.data as { messages: Message[] };
    },
    enabled: Boolean(activeChat),
  });

  // 3. Socket setup for real-time
  useEffect(() => {
    if (!user) return;
    
    const socket = connectSocket();
    if (!socket) return;

    socket.on('message:new', (msg: Message) => {
      // If the message is for the active chat, update the chat
      if (activeChat && (msg.senderId === activeChat.id || msg.receiverId === activeChat.id)) {
        queryClient.setQueryData(['chat', activeChat.id], (old: { messages: Message[] } | undefined) => {
          if (!old) return old;
          return { ...old, messages: [...old.messages, msg] };
        });
        // Mark as read immediately
        apiService.markConversationRead(activeChat.id);
      }
      // Refresh the sidebar conversations
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    return () => {
      socket.off('message:new');
    };
  }, [user, activeChat, queryClient]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatData?.messages, activeChat]);

  // Mark as read when opening a chat
  useEffect(() => {
    if (activeChat) {
      apiService.markConversationRead(activeChat.id).then(() => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      });
    }
  }, [activeChat, queryClient]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !activeChat) return;

    const content = text.trim();
    setText('');

    try {
      const res = await apiService.sendMessage({
        receiverId: activeChat.id,
        content,
      });
      
      const newMsg = res.data as { message: Message };
      
      // Optimistic UI update
      queryClient.setQueryData(['chat', activeChat.id], (old: { messages: Message[] } | undefined) => {
        if (!old) return old;
        return { ...old, messages: [...old.messages, newMsg.message] };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });

    } catch {
      toast.error('Failed to send message');
      setText(content); // restore text on fail
    }
  };

  if (!user) return null;

  return (
    <div className="h-[calc(100vh-100px)] max-w-6xl mx-auto">
      <div className="flex h-full bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 overflow-hidden shadow-xl">
        
        {/* Left Sidebar: Conversations */}
        <div className={`w-full md:w-80 flex-col border-r border-white/20 dark:border-white/10 ${activeChat ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-white/20 dark:border-white/10 bg-white/40 dark:bg-gray-900/40">
            <h2 className="font-bold text-gray-900 dark:text-white text-lg">Messages</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {loadingConvs ? (
              <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
            ) : convData?.conversations.length === 0 ? (
              <div className="text-center p-8 text-gray-500 text-sm">No messages yet.</div>
            ) : (
              convData?.conversations.map((c) => (
                <button
                  key={c.partner.id}
                  onClick={() => setActiveChat(c.partner)}
                  className={`w-full text-left p-4 border-b border-gray-100 dark:border-gray-800 transition hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                    activeChat?.id === c.partner.id ? 'bg-indigo-50 dark:bg-indigo-950/30' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {(c.partner.name ?? 'U').charAt(0)}
                      </div>
                      {c.partner.online && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-gray-900 rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{c.partner.name}</p>
                        {c.unreadCount > 0 && (
                          <span className="bg-indigo-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">{c.lastMessage.content}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Area: Chat Window */}
        <div className={`flex-1 flex-col bg-gray-50/50 dark:bg-gray-950/50 ${!activeChat ? 'hidden md:flex' : 'flex'}`}>
          {!activeChat ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <MessageSquare className="w-12 h-12 mb-2 opacity-20" />
              <p>Select a conversation to start chatting</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-white/20 dark:border-white/10 flex items-center gap-3 bg-white/60 dark:bg-gray-900/60 backdrop-blur-md">
                <button className="md:hidden p-1 -ml-2" onClick={() => setActiveChat(null)}>
                  <UserIcon className="w-5 h-5 text-gray-500" />
                </button>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                  {(activeChat.name ?? 'U').charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-sm text-gray-900 dark:text-white">{activeChat.name}</p>
                  <p className="text-[10px] text-gray-500">{activeChat.online ? 'Online' : 'Offline'}</p>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingChat ? (
                  <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-indigo-500" /></div>
                ) : (
                  chatData?.messages.map((m) => {
                    const isMe = m.senderId === user.id;
                    return (
                      <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${
                          isMe 
                            ? 'bg-indigo-500 text-white rounded-br-sm' 
                            : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-100 dark:border-gray-700 rounded-bl-sm'
                        }`}>
                          {m.content}
                          <div className={`text-[9px] mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSend} className="p-4 border-t border-white/20 dark:border-white/10 bg-white/60 dark:bg-gray-900/60 backdrop-blur-md">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim()}
                    className="w-12 h-12 rounded-2xl bg-indigo-500 text-white flex items-center justify-center hover:bg-indigo-600 transition disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-5 h-5 -ml-1" />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}