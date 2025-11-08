import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, MapPin, Calendar, Users, DollarSign, Loader2 } from 'lucide-react';
import type { Trip } from '../services/firestoreService';

const ViewTrip = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrip();
  }, [tripId]);

  const loadTrip = async () => {
    if (!tripId) return;
    
    setLoading(true);
    try {
      const tripDoc = await getDoc(doc(db, 'trips', tripId));
      if (tripDoc.exists()) {
        setTrip({ id: tripDoc.id, ...tripDoc.data() } as Trip);
      }
    } catch (error) {
      console.error('Error loading trip:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Trip not found</h2>
          <Button onClick={() => navigate('/my-trips')}>Back to My Trips</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate('/my-trips')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to My Trips
        </Button>

        {/* Hero Image */}
        <div className="relative h-96 rounded-lg overflow-hidden mb-8">
          <img
            src={trip.imageUrl}
            alt={trip.destination}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
            <div className="p-8 text-white">
              <h1 className="text-4xl font-bold mb-4">{trip.destination}</h1>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  {trip.days} days
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  {trip.travelers}
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  {trip.budget}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Itinerary */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-6 text-foreground">Day-by-Day Itinerary</h2>
            <div className="space-y-6">
              {trip.itinerary?.map((day: any, index: number) => (
                <Card key={index} className="p-6 border border-border shadow-card">
                  <h3 className="text-xl font-semibold mb-4 text-card-foreground">
                    Day {day.day}: {day.title}
                  </h3>
                  <div className="space-y-4">
                    {day.activities?.map((activity: any, actIndex: number) => (
                      <div key={actIndex} className="border-l-4 border-primary pl-4">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-semibold text-sm text-primary">
                            {activity.time}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {activity.estimatedCost}
                          </span>
                        </div>
                        <h4 className="font-semibold mb-1">{activity.activity}</h4>
                        <p className="text-sm text-muted-foreground">
                          {activity.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Cost Breakdown */}
          <div>
            <h2 className="text-2xl font-bold mb-6 text-foreground">Cost Breakdown</h2>
            <Card className="p-6 border border-border shadow-card sticky top-8">
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-border">
                  <span className="text-muted-foreground">Accommodation</span>
                  <span className="font-semibold">{trip.costBreakdown?.accommodation}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-border">
                  <span className="text-muted-foreground">Food & Dining</span>
                  <span className="font-semibold">{trip.costBreakdown?.food}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-border">
                  <span className="text-muted-foreground">Activities</span>
                  <span className="font-semibold">{trip.costBreakdown?.activities}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-border">
                  <span className="text-muted-foreground">Transportation</span>
                  <span className="font-semibold">{trip.costBreakdown?.transportation}</span>
                </div>
                <div className="flex justify-between items-center pt-3 text-lg font-bold">
                  <span>Total Estimated Cost</span>
                  <span className="text-primary">{trip.costBreakdown?.total}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewTrip;
