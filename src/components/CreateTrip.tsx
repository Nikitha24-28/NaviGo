import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { travelerOptions, budgetOptions, daysOptions } from '../constants/options';
import { generateItinerary } from '../services/groqService';
import { getDestinationImage } from '../services/unsplashService';
import { saveTrip } from '../services/firestoreService';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CreateTrip = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    destination: '',
    days: 3,
    budget: 'Moderate',
    travelers: 'Solo',
  });

  const handleGenerate = async () => {
    if (!formData.destination.trim()) {
      toast.error('Please enter a destination');
      return;
    }

    if (!user?.email) {
      toast.error('Please sign in to continue');
      return;
    }

    setLoading(true);
    try {
      // Generate itinerary and fetch image in parallel
      const [itineraryData, imageUrl] = await Promise.all([
        generateItinerary(
          formData.destination,
          formData.days,
          formData.budget,
          formData.travelers
        ),
        getDestinationImage(formData.destination),
      ]);

      // Save trip to Firestore
      const tripId = await saveTrip({
        destination: formData.destination,
        travelers: formData.travelers,
        days: formData.days,
        budget: formData.budget,
        itinerary: itineraryData.itinerary,
        costBreakdown: itineraryData.costBreakdown,
        imageUrl,
        userEmail: user.email,
        createdAt: new Date(),
      });

      toast.success('Trip created successfully!');
      navigate(`/view-trip/${tripId}`);
    } catch (error) {
      console.error('Error generating trip:', error);
      toast.error('Failed to generate trip. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/my-trips')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to My Trips
        </Button>

        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-2 text-foreground">Create New Trip</h1>
          <p className="text-muted-foreground mb-8">
            Tell us about your travel plans and we'll create a personalized itinerary
          </p>

          <Card className="p-8 border border-border shadow-card">
            <div className="space-y-8">
              {/* Destination */}
              <div>
                <Label htmlFor="destination" className="text-lg font-semibold mb-3 block">
                  Where do you want to go?
                </Label>
                <Input
                  id="destination"
                  placeholder="e.g., Paris, France"
                  value={formData.destination}
                  onChange={(e) =>
                    setFormData({ ...formData, destination: e.target.value })
                  }
                  className="text-lg py-6"
                />
              </div>

              {/* Days */}
              <div>
                <Label className="text-lg font-semibold mb-3 block">
                  How many days?
                </Label>
                <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
                  {daysOptions.slice(0, 14).map((option) => (
                    <Button
                      key={option.value}
                      variant={formData.days === option.value ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, days: option.value })}
                      className="h-auto py-4"
                    >
                      {option.value}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Budget */}
              <div>
                <Label className="text-lg font-semibold mb-3 block">
                  What's your budget?
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {budgetOptions.map((option) => (
                    <Card
                      key={option.value}
                      className={`p-6 cursor-pointer transition-all border-2 ${
                        formData.budget === option.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => setFormData({ ...formData, budget: option.value })}
                    >
                      <h3 className="font-semibold text-lg mb-1">{option.label}</h3>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Travelers */}
              <div>
                <Label className="text-lg font-semibold mb-3 block">
                  Who's traveling?
                </Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {travelerOptions.map((option) => (
                    <Card
                      key={option.value}
                      className={`p-6 cursor-pointer transition-all border-2 text-center ${
                        formData.travelers === option.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => setFormData({ ...formData, travelers: option.value })}
                    >
                      <h3 className="font-semibold">{option.label}</h3>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <Button
                size="lg"
                onClick={handleGenerate}
                disabled={loading || !formData.destination.trim()}
                className="w-full py-6 text-lg font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Generating Your Perfect Trip...
                  </>
                ) : (
                  'Generate Trip'
                )}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateTrip;
