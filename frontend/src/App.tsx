import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import './App.css';

function App() {
  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/auth';
  };

  return (
    <Router>
      <div className="App" style={{ fontFamily: 'system-ui, sans-serif' }}>
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '15px 30px', 
          background: '#f8f9fa', 
          borderBottom: '1px solid #dee2e6' 
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <h1 style={{ margin: 0, color: '#343a40', fontSize: '24px' }}>Vi-Notes</h1>
          </div>
          {localStorage.getItem('token') && (
            <button 
              onClick={handleLogout}
              style={{ background: 'transparent', border: '1px solid #dc3545', color: '#dc3545', padding: '5px 15px', borderRadius: '4px', cursor: 'pointer' }}
            >
              Logout
            </button>
          )}
        </header>

        <main style={{ padding: '20px' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/auth" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/editor/:id?" element={<Editor />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
