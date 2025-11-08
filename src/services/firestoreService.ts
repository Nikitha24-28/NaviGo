import { collection, addDoc, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

export interface Trip {
  id?: string;
  destination: string;
  travelers: string;
  days: number;
  budget: string;
  itinerary: any[];
  costBreakdown: any;
  imageUrl: string;
  userEmail: string;
  createdAt: Date;
}

const TRIPS_COLLECTION = 'trips';

export const saveTrip = async (trip: Omit<Trip, 'id'>): Promise<string> => {
  const docRef = await addDoc(collection(db, TRIPS_COLLECTION), {
    ...trip,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getUserTrips = async (userEmail: string): Promise<Trip[]> => {
  const q = query(collection(db, TRIPS_COLLECTION), where('userEmail', '==', userEmail));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Trip[];
};

export const deleteTrip = async (tripId: string): Promise<void> => {
  await deleteDoc(doc(db, TRIPS_COLLECTION, tripId));
};
