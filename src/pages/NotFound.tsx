import { Icon } from '../components/icons';
import { Link } from 'react-router';

export default function NotFound() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-white px-6 text-zinc-900">
            <main className="flex items-center gap-4 text-zinc-600">
                <span className="border-r border-zinc-200 pr-4 text-lg font-medium text-zinc-900">404</span>
                <p className="text-sm">
                    That page doesn't exist.{' '}
                    <Link to="/" className="inline-flex items-center gap-1 underline">
                        <Icon name="arrow-left" />
                        Back to stock
                    </Link>
                </p>
            </main>
        </div>
    );
}
