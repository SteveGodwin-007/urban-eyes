import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  doc, 
  query, 
  where, 
  orderBy,
  Timestamp,
  serverTimestamp,
  getDoc,
  arrayUnion
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function startServer() {
  const expressApp = express();
  const PORT = 3000;

  expressApp.use(express.json());

  // --- API Routes ---

  // Helper: Haversine distance in meters
  function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; 
  }

  // Receive Pothole Detection from Edge Device
  expressApp.post('/api/potholes', async (req, res) => {
    try {
      const { latitude, longitude, imageUrl, confidence, busRouteId, busId, bboxSize } = req.body;

      // 1. Basic Validation
      if (!latitude || !longitude || !busRouteId) {
        return res.status(400).json({ error: 'Missing required coordinates or route ID' });
      }

      // 2. Duplicate Detection (Spatial Clustering - ~10m threshold)
      const q = query(
        collection(db, 'potholes'),
        where('status', '!=', 'ACTION_TAKEN')
      );
      const snapshot = await getDocs(q);
      
      let isDuplicate = false;
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        const dist = getDistance(latitude, longitude, data.location.latitude, data.location.longitude);
        if (dist < 10) { // 10 meters threshold
          isDuplicate = true;
        }
      });

      if (isDuplicate) {
        return res.status(200).json({ status: 'duplicate', message: 'Pothole already documented in this vicinity' });
      }

      // 3. Severity Classification based on bounding box size (simulated)
      let severity = 'MEDIUM';
      if (bboxSize < 5000) severity = 'SMALL';
      else if (bboxSize > 20000) severity = 'LARGE';

      // 4. Smart Placeholder Images (Specific to Indian/Chennai urban contexts)
      const placeholders = {
        SMALL: 'https://images.unsplash.com/photo-1541339907198-e08756ebafe1?auto=format&fit=crop&q=80&w=800', // Broken asphalt
        MEDIUM: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=800', // Typical urban road damage
        LARGE: 'https://images.unsplash.com/photo-1597811985396-e13768f94676?auto=format&fit=crop&q=80&w=800'  // Severe road hazard
      };

      // Force "Indian Road" style keywords if we were using a search API, 
      // but for now we vary the placeholders based on severity more strictly.

      // 4. Save to Firestore
      const newPothole = {
        location: { latitude, longitude },
        imageUrl: imageUrl || placeholders[severity as keyof typeof placeholders],
        confidence,
        timestamp: new Date().toISOString(),
        busRouteId,
        busId: busId || 'BUS-001',
        status: 'DETECTED',
        severity,
        updatedAt: new Date().toISOString()
      };

      const docRef = await addDoc(collection(db, 'potholes'), newPothole);
      
      res.status(201).json({ id: docRef.id, ...newPothole });
    } catch (error) {
      console.error('Error adding pothole:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get all Potholes
  expressApp.get('/api/potholes', async (req, res) => {
    try {
      // Fetch all and sort in memory to avoid missing index errors during demo
      const snapshot = await getDocs(collection(db, 'potholes'));
      const potholes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));
      
      // Sort by timestamp desc
      potholes.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      res.json(potholes);
    } catch (error) {
       console.error('Error fetching potholes:', error);
       res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update Pothole (GCC Admin)
  expressApp.patch('/api/potholes/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, remarks } = req.body;
      
      const potholeRef = doc(db, 'potholes', id);
      const updateData: any = { 
        updatedAt: new Date().toISOString()
      };
      
      if (status) updateData.status = status;
      if (remarks) updateData.remarks = remarks;

      // Add to history log
      updateData.history = arrayUnion({
        status: status || 'UPDATED',
        remarks: remarks || 'Manual update',
        timestamp: new Date().toISOString(),
        actionBy: 'GCC_ADMIN_UNIT_01'
      });

      await updateDoc(potholeRef, updateData);
      res.json({ id, ...updateData });
    } catch (error) {
      console.error('Error updating pothole:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Analytics Metrics
  expressApp.get('/api/stats', async (req, res) => {
    try {
      const snapshot = await getDocs(collection(db, 'potholes'));
      const stats = {
        total: 0,
        sentToGcc: 0,
        viewed: 0,
        resolved: 0,
        byRoute: {} as Record<string, number>,
        bySeverity: { SMALL: 0, MEDIUM: 0, LARGE:0 } as Record<string, number>
      };

      snapshot.forEach(doc => {
        const data = doc.data();
        stats.total++;
        if (data.status === 'SENT_TO_GCC') stats.sentToGcc++;
        if (data.status === 'VIEWED') stats.viewed++;
        if (data.status === 'ACTION_TAKEN') stats.resolved++;
        
        stats.byRoute[data.busRouteId] = (stats.byRoute[data.busRouteId] || 0) + 1;
        stats.bySeverity[data.severity as keyof typeof stats.bySeverity]++;
      });

      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // --- Vite / Frontend Setup ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    expressApp.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    expressApp.use(express.static(distPath));
    expressApp.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  expressApp.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
