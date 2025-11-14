import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { db, auth } from '../services/firebase';
import { Button } from '@/components/ui/button';
import TripCard from './TripCard';
import { Plus, Globe, Loader2 } from 'lucide-react';
import type { Trip } from '../services/firestoreService';

const MyTrips = () => {
  const navigate = useNavigate();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    setLoading(true);
    try {
      // Check if user is logged in
      if (!auth.currentUser) {
        console.log('No user logged in');
        setTrips([]);
        setLoading(false);
        return;
      }

      console.log('Loading trips from Firestore for user:', auth.currentUser.uid);
      
      // Get only trips belonging to current user
      const tripsQuery = query(
        collection(db, 'AITrips'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(tripsQuery);
      
      const loadedTrips: Trip[] = [];
      querySnapshot.forEach((doc) => {
        loadedTrips.push({
          id: doc.id,
          ...doc.data()
        } as Trip);
      });
      
      console.log('Loaded trips:', loadedTrips);
      setTrips(loadedTrips);
    } catch (error) {
      console.error('Error loading trips:', error);
      
      // If orderBy fails (no index), try without ordering
      try {
        console.log('Retrying without orderBy...');
        
        if (!auth.currentUser) {
          setTrips([]);
          return;
        }

        const tripsQuery = query(
          collection(db, 'AITrips'),
          where('userId', '==', auth.currentUser.uid)
        );
        
        const querySnapshot = await getDocs(tripsQuery);
        
        const loadedTrips: Trip[] = [];
        querySnapshot.forEach((doc) => {
          loadedTrips.push({
            id: doc.id,
            ...doc.data()
          } as Trip);
        });
        
        console.log('Loaded trips (no order):', loadedTrips);
        setTrips(loadedTrips);
      } catch (retryError) {
        console.error('Error on retry:', retryError);
        setTrips([]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Globe className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">NaviGo</h1>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => navigate('/create-trip')} className="font-semibold">
              <Plus className="h-4 w-4 mr-2" />
              New Trip
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2 text-foreground">My Travel Portfolios</h2>
          <p className="text-muted-foreground">
            Your personalized travel itineraries and adventures
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center py-20">
            <Globe className="h-24 w-24 text-muted-foreground mx-auto mb-6 opacity-50" />
            <h3 className="text-2xl font-semibold mb-3 text-foreground">No trips yet</h3>
            <p className="text-muted-foreground mb-6">
              Start planning your first adventure with AI-powered itineraries
            </p>
            <Button onClick={() => navigate('/create-trip')} size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Create Your First Trip
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onDelete={loadTrips} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyTrips;