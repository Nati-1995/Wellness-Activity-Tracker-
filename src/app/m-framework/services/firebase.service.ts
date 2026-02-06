import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, doc, setDoc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private db: any;
  private initialized = false;

  constructor() {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    try {
      const firebaseConfig = {
        apiKey: "AIzaSyCRrWUAFZ4ryiOfWUDm1fTnPUtUhlfIXVQ",
        authDomain: "cenproject-29f46.firebaseapp.com",
        projectId: "cenproject-29f46",
        storageBucket: "cenproject-29f46.firebasestorage.app",
        messagingSenderId: "60161471543",
        appId: "1:60161471543:web:c31c4b021a1aadc459bbb2"
      };
      const app = initializeApp(firebaseConfig);
      this.db = getFirestore(app);
      this.initialized = true;
    } catch (error) {
      console.error('Firebase initialization error:', error);
    }
  }

  async create(collectionName: string, data: any): Promise<string> {
    if (!this.initialized) return '';
    try {
      const cleanData: any = {};
      Object.keys(data).forEach(key => { if (data[key] !== undefined) cleanData[key] = data[key]; });
      const docRef = await addDoc(collection(this.db, collectionName), { ...cleanData, createdAt: Timestamp.now() });
      return docRef.id;
    } catch (error) { return ''; }
  }

  async createWithId(collectionName: string, docId: string, data: any): Promise<boolean> {
    if (!this.initialized) return false;
    try {
      const cleanData: any = {};
      Object.keys(data).forEach(key => { if (data[key] !== undefined) cleanData[key] = data[key]; });
      const docRef = doc(this.db, collectionName, docId);
      await setDoc(docRef, { ...cleanData, createdAt: Timestamp.now() });
      return true;
    } catch (error) { return false; }
  }

  async getAll(collectionName: string): Promise<any[]> {
    if (!this.initialized) return [];
    try {
      const querySnapshot = await getDocs(collection(this.db, collectionName));
      const documents: any[] = [];
      querySnapshot.forEach((doc) => { documents.push({ id: doc.id, ...doc.data() }); });
      return documents;
    } catch (error) { return []; }
  }

  async update(collectionName: string, docId: string, data: any): Promise<boolean> {
    if (!this.initialized) return false;
    try {
      const docRef = doc(this.db, collectionName, docId);
      await updateDoc(docRef, { ...data, updatedAt: Timestamp.now() });
      return true;
    } catch (error) { return false; }
  }

  async delete(collectionName: string, docId: string): Promise<boolean> {
    if (!this.initialized) return false;
    try {
      await deleteDoc(doc(this.db, collectionName, docId));
      return true;
    } catch (error) { return false; }
  }
}

// wellness-sync-2vt80a
