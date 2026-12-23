// Module réseau 1vs1 en ligne pour Ordaly (compatible GitHub Pages via CDN Firebase)
// Remplace les valeurs de firebaseConfig par celles de ton projet Firebase Console.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  onValue,
  off,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

// TODO: Remplace ce bloc par la config de ton projet sur https://console.firebase.google.com/
const firebaseConfig = {
  apiKey: 'AIzaSyAOLzG9wquEjvhP7U25xx3dI5Fw3rEfHbA',
  authDomain: 'ordaly-4b876.firebaseapp.com',
  databaseURL: 'https://ordaly-4b876-default-rtdb.firebaseio.com',
  projectId: 'ordaly-4b876',
  storageBucket: 'ordaly-4b876.firebasestorage.app',
  messagingSenderId: '411148327924',
  appId: '1:411148327924:web:0954a1a8c450336d82f7a1',
  measurementId: 'G-8TJZW8F1D2',
};

let db = null;

function getDb() {
  if (!db) {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
  }
  return db;
}

function generateRoomCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${num}`;
}

export const OnlineMatch = {
  currentRoomId: null,
  myRole: null, // 'p1' ou 'p2'
  listenerRef: null,

  /**
   * Crée une nouvelle salle de 1vs1 et y inscrit le Joueur 1.
   * @param {{ name: string, heroId: string, skinId: string, terrainId: string }} playerInfo
   */
  async createRoom(playerInfo) {
    const database = getDb();
    const roomId = generateRoomCode();
    const roomRef = ref(database, `rooms/${roomId}`);

    await set(roomRef, {
      status: 'waiting', // 'waiting' | 'playing' | 'ended'
      createdAt: Date.now(),
      p1: {
        name: playerInfo.name || 'Joueur 1',
        heroId: playerInfo.heroId,
        skinId: playerInfo.skinId || 'default',
        terrainId: playerInfo.terrainId || 'default',
      },
      p2: null,
      state: null,
    });

    this.currentRoomId = roomId;
    this.myRole = 'p1';
    return { roomId, role: 'p1' };
  },

  /**
   * Rejoint une salle existante en tant que Joueur 2.
   * @param {string} rawCode Ex: "ORD-4821" ou "4821"
   * @param {{ name: string, heroId: string, skinId: string }} playerInfo
   */
  async joinRoom(rawCode, playerInfo) {
    const database = getDb();
    const clean = String(rawCode || '').trim().toUpperCase();
    const roomId = clean.startsWith('ORD-') ? clean : `ORD-${clean}`;
    const roomRef = ref(database, `rooms/${roomId}`);

    const snap = await get(roomRef);
    if (!snap.exists()) {
      throw new Error(`Salle ${roomId} introuvable.`);
    }
    const data = snap.val();
    if (data.status !== 'waiting' || data.p2) {
      throw new Error(`La salle ${roomId} est déjà pleine.`);
    }

    await update(roomRef, {
      status: 'playing',
      p2: {
        name: playerInfo.name || 'Joueur 2',
        heroId: playerInfo.heroId,
        skinId: playerInfo.skinId || 'default',
      },
    });

    this.currentRoomId = roomId;
    this.myRole = 'p2';
    return { roomId, role: 'p2', roomData: data };
  },

  /**
   * Envoie le nouvel état de partie (RulesEngine) dans la salle.
   */
  async pushState(roomId, state) {
    const database = getDb();
    const stateRef = ref(database, `rooms/${roomId}/state`);
    await set(stateRef, state);
  },

  /**
   * Met à jour le statut de la salle ('waiting' | 'playing' | 'ended').
   */
  async setStatus(roomId, status) {
    const database = getDb();
    await update(ref(database, `rooms/${roomId}`), { status });
  },

  /**
   * Écoute en temps réel tous les changements de la salle.
   */
  listenRoom(roomId, onUpdate) {
    const database = getDb();
    this.stopListening();
    this.listenerRef = ref(database, `rooms/${roomId}`);
    onValue(this.listenerRef, (snapshot) => {
      if (snapshot.exists() && typeof onUpdate === 'function') {
        onUpdate(snapshot.val());
      }
    });
  },

  /**
   * Coupe l'écoute Firebase proprement à la fin du match.
   */
  stopListening() {
    if (this.listenerRef) {
      off(this.listenerRef);
      this.listenerRef = null;
    }
  },
};
