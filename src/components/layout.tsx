import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';

import { useAuth, useMe } from '../auth';
import { Icon, type IconName } from './icons';
import { button } from './ui';

const links: { to: string; label: string; icon: IconName }[] = [
    { to: '/', label: 'Stock', icon: 'boxes' },
    { to: '/alerts', label: 'Alerts', icon: 'bell' },
    { to: '/suppliers', label: 'Suppliers', icon: 'truck' },
    { to: '/categories', label: 'Categories', icon: 'tag' },
];

export function Layout({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
    const { user, open_alerts } = useMe();
    const { logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        document.title = `${title} · Stockroom`;
    }, [title]);

    async function signOut() {
        await logout();
        void navigate('/login');
    }

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <header className="border-b border-zinc-200 bg-white">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
                    <Link to="/" className="font-semibold">
                        Stockroom
                    </Link>
                    <nav className="flex gap-1">
                        {links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end
                                className={({ isActive }) =>
                                    `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-zinc-100 font-medium' : 'text-zinc-600 hover:text-zinc-900'}`
                                }
                            >
                                <Icon name={link.icon} />
                                {link.label}
                                {link.to === '/alerts' && open_alerts > 0 && (
                                    <span className="ml-1.5 rounded-full bg-red-600 px-1.5 text-xs text-white">
                                        {open_alerts}
                                    </span>
                                )}
                            </NavLink>
                        ))}
                    </nav>
                    <div className="ml-auto flex items-center gap-3 text-sm text-zinc-600">
                        <span>
                            {user.name} · {user.role}
                        </span>
                        <button type="button" onClick={() => void signOut()} className={button('secondary')}>
                            <Icon name="logout" />
                            Log out
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-5xl px-4 py-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-semibold">{title}</h1>
                    {actions}
                </div>
                {children}
            </main>
        </div>
    );
}
