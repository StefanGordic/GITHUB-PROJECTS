import { Route, Routes } from 'react-router-dom';
import Layout, { ProtectedRoute } from './components/Layout';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductPage from './pages/ProductPage';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="proizvodi" element={<Catalog />} />
        <Route path="kategorija/:categoryId" element={<Catalog />} />
        <Route path="pretraga" element={<Catalog />} />
        <Route path="proizvod/:slug" element={<ProductPage />} />
        <Route path="korpa" element={<Cart />} />
        <Route path="placanje" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="prijava" element={<Login />} />
        <Route path="profil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
