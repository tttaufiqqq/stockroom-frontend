import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';

import { AuthProvider, useAuth } from './auth';
import { ToastProvider } from './toast';

const Alerts = lazy(() => import('./pages/Alerts'));
const Categories = lazy(() => import('./pages/Categories'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Login = lazy(() => import('./pages/Login'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ProductForm = lazy(() => import('./pages/ProductForm'));
const ProductShow = lazy(() => import('./pages/ProductShow'));
const Suppliers = lazy(() => import('./pages/Suppliers'));

/** Signed-out visitors go to the login page; `catalog` pages are for admins. The API enforces both again. */
function Protected({ catalog = false, children }: { catalog?: boolean; children: ReactNode }) {
    const { me, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return null;
    }

    if (!me) {
        return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
    }

    if (catalog && !me.can.manage_catalog) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <ToastProvider>
                    <Suspense fallback={null}>
                        <Routes>
                            <Route path="/login" element={<Login />} />
                            <Route
                                path="/"
                                element={
                                    <Protected>
                                        <Dashboard />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/products/new"
                                element={
                                    <Protected catalog>
                                        <ProductForm />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/products/:id"
                                element={
                                    <Protected>
                                        <ProductShow />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/products/:id/edit"
                                element={
                                    <Protected catalog>
                                        <ProductForm />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/alerts"
                                element={
                                    <Protected>
                                        <Alerts />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/suppliers"
                                element={
                                    <Protected>
                                        <Suppliers />
                                    </Protected>
                                }
                            />
                            <Route
                                path="/categories"
                                element={
                                    <Protected>
                                        <Categories />
                                    </Protected>
                                }
                            />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </Suspense>
                </ToastProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
