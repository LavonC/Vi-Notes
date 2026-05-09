import express, { Response } from 'express';
import authMiddleware, { AuthRequest } from '../middleware/auth';
import Document from '../models/Document';

const router = express.Router();

// Get user documents
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    const documents = await Document.find({ userId: req.user.id });
    res.json(documents);
  } catch (err: any) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a single document by ID
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    const document = await Document.findOne({ _id: req.params.id, userId: req.user.id });
    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }
    res.json(document);
  } catch (err: any) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Save document with AI vs Human validation
router.post('/save', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { documentId, title, content, telemetry } = req.body;

    if (!telemetry) {
      res.status(400).json({ message: 'Missing telemetry data. Cannot verify user behavior.' });
      return;
    }

    const { maxWpm, intervalVariance, accuracy, pasteVolume, avgDwellTime, dwellVariance, thinkingPauses, navEvents } = telemetry;

    // --- HEURISTIC VALIDATION ENGINE ---
    
    if (maxWpm > 215) {
      res.status(403).json({ message: 'AI Input Detected: WPM exceeds human limits.' });
      return;
    }

    if (intervalVariance === 0 && accuracy === 100 && maxWpm > 60) {
      res.status(403).json({ message: 'AI Input Detected: Mechanically perfect typing signatures.' });
      return;
    }

    if (pasteVolume > 200) {
      res.status(403).json({ message: 'AI Input Detected: Large volume paste pattern observed.' });
      return;
    }

    if (content.length > 20 && (avgDwellTime < 10 || dwellVariance === 0)) {
      res.status(403).json({ message: 'AI Input Detected: Non-human key dwell physics.' });
      return;
    }

    if (content.length > 700 && maxWpm > 40 && thinkingPauses === 0) {
      res.status(403).json({ message: 'AI Input Detected: Missing natural human pacing and thought delays.' });
      return;
    }

    // --- SUCCESS: Validated as Human ---
    let document;
    
    if (documentId) {
      document = await Document.findOne({ _id: documentId, userId: req.user.id });
      if (!document) {
        res.status(404).json({ message: 'Document not found' });
        return;
      }
      document.content = content || document.content;
      document.title = title || document.title;
      document.lastVerified = new Date();
      await document.save();
    } else {
      document = new Document({
        userId: req.user.id,
        title: title || 'Untitled Note',
        content: content || '',
        lastVerified: new Date()
      });
      await document.save();
    }

    res.json({ message: 'Document saved successfully! Human verified.', document });
  } catch (err: any) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete a document
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    const document = await Document.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }
    res.json({ message: 'Document deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

export default router;