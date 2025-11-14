import { useNavigate } from 'react-router-dom';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Trip } from '../services/firestoreService';
import { MapPin, Calendar, Users, Trash2 } from 'lucide-react';

interface TripCardProps {
  trip: Trip;
  onDelete: () => void;
}

const TripCard = ({ trip, onDelete }: TripCardProps) => {
  const navigate = useNavigate();

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!trip.id) return;
    
    if (window.confirm('Are you sure you want to delete this trip?')) {
      try {
        await deleteDoc(doc(db, 'AITrips', trip.id));
        console.log('Trip deleted successfully:', trip.id);
        onDelete();
      } catch (error) {
        console.error('Error deleting trip:', error);
        alert('Failed to delete trip. Please try again.');
      }
    }
  };

  // Use Unsplash image from trip data, fallback to default if not available
  const imageUrl = trip.imageUrl || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';

  return (
    <Card
      className="overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-300 border border-border group"
      onClick={() => navigate(`/view-trip/${trip.id}`)}
    >
      <div className="aspect-video overflow-hidden bg-muted relative">
        <img
          src={imageUrl}
          alt={trip.destination || 'Trip destination'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            // Fallback to default image if image fails to load
            e.currentTarget.src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
          }}
        />
        {/* Gradient overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
      
      <div className="p-6">
        <h3 className="text-xl font-bold mb-3 text-card-foreground flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary flex-shrink-0" />
          <span className="line-clamp-1">{trip.destination || 'Unknown Destination'}</span>
        </h3>
        
        <div className="space-y-2 text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 flex-shrink-0" />
            <span>{trip.days || 0} days • {trip.budget || 'Budget not set'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 flex-shrink-0" />
            <span>
              {trip.travelers || 'Travelers not specified'}
              {trip.numberOfPeople && trip.numberOfPeople > 1 && ` (${trip.numberOfPeople} people)`}
            </span>
          </div>
        </div>
        
        {/* Cost Preview */}
        {trip.costBreakdown?.totalPerPerson && (
          <div className="mb-4 p-3 bg-primary/5 rounded-lg border border-primary/10">
            <p className="text-xs text-muted-foreground mb-1">Estimated Cost</p>
            <p className="text-sm font-semibold text-primary">
              {trip.costBreakdown.totalPerPerson.range}
              {trip.numberOfPeople && trip.numberOfPeople > 1 && (
                <span className="text-xs font-normal text-muted-foreground ml-1">per person</span>
              )}
            </p>
          </div>
        )}
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            className="flex-1 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/view-trip/${trip.id}`);
            }}
          >
            View Details
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default TripCard;