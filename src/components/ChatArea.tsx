import React, { useState, useEffect, useRef } from 'react';
import { Send, Hash, Clock, Copy, Check } from 'lucide-react';
import { ref, onValue, push, serverTimestamp, query, orderByChild, limitToLast } from 'firebase/database';
import { auth, db } from '../lib/firebase';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import type { Message } from './Sidebar';

export function ChatArea({ groupName }: { groupName: string | null }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!groupName) return;

    setLoading(true);
    const messagesRef = query(
      ref(db, `groups/${groupName}/messages`),
      orderByChild('timestamp'),
      limitToLast(50) // Limit to last 50 messages for performance
    );

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const messageList = Object.entries(data).map(([key, value]: [string, any]) => ({
          id: key,
          ...value,
        }));
        // Filter out messages older than 24 hours client-side as well
        const now = Date.now();
        const cutoff = now - 24 * 60 * 60 * 1000;
        const validMessages = messageList.filter(m => m.timestamp > cutoff);
        
        setMessages(validMessages.sort((a, b) => a.timestamp - b.timestamp));
      } else {
        setMessages([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [groupName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !groupName || !auth.currentUser) return;

    const messagesRef = ref(db, `groups/${groupName}/messages`);
    
    try {
      await push(messagesRef, {
        text: newMessage,
        sender: auth.currentUser.uid, // In a real app, this would be a display name
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. You might not be a member of this group.");
    }
  };

  const copyGroupName = () => {
    if (groupName) {
      navigator.clipboard.writeText(groupName);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!groupName) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-800 text-gray-400 flex-col">
        <Hash className="w-16 h-16 mb-4 opacity-20" />
        <p>Select a group to start chatting</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-800 h-full">
      {/* Header */}
      <div className="h-16 border-b border-gray-700 flex items-center justify-between px-6 shadow-sm bg-gray-800 z-10">
        <div className="flex items-center">
          <Hash className="w-6 h-6 text-gray-400 mr-3" />
          <div>
            <h2 className="font-bold text-white text-lg">{groupName.replace('#chat', '')}</h2>
            <p className="text-xs text-gray-400 flex items-center">
              <Clock className="w-3 h-3 mr-1" />
              Messages expire after 24 hours
            </p>
          </div>
        </div>
        <button 
          onClick={copyGroupName}
          className="flex items-center text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1.5 rounded transition-colors"
          title="Copy full group name to share"
        >
          {copied ? <Check className="w-3 h-3 mr-1.5 text-emerald-400" /> : <Copy className="w-3 h-3 mr-1.5" />}
          {copied ? 'Copied!' : 'Copy Name'}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {loading ? (
          <div className="text-center text-gray-500 mt-10">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-10">
            <p>No messages yet.</p>
            <p className="text-sm">Be the first to say hello!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender === auth.currentUser?.uid;
            const showHeader = index === 0 || messages[index - 1].sender !== msg.sender || (msg.timestamp - messages[index - 1].timestamp > 300000); // 5 min gap

            return (
              <div key={msg.id} className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                {showHeader && (
                  <div className="flex items-baseline mb-1">
                    <span className={cn("font-medium text-sm mr-2", isMe ? "text-indigo-400" : "text-emerald-400")}>
                      {isMe ? 'You' : `User ${msg.sender.slice(0, 4)}`}
                    </span>
                    <span className="text-xs text-gray-500">
                      {format(msg.timestamp, 'h:mm a')}
                    </span>
                  </div>
                )}
                <div className={cn(
                  "px-4 py-2 rounded-lg max-w-2xl break-words text-sm",
                  isMe 
                    ? "bg-indigo-600 text-white rounded-tr-none" 
                    : "bg-gray-700 text-gray-100 rounded-tl-none"
                )}>
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-gray-800 border-t border-gray-700">
        <form onSubmit={handleSendMessage} className="relative">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={`Message #${groupName.replace('#chat', '')}`}
            className="w-full bg-gray-700 text-gray-100 placeholder-gray-400 rounded-md py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-indigo-500 border-none"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
