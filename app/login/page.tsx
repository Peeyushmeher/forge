'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setStatus('error');
      setMessage(error.message);
    } else {
      setStatus('sent');
      setMessage('Check your inbox for a magic link.');
    }
  }

  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: '#0a0a0a',
        color: '#fafafa',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: 24,
      }}
    >
      <div style={{ width: '100%', maxWidth: 380 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 4px' }}>Forge</h1>
        <p style={{ color: '#a1a1aa', margin: '0 0 24px', fontSize: 14 }}>
          Sign in with a magic link.
        </p>
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={status === 'sending'}
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              border: '1px solid #27272a',
              background: '#111113',
              color: '#fafafa',
              fontSize: 15,
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              border: 'none',
              background: status === 'sending' ? '#3f3f46' : '#fafafa',
              color: status === 'sending' ? '#a1a1aa' : '#0a0a0a',
              fontSize: 15,
              fontWeight: 600,
              cursor: status === 'sending' ? 'default' : 'pointer',
            }}
          >
            {status === 'sending' ? 'Sending…' : 'Send magic link'}
          </button>
        </form>
        {message && (
          <p
            style={{
              marginTop: 16,
              fontSize: 14,
              color: status === 'error' ? '#f87171' : '#4ade80',
            }}
          >
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
