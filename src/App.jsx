import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import api from './api';
import {
  Users,
  LayoutDashboard,
  UserCheck,
  LogOut,
  Vote,
  Calendar,
  FileText,
  Shield,
  Menu,
  X,
  ChevronRight,
  TrendingUp,
  Activity,
  Sparkles,
  ArrowRight,
  Check,
  Clock,
  Bell
} from 'lucide-react';

// Auth Context
const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/user')
        .then(res => {
          setUser(res.data);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    api.post('/logout').finally(() => {
      localStorage.removeItem('token');
      setUser(null);
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '1.5rem' }}>
        <div className="loader"></div>
        <p style={{ color: 'var(--slate-500)', fontWeight: 500 }}>Chargement de votre espace...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
          <Route path="/*" element={user ? <DashboardLayout /> : <Navigate to="/login" />} />
        </Routes>
      </Router>
    </AuthContext.Provider>
  );
}

// ============================================
// DASHBOARD LAYOUT
// ============================================
function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Tableau de bord', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Membres', path: '/members', icon: Users },
  ];

  if (user?.role === 'admin' || user?.role === 'bureau') {
    navItems.push({ name: 'Validations', path: '/members/pending', icon: UserCheck });
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Premium Sidebar */}
      <aside className="sidebar">
        <div style={{ marginBottom: '3rem' }}>
          <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary-500) 0%, var(--primary-600) 100%)',
              padding: '0.75rem',
              borderRadius: '14px',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)'
            }}>
              <Shield size={24} color="white" />
            </div>
            <span style={{ color: 'white', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em' }}>
              Digital Amical
            </span>
          </Link>
        </div>

        <nav style={{ flex: 1 }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{item.name}</span>
                {isActive && <ChevronRight size={16} style={{ marginLeft: 'auto' }} />}
              </Link>
            );
          })}
        </nav>

        {/* User Profile Section */}
        <div style={{
          marginTop: 'auto',
          paddingTop: '1.5rem',
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1rem',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '14px',
            marginBottom: '1rem'
          }}>
            <div className="avatar avatar-indigo">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ color: 'white', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{ color: 'var(--slate-400)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {user?.role}
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className="sidebar-link"
            style={{ width: '100%', border: 'none', cursor: 'pointer', background: 'transparent' }}
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{
        marginLeft: '280px',
        flex: 1,
        padding: '2.5rem 3rem',
        background: 'linear-gradient(180deg, var(--slate-50) 0%, white 100%)'
      }}>
        <div className="animate-fade-in-up">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/members" element={<Members />} />
            <Route path="/members/pending" element={<PendingMembers />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

// ============================================
// HOME PAGE
// ============================================
function Home() {
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Navigation */}
      <header className="glass" style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        padding: '1rem 2rem'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
            <Shield size={28} color="var(--primary-600)" />
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--slate-900)' }}>Digital Amical</span>
          </Link>
          <nav style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {user ? (
              <Link to="/dashboard" className="btn-premium btn-primary-premium">
                Mon Espace <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-premium btn-ghost">Connexion</Link>
                <Link to="/register" className="btn-premium btn-primary-premium">
                  <Sparkles size={18} />
                  Rejoindre
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-gradient" style={{ padding: '6rem 2rem 8rem' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
          <div className="animate-fade-in-up" style={{ marginBottom: '1.5rem' }}>
            <span className="badge-premium badge-primary" style={{ fontSize: '0.85rem' }}>
              <Sparkles size={14} style={{ marginRight: '0.5rem' }} />
              La nouvelle génération associative
            </span>
          </div>

          <h1 className="animate-fade-in-up stagger-1" style={{
            fontSize: 'clamp(2.5rem, 6vw, 4rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: '1.5rem',
            color: 'var(--slate-900)',
            letterSpacing: '-0.03em'
          }}>
            Votre Amicale Étudiante<br />
            <span className="text-gradient">Réinventée</span>
          </h1>

          <p className="animate-fade-in-up stagger-2" style={{
            fontSize: '1.25rem',
            color: 'var(--slate-500)',
            maxWidth: '600px',
            margin: '0 auto 2.5rem',
            lineHeight: 1.7
          }}>
            Une plateforme moderne pour gérer vos membres, organiser vos événements
            et dynamiser la vie de votre campus en toute simplicité.
          </p>

          <div className="animate-fade-in-up stagger-3" style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn-premium btn-primary-premium" style={{ padding: '1rem 2rem', fontSize: '1rem' }}>
              Commencer gratuitement <ArrowRight size={20} />
            </Link>
            <a href="#features" className="btn-premium btn-outline-premium" style={{ padding: '1rem 2rem', fontSize: '1rem' }}>
              Découvrir les fonctionnalités
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" style={{ padding: '6rem 2rem', background: 'white' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <h2 style={{
              fontSize: '2.25rem',
              fontWeight: 700,
              color: 'var(--slate-900)',
              marginBottom: '1rem'
            }}>
              Tout ce dont vous avez besoin
            </h2>
            <p style={{ color: 'var(--slate-500)', fontSize: '1.1rem', maxWidth: '500px', margin: '0 auto' }}>
              Des outils puissants et simples pour une gestion efficace de votre association.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            {[
              {
                icon: Vote,
                title: 'Élections Digitales',
                desc: 'Organisez des scrutins transparents et sécurisés directement en ligne.',
                color: 'var(--primary-600)',
                bg: 'var(--primary-100)'
              },
              {
                icon: Calendar,
                title: 'Agenda Intelligent',
                desc: 'Planifiez vos événements et gérez les inscriptions automatiquement.',
                color: '#059669',
                bg: '#d1fae5'
              },
              {
                icon: FileText,
                title: 'Documents Centralisés',
                desc: 'Accès instantané aux PV, statuts et bilans pour tous les membres.',
                color: '#d97706',
                bg: '#fef3c7'
              }
            ].map((feature, i) => (
              <div key={i} className="feature-card animate-fade-in-up" style={{ animationDelay: `${i * 0.15}s` }}>
                <div className="feature-icon" style={{ background: feature.bg, color: feature.color }}>
                  <feature.icon size={28} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.75rem' }}>
                  {feature.title}
                </h3>
                <p style={{ color: 'var(--slate-500)', lineHeight: 1.7 }}>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '3rem 2rem',
        background: 'var(--slate-900)',
        color: 'var(--slate-400)',
        textAlign: 'center'
      }}>
        <p>© 2026 Digital Amical. Construit avec ❤️ pour les associations étudiantes.</p>
      </footer>
    </div>
  );
}

// ============================================
// LOGIN PAGE
// ============================================
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/login', { email, password });
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.email?.[0] || 'Identifiants incorrects');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      background: 'linear-gradient(135deg, var(--slate-50) 0%, var(--primary-50) 100%)'
    }}>
      <div className="card-premium animate-fade-in-up" style={{ width: '100%', maxWidth: '440px', padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', textDecoration: 'none' }}>
            <Shield size={32} color="var(--primary-600)" />
          </Link>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
            Bon retour !
          </h1>
          <p style={{ color: 'var(--slate-500)' }}>Connectez-vous à votre espace</p>
        </div>

        {error && (
          <div style={{
            padding: '1rem',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            color: '#dc2626',
            marginBottom: '1.5rem',
            fontSize: '0.9rem'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
              Adresse email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="vous@exemple.com"
              className="input-premium"
            />
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="input-premium"
            />
          </div>

          <button
            type="submit"
            className="btn-premium btn-primary-premium"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem' }}>
            Pas encore de compte ?{' '}
            <Link to="/register" style={{ color: 'var(--primary-600)', fontWeight: 600, textDecoration: 'none' }}>
              Créer un compte
            </Link>
          </p>
          <Link to="/" style={{ color: 'var(--slate-400)', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-block', marginTop: '1rem' }}>
            ← Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

// ============================================
// REGISTER PAGE
// ============================================
function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/register', { name, email, password, password_confirmation: passwordConfirmation });
      setSuccess(res.data.message || 'Inscription réussie ! Votre demande est en attente de validation.');
    } catch (err) {
      setError(err.response?.data?.message || Object.values(err.response?.data?.errors || {}).flat().join(' ') || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      background: 'linear-gradient(135deg, var(--slate-50) 0%, var(--primary-50) 100%)'
    }}>
      <div className="card-premium animate-fade-in-up" style={{ width: '100%', maxWidth: '500px', padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', textDecoration: 'none' }}>
            <Shield size={32} color="var(--primary-600)" />
          </Link>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
            Créer un compte
          </h1>
          <p style={{ color: 'var(--slate-500)' }}>Rejoignez votre amicale en quelques clics</p>
        </div>

        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', color: '#dc2626', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', color: '#16a34a', marginBottom: '1.5rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Check size={20} />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
              Nom complet
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="Jean Dupont"
              className="input-premium"
            />
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
              Adresse email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="jean@universite.fr"
              className="input-premium"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
                Mot de passe
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="input-premium"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: 'var(--slate-700)', fontSize: '0.9rem' }}>
                Confirmer
              </label>
              <input
                type="password"
                value={passwordConfirmation}
                onChange={e => setPasswordConfirmation(e.target.value)}
                required
                placeholder="••••••••"
                className="input-premium"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-premium btn-primary-premium"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Inscription en cours...' : 'Créer mon compte'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem' }}>
            Déjà inscrit ?{' '}
            <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600, textDecoration: 'none' }}>
              Se connecter
            </Link>
          </p>
          <Link to="/" style={{ color: 'var(--slate-400)', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-block', marginTop: '1rem' }}>
            ← Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

// ============================================
// DASHBOARD PAGE
// ============================================
function Dashboard() {
  const { user } = useAuth();

  const stats = [
    { icon: Users, value: '126', label: 'Membres Actifs', type: 'indigo' },
    { icon: TrendingUp, value: '+24', label: 'Nouveaux ce mois', type: 'emerald' },
    { icon: Activity, value: '3', label: 'Événements à venir', type: 'amber' }
  ];

  const quickActions = [
    {
      icon: Vote,
      title: 'Élections du Bureau',
      desc: 'Les candidatures sont ouvertes jusqu\'au 20 Janvier.',
      badge: 'À Venir',
      badgeType: 'primary',
      iconBg: 'var(--primary-100)',
      iconColor: 'var(--primary-600)'
    },
    {
      icon: Calendar,
      title: 'Soirée d\'Intégration',
      desc: 'La billetterie est maintenant ouverte !',
      badge: null,
      iconBg: '#fef3c7',
      iconColor: '#d97706'
    },
    {
      icon: FileText,
      title: 'CR Réunion Janvier',
      desc: 'Le compte-rendu est disponible en consultation.',
      badge: 'Nouveau',
      badgeType: 'success',
      iconBg: '#d1fae5',
      iconColor: '#059669'
    }
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--slate-900)' }}>
            Bonjour, {user?.name.split(' ')[0]} 👋
          </h1>
        </div>
        <p style={{ color: 'var(--slate-500)', fontSize: '1.05rem' }}>
          Voici un aperçu de l'activité de votre amicale aujourd'hui.
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        {stats.map((stat, i) => (
          <div key={i} className="stat-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
            <div className={`stat-icon ${stat.type}`}>
              <stat.icon size={28} />
            </div>
            <div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--slate-900)' }}>Accès Rapide</h2>
        <Link to="/events" style={{ color: 'var(--primary-600)', fontWeight: 500, textDecoration: 'none', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          Voir tout <ChevronRight size={16} />
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {quickActions.map((action, i) => (
          <div key={i} className="card-premium animate-fade-in-up" style={{ padding: '1.75rem', animationDelay: `${i * 0.1 + 0.3}s`, cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{
                background: action.iconBg,
                color: action.iconColor,
                padding: '0.75rem',
                borderRadius: '14px'
              }}>
                <action.icon size={22} />
              </div>
              {action.badge && (
                <span className={`badge-premium badge-${action.badgeType}`}>
                  {action.badge}
                </span>
              )}
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
              {action.title}
            </h3>
            <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem', margin: 0, lineHeight: 1.6 }}>
              {action.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// MEMBERS PAGE
// ============================================
function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/members').then(res => {
      setMembers(res.data.members);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
            Annuaire des Membres
          </h1>
          <p style={{ color: 'var(--slate-500)' }}>
            {members.length} membre{members.length > 1 ? 's' : ''} enregistré{members.length > 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn-premium btn-outline-premium">
          Télécharger PDF
        </button>
      </div>

      <div className="card-premium animate-fade-in-up" style={{ overflow: 'hidden', padding: 0 }}>
        {loading ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div className="loader" style={{ margin: '0 auto 1rem' }}></div>
            <p style={{ color: 'var(--slate-500)' }}>Chargement des membres...</p>
          </div>
        ) : (
          <table className="table-premium">
            <thead>
              <tr>
                <th>Membre</th>
                <th>Contact</th>
                <th>Statut</th>
                <th>Rôle</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.id} className="animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className="avatar avatar-indigo">{m.name.charAt(0)}</div>
                      <span style={{ fontWeight: 600, color: 'var(--slate-800)' }}>{m.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--slate-600)' }}>{m.email}</td>
                  <td>
                    <span className={`badge-premium ${m.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>
                      {m.status === 'active' ? 'Actif' : m.status}
                    </span>
                  </td>
                  <td>
                    <span className="badge-premium badge-neutral" style={{ textTransform: 'capitalize' }}>
                      {m.role}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--slate-400)', padding: '0.5rem' }}>
                      <Menu size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ============================================
// PENDING MEMBERS PAGE
// ============================================
function PendingMembers() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = () => {
    setLoading(true);
    api.get('/members/pending').then(res => {
      setMembers(res.data.members);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  const handleStatus = async (id, status) => {
    setProcessing(id);
    try {
      await api.post(`/members/${id}/status`, { status });
      loadMembers();
    } catch (error) {
      alert('Erreur lors de la mise à jour');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
          Demandes d'Adhésion
        </h1>
        <p style={{ color: 'var(--slate-500)' }}>
          Validez ou refusez les nouvelles inscriptions
        </p>
      </div>

      <div className="card-premium animate-fade-in-up" style={{ overflow: 'hidden', padding: 0 }}>
        {loading ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div className="loader" style={{ margin: '0 auto 1rem' }}></div>
          </div>
        ) : members.length === 0 ? (
          <div style={{ padding: '5rem 2rem', textAlign: 'center' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: '#d1fae5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <Check size={40} color="#059669" />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.5rem' }}>
              Tout est à jour !
            </h3>
            <p style={{ color: 'var(--slate-500)' }}>Aucune demande en attente pour le moment.</p>
          </div>
        ) : (
          <table className="table-premium">
            <thead>
              <tr>
                <th>Candidat</th>
                <th>Email</th>
                <th>Date de demande</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.id} className="animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className="avatar avatar-amber">{m.name.charAt(0)}</div>
                      <span style={{ fontWeight: 600, color: 'var(--slate-800)' }}>{m.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--slate-600)' }}>{m.email}</td>
                  <td style={{ color: 'var(--slate-500)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={14} />
                    {new Date(m.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleStatus(m.id, 'active')}
                        disabled={processing === m.id}
                        className="btn-premium"
                        style={{
                          background: '#059669',
                          color: 'white',
                          padding: '0.5rem 1rem',
                          fontSize: '0.85rem',
                          opacity: processing === m.id ? 0.7 : 1
                        }}
                      >
                        <Check size={16} />
                        Valider
                      </button>
                      <button
                        onClick={() => handleStatus(m.id, 'blocked')}
                        disabled={processing === m.id}
                        className="btn-premium"
                        style={{
                          background: '#ef4444',
                          color: 'white',
                          padding: '0.5rem 0.75rem',
                          fontSize: '0.85rem',
                          opacity: processing === m.id ? 0.7 : 1
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default App;
