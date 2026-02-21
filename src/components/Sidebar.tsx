import React, { useState, useEffect } from 'react';
import { Plus, Search, Hash, LogOut, User } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { ref, onValue, push, set, get, child, update } from 'firebase/database';
import { signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

// Types
export interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: number;
}

export interface Group {
  name: string;
}

// Components
export function Sidebar({ 
  currentGroup, 
  onSelectGroup, 
  onJoinClick, 
  onCreateClick 
}: { 
  currentGroup: string | null, 
  onSelectGroup: (group: string) => void,
  onJoinClick: () => void,
  onCreateClick: () => void
}) {
  const [joinedGroups, setJoinedGroups] = useState<string[]>([]);
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        // Listen to user's joined groups
        const userGroupsRef = ref(db, `users/${u.uid}/joinedGroups`);
        return onValue(userGroupsRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            setJoinedGroups(Object.keys(data));
          } else {
            setJoinedGroups([]);
          }
        });
      } else {
        setJoinedGroups([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleSignIn = () => {
    signInAnonymously(auth);
  };

  return (
    <div className="w-64 bg-gray-900 text-gray-100 flex flex-col h-full border-r border-gray-800">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="font-bold text-xl">Discord Lite</h1>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        <div className="text-xs font-semibold text-gray-500 uppercase px-2 mb-2">My Groups</div>
        
        {joinedGroups.map(group => (
          <button
            key={group}
            onClick={() => onSelectGroup(group)}
            className={cn(
              "w-full flex items-center px-2 py-2 rounded-md transition-colors group",
              currentGroup === group ? "bg-gray-700 text-white" : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
            )}
          >
            <Hash className="w-4 h-4 mr-2 text-gray-500 group-hover:text-gray-300" />
            <span className="truncate">{group.replace('#chat', '')}</span>
          </button>
        ))}

        {joinedGroups.length === 0 && (
          <div className="px-2 text-sm text-gray-500 italic">No groups joined yet.</div>
        )}
      </div>

      <div className="p-2 border-t border-gray-800 flex space-x-2">
        <button 
          onClick={onJoinClick}
          className="flex-1 flex items-center justify-center px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-md text-sm transition-colors"
          title="Join Group"
        >
          <Search className="w-4 h-4 mr-2" />
          Join
        </button>
        <button 
          onClick={onCreateClick}
          className="flex-1 flex items-center justify-center px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm transition-colors"
          title="Create Group"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create
        </button>
      </div>

      <div className="p-4 bg-gray-950 flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
            <User className="w-4 h-4 text-gray-400" />
          </div>
          <div className="ml-2">
            <div className="text-sm font-medium text-white">
              {user ? 'Anonymous' : 'Guest'}
            </div>
            <div className="text-xs text-gray-500">
              {user ? user.uid.slice(0, 6) : 'Not signed in'}
            </div>
          </div>
        </div>
        {user ? (
          <button onClick={handleSignOut} className="text-gray-400 hover:text-white">
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={handleSignIn} className="text-xs bg-indigo-600 px-2 py-1 rounded text-white">
            Login
          </button>
        )}
      </div>
    </div>
  );
}
