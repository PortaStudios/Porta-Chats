import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { ref, get, update } from 'firebase/database';
import { db, auth } from '../lib/firebase';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (groupName: string) => void;
}

export function JoinGroupModal({ isOpen, onClose, onSuccess }: ModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!auth.currentUser) {
      setError('You must be logged in to join a group.');
      setLoading(false);
      return;
    }

    let groupName = name.trim();
    
    // Auto-append #chat if missing, for better UX
    if (!groupName.endsWith('#chat')) {
      groupName += '#chat';
    }

    const groupRef = ref(db, `groups/${groupName}`);

    try {
      const snapshot = await get(groupRef);
      if (!snapshot.exists()) {
        setError('Group not found. Please check the name.');
      } else {
        // Add member to group
        await update(ref(db, `groups/${groupName}/members`), {
          [auth.currentUser.uid]: true
        });

        // Add to user's joined groups
        await update(ref(db, `users/${auth.currentUser.uid}/joinedGroups`), {
          [groupName]: true
        });

        onSuccess(groupName);
        onClose();
        setName('');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to join group. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-md p-6 shadow-xl border border-gray-700">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-white">Join a Server</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
              Server Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-900 text-white rounded p-2 border border-gray-700 focus:border-indigo-500 focus:outline-none"
              placeholder="cool-group#chat"
            />
            <p className="text-xs text-gray-500 mt-2">
              Enter the full name including #chat
            </p>
          </div>

          {error && (
            <div className="mb-4 text-red-400 text-sm bg-red-400/10 p-2 rounded">
              {error}
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-300 hover:underline text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-sm font-medium transition-colors flex items-center"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Join Server
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
