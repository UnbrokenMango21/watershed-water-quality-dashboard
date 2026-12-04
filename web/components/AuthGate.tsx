'use client';

/**
 * Email/Password sign-in, the reviewer role gate, and the application chrome.
 *
 * Registration creates an ordinary Firebase account. Reviewer membership remains
 * server-owned and requires a separate verified request and administrator decision.
 *
 * IMPORTANT: this gate is a UX affordance, not the security boundary. Reads are
 * actually enforced by firebase/firestore.rules and writes by the API route's own
 * Admin-SDK token verification. Hiding the UI proves nothing on its own.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createUserWithEmailAndPassword, onIdTokenChanged, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import AccountAccessPanel from '@/components/AccountAccessPanel';

import { Icon } from '@/components/icons';
import { Notice } from '@/components/ui';
import { doc, getDoc } from 'firebase/firestore';
import { clientAuth, clientDb, isFirebaseConfigured } from '@/lib/firebase-client';
import { createAuthSequence, resolveReviewerGate } from '@/lib/reviewerGate.mjs';
import { IdentityReveal } from './IdentityReveal';


type GateState =
  | { kind: 'loading' }
  | { kind: 'misconfigured'; message: string }
  | { kind: 'signed-out' }
  | { kind: 'unauthorized'; user: User; role: string }
  | { kind: 'ready'; user: User; role: string };

export interface ReviewerSession {
  user: User;
  role: string;
}

const SessionContext = createContext<ReviewerSession | null>(null);

/** Available to anything rendered inside a signed-in AuthGate. */
export function useSession(): ReviewerSession {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error('useSession must be used inside a signed-in AuthGate.');
  }
  return session;
}

function friendlyAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null ? String((error as { code?: unknown }).code ?? '') : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address is not valid.';
    case 'auth/email-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return 'Use your existing account to sign in or recover access. Link another provider only after signing in.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 8 characters.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled. Contact the program administrator.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/user-disabled':
      return 'That account has been disabled.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Could not reach the sign-in service. Check your network connection.';
    default:
      return 'Sign-in failed. Try again or contact an administrator.';
  }
}

function initials(session: ReviewerSession): string {
  const source = session.user.email ?? session.user.uid;
  const name = source.split('@')[0] ?? source;
  const parts = name.split(/[.\-_]+/).filter(Boolean);
  const letters = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2);
  return letters.toUpperCase();
}

function AppBar({ session }: { session: ReviewerSession | null }) {
  return (
    <header className="appbar">
      <a className="brand" href="/review">
        <picture className="brand-mark">
          <source srcSet="/brand/pww-mark-on-dark.svg" media="(prefers-color-scheme: dark)" />
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG mark, no optimisation needed */}
          <img src="/brand/pww-mark-master.svg" alt="" width={22} height={26} />
        </picture>
        <span className="brand-text">
          <strong>Watershed Watch</strong>
          <span>Quality review</span>
        </span>
      </a>

      <div className="appbar-spacer" />
      {process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true' && <span className="count-chip">Local emulator · test records</span>}

      {session ? (
        <div className="appbar-actions">
          <a className="btn" href="/my-observations">My observations</a>
          {(session.role === 'QC_REVIEWER' || session.role === 'ADMIN') && <a className="btn" href="/calendar">Calendar</a>}
          {(session.role === 'QC_REVIEWER' || session.role === 'ADMIN') && <a className="btn" href="/import">Import spreadsheet</a>}
          {(session.role === 'QC_REVIEWER' || session.role === 'ADMIN') && <a className="btn" href="/export">Data export</a>}
          {session.role === 'ADMIN' && <a className="btn" href="/admin/access">Access requests</a>}
          <a className="icon-btn" href="/help" aria-label="Reviewer help" data-tooltip="Reviewer help">
            <Icon name="help" size={17} />
          </a>
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">
              {initials(session)}
            </span>
            <span className="user-chip-text">
              <strong>{session.user.displayName ?? session.user.email ?? session.user.uid}</strong>
              <span>
                <span className="sr-only">Role: </span>
                {session.role === 'ADMIN' ? 'Administrator' : session.role === 'QC_REVIEWER' ? 'QC reviewer' : session.role}
              </span>
            </span>
          </div>
          <button type="button" className="signout" onClick={() => void signOut(clientAuth())} title="Sign out">
            <Icon name="logOut" size={14} />
            <span className="signout-label">Sign out</span>
          </button>
        </div>
      ) : null}
    </header>
  );
}

export default function AuthGate({ children, allowCollector = false }: { children: ReactNode; allowCollector?: boolean }) {
  const [state, setState] = useState<GateState>({ kind: 'loading' });
  const stateRef = useRef<GateState>(state);
  stateRef.current = state;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);
  const [registering, setRegistering] = useState(false);

  async function handlePasswordReset() {
    setFormError(null); setResetMessage(null); setSendingReset(true);
    try {
      await sendPasswordResetEmail(clientAuth(), email.trim());
      setResetMessage('If this email has an account, Firebase will send a link to set your password.');
    } catch (error) {
      if ((error as { code?: string }).code === 'auth/user-not-found') {
        setResetMessage('If this email has an account, Firebase will send a link to set your password.');
      } else { setFormError(friendlyAuthError(error)); }
    } finally { setSendingReset(false); }
  }

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setState({
        kind: 'misconfigured',
        message:
          'Firebase web configuration is missing. Copy web/.env.example to web/.env.local and set the NEXT_PUBLIC_FIREBASE_* values.',
      });
      return;
    }

    // Each auth event starts a new generation; a lookup for an earlier user or a signed-out session
    // never applies after a later event has been handled.
    const sequence = createAuthSequence();
    const unsubscribe = onIdTokenChanged(clientAuth(), (user) => {
      const isCurrent = sequence.begin();
      if (!user) {
        setState({ kind: 'signed-out' });
        return;
      }
      // The role lives on the ID token's custom claims, and the administrator-managed profile must
      // be active. This only shapes the screen; the review API and the rules enforce access.
      void resolveReviewerGate({
        user,
        readRole: async () => (await user.getIdTokenResult()).claims.role,
        readProfile: async () => {
          const profile = await getDoc(doc(clientDb(), 'users', user.uid));
          const token = await user.getIdTokenResult();
          if (profile.get('access_version') && profile.get('access_version') !== token.claims.access_version) return null;
          return profile.exists() ? { active: profile.get('active'), role: profile.get('role') } : null;
        },
        isCurrent,
        apply: (next) => setState({ kind: next.kind, user, role: next.role }),
        keepOnError: stateRef.current.kind === 'ready' && stateRef.current.user.uid === user.uid,
      });
    });
    return () => {
      sequence.invalidate();
      unsubscribe();
    };
  }, []);

  const handleSignIn = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setFormError(null);
      setSigningIn(true);
      try {
        if (registering) {
          const credential = await createUserWithEmailAndPassword(clientAuth(), email.trim(), password);
          await sendEmailVerification(credential.user);
        } else await signInWithEmailAndPassword(clientAuth(), email.trim(), password);
        // onAuthStateChanged drives the transition from here.
      } catch (error) {
        setFormError(friendlyAuthError(error));
      } finally {
        setSigningIn(false);
      }
    },
    [email, password, registering],
  );

  if (state.kind === 'loading') {
    return (
      <div className="app">
        <AppBar session={null} />
        <div className="loading-pane" role="status" aria-live="polite">
          <span className="loading-mark"><IdentityReveal /></span>
          <span>Loading reviewer workspace…</span>
        </div>
      </div>
    );
  }

  if (state.kind === 'misconfigured') {
    return (
      <div className="app">
        <AppBar session={null} />
        <div className="auth-wrap">
          <div className="state-card">
            <h1>Not configured</h1>
            <p className="muted">{state.message}</p>
          </div>
        </div>
      </div>
    );
  }

  if (state.kind === 'signed-out') {
    return (
      <div className="app">
        <AppBar session={null} />
        <div className="auth-wrap">
          <div className="auth-card">
            <p className="auth-kicker">
              <Icon name="shield" size={13} strokeWidth={2} />
              Scientific review workspace
            </p>
            <h1>{registering ? 'Create your account' : 'Reviewer sign-in'}</h1>
            <p className="muted">
              Review submitted watershed observations, validation results, and revision history. Access is limited to
              approved reviewers. New accounts start with collector access; supervisor access requires administrator approval.
            </p>

            {formError ? (
              <Notice kind="error" role="alert">
                {formError}
              </Notice>
            ) : null}

            <form onSubmit={handleSignIn} aria-busy={signingIn}>
              <label className="field">
                <span className="field-label">Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={registering ? 'new-password' : 'current-password'}
                  required
                  minLength={registering ? 8 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary btn-lg" disabled={signingIn || !email.trim() || !password}>
                {signingIn ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
              </button>
            </form>

            <button type="button" className="btn" disabled={signingIn} onClick={() => { setRegistering(value => !value); setFormError(null); }}>
              {registering ? 'Already registered? Sign in' : 'Create a collector account'}
            </button>

            <button type="button" className="btn" disabled={sendingReset || signingIn || !email.trim()} onClick={() => void handlePasswordReset()}>
              {sendingReset ? 'Sending reset link…' : 'Set or reset password'}
            </button>
            {resetMessage && <p role="status">{resetMessage}</p>}

            <p className="auth-foot">
              <Icon name="info" size={14} />
              <span>
                Use the same account as your collector app. <a href="/help">How reviewing works</a>
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (state.kind === 'unauthorized' && !allowCollector) {
    return (
      <div className="app">
        <AppBar session={{ user: state.user, role: state.role }} />
        <div className="auth-wrap">
          <AccountAccessPanel user={state.user} refresh={async () => { await state.user.reload(); await state.user.getIdToken(true); }} />
        </div>
      </div>
    );
  }

  // Pages that also admit collectors see the effective role: a stale or suspended reviewer claim
  // never makes a collector page behave like the reviewer workspace.
  const session: ReviewerSession = { user: state.user, role: state.kind === 'ready' ? state.role : 'COLLECTOR' };
  return (
    <SessionContext.Provider value={session}>
      <div className="app">
        <AppBar session={session} />
        {children}
      </div>
    </SessionContext.Provider>
  );
}
