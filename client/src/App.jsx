import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import PageTransition from './components/ui/PageTransition';
import ProtectedRoute from './components/ui/ProtectedRoute';
import Home from './pages/Home';
import ProductListing from './pages/ProductListing';
import ProductDetails from './pages/ProductDetails';
import Wishlist from './pages/Wishlist';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Orders from './pages/Orders';
import Login from './pages/Login';
import Register from './pages/Register';
import About from './pages/About';
import Contact from './pages/Contact';
import Legal from './pages/Legal';
import NotFound from './pages/NotFound';
import Spinner from './components/ui/Spinner';
import AdminRoute from './components/admin/AdminRoute';

// the admin area is loaded only when an admin opens it
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminInventory = lazy(() => import('./pages/admin/Inventory'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminCustomers = lazy(() => import('./pages/admin/Customers'));
const AdminMessages = lazy(() => import('./pages/admin/Messages'));

const page = (el) => <PageTransition>{el}</PageTransition>;
const guarded = (el) => <ProtectedRoute>{page(el)}</ProtectedRoute>;

export default function App() {
  return (
    <Suspense fallback={<Spinner full />}>
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="inventory" element={<AdminInventory />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="messages" element={<AdminMessages />} />
      </Route>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="men" element={page(<ProductListing gender="men" />)} />
          <Route path="women" element={page(<ProductListing gender="women" />)} />
          <Route path="product/:slug" element={page(<ProductDetails />)} />
          <Route path="about" element={page(<About />)} />
          <Route path="contact" element={page(<Contact />)} />
          <Route path="privacy" element={page(<Legal kind="privacy" />)} />
          <Route path="terms" element={page(<Legal kind="terms" />)} />
          <Route path="login" element={page(<Login />)} />
          <Route path="register" element={page(<Register />)} />
          <Route path="wishlist" element={guarded(<Wishlist />)} />
          <Route path="cart" element={guarded(<Cart />)} />
          <Route path="checkout" element={guarded(<Checkout />)} />
          <Route path="order-success/:orderId" element={guarded(<OrderSuccess />)} />
          <Route path="orders" element={guarded(<Orders />)} />
          <Route path="*" element={page(<NotFound />)} />
        </Route>
    </Routes>
    </Suspense>
  );
}
