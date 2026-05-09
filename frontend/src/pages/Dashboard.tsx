import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [documents, setDocuments] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDocuments = async () => {
      const token = localStorage.getItem('token');
      // If user isn't logged in, redirect them back to the auth page
      if (!token) {
        return navigate('/auth');
      }

      try {
        const res = await fetch('http://localhost:5000/api/documents', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setDocuments(data);
        } else {
          localStorage.removeItem('token');
          navigate('/auth');
        }
      } catch (err) {
        console.error('Error fetching documents:', err);
      }
    };

    fetchDocuments();
  }, [navigate]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        setDocuments(documents.filter(doc => doc._id !== id));
      } else {
        alert('Failed to delete document');
      }
    } catch (err) {
      console.error('Error deleting document:', err);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Your Saved Documents</h2>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button 
            onClick={() => navigate('/editor')}
            style={{ padding: '10px 20px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            + Create New Protected Note
          </button>
          <button 
            onClick={() => {
              localStorage.removeItem('token');
              navigate('/auth');
            }}
            style={{ padding: '10px 20px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Logout
          </button>
        </div>
      </div>

      {documents.length === 0 ? (
        <p style={{ marginTop: '20px', color: '#666' }}>You don't have any notes saved yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, marginTop: '20px' }}>
          {documents.map((doc) => (
            <li key={doc._id} style={{ border: '1px solid #ddd', margin: '10px 0', padding: '15px', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: '0 0 5px 0' }}>{doc.title || 'Untitled Note'}</h3>
                <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>
                  Last Checked & Verified: {new Date(doc.lastVerified).toLocaleString()}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button 
                  onClick={() => navigate(`/editor/${doc._id}`)}
                  style={{ padding: '5px 15px', background: '#f8f9fa', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Edit
                </button>
                <button 
                  onClick={() => handleDelete(doc._id)}
                  style={{ padding: '5px 15px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}