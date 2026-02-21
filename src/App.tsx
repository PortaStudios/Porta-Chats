import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { CreateGroupModal } from './components/CreateGroupModal';
import { JoinGroupModal } from './components/JoinGroupModal';
import { auth, isFirebaseConfigured } from './lib/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { Loader2, AlertTriangle } from 'lucide-react';

export default function App() {
  const [currentGroup, setCurrentGroup] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setInitializing(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        signInAnonymously(auth).catch((error) => {
          console.error("Failed to sign in anonymously:", error);
          if (error.code === 'auth/configuration-not-found' || error.code === 'auth/admin-restricted-operation' || error.code === 'auth/operation-not-allowed') {
            setAuthError("Anonymous authentication is not enabled in the Firebase Console.");
          } else if (error.code === 'auth/api-key-not-valid') {
            setAuthError("Invalid Firebase API Key. Please check your .env file.");
          } else {
            setAuthError(`Authentication failed: ${error.message}`);
          }
        });
      }
      setInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
        <div className="bg-gray-800 p-8 rounded-lg shadow-xl max-w-md w-full border border-gray-700">
          <div className="flex items-center justify-center mb-6 text-yellow-500">
            <AlertTriangle className="w-12 h-12" />
          </div>
          <h1 className="text-2xl font-bold text-center mb-4">Configuration Required</h1>
          <p className="text-gray-300 mb-6 text-center">
            Please configure your Firebase credentials in the <code className="bg-gray-900 px-2 py-1 rounded text-indigo-400">.env</code> file to start the application.
          </p>
          <div className="bg-gray-900 p-4 rounded text-sm font-mono text-gray-400 overflow-x-auto">
            <p className="mb-2 text-gray-500"># Example .env file</p>
            <p>VITE_FIREBASE_API_KEY=...</p>
            <p>VITE_FIREBASE_AUTH_DOMAIN=...</p>
            <p>VITE_FIREBASE_DATABASE_URL=...</p>
            <p>VITE_FIREBASE_PROJECT_ID=...</p>
            <p>...</p>
          </div>
          <p className="mt-6 text-xs text-center text-gray-500">
            See .env.example for the full list of required variables.
          </p>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
        <div className="bg-gray-800 p-8 rounded-lg shadow-xl max-w-md w-full border border-red-500/50">
          <div className="flex items-center justify-center mb-6 text-red-500">
            <AlertTriangle className="w-12 h-12" />
          </div>
          <h1 className="text-2xl font-bold text-center mb-4">Authentication Error</h1>
          <p className="text-gray-300 mb-6 text-center">
            {authError}
          </p>
          {authError.includes("Anonymous authentication") && (
            <div className="bg-gray-900 p-4 rounded text-sm text-gray-400">
              <p className="font-bold mb-2 text-gray-300">How to fix:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Go to <a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Firebase Console</a></li>
                <li>Select your project</li>
                <li>Go to <strong>Authentication</strong> &gt; <strong>Sign-in method</strong></li>
                <li>Enable <strong>Anonymous</strong> provider</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (initializing) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-900 text-white">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-900 text-gray-100 font-sans">
      <Sidebar
        currentGroup={currentGroup}
        onSelectGroup={setCurrentGroup}
        onJoinClick={() => setIsJoinModalOpen(true)}
        onCreateClick={() => setIsCreateModalOpen(true)}
      />
      
      <main className="flex-1 flex flex-col min-w-0">
        <ChatArea groupName={currentGroup} />
      </main>

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(groupName) => setCurrentGroup(groupName)}
      />

      <JoinGroupModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onSuccess={(groupName) => setCurrentGroup(groupName)}
      />
    </div>
  );
}
