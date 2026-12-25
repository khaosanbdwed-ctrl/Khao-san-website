"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const origin = 'https://loyalty.khaosan.bd';
export const guestUrl = origin + '/guest';
const Session = createContext(false);

export function LoyaltyProvider({ children }: { children: ReactNode }) {
    const [signedIn, setSignedIn] = useState(false);
    useEffect(() => {
        let pending: AbortController | undefined;
        async function refresh() {
            if (document.hidden) return;
            pending?.abort();
            const current = new AbortController();
            pending = current;
            try {
                const response = await fetch(origin + '/api/member-status', {
                    credentials: 'include', cache: 'no-store', signal: current.signal,
                    referrerPolicy: 'no-referrer',
                });
                const active = response.ok && (await response.json()).signedIn === true;
                if (!current.signal.aborted) setSignedIn(active);
            } catch {
                // Guest links work independently of this optional label check.
            }
        }
        function restore(event: PageTransitionEvent) {
            if (event.persisted) void refresh();
        }
        void refresh();
        window.addEventListener('pageshow', restore);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            pending?.abort();
            window.removeEventListener('pageshow', restore);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, []);
    return <Session.Provider value={signedIn}>{children}</Session.Provider>;
}

export function LoyaltyLogin() {
    const member = useContext(Session);
    return <a className="btn btn-primary" href={guestUrl}>{member ? 'My Loyalty' : 'Login to Loyalty'}</a>;
}

export function AccountLink() {
    const member = useContext(Session);
    return <a className="btn account" href={guestUrl + (member ? '#profile' : '#signup')}>
        {member ? 'My Profile' : 'Sign Up'}
    </a>;
}
