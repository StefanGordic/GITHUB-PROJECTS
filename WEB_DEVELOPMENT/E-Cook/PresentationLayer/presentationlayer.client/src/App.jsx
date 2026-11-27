import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import LoginPage from './pages/LoginPage';
import './App.css';
import PageNotFound from './pages/PageNotFound';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import DodajRecept from './pages/DodajReceptPage';
import SviReceptiPage from './pages/SviReceptiPage';
import ReceptPage from './pages/ReceptPage';
import OcenjeniReceptiPage from './pages/OcenjeniReceptiPage';
import MojiReceptiPage from './pages/MojiReceptiPage';
import ProtectedRoute from './helper/ProtectedRoute';
import OmiljeniReceptiPage from './pages/OmiljeniReceptiPage';

function App() {
  return (
    <Router> 
      <Routes>
        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} /> 
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} /> 

        <Route
          path="/profil"
          element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
        />
        <Route
          path="/dodaj-recept"
          element={<ProtectedRoute><DodajRecept /></ProtectedRoute>}
        />
        <Route
          path="/svi-recepti"
          element={<ProtectedRoute><SviReceptiPage /></ProtectedRoute>}
        />
        <Route
          path="/recept/:slug"
          element={<ProtectedRoute><ReceptPage /></ProtectedRoute>}
        />
        <Route
          path="/moji-recepti"
          element={<ProtectedRoute><MojiReceptiPage /></ProtectedRoute>}
        />
        <Route
          path="/ocenjeni-recepti"
          element={<ProtectedRoute><OcenjeniReceptiPage /></ProtectedRoute>}
        />

        <Route
          path="/omiljeni-recepti"
          element={<ProtectedRoute><OmiljeniReceptiPage /></ProtectedRoute>}
        />

        <Route path="*" element={<ProtectedRoute><PageNotFound /></ProtectedRoute>} />  
      </Routes>
    </Router>
  );
}

export default App;
