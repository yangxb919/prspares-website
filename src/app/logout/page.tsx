'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import s from '../account.module.css';
import { getBrowserClient } from '@/lib/supabase/client';

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    const logout = async () => {
      try {
        const supabase = getBrowserClient();
        await supabase.auth.signOut();
        
        // Clear all local storage and session storage
        if (typeof window !== 'undefined') {
          localStorage.clear();
          sessionStorage.clear();
        }
        
        // Force redirect to home page
        window.location.href = '/';
      } catch (error) {
        console.error('Logout error:', error);
        // Still redirect even if logout fails
        window.location.href = '/';
      }
    };

    logout();
  }, [router]);

  return (
    <main className={s.pending} role="status">
      <div className="text-center">
        <div className="motion-safe:animate-spin rounded-full h-9 w-9 border-2 border-[#d7dfda] border-t-[#116b44] mx-auto mb-4"></div>
        <p className="text-gray-400">Logging out...</p>
      </div>
    </main>
  );
}
