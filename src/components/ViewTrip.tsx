import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../services/firebase';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, MapPin, Calendar, Users, DollarSign, Loader2, Plane } from 'lucide-react';
import type { Trip } from '../services/firestoreService';

const ViewTrip = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const auth = getAuth();
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) {
      navigate('/');
      return;
    }
    loadTrip();
  }, [tripId, currentUser]);

  const loadTrip = async () => {
    if (!tripId) {
      setError('No trip ID provided');
      setLoading(false);
      return;
    }
    
    if (!currentUser) {
      setError('You must be logged in to view trips');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('Loading trip with ID:', tripId);
      console.log('Current user:', currentUser.uid);
      
      const tripDoc = await getDoc(doc(db, 'AITrips', tripId));
      
      if (tripDoc.exists()) {
        const tripData = { id: tripDoc.id, ...tripDoc.data() } as Trip;
        
        // Check if this trip belongs to the current user
        if (tripData.userId !== currentUser.uid) {
          console.error('Access denied: Trip belongs to another user');
          setError('You do not have permission to view this trip');
          setLoading(false);
          return;
        }
        
        console.log('Trip loaded successfully:', tripData);
        setTrip(tripData);
      } else {
        console.error('Trip document does not exist');
        setError('Trip not found');
      }
    } catch (error: any) {
      console.error('Error loading trip:', error);
      
      if (error.code === 'permission-denied') {
        setError('You do not have permission to view this trip');
      } else {
        setError(`Failed to load trip: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your trip...</p>
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center max-w-2xl">
          <h2 className="text-2xl font-bold mb-4">
            {error || 'Trip not found'}
          </h2>
          <p className="text-muted-foreground mb-6">
            {error === 'You do not have permission to view this trip' 
              ? 'This trip belongs to another user or has been deleted.'
              : 'The trip you are looking for does not exist.'}
          </p>
          
          <Button onClick={() => navigate('/my-trips')}>
            Back to My Trips
          </Button>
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
            src={trip.imageUrl || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800'}
            alt={trip.destination}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
            }}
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
                {trip.numberOfPeople && trip.numberOfPeople > 1 && (
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {trip.numberOfPeople} people
                  </div>
                )}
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
            {trip.itinerary && trip.itinerary.length > 0 ? (
              <div className="space-y-6">
                {trip.itinerary.map((day: any, index: number) => (
                  <Card key={index} className="p-6 border border-border shadow-card">
                    <h3 className="text-xl font-semibold mb-4 text-card-foreground">
                      Day {day.day}: {day.title}
                    </h3>
                    {day.activities && day.activities.length > 0 ? (
                      <div className="space-y-4">
                        {day.activities.map((activity: any, actIndex: number) => (
                          <div key={actIndex} className="border-l-4 border-primary pl-4">
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-semibold text-sm text-primary">
                                {activity.time}
                              </span>
                              {(activity.costRange || activity.estimatedCost) && (
                                <span className="text-sm font-medium text-muted-foreground bg-muted px-2 py-1 rounded">
                                  {activity.costRange || activity.estimatedCost}
                                </span>
                              )}
                            </div>
                            <h4 className="font-semibold mb-1">{activity.activity}</h4>
                            {activity.description && (
                              <p className="text-sm text-muted-foreground mb-2">
                                {activity.description}
                              </p>
                            )}
                            {activity.location && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {activity.location}
                              </p>
                            )}
                            {activity.duration && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Duration: {activity.duration}
                              </p>
                            )}
                            {activity.tips && (
                              <p className="text-xs text-primary/80 mt-2 italic">
                                💡 {activity.tips}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">No activities planned for this day</p>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No itinerary available</p>
              </Card>
            )}

            {/* Hotels Section */}
            {trip.hotels && trip.hotels.length > 0 && (
              <div className="mt-8">
                <h2 className="text-2xl font-bold mb-6 text-foreground">Recommended Hotels</h2>
                <div className="space-y-4">
                  {trip.hotels.map((hotel: any, index: number) => (
                    <Card key={index} className="p-6 border border-border shadow-card">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-semibold">{hotel.name}</h3>
                          {hotel.area && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {hotel.area}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary">
                            {hotel.priceRange || hotel.pricePerNight}
                          </p>
                          {hotel.rating && (
                            <p className="text-sm text-muted-foreground">
                              ⭐ {hotel.rating}
                            </p>
                          )}
                        </div>
                      </div>
                      {hotel.description && (
                        <p className="text-sm text-muted-foreground mb-3">
                          {hotel.description}
                        </p>
                      )}
                      {hotel.amenities && hotel.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {hotel.amenities.map((amenity: string, i: number) => (
                            <span
                              key={i}
                              className="text-xs bg-primary/10 text-primary px-2 py-1 rounded"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cost Breakdown */}
          <div>
            <h2 className="text-2xl font-bold mb-6 text-foreground">
              Cost Estimation
              {trip.numberOfPeople && trip.numberOfPeople > 1 && (
                <span className="text-base font-normal text-muted-foreground ml-2">
                  (for {trip.numberOfPeople} people)
                </span>
              )}
            </h2>
            <Card className="p-6 border border-border shadow-card sticky top-8">
              {trip.costBreakdown ? (
                <div className="space-y-4">
                  {trip.numberOfPeople && trip.numberOfPeople > 1 && (
                    <div className="pb-3 mb-3 border-b-2 border-primary/20 bg-primary/5 -mx-6 -mt-6 px-6 pt-6 rounded-t-lg">
                      <p className="text-sm font-medium text-primary">
                        💰 All costs shown per person
                      </p>
                    </div>
                  )}

                  {/* Flights */}
                  {trip.costBreakdown.flights && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex items-start gap-2 mb-1">
                        <Plane className="h-4 w-4 text-muted-foreground mt-1" />
                        <div className="flex-1">
                          <div className="flex justify-between items-start">
                            <span className="text-muted-foreground text-sm">Flights</span>
                            <span className="font-semibold">
                              {trip.costBreakdown.flights.range}
                            </span>
                          </div>
                          {trip.costBreakdown.flights.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {trip.costBreakdown.flights.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Accommodation */}
                  {trip.costBreakdown.accommodation && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-muted-foreground text-sm">Accommodation</span>
                        <span className="font-semibold">
                          {trip.costBreakdown.accommodation.range || trip.costBreakdown.accommodation}
                        </span>
                      </div>
                      {trip.costBreakdown.accommodation.description && (
                        <p className="text-xs text-muted-foreground">
                          {trip.costBreakdown.accommodation.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Food */}
                  {trip.costBreakdown.food && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-muted-foreground text-sm">Food & Dining</span>
                        <span className="font-semibold">
                          {trip.costBreakdown.food.range || trip.costBreakdown.food}
                        </span>
                      </div>
                      {trip.costBreakdown.food.description && (
                        <p className="text-xs text-muted-foreground">
                          {trip.costBreakdown.food.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Activities */}
                  {trip.costBreakdown.activities && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-muted-foreground text-sm">Activities</span>
                        <span className="font-semibold">
                          {trip.costBreakdown.activities.range || trip.costBreakdown.activities}
                        </span>
                      </div>
                      {trip.costBreakdown.activities.description && (
                        <p className="text-xs text-muted-foreground">
                          {trip.costBreakdown.activities.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Transportation */}
                  {trip.costBreakdown.transportation && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-muted-foreground text-sm">Local Transport</span>
                        <span className="font-semibold">
                          {trip.costBreakdown.transportation.range || trip.costBreakdown.transportation}
                        </span>
                      </div>
                      {trip.costBreakdown.transportation.description && (
                        <p className="text-xs text-muted-foreground">
                          {trip.costBreakdown.transportation.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Shopping */}
                  {trip.costBreakdown.shopping && (
                    <div className="pb-3 border-b border-border">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-muted-foreground text-sm">Shopping</span>
                        <span className="font-semibold">
                          {trip.costBreakdown.shopping.range || trip.costBreakdown.shopping}
                        </span>
                      </div>
                      {trip.costBreakdown.shopping.description && (
                        <p className="text-xs text-muted-foreground">
                          {trip.costBreakdown.shopping.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Total Per Person */}
                  {(trip.costBreakdown.totalPerPerson || trip.costBreakdown.total) && (
                    <div className="pt-3 border-t-2 border-border">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold">Total Per Person</span>
                        <span className="text-lg font-bold text-primary">
                          {trip.costBreakdown.totalPerPerson?.range || trip.costBreakdown.total?.range || trip.costBreakdown.total}
                        </span>
                      </div>
                      {trip.numberOfPeople && trip.numberOfPeople > 1 && trip.costBreakdown.totalForGroup && (
                        <div className="flex justify-between items-center text-sm text-muted-foreground pt-2 border-t border-border/50">
                          <span>Total for {trip.numberOfPeople} people</span>
                          <span className="font-semibold">
                            {trip.costBreakdown.totalForGroup.range}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">
                      💡 Costs are estimated ranges per person. Actual expenses may vary based on season, 
                      availability, and personal choices. Flight prices from Delhi may fluctuate.
                      {trip.numberOfPeople && trip.numberOfPeople > 1 && (
                        <> Shared costs (hotels, taxis) are divided equally among {trip.numberOfPeople} people.</>
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground">
                  Cost breakdown not available
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewTrip;