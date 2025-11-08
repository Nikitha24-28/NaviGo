import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { deleteTrip, type Trip } from '../services/firestoreService';
import { MapPin, Calendar, Users, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface TripCardProps {
  trip: Trip;
  onDelete: () => void;
}

const TripCard = ({ trip, onDelete }: TripCardProps) => {
  const navigate = useNavigate();

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!trip.id) return;
    
    if (confirm('Are you sure you want to delete this trip?')) {
      try {
        await deleteTrip(trip.id);
        toast.success('Trip deleted successfully');
        onDelete();
      } catch (error) {
        console.error('Error deleting trip:', error);
        toast.error('Failed to delete trip');
      }
    }
  };

  return (
    <Card
      className="overflow-hidden cursor-pointer hover:shadow-card-hover transition-all duration-300 border border-border group"
      onClick={() => navigate(`/view-trip/${trip.id}`)}
    >
      <div className="aspect-video overflow-hidden bg-muted">
        <img
          src={trip.imageUrl}
          alt={trip.destination}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold mb-3 text-card-foreground flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          {trip.destination}
        </h3>
        <div className="space-y-2 text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>{trip.days} days • {trip.budget}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span>{trip.travelers}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            className="flex-1"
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
