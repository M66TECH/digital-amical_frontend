import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from './supabase';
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
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Récupère la session initiale
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Écoute les changements d'état d'auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profils')
      .select('*')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setProfile(data);
    }
    setLoading(false);
  };

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  // L'objet enrichi transmis au contexte (user Supabase + profil)
  const authUser = user
    ? { ...user, name: profile?.nom_complet || user.email, role: profile?.role || 'membre', status: profile?.statut || 'pending' }
    : null;

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '1.5rem' }}>
        <div className="loader"></div>
        <p style={{ color: 'var(--slate-500)', fontWeight: 500 }}>Chargement de votre espace...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user: authUser, login, logout, fetchProfile }}>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={authUser ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={authUser ? <Navigate to="/dashboard" /> : <Register />} />

          {/* Vérification du statut "pending" avant d'accéder au dashboard */}
          <Route
            path="/*"
            element={
              !authUser ? (
                <Navigate to="/login" />
              ) : authUser.status === 'pending' ? (
                <WaitingRoom />
              ) : (
                <DashboardLayout />
              )
            }
          />
        </Routes>
      </Router>
    </AuthContext.Provider>
  );
}

// ============================================
// WAITING ROOM PAGE (Pour les profils 'pending')
// ============================================
function WaitingRoom() {
  const { user, logout } = useAuth();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, var(--slate-50) 0%, var(--slate-100) 100%)',
      padding: '1rem'
    }}>
      <div className="card-premium animate-fade-in-up" style={{ maxWidth: '450px', width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{
          width: '70px',
          height: '70px',
          borderRadius: '50%',
          background: 'var(--amber-100)',
          color: 'var(--amber-600)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.5rem'
        }}>
          <Clock size={34} />
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '1rem' }}>
          En attente de validation
        </h2>

        <p style={{ color: 'var(--slate-600)', lineHeight: '1.6', marginBottom: '2rem' }}>
          Bonjour <strong>{user?.name?.split(' ')[0]}</strong>,<br /><br />
          Votre inscription a bien été enregistrée. Cependant, un membre du bureau doit vérifier et valider votre profil avant que vous ne puissiez accéder à la plateforme.
        </p>

        <div style={{ padding: '1rem', background: 'var(--slate-50)', borderRadius: '8px', border: '1px solid var(--slate-200)', marginBottom: '2rem' }}>
          <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem', margin: 0 }}>
            Vous recevrez un email dès que votre compte sera activé.
          </p>
        </div>

        <button
          onClick={logout}
          className="btn-premium btn-outline-premium"
          style={{ width: '100%' }}
        >
          <LogOut size={18} style={{ marginRight: '0.5rem' }} /> Se déconnecter pour l'instant
        </button>
      </div>
    </div>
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

  if (user?.role === 'admin') {
    navItems.push({ name: 'Logs système', path: '/admin/logs', icon: Activity });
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
              {user?.name?.charAt(0).toUpperCase()}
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
        marginLeft: '220px',
        flex: 1,
        padding: '2rem',
        background: 'linear-gradient(180deg, var(--slate-50) 0%, white 100%)'
      }}>
        <div className="animate-fade-in-up">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/members" element={<Members />} />
            <Route path="/members/pending" element={<PendingMembers />} />
            <Route path="/admin/logs" element={user?.role === 'admin' ? <AuditLogs /> : <Navigate to="/dashboard" />} />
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
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      if (err.message?.includes('Invalid login credentials')) {
        setError('Email ou mot de passe incorrect.');
      } else if (err.message?.includes('Email not confirmed')) {
        setError('Votre email n\'a pas encore été confirmé. Vérifiez votre boîte mail.');
      } else {
        setError(err.message || 'Erreur lors de la connexion.');
      }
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
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');

  // Champs additionnels
  const [categorie, setCategorie] = useState('etudiant'); // 'diplome', 'eleve', 'etudiant'
  const [specialite, setSpecialite] = useState('');
  const [fonction, setFonction] = useState('');
  const [etablissement, setEtablissement] = useState('');
  const [universite, setUniversite] = useState('');
  const [telephone, setTelephone] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== passwordConfirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      // 1. Créer le compte Supabase Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: `${prenom} ${nom}`.trim(),
            prenom,
            nom,
            categorie,
            specialite: categorie === 'diplome' ? specialite : null,
            fonction: categorie === 'diplome' ? fonction : null,
            etablissement: categorie === 'eleve' ? etablissement : null,
            universite: categorie === 'etudiant' ? universite : null,
            telephone
          }
        }
      });

      if (signUpError) throw signUpError;

      // 2. Le profil est automatiquement créé via le trigger SQL 'creer_profil_nouvel_utilisateur'

      setSuccess('Inscription réussie ! Votre demande est en attente de validation par le bureau.');
    } catch (err) {
      if (err.message?.includes('User already registered')) {
        setError('Un compte existe déjà avec cet email.');
      } else if (err.message?.includes('Password should be at least')) {
        setError('Le mot de passe doit contenir au moins 6 caractères.');
      } else {
        setError(err.message || 'Erreur lors de l\'inscription.');
      }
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

        {!success && (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Prénom <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="text"
                  value={prenom}
                  onChange={e => setPrenom(e.target.value)}
                  required
                  pattern="^[a-zA-ZÀ-ÿ\s\-']+$"
                  title="Le prénom ne doit contenir que des lettres, des espaces, des tirets ou des apostrophes."
                  placeholder="Ex: Jean"
                  className="input-premium-sm"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Nom <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="text"
                  value={nom}
                  onChange={e => setNom(e.target.value)}
                  required
                  pattern="^[a-zA-ZÀ-ÿ\s\-']+$"
                  title="Le nom ne doit contenir que des lettres, des espaces, des tirets ou des apostrophes."
                  placeholder="Ex: Dupont"
                  className="input-premium-sm"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Adresse email <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="jean@universite.fr"
                  className="input-premium-sm"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Téléphone <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="tel"
                  value={telephone}
                  onChange={e => setTelephone(e.target.value)}
                  required
                  pattern="^\+?[0-9\s\-]{8,}$"
                  title="Le numéro de téléphone doit contenir au moins 8 chiffres (indificatif + ou espaces acceptés)"
                  placeholder="Ex: +1 234 567 890"
                  className="input-premium-sm"
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                Vous êtes... <span style={{ color: 'var(--error)' }}>*</span>
              </label>
              <select
                value={categorie}
                onChange={e => setCategorie(e.target.value)}
                className="input-premium-sm"
                style={{ cursor: 'pointer', appearance: 'none', background: 'white url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23131313%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E") no-repeat right 0.75rem top 50%', backgroundSize: '0.65rem auto' }}
              >
                <option value="etudiant">Étudiant(e)</option>
                <option value="eleve">Élève</option>
                <option value="diplome">Diplômé(e)</option>
              </select>
            </div>

            {categorie === 'etudiant' && (
              <div className="animate-fade-in">
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Nom de votre université <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="text"
                  value={universite}
                  onChange={e => setUniversite(e.target.value)}
                  required
                  placeholder="Ex: Université de Paris"
                  className="input-premium-sm"
                />
              </div>
            )}

            {categorie === 'eleve' && (
              <div className="animate-fade-in">
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Nom de votre établissement <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="text"
                  value={etablissement}
                  onChange={e => setEtablissement(e.target.value)}
                  required
                  placeholder="Ex: Lycée Victor Hugo"
                  className="input-premium-sm"
                />
              </div>
            )}

            {categorie === 'diplome' && (
              <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                    Spécialité <span style={{ color: 'var(--error)' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={specialite}
                    onChange={e => setSpecialite(e.target.value)}
                    required
                    placeholder="Ex: Informatique"
                    className="input-premium-sm"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                    Fonction actuelle <span style={{ color: 'var(--error)' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={fonction}
                    onChange={e => setFonction(e.target.value)}
                    required
                    placeholder="Ex: Ingénieur Logiciel"
                    className="input-premium-sm"
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Mot de passe <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="input-premium-sm"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 600, color: 'var(--slate-700)', fontSize: '0.85rem' }}>
                  Confirmer <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input
                  type="password"
                  value={passwordConfirmation}
                  onChange={e => setPasswordConfirmation(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="input-premium-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-premium btn-primary-premium"
              style={{ width: '100%', marginTop: '0.75rem', padding: '0.875rem', fontSize: '1rem' }}
              disabled={loading}
            >
              {loading ? 'Inscription en cours...' : 'Créer mon compte'}
            </button>
          </form>
        )}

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
  const [stats, setStats] = useState({ total: 0, newThisMonth: 0, events: 3 });

  useEffect(() => {
    const fetchStats = async () => {
      // Membres actifs
      const { count: totalCount } = await supabase
        .from('profils')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'active');

      // Nouveaux ce mois
      const firstDayOfMonth = new Date();
      firstDayOfMonth.setDate(1);
      firstDayOfMonth.setHours(0, 0, 0, 0);
      const { count: newCount } = await supabase
        .from('profils')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'active')
        .gte('cree_le', firstDayOfMonth.toISOString());

      setStats({
        total: totalCount || 0,
        newThisMonth: newCount || 0,
        events: 3
      });
    };
    fetchStats();
  }, []);

  const statCards = [
    { icon: Users, value: stats.total.toString(), label: 'Membres Actifs', type: 'indigo' },
    { icon: TrendingUp, value: `+${stats.newThisMonth}`, label: 'Nouveaux ce mois', type: 'emerald' },
    { icon: Activity, value: stats.events.toString(), label: 'Événements à venir', type: 'amber' }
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
            Bonjour, {user?.name?.split(' ')[0]} 👋
          </h1>
        </div>
        <p style={{ color: 'var(--slate-500)', fontSize: '1.05rem' }}>
          {(user?.role === 'admin' || user?.role === 'bureau')
            ? "Voici un aperçu de l'activité de votre amicale aujourd'hui."
            : "Bienvenue sur votre espace membre."}
        </p>
      </div>

      {/* Stats Grid (Admin/Bureau Uniquement) */}
      {(user?.role === 'admin' || user?.role === 'bureau') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
          {statCards.map((stat, i) => (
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
      )}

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
    </div >
  );
}

// ============================================
// MEMBERS PAGE
// ============================================
function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMembers = async () => {
      const { data, error } = await supabase
        .from('profils')
        .select('*')
        .eq('statut', 'active')
        .order('nom_complet', { ascending: true });

      if (!error && data) {
        setMembers(data);
      }
      setLoading(false);
    };
    fetchMembers();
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
                      <div className="avatar avatar-indigo">{(m.nom_complet || m.email)?.charAt(0)}</div>
                      <span style={{ fontWeight: 600, color: 'var(--slate-800)' }}>{m.nom_complet || 'N/A'}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--slate-600)' }}>{m.email}</td>
                  <td>
                    <span className={`badge-premium ${m.statut === 'active' ? 'badge-success' : 'badge-neutral'}`}>
                      {m.statut === 'active' ? 'Actif' : m.statut}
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

  const loadMembers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profils')
      .select('*')
      .eq('statut', 'pending')
      .order('cree_le', { ascending: true });

    if (!error && data) {
      setMembers(data);
    }
    setLoading(false);
  };

  const handleStatus = async (id, status) => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('admin_definir_role_statut', {
        p_id_utilisateur: id,
        p_statut: status
      });

      if (error) throw error;
      await loadMembers();
    } catch (err) {
      alert('Erreur lors de la mise à jour : ' + err.message);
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
                      <div className="avatar avatar-amber">{(m.nom_complet || m.email)?.charAt(0)}</div>
                      <span style={{ fontWeight: 600, color: 'var(--slate-800)' }}>{m.nom_complet || 'N/A'}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--slate-600)' }}>{m.email}</td>
                  <td style={{ color: 'var(--slate-500)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={14} />
                    {new Date(m.cree_le).toLocaleDateString('fr-FR')}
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
// ============================================
// AUDIT LOGS PAGE (Admin Only)
// ============================================
function AuditLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // States pour filtres et détails
  const [filterAction, setFilterAction] = useState('');
  const [filterTable, setFilterTable] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [expandedLogId, setExpandedLogId] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('journal_audit')
      .select('*')
      .order('survenu_le', { ascending: false })
      .limit(150);

    if (!error && data) {
      setLogs(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.role === 'admin') fetchLogs();
  }, [user]);

  if (user?.role !== 'admin') return <Navigate to="/dashboard" />;

  // Filtrage local des logs
  const filteredLogs = React.useMemo(() => {
    return logs.filter(log => {
      const matchAction = filterAction ? log.action === filterAction : true;
      const matchTable = filterTable ? log.table_nom === filterTable : true;
      const matchEmail = searchEmail ? (log.acteur_email || '').toLowerCase().includes(searchEmail.toLowerCase()) : true;
      return matchAction && matchTable && matchEmail;
    });
  }, [logs, filterAction, filterTable, searchEmail]);

  return (
    <div>
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--slate-900)', marginBottom: '0.25rem' }}>
            Logs Système & Audit
          </h1>
          <p style={{ color: 'var(--slate-500)', fontSize: '0.95rem' }}>
            Traçabilité totale des actions administratives (Inserts, Updates, Deletes).
          </p>
        </div>
        <button className="btn-premium btn-ghost" onClick={fetchLogs} disabled={loading}>
          <Activity size={18} style={{ marginRight: '0.5rem' }} /> Rafraîchir
        </button>
      </div>

      {/* Barre de filtres */}
      <div style={{
        display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap',
        background: 'white', padding: '1rem', borderRadius: '14px', border: '1px solid var(--slate-100)'
      }}>
        <div style={{ flex: '1 1 200px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--slate-500)', marginBottom: '0.25rem', fontWeight: 600 }}>Action</label>
          <select className="input-premium-sm" value={filterAction} onChange={(e) => setFilterAction(e.target.value)}>
            <option value="">Toutes les actions</option>
            <option value="INSERT">INSERT (Création)</option>
            <option value="UPDATE">UPDATE (Modification)</option>
            <option value="DELETE">DELETE (Suppression)</option>
          </select>
        </div>
        <div style={{ flex: '1 1 200px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--slate-500)', marginBottom: '0.25rem', fontWeight: 600 }}>Table</label>
          <select className="input-premium-sm" value={filterTable} onChange={(e) => setFilterTable(e.target.value)}>
            <option value="">Toutes les tables</option>
            <option value="profils">Profils</option>
            <option value="journal_audit">Journal d'Audit (Accès)</option>
          </select>
        </div>
        <div style={{ flex: '2 1 300px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--slate-500)', marginBottom: '0.25rem', fontWeight: 600 }}>Recherche (Email acteur)</label>
          <input
            type="text"
            className="input-premium-sm"
            placeholder="Rechercher par adresse email..."
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="card-premium" style={{ padding: '0', overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--slate-500)' }}>Chargement des logs...</div>
        ) : filteredLogs.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--slate-500)' }}>Aucun log ne correspond à ces critères.</div>
        ) : (
          <table className="table-premium" style={{ fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Date / Heure</th>
                <th>Type</th>
                <th>Table</th>
                <th>Acteur Email</th>
                <th>Rôle</th>
                <th>Cible (ID)</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <React.Fragment key={log.id}>
                  <tr
                    style={{ cursor: 'pointer', background: expandedLogId === log.id ? 'var(--slate-50)' : 'transparent' }}
                    onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                  >
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--slate-700)' }}>
                        {new Date(log.survenu_le).toLocaleDateString('fr-FR')}
                      </div>
                      <div style={{ color: 'var(--slate-400)', fontSize: '0.75rem' }}>
                        {new Date(log.survenu_le).toLocaleTimeString('fr-FR')}
                      </div>
                    </td>
                    <td>
                      <span className={`badge-premium badge-${log.action === 'INSERT' ? 'success' : log.action === 'DELETE' ? 'warning' : 'primary'}`} style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--slate-900)' }}>{log.table_nom}</td>
                    <td>{log.acteur_email || 'Système Autonome'}</td>
                    <td>
                      {log.acteur_role ? (
                        <span className="badge-premium badge-neutral" style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}>
                          {log.acteur_role}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      <code style={{ background: 'var(--slate-100)', padding: '0.2rem 0.4rem', borderRadius: '4px', color: 'var(--slate-600)' }}>
                        {log.cle_primaire?.id?.substring(0, 8) || 'N/A'}...
                      </code>
                    </td>
                  </tr>

                  {/* Ligne d'extension des détails */}
                  {expandedLogId === log.id && (
                    <tr>
                      <td colSpan="6" style={{ background: 'var(--slate-50)', padding: '1.5rem', borderBottom: '2px solid var(--slate-200)', whiteSpace: 'normal' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem' }}>

                          {/* Infos Techniques */}
                          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '2rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                            <div>
                              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--slate-500)', textTransform: 'uppercase' }}>Adresse IP</span>
                              <div style={{ fontSize: '0.9rem', color: 'var(--slate-800)', fontFamily: 'monospace' }}>{log.ip_client || 'Non disponible'}</div>
                            </div>
                            <div>
                              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--slate-500)', textTransform: 'uppercase' }}>User-Agent (Navigateur)</span>
                              <div style={{ fontSize: '0.85rem', color: 'var(--slate-600)', maxWidth: '500px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={log.agent_utilisateur}>
                                {log.agent_utilisateur || 'Non disponible'}
                              </div>
                            </div>
                          </div>

                          {/* Avant / Après */}
                          {(log.action === 'UPDATE' || log.action === 'DELETE') && (
                            <div style={{ background: 'white', padding: '1rem', border: '1px solid var(--amber-200)', borderRadius: '8px' }}>
                              <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--amber-700)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><X size={14} /> Anciennes Données</h4>
                              <pre style={{ margin: 0, fontSize: '0.75rem', color: 'var(--slate-600)', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                                {JSON.stringify(log.donnees_avant, null, 2)}
                              </pre>
                            </div>
                          )}

                          {(log.action === 'INSERT' || log.action === 'UPDATE') && (
                            <div style={{ background: 'white', padding: '1rem', border: '1px solid var(--emerald-200)', borderRadius: '8px', gridColumn: log.action === 'INSERT' ? '1 / -1' : 'auto' }}>
                              <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--emerald-700)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Check size={14} /> Nouvelles Données</h4>
                              <pre style={{ margin: 0, fontSize: '0.75rem', color: 'var(--slate-600)', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                                {JSON.stringify(log.donnees_apres, null, 2)}
                              </pre>
                            </div>
                          )}

                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default App;
