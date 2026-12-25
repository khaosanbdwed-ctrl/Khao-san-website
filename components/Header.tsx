"use client";
import React, { useState, useEffect } from 'react';
import { AccountLink, guestUrl } from './loyalty';
import Link from 'next/link';
import Image from 'next/image';

import { usePathname } from 'next/navigation';
import type { HeaderContent } from '@/lib/cms/docs/chrome';
import { CmsButton } from '@/components/cms/cms-ui';
import { safeHref } from '@/lib/cms/fields';

/* Logo, links, button and bar colours come from the CMS (Header in the
   dashboard; defaults in lib/cms/docs/chrome.ts). */
export default function Header({ content, whatsapp }: { content: HeaderContent; whatsapp: string }) {
    const pathname = usePathname();
    /* A link that points at the page you are on becomes the way back home -
       on /menu, "Menu" reads "Home". Generalised from the old hardcoded
       Menu/Home swap so it holds for any link the dashboard adds. */
    const links = content.navigation.links
        .filter(l => l.label && safeHref(l.href))
        .map(l => ({ ...l, href: safeHref(l.href) }))
        .map(l => {
        const path = l.href.split('#')[0];
        return path && path === pathname && !l.href.includes('#')
            ? { label: content.navigation.homeLabel || 'Home', href: '/' }
            : l;
    });
    const barStyle: React.CSSProperties = {
        ...(content.style.barColor ? { backgroundColor: content.style.barColor } : {}),
        ...(content.style.textColor ? { ['--color-text-primary' as string]: content.style.textColor } : {}),
    };
    const mobileLinkStyle: React.CSSProperties = {display: 'flex', alignItems: 'center', minHeight: '48px', padding: '4px 12px', fontSize: '1.5rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--color-text-primary)', textDecoration: 'none', fontWeight: 600};
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [inHero, setInHero] = useState(true);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    /* Hide header while either hero section is in view.
       .hero = top hero (homepage), .menu-hero = top hero (menu page). */
    useEffect(() => {
        let io: IntersectionObserver | null = null;
        
        // Wait briefly for Next.js to finish painting the new page's DOM
        const timeoutId = setTimeout(() => {
            const els = document.querySelectorAll('.hero, .menu-hero');
            if (!els.length) { setInHero(false); return; }
            
            io = new IntersectionObserver(
                (entries) => {
                    const any = entries.some(e => e.isIntersecting);
                    // ponytail: only flip state when needed — avoids re-renders
                    setInHero(prev => any || document.querySelectorAll('.hero, .menu-hero')
                        .length === entries.filter(e => !e.isIntersecting).length ? any : prev);
                },
                { threshold: 0.1 }
            );
            els.forEach(el => io?.observe(el));
        }, 50);

        return () => {
            clearTimeout(timeoutId);
            if (io) io.disconnect();
        };
    }, [pathname]);

    useEffect(() => {
        if (menuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    }, [menuOpen]);

    useEffect(() => {
        if (!menuOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [menuOpen]);

    const closeMenu = () => setMenuOpen(false);

    return (
        <>
        <style dangerouslySetInnerHTML={{__html: `
            .header-container {
                display: grid;
                grid-template-columns: 1fr auto 1fr;
                align-items: center;
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                z-index: 100;
                transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
            }
            /* Invisible while hero is in view */
            .header-container.in-hero {
                opacity: 0 !important;
                pointer-events: none;
            }
            /* On mobile, always keep the hamburger accessible so users can
               navigate even while the hero is the only thing visible.
               The logo duplication with the hero mark is intentional here:
               the full header remains hidden but the button stays live. */
            @media (max-width: 1024px) {
                .header-container.in-hero .mobile-menu-btn {
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }
            }
            /* Resting height is 14 + 50 + 14 = 78px, down from 120px. At the old
               size the bar covered the top eighth of the hero with a milky
               blurred slab. It stays translucent rather than going fully
               transparent because the nav links are near-black and have to
               stay legible over two very different heroes - dark video on the
               homepage, orange field on the menu. Keep --header-h in
               globals.css in step with this. */
            .header-container.top {
                padding: 14px clamp(20px, 4vw, 56px);
                background-color: rgba(255, 248, 236, 0.55);
                backdrop-filter: blur(16px);
            }
            .header-container.scrolled {
                padding: 10px clamp(20px, 4vw, 56px);
                background-color: rgba(255, 248, 236, 0.94);
                backdrop-filter: blur(20px);
                border-bottom: 1px solid var(--color-border);
            }
            /* The room arrives once the ember at the logo has bloomed - see
               .ignition-ember in globals.css, which the logo's glow answers. */
            html[data-ignition="igniting"] .header-container {
                opacity: 0;
                animation: khaosanHeaderArrive 0.7s cubic-bezier(0.22, 1, 0.36, 1) 1.05s forwards;
            }
            @keyframes khaosanHeaderArrive {
                from { opacity: 0; transform: translateY(-6px); }
                to   { opacity: 1; transform: translateY(0); }
            }`
            + `
            /* The site-wide .btn padding (16px/36px) made this 57px tall - taller
               than the 50px logo - so the CTA, not the mark, was setting the
               bar's height. Compact here so the logo governs and the header
               actually measures the --header-h the layout is built around. */
            .header-right .btn {
                padding: 12px 24px;
                font-size: 0.75rem;
            }
            /* The mark anchors the bar on the left. The 1fr/auto/1fr grid keeps
               the nav optically centred in the viewport regardless of how wide
               the logo and the CTA are - which they are not, to each other. */
            .header-left {
                display: flex;
                align-items: center;
                justify-content: flex-start;
            }
            .header-center {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 40px;
            }
            .header-right {
                display: flex;
                justify-content: flex-end;
                align-items: center;
            }
            .nav-link {
                font-size: 0.8rem;
                letter-spacing: 0.2em;
                text-transform: uppercase;
                color: var(--color-text-primary);
                text-decoration: none;
                font-weight: 600;
                transition: color 0.3s ease;
            }
            .nav-link:hover {
                color: var(--color-primary);
            }
            .mobile-menu-btn {
                display: none;
                background: none;
                border: none;
                cursor: pointer;
                z-index: 101;
                /* 44x44 hit area (WCAG 2.5.5) with the icon optically centered */
                width: 44px;
                height: 44px;
                padding: 10px;
                align-items: center;
                justify-content: center;
                border-radius: var(--radius-pill);
                transition: background-color 0.2s ease;
            }
            .mobile-menu-btn:hover,
            .mobile-menu-btn:focus-visible {
                background-color: rgba(255, 150, 63, 0.12);
            }
            @media (max-width: 1024px) {
                .desktop-only {
                    display: none !important;
                }
                .mobile-menu-btn {
                    display: flex;
                }
                /* The 3-column 1fr/auto/1fr grid is tuned for desktop's
                   symmetric nav-links-either-side-of-logo layout - once the
                   side columns collapse to empty/hamburger-only, the 1fr
                   track math doesn't reliably size .header-right to the
                   full available width. Flex + space-between sidesteps that
                   entirely: logo and hamburger position predictably at every
                   width instead of depending on grid column sizing. */
                .header-container {
                    display: flex;
                    justify-content: space-between;
                }
                /* The nav links are all in the overlay at this width, so the
                   centre column is empty - collapse it so the logo (left) and
                   the hamburger (right) are the only two flex children and
                   space-between puts them exactly at the two edges. */
                .header-center {
                    display: none;
                }
            }
            /* The overlay centres its links when they fit and scrolls when
               they do not. justify-content: center alone pushed the first
               link above the screen and the button below it on a phone held
               sideways (390px tall), with no way to scroll to either. Auto
               margins on the first and last item centre the column but
               collapse to zero once it overflows, so it starts at the top. */
            .mobile-nav-overlay {
                justify-content: flex-start !important;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 24px 0;
            }
            .mobile-nav-overlay > :first-child { margin-top: auto; }
            .mobile-nav-overlay > :last-child { margin-bottom: auto; }
            @media (max-height: 500px) {
                .mobile-nav-overlay {
                    gap: 6px !important;
                    padding: 64px 0 16px;
                }
                .mobile-nav-overlay > .btn { margin-top: 12px !important; }
            }
            .header-right .account{background:#183e78;color:#fff8ec;border-color:#183e78}
            .header-container .header-right{gap:12px}
            .header-container .btn,.hero-actions .btn,.header-center a{white-space:nowrap}
            @media(min-width:1025px){.header-container.scrolled,.header-container.top{grid-template-columns:auto 1fr auto;column-gap:16px}.header-container .header-center{gap:clamp(16px,2.1vw,36px)}}
            @media(min-width:1025px) and (max-width:1180px){.header-container .nav-link{font-size:12px;letter-spacing:.13em}.header-container .header-center{gap:16px}.header-container .header-right .btn{padding-inline:16px}}
            @media(max-width:1024px){.header-container .header-right .btn{padding:12px 13px;font-size:11px}.header-container .header-right{gap:6px}.header-right .desktop-only.btn{display:flex!important}.mobile-nav-overlay{gap:clamp(6px,3vh,30px)!important}}
            @media(max-width:374px){.header-container .header-right .btn{padding-inline:8px;font-size:10px}.header-container .header-right{gap:2px}}
            @media(max-width:700px){.hero-actions .btn{min-width:min(240px, 85vw)}}
            @media(min-width:701px) and (max-width:850px){.hero-actions .btn{padding-inline:20px}}
            @media(max-width:350px){.header-container.scrolled,.header-container.top{padding-inline:10px}.header-container .header-right .btn{letter-spacing:.04em}}
            .header-right .account:hover{background:#102f60;color:white}
        `}} />

        <header className={`header-container ${scrolled ? 'scrolled' : 'top'}${inHero && !menuOpen ? ' in-hero' : ''}`} style={barStyle}>
            
            {/* Left Column - the mark */}
            <div className="header-left">
                <Link href="/" onClick={closeMenu} aria-label={content.brand.logoAlt || 'Home'} style={{ display: 'inline-block', position: 'relative', height: scrolled ? '42px' : '50px', width: scrolled ? '42px' : '50px', transition: 'all 0.4s ease' }}>
                    {/* unoptimized for the same reason as the hero and footer marks:
                        this logo depends on its alpha channel (it sits on a
                        translucent bar over video). The optimiser flattens that
                        alpha to a black ground. This placement happens to render
                        today, but it is the same asset through the same pipeline -
                        pinning it to the original file keeps all three logo
                        placements consistent and immune to that re-encode. */}
                    {content.brand.logo && <Image
                        src={content.brand.logo}
                        alt=""
                        fill
                        style={{ objectFit: 'contain' }}
                        sizes="100px"
                        priority
                        unoptimized
                    />}
                </Link>
            </div>

            {/* Center Column - section navigation */}
            <nav className="header-center" aria-label="Primary">
                {links.map((l, i) => (
                    <Link key={`${l.href}-${i}`} href={l.href} className="nav-link desktop-only">{l.label}</Link>
                ))}
                <a href={guestUrl} className="nav-link desktop-only">Loyalty</a>
            </nav>

            {/* Right Column - CTA & Mobile Hamburger */}
            <div className="header-right">
                <AccountLink />
                {content.button.visible && <CmsButton link={content.button.link} whatsapp={whatsapp} className="btn btn-primary desktop-only" />}
                
                {/* Mobile Hamburger */}
                <button 
                    className={`mobile-menu-btn ${menuOpen ? 'active' : ''}`} 
                    aria-label="Toggle mobile menu"
                    aria-expanded={menuOpen}
                    aria-controls="mobile-nav-menu"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    <span className="hamburger" style={{
                        display: 'block',
                        width: '24px',
                        height: '2px',
                        backgroundColor: menuOpen ? 'transparent' : 'var(--color-text-primary)',
                        position: 'relative',
                        transition: 'all 0.3s ease'
                    }}>
                        {/* left:0 is load-bearing. These bars are absolutely
                            positioned but only set top/bottom, so their horizontal
                            placement fell back to the CSS "static position" - which
                            the inherited centre text-alignment resolved to the middle
                            of the 24px track, offsetting both outer bars 12px right
                            of the middle bar. The icon rendered as a zigzag rather
                            than three stacked rules. */}
                        <span style={{
                            position: 'absolute',
                            left: 0,
                            width: '24px',
                            height: '2px',
                            backgroundColor: 'var(--color-text-primary)',
                            top: menuOpen ? '0' : '-8px',
                            transform: menuOpen ? 'rotate(45deg)' : 'none',
                            transition: 'all 0.3s ease'
                        }}></span>
                        <span style={{
                            position: 'absolute',
                            left: 0,
                            width: '24px',
                            height: '2px',
                            backgroundColor: 'var(--color-text-primary)',
                            bottom: menuOpen ? '0' : '-8px',
                            transform: menuOpen ? 'rotate(-45deg)' : 'none',
                            transition: 'all 0.3s ease'
                        }}></span>
                    </span>
                </button>
            </div>

            {/* Mobile Nav Overlay */}
            <nav
                id="mobile-nav-menu"
                className={`mobile-nav-overlay ${menuOpen ? 'active' : ''}`}
                aria-hidden={!menuOpen}
                inert={!menuOpen}
                style={{
                    position: 'fixed',
                    top: 0,
                    right: 0,
                    width: '100%',
                    height: '100dvh',
                    backgroundColor: 'rgba(255, 248, 236, 0.98)',
                    backdropFilter: 'blur(20px)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '40px',
                    // Slide via transform (not `right`) so the panel is never
                    // positioned off-screen in layout - avoids inflating the
                    // containing block and reliably animates in/out.
                    transform: menuOpen ? 'translateX(0)' : 'translateX(100%)',
                    transition: 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)',
                    zIndex: 99
                }}
            >
                {links.map((l, i) => (
                    <Link key={`${l.href}-${i}`} href={l.href} style={mobileLinkStyle} onClick={closeMenu}>{l.label}</Link>
                ))}
                <a href={guestUrl} style={mobileLinkStyle} onClick={closeMenu}>Loyalty</a>
                {content.button.visible && <CmsButton link={content.button.link} whatsapp={whatsapp} onClick={closeMenu} className="btn btn-primary" style={{marginTop: '24px'}} />}
            </nav>
        </header>
        </>
    );
}
