import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Standard UI States
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('');
  const [lastSavedTitle, setLastSavedTitle] = useState('');
  const [lastSavedContent, setLastSavedContent] = useState('');

  // ---------- THE FETCH EFFECT ----------
  useEffect(() => {
    if (!id) return;
    
    const fetchDoc = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/auth');

      try {
        const res = await fetch(`http://localhost:5000/api/documents/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const doc = await res.json();
          setTitle(doc.title || '');
          setContent(doc.content || '');
          setLastSavedTitle(doc.title || '');
          setLastSavedContent(doc.content || '');
        }
      } catch (err) {
        setStatus('❌ Failed to fetch document.');
      }
    };
    fetchDoc();
  }, [id, navigate]);

  // ---------- TELEMETRY REFS ----------
  // We use refs instead of state so re-renders don't mess up our math
  const lastKeyTime = useRef<number>(0);
  const intervals = useRef<number[]>([]);
  const keysTyped = useRef(0);
  const backspaces = useRef(0);
  const pasteVolume = useRef(0);
  const startTime = useRef<number>(Date.now());
  
  // NEW: Advanced Heuristic Refs
  const activeKeys = useRef<Record<string, number>>({});
  const dwellTimes = useRef<number[]>([]);
  const thinkingPauses = useRef(0);
  const navEvents = useRef(0);

  // Listen to keyboard strokes
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const now = Date.now();
    
    // Track interval between previous keydown and now to calculate rhythm standard deviation
    if (lastKeyTime.current !== 0) {
      const interval = now - lastKeyTime.current;
      intervals.current.push(interval);
      
      // NEW: Burstiness & Thinking measure. If they pause > 1 second, it's a human trait
      if (interval > 1000) {
        thinkingPauses.current++;
      }
    }
    lastKeyTime.current = now;

    // NEW: Dwell Time Measure. Record the exact time this specific key was pressed
    if (!activeKeys.current[e.key]) {
      activeKeys.current[e.key] = now;
    }

    // NEW: Navigation Measure. Humans use arrows to edit text inline.
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      navEvents.current++;
    }

    // Track accuracy (backspaces vs actual chars)
    if (e.key === 'Backspace') {
      backspaces.current++;
    } else if (e.key.length === 1) { 
      // If e.key is exactly length 1, they typed a character (not Shift, Ctrl, Alt, etc)
      keysTyped.current++;
    }
  };

  // NEW: Calculate Dwell Time when a key is lifted
  const handleKeyUp = (e: React.KeyboardEvent) => {
    const now = Date.now();
    if (activeKeys.current[e.key]) {
      const dwellTime = now - activeKeys.current[e.key];
      dwellTimes.current.push(dwellTime);
      delete activeKeys.current[e.key];
    }
  };

  // NEW: Mouse navigation (Humans click inside paragraph to edit)
  const handleMouseClick = () => {
    navEvents.current++;
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    // Collect the total size of pasted chunks across the session
    const pastedText = e.clipboardData.getData('text');
    pasteVolume.current += pastedText.length;
  };

  const handleSave = async () => {
    setStatus('Verifying Behavior & Saving...');
    const token = localStorage.getItem('token');
    
    if (!token) {
      return navigate('/auth');
    }

    // --- AGGREGATING THE TELEMETRY ---
    // 1. Calculate general speed using the standard formula (5 characters = 1 word)
    const elapsedMinutes = (Date.now() - startTime.current) / 60000;
    const maxWpm = elapsedMinutes > 0 ? (keysTyped.current / 5) / elapsedMinutes : 0;
    
    // 2. Calculate cadence variance mathematically (AI has zero standard deviation between hits, humans vary)
    let variance = 0;
    if (intervals.current.length > 1) {
      const mean = intervals.current.reduce((a, b) => a + b, 0) / intervals.current.length;
      variance = intervals.current.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / intervals.current.length;
    }

    // 3. Accuracy percentage calculation
    const currentKeys = keysTyped.current;
    const accuracy = currentKeys > 0 
      ? Math.max(0, 100 - (backspaces.current / currentKeys) * 100) 
      : 100;

    // 4. NEW: Dwell calculations (Key Hold Time)
    let avgDwellTime = 0;
    let dwellVariance = 0;
    if (dwellTimes.current.length > 0) {
      const totalDwell = dwellTimes.current.reduce((a, b) => a + b, 0);
      avgDwellTime = totalDwell / dwellTimes.current.length;
      
      if (dwellTimes.current.length > 1) {
        dwellVariance = dwellTimes.current.reduce((a, b) => a + Math.pow(b - avgDwellTime, 2), 0) / dwellTimes.current.length;
      }
    }

    const telemetryPayload = {
      maxWpm: Math.round(maxWpm),
      intervalVariance: variance,
      accuracy: Math.round(accuracy),
      pasteVolume: pasteVolume.current,
      avgDwellTime: Math.round(avgDwellTime),
      dwellVariance: Math.round(dwellVariance),
      thinkingPauses: thinkingPauses.current,
      navEvents: navEvents.current
    };

    try {
      // We pass the documentId if one exists in the URL to resume, else it creates a new one.
      const res = await fetch('http://localhost:5000/api/documents/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          documentId: id, 
          title, 
          content, 
          telemetry: telemetryPayload 
        })
      });

      const data = await res.json();
      
      if (res.ok) {
        setStatus(`✅ Saved: ${data.message} (WPM: ${telemetryPayload.maxWpm})`);
        
        // Update the last saved states so the user can "undo" back to here
        setLastSavedTitle(title);
        setLastSavedContent(content);

        // We pass the new ID to the url without reloading if it's the first save
        if (!id && data.document && data.document._id) {
          navigate(`/editor/${data.document._id}`, { replace: true });
        }

        // We reset the telemetry stats after a confirmed save, so the user has a blank slate for the next batch of typing.
        intervals.current = [];
        keysTyped.current = 0;
        backspaces.current = 0;
        pasteVolume.current = 0;
        activeKeys.current = {};
        dwellTimes.current = [];
        thinkingPauses.current = 0;
        navEvents.current = 0;
        startTime.current = Date.now();
      } else {
        // This is where our 403 Forbidden falls to if flagged!
        setStatus(`❌ Error: ${data.message}`);
      }
    } catch (err: any) {
      setStatus(`❌ Network Error: ${err.message}`);
    }
  };

  const handleUndo = () => {
    setTitle(lastSavedTitle);
    setContent(lastSavedContent);
    setStatus('⏪ Reverted to last verified correct save state');
    
    // Reset any suspicious telemetry they just generated so they don't get punished for it
    intervals.current = [];
    keysTyped.current = 0;
    backspaces.current = 0;
    pasteVolume.current = 0;
    activeKeys.current = {};
    dwellTimes.current = [];
    thinkingPauses.current = 0;
    navEvents.current = 0;
    startTime.current = Date.now();
  };

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ padding: '8px 16px', background: '#e9ecef', border: '1px solid #ced4da', borderRadius: '4px', cursor: 'pointer' }}
        >
          &larr; Back to Dashboard
        </button>
        <button 
          onClick={handleUndo}
          title="Revert accidents that might trigger AI detection"
          style={{ padding: '8px 16px', background: '#ffc107', border: '1px solid #d39e00', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          ⏪ Undo to Last Save
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <input 
          type="text" 
          placeholder="Note Title" 
          value={title} 
          onChange={(e) => setTitle(e.target.value)}
          style={{ width: '100%', padding: '15px', fontSize: '20px', boxSizing: 'border-box', border: '1px solid #ced4da', borderRadius: '4px' }}
        />
        
        <textarea
          placeholder="Start typing your note here... (your speed and cadence are being tracked securely)"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onPaste={handlePaste}
          onClick={handleMouseClick}
          rows={18}
          style={{ width: '100%', padding: '15px', fontSize: '16px', boxSizing: 'border-box', border: '1px solid #ced4da', borderRadius: '4px', lineHeight: '1.5' }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
        <button 
          onClick={handleSave} 
          style={{ padding: '12px 24px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Secure Save & Verify
        </button>
        <span style={{ fontWeight: 'bold' }}>{status}</span>
      </div>
    </div>
  );
}