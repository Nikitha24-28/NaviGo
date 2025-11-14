import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, MapPin, X } from 'lucide-react';

// Traveler options
const travelerOptions = [
  { value: 'Solo', label: 'Solo' },
  { value: 'Couple', label: 'Couple' },
  { value: 'Family', label: 'Family' },
  { value: 'Friends', label: 'Friends' }
];

// Budget options
const budgetOptions = [
  { value: 'Budget', label: 'Budget', description: 'Cost-effective travel' },
  { value: 'Moderate', label: 'Moderate', description: 'Balanced comfort' },
  { value: 'Luxury', label: 'Luxury', description: 'Premium experience' }
];

// Days options (1-14 days)
const daysOptions = Array.from({ length: 14 }, (_, i) => ({ value: i + 1 }));

// Location Autocomplete Component
const LocationAutocomplete = ({ value, onChange, onPlaceSelected, placeholder }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(event.target) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchPlaces = async (query) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=5&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'TripPlanner/1.0'
          }
        }
      );
      
      const data = await response.json();
      
      const formattedSuggestions = data.map((place) => ({
        name: place.display_name,
        location_id: place.place_id,
        lat: place.lat,
        lon: place.lon,
        type: place.type,
        address: place.address
      }));

      setSuggestions(formattedSuggestions);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Error fetching places:', error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    onChange(newValue);
    searchPlaces(newValue);
  };

  const handleSelectPlace = (place) => {
    onChange(place.name);
    onPlaceSelected(place);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleClear = () => {
    onChange('');
    setSuggestions([]);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder={placeholder || "e.g., Paris, France"}
          value={value}
          onChange={handleInputChange}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          className="text-lg py-6 pl-10 pr-10"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <Card
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-2 max-h-80 overflow-y-auto shadow-lg"
        >
          <div className="p-2">
            {suggestions.map((place, index) => (
              <button
                key={`${place.location_id}-${index}`}
                type="button"
                onClick={() => handleSelectPlace(place)}
                className="w-full text-left px-4 py-3 hover:bg-accent rounded-md transition-colors flex items-start gap-3"
              >
                <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{place.name}</div>
                  {place.type && (
                    <div className="text-xs text-muted-foreground capitalize">
                      {place.type}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
};

// Main CreateTrip Component
const CreateTrip = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [selectedOrigin, setSelectedOrigin] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [availableTransportModes, setAvailableTransportModes] = useState([]);
  
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    transportMode: '',
    days: 3,
    budget: 'Moderate',
    travelers: 'Solo',
  });

  // Calculate number of people based on traveler type
  const getNumberOfPeople = (travelerType) => {
    switch(travelerType) {
      case 'Solo': return 1;
      case 'Couple': return 2;
      case 'Family': return 4;
      case 'Friends': return 3;
      default: return 1;
    }
  };

  const numberOfPeople = getNumberOfPeople(formData.travelers);

  // Function to determine available transport modes based on origin and destination
  const updateAvailableTransportModes = (origin, destination) => {
    const modes = [];
    
    // Check if both locations have country information
    const originCountry = origin.address?.country || '';
    const destCountry = destination.address?.country || '';
    
    // Flights are always available
    modes.push({
      value: 'flight',
      label: 'Flight',
      icon: '✈️',
      description: 'Fastest option'
    });
    
    // Check if it's a domestic trip (same country)
    const isDomestic = originCountry && destCountry && 
                       originCountry.toLowerCase() === destCountry.toLowerCase();
    
    if (isDomestic) {
      // Calculate approximate distance (rough estimation)
      const lat1 = parseFloat(origin.lat);
      const lon1 = parseFloat(origin.lon);
      const lat2 = parseFloat(destination.lat);
      const lon2 = parseFloat(destination.lon);
      
      // Haversine formula for distance in km
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distance = R * c;
      
      // Train available for domestic trips (reasonable for most countries)
      modes.push({
        value: 'train',
        label: 'Train',
        icon: '🚂',
        description: distance < 1500 ? 'Scenic & comfortable' : 'Long journey'
      });
      
      // Bus available for shorter domestic trips
      if (distance < 800) {
        modes.push({
          value: 'bus',
          label: 'Bus',
          icon: '🚌',
          description: 'Budget-friendly'
        });
      }
      
      // Car/Road trip for shorter distances
      if (distance < 600) {
        modes.push({
          value: 'car',
          label: 'Car/Self-Drive',
          icon: '🚗',
          description: 'Flexible & scenic'
        });
      }
    }
    
    setAvailableTransportModes(modes);
    // Auto-select flight if only one option, otherwise reset selection
    if (modes.length === 1) {
      setFormData(prev => ({ ...prev, transportMode: 'flight' }));
    } else {
      setFormData(prev => ({ ...prev, transportMode: '' }));
    }
  };

  const handleOriginSelected = (place) => {
    setSelectedOrigin(place);
    setFormData({ ...formData, origin: place.name });
    // Reset transport modes when origin changes
    if (selectedLocation) {
      updateAvailableTransportModes(place, selectedLocation);
    }
  };

  const handlePlaceSelected = (place) => {
    setSelectedLocation(place);
    setFormData({ ...formData, destination: place.name });
    // Update available transport modes when destination changes
    if (selectedOrigin) {
      updateAvailableTransportModes(selectedOrigin, place);
    }
  };

  // AI-powered itinerary generation using Groq
  const generateAIItinerary = async (origin, destination, transportMode, days, budget, travelers, numberOfPeople) => {
    const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
    
    if (!GROQ_API_KEY) {
      throw new Error('Groq API key not found. Please add VITE_GROQ_API_KEY to your .env file');
    }

    const transportInfo = {
      flight: 'by flight',
      train: 'by train',
      bus: 'by bus',
      car: 'by car/self-drive'
    };

    const prompt = `You are an expert travel planner. Create a HIGHLY DETAILED ${days}-day itinerary from ${origin} to ${destination} ${transportInfo[transportMode]} for ${numberOfPeople} ${numberOfPeople === 1 ? 'person' : 'people'} (${travelers.toLowerCase()}) with a ${budget.toLowerCase()} budget.

CRITICAL REQUIREMENTS:
- Each day must have 6-8 activities from morning to night
- ALL costs must be in Indian Rupees (₹) and shown as REALISTIC RANGES for INDIAN DOMESTIC TRAVEL
- For ${travelers === 'Solo' ? 'solo travelers' : numberOfPeople + ' people'}, show costs as ${travelers === 'Solo' ? 'total cost (not per person)' : 'per person cost'}
- IMPORTANT: Indian domestic travel costs are MUCH LOWER than international travel
- Include REAL hotel names (3 options) in ${destination} suitable for ${budget} budget
- Include REAL restaurant and food spot names in ${destination}
- Include SPECIFIC landmarks, attractions with actual names and entry fees
- Add shopping areas, cafes, photo spots, hidden gems
- Include travel time between locations
- Add local tips and cultural insights
- Provide realistic costs based on ACTUAL ${destination} prices (research real Indian prices)
- Calculate accurate totals that match the sum of all activities
- For shared costs (hotels, taxis), divide by ${numberOfPeople} when showing per person cost

REALISTIC INDIAN PRICING GUIDELINES:
- ${travelers === 'Solo' ? 'Show TOTAL COST (not per person) since traveling solo' : 'Show PER PERSON cost after dividing shared expenses'}
- Activity costs: Street food ₹50-150, Budget meals ₹150-300, Museum entry ₹20-200
- Restaurant meals ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON)'}: Budget ₹200-400, Moderate ₹400-800, Luxury ₹1,000-2,500
- Local transport ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON)'}: Auto ₹30-100, Taxi ₹150-400${travelers === 'Solo' ? '' : ' (divided by ' + numberOfPeople + ')'}, Bus ₹10-50
- Hotel cost ${travelers === 'Solo' ? '(TOTAL for single room)' : '(PER PERSON for shared room)'}: 
  * Budget: ₹${travelers === 'Solo' ? '800-1,500' : Math.round(1200/numberOfPeople) + '-' + Math.round(2000/numberOfPeople)} per night
  * Moderate: ₹${travelers === 'Solo' ? '1,500-3,000' : Math.round(2500/numberOfPeople) + '-' + Math.round(4000/numberOfPeople)} per night
  * Luxury: ₹${travelers === 'Solo' ? '3,500-8,000' : Math.round(5000/numberOfPeople) + '-' + Math.round(10000/numberOfPeople)} per night
- Entry fees: Most Indian attractions ₹20-500 per person
- ${transportMode === 'flight' ? `Flight costs ${origin} to ${destination} (Indian domestic)` : 
   transportMode === 'train' ? `Train ticket costs ${origin} to ${destination}` :
   transportMode === 'bus' ? `Bus ticket costs ${origin} to ${destination}` :
   `Fuel and toll costs for car journey ${origin} to ${destination}`} ${travelers === 'Solo' ? '(total cost)' : '(per person)'}

DETAILED SCHEDULE FORMAT:
DAY 1 MUST START WITH:
- ${transportMode === 'flight' ? `Flight departure from ${origin} with realistic time` :
    transportMode === 'train' ? `Train departure from ${origin} station` :
    transportMode === 'bus' ? `Bus departure from ${origin}` :
    `Start road trip from ${origin}`}
- ${transportMode === 'flight' ? 'Flight arrival' : 
    transportMode === 'train' ? 'Train arrival' : 
    transportMode === 'bus' ? 'Bus arrival' : 
    'Arrival'} at ${destination} with realistic time
- Transfer to hotel with cost split among ${numberOfPeople} ${numberOfPeople === 1 ? 'person' : 'people'}
- Hotel check-in with 2-3 hours for rest
- Then start afternoon/evening activities

OTHER DAYS:
- Early Morning (6:00-9:00 AM): Breakfast spots, morning activities
- Morning (9:00 AM-12:00 PM): Main attractions, sightseeing
- Afternoon (12:00-3:00 PM): Lunch, shopping, leisure
- Late Afternoon (3:00-6:00 PM): More attractions, photo spots
- Evening (6:00-8:00 PM): Sunset points, evening walks
- Night (8:00 PM onwards): Dinner, nightlife, cultural shows

LAST DAY MUST END WITH:
- Morning activities if departure is evening
- Hotel checkout (allow 2 hours)
- Transfer to ${transportMode === 'flight' ? 'airport' : transportMode === 'train' ? 'station' : transportMode === 'bus' ? 'bus terminal' : 'start return journey'}
- Account for departure time

COST CALCULATION REQUIREMENTS:
1. Track all costs throughout itinerary
2. Sum them accurately for costBreakdown
3. Include round-trip ${transportMode} costs from ${origin} to ${destination} ${travelers === 'Solo' ? '(TOTAL COST)' : '(PER PERSON)'}:
   ${transportMode === 'flight' ? 
     (travelers === 'Solo' ? 
       `- Budget: ₹4,000-8,000 (round trip)\n   - Moderate: ₹6,000-12,000 (round trip)\n   - Luxury: ₹12,000-20,000 (round trip)` :
       `- Budget: ₹4,000-8,000 per person\n   - Moderate: ₹6,000-12,000 per person\n   - Luxury: ₹12,000-20,000 per person`) :
     transportMode === 'train' ? 
       (travelers === 'Solo' ?
         `- Budget: ₹800-1,500 (round trip)\n   - Moderate: ₹1,500-3,000 (round trip)\n   - Luxury: ₹3,000-6,000 (round trip)` :
         `- Budget: ₹800-1,500 per person\n   - Moderate: ₹1,500-3,000 per person\n   - Luxury: ₹3,000-6,000 per person`) :
     transportMode === 'bus' ? 
       (travelers === 'Solo' ?
         `- Budget: ₹400-800 (round trip)\n   - Moderate: ₹600-1,200 (round trip)\n   - Luxury: ₹1,000-2,000 (round trip)` :
         `- Budget: ₹400-800 per person\n   - Moderate: ₹600-1,200 per person\n   - Luxury: ₹1,000-2,000 per person`) :
       (travelers === 'Solo' ?
         `- Budget: ₹2,000-3,500 (fuel + tolls)\n   - Moderate: ₹3,000-5,000\n   - Luxury: ₹5,000-8,000` :
         `- Budget: ₹${Math.round(2000/numberOfPeople)}-${Math.round(3500/numberOfPeople)} per person\n   - Moderate: ₹${Math.round(3000/numberOfPeople)}-${Math.round(5000/numberOfPeople)} per person\n   - Luxury: ₹${Math.round(5000/numberOfPeople)}-${Math.round(8000/numberOfPeople)} per person`)}
4. Accommodation ${travelers === 'Solo' ? '(TOTAL for single room)' : '(PER PERSON for shared room)'}: 
   ${travelers === 'Solo' ? `₹800-3,000 per night × ${days} nights` : `(₹1,200-4,000 per night ÷ ${numberOfPeople}) × ${days} nights`}
5. Food ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON)'}: Sum all breakfast/lunch/dinner costs - be realistic with Indian food prices
6. Activities ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON)'}: Sum all entry fees, tours, experiences - most Indian attractions are ₹20-500
7. Transportation ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON, shared costs divided)'}: Sum all local transport
8. Shopping ${travelers === 'Solo' ? '(TOTAL)' : '(PER PERSON)'}: Allocate reasonable amount ₹1,000-3,000

IMPORTANT: Return ONLY valid JSON, no markdown formatting, no code blocks, no explanations.

JSON Structure:
{
  "itinerary": [
    {
      "day": 1,
      "title": "Arrival & Exploration",
      "activities": [
        {
          "time": "10:00 AM",
          "activity": "${transportMode === 'flight' ? 'Flight Departure' : transportMode === 'train' ? 'Train Departure' : transportMode === 'bus' ? 'Bus Departure' : 'Start Road Trip'} from ${origin}",
          "description": "${transportMode === 'flight' ? `Board flight from ${origin} airport to ${destination}. Check-in 2 hours prior.` :
                          transportMode === 'train' ? `Board train from ${origin} station to ${destination}. Arrive 30 minutes prior.` :
                          transportMode === 'bus' ? `Board bus from ${origin} to ${destination}. Arrive 15 minutes prior.` :
                          `Start your road trip from ${origin}. Ensure vehicle check, fuel, and necessary permits.`}",
          "costRange": "₹0",
          "minCost": 0,
          "maxCost": 0,
          "location": "${origin}",
          "duration": "${transportMode === 'car' ? 'Full journey' : 'Check-in time'}",
          "tips": "${transportMode === 'flight' ? 'Web check-in recommended' : transportMode === 'train' ? 'Book tickets in advance' : transportMode === 'bus' ? 'Book online for better seats' : 'Plan rest stops every 2-3 hours'}"
        },
        {
          "time": "2:00 PM",
          "activity": "${transportMode === 'flight' ? 'Arrival' : transportMode === 'train' ? 'Train Arrival' : transportMode === 'bus' ? 'Bus Arrival' : 'Arrival'} at ${destination}",
          "description": "${transportMode === 'flight' ? `Arrive at ${destination} airport. Collect baggage, clear customs.` :
                          transportMode === 'train' ? `Arrive at ${destination} station. Collect luggage.` :
                          transportMode === 'bus' ? `Arrive at ${destination} bus terminal. Collect luggage.` :
                          `Arrive at ${destination} after road journey. Park vehicle at hotel.`}",
          "costRange": "₹0",
          "minCost": 0,
          "maxCost": 0,
          "location": "${destination}",
          "duration": "1 hour",
          "tips": "Have hotel address ready for local transport"
        },
        {
          "time": "3:00 PM",
          "activity": "${transportMode === 'car' ? 'Hotel Check-in' : `Transfer to Hotel`}",
          "description": "${transportMode === 'car' ? `Park vehicle at hotel and check-in.` : `Pre-booked taxi to hotel. ${travelers === 'Solo' ? 'Total cost' : 'Cost split among ' + numberOfPeople + ' people'}.`}",
          "costRange": "${transportMode === 'car' ? '₹0' : (travelers === 'Solo' ? '₹300-600' : `₹${Math.round(300/numberOfPeople)}-${Math.round(600/numberOfPeople)} per person`)}",
          "minCost": ${transportMode === 'car' ? 0 : (travelers === 'Solo' ? 300 : Math.round(300/numberOfPeople))},
          "maxCost": ${transportMode === 'car' ? 0 : (travelers === 'Solo' ? 600 : Math.round(600/numberOfPeople))},
          "location": "Hotel",
          "duration": "${transportMode === 'car' ? '30 minutes' : '45-60 minutes'}",
          "tips": "Book transfer in advance for better rates"
        },
        {
          "time": "4:30 PM",
          "activity": "Lunch at Local Restaurant",
          "description": "Head to [REAL RESTAURANT NAME] for authentic Kerala cuisine. Try their signature dishes.",
          "costRange": "${travelers === 'Solo' ? '₹250-500' : '₹250-500 per person'}",
          "minCost": 250,
          "maxCost": 500,
          "location": "Restaurant area",
          "duration": "1 hour",
          "tips": "Must try: [specific dishes]"
        }
        // Continue with 4-6 more activities for the day with REALISTIC Indian prices
      ]
    }
  ],
  "hotels": [
    {
      "name": "REAL hotel name in ${destination}",
      "type": "${budget}",
      "priceRange": "${travelers === 'Solo' ? '₹1,500-3,000 per night' : `₹2,500-4,000 per night (₹${Math.round(2500/numberOfPeople)}-${Math.round(4000/numberOfPeople)} per person for ${numberOfPeople} people sharing)`}",
      "minPrice": ${travelers === 'Solo' ? 1500 : 2500},
      "maxPrice": ${travelers === 'Solo' ? 3000 : 4000},
      "minPricePerPerson": ${travelers === 'Solo' ? 1500 : Math.round(2500/numberOfPeople)},
      "maxPricePerPerson": ${travelers === 'Solo' ? 3000 : Math.round(4000/numberOfPeople)},
      "rating": "4.2",
      "amenities": ["WiFi", "Breakfast", "AC", "Hot Water"],
      "area": "Location area in city",
      "address": "Full address if known",
      "contact": "Phone number if available",
      "description": "Brief description of hotel and why it's recommended for ${budget} budget",
      "nearbyAttractions": ["Attraction 1", "Attraction 2"]
    }
  ],
  "restaurants": [
    {
      "name": "REAL restaurant name",
      "cuisine": "Type",
      "specialty": "Famous dish",
      "costRange": "${travelers === 'Solo' ? '₹200-500' : '₹200-500 per person'}",
      "minCost": 200,
      "maxCost": 500,
      "meal": "Breakfast/Lunch/Dinner",
      "location": "Area name",
      "mustTry": ["Dish 1", "Dish 2"]
    }
  ],
  "costBreakdown": {
    "travelType": "${travelers}",
    "numberOfPeople": ${numberOfPeople},
    "travelMode": "${transportMode}",
    "costDisplayType": "${travelers === 'Solo' ? 'total' : 'perPerson'}",
    "${transportMode}": {
      "description": "Round-trip ${origin} to ${destination} ${travelers === 'Solo' ? '(total cost)' : '(per person)'}",
      "range": "${travelers === 'Solo' ? '₹3,000-8,000' : '₹3,000-8,000 per person'}",
      "minCost": ${transportMode === 'flight' ? (travelers === 'Solo' ? 6000 : 6000) : transportMode === 'train' ? (travelers === 'Solo' ? 1500 : 1500) : transportMode === 'bus' ? (travelers === 'Solo' ? 600 : 600) : (travelers === 'Solo' ? 3000 : Math.round(3000/numberOfPeople))},
      "maxCost": ${transportMode === 'flight' ? (travelers === 'Solo' ? 12000 : 12000) : transportMode === 'train' ? (travelers === 'Solo' ? 3000 : 3000) : transportMode === 'bus' ? (travelers === 'Solo' ? 1200 : 1200) : (travelers === 'Solo' ? 5000 : Math.round(5000/numberOfPeople))}
    },
    "accommodation": {
      "description": "${days} nights accommodation ${travelers === 'Solo' ? '(single room)' : '(per person in shared room)'}",
      "range": "${travelers === 'Solo' ? `₹${1500*days}-${3000*days}` : `₹${Math.round(2500*days/numberOfPeople)}-${Math.round(4000*days/numberOfPeople)} per person`}",
      "minCost": ${travelers === 'Solo' ? 1500*days : Math.round(2500*days/numberOfPeople)},
      "maxCost": ${travelers === 'Solo' ? 3000*days : Math.round(4000*days/numberOfPeople)}
    },
    "food": {
      "description": "All meals for ${days} days ${travelers === 'Solo' ? '(total)' : '(per person)'}",
      "range": "${travelers === 'Solo' ? `₹${days*800}-${days*1500}` : `₹${days*800}-${days*1500} per person`}",
      "minCost": ${days*800},
      "maxCost": ${days*1500}
    },
    "activities": {
      "description": "Entry fees, tours, experiences ${travelers === 'Solo' ? '(total)' : '(per person)'}",
      "range": "${travelers === 'Solo' ? '₹1,500-3,500' : '₹1,500-3,500 per person'}",
      "minCost": 1500,
      "maxCost": 3500
    },
    "transportation": {
      "description": "Local transport - auto, taxi, bus ${travelers === 'Solo' ? '(total)' : '(per person, shared)'}",
      "range": "${travelers === 'Solo' ? '₹800-1,500' : `₹${Math.round(1200/numberOfPeople)}-${Math.round(2000/numberOfPeople)} per person`}",
      "minCost": ${travelers === 'Solo' ? 800 : Math.round(1200/numberOfPeople)},
      "maxCost": ${travelers === 'Solo' ? 1500 : Math.round(2000/numberOfPeople)}
    },
    "shopping": {
      "description": "Souvenirs and shopping ${travelers === 'Solo' ? '(total)' : '(per person)'}",
      "range": "${travelers === 'Solo' ? '₹1,000-2,500' : '₹1,000-2,500 per person'}",
      "minCost": 1000,
      "maxCost": 2500
    },
    ${travelers === 'Solo' ? `"totalCost": {
      "range": "₹XX,XXX-YY,YYY total",
      "minCost": ${Math.round((transportMode === 'flight' ? 6000 : transportMode === 'train' ? 1500 : transportMode === 'bus' ? 600 : 3000) + (1500*days) + (days*800) + 1500 + 800 + 1000)},
      "maxCost": ${Math.round((transportMode === 'flight' ? 12000 : transportMode === 'train' ? 3000 : transportMode === 'bus' ? 1200 : 5000) + (3000*days) + (days*1500) + 3500 + 1500 + 2500)}
    }` : `"totalPerPerson": {
      "range": "₹XX,XXX-YY,YYY per person",
      "minCost": ${Math.round((transportMode === 'flight' ? 6000 : transportMode === 'train' ? 1500 : transportMode === 'bus' ? 600 : Math.round(3000/numberOfPeople)) + Math.round(2500*days/numberOfPeople) + (days*800) + 1500 + Math.round(1200/numberOfPeople) + 1000)},
      "maxCost": ${Math.round((transportMode === 'flight' ? 12000 : transportMode === 'train' ? 3000 : transportMode === 'bus' ? 1200 : Math.round(5000/numberOfPeople)) + Math.round(4000*days/numberOfPeople) + (days*1500) + 3500 + Math.round(2000/numberOfPeople) + 2500)}
    },
    "totalForGroup": {
      "range": "₹XX,XXX-YY,YYY for ${numberOfPeople} people",
      "minCost": ${Math.round(((transportMode === 'flight' ? 6000 : transportMode === 'train' ? 1500 : transportMode === 'bus' ? 600 : 3000) + (2500*days) + (days*800*numberOfPeople) + (1500*numberOfPeople) + 1200 + (1000*numberOfPeople)))},
      "maxCost": ${Math.round(((transportMode === 'flight' ? 12000 : transportMode === 'train' ? 3000 : transportMode === 'bus' ? 1200 : 5000) + (4000*days) + (days*1500*numberOfPeople) + (3500*numberOfPeople) + 2000 + (2500*numberOfPeople)))}
    }`}
  },
  "localTips": [
    "Tip 1 about local transport",
    "Tip 2 about best time to visit attractions",
    "Tip 3 about local customs",
    "Tip 4 about safety",
    "Tip 5 about money/currency"
  ],
  "transportation": {
    "mode": "${transportMode}",
    "local": "Best local transport options with approximate costs",
    "costs": "Daily transport budget range"
  }
}

VALIDATION: Before returning JSON, verify:
1. All activity costs are REALISTIC for Indian domestic travel
2. costBreakdown shows ${travelers === 'Solo' ? '"totalCost" (not per person)' : '"totalPerPerson" AND "totalForGroup"'}
3. costBreakdown totals = sum of all category costs
4. ${transportMode} costs are realistic for ${origin} to ${destination} route
5. All price ranges use ₹ symbol
6. ${travelers === 'Solo' ? 'For solo travel: NO "per person" labels, show total costs' : 'For group travel: Show "per person" costs with shared expenses divided'}
7. Day 1 includes ${transportMode} journey and Day ${days} includes return journey
8. Hotel costs: ${travelers === 'Solo' ? 'Single room ₹800-3,000/night for moderate' : 'Shared room divided by ' + numberOfPeople + ', so ₹' + Math.round(2500/numberOfPeople) + '-' + Math.round(4000/numberOfPeople) + '/person/night'}
9. Total realistic cost for ${days}-day ${destination} trip from ${origin}: ${travelers === 'Solo' ? '₹10,000-20,000' : '₹8,000-15,000 per person'}`;

    try {
      console.log('Calling Groq API...');
      
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: 'You are an expert travel planner with deep knowledge of INDIAN domestic travel costs. Indian travel is MUCH CHEAPER than international travel. Always respond with valid JSON only, no markdown. Use REALISTIC Indian prices: budget hotels ₹800-1,500/night, meals ₹150-500, attractions ₹20-500. A 5-day domestic trip should cost ₹10,000-20,000 for solo, not ₹40,000+. Calculate totals accurately.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8,
          max_tokens: 8000,
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Groq API error:', errorData);
        throw new Error(`Groq API error: ${response.status}`);
      }

      const data = await response.json();
      let content = data.choices[0].message.content;
      
      console.log('Raw AI response:', content);
      
      // Clean up response
      content = content.trim();
      if (content.startsWith('```json')) {
        content = content.replace(/```json\n?/g, '').replace(/```\n?$/g, '');
      } else if (content.startsWith('```')) {
        content = content.replace(/```\n?/g, '');
      }
      
      content = content.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
      
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        content = jsonMatch[0];
      }
      
      const aiResponse = JSON.parse(content);
      return aiResponse;
      
    } catch (error) {
      console.error('Error calling Groq API:', error);
      throw error;
    }
  };

  const handleGenerate = async () => {
    if (!formData.origin.trim()) {
      alert('Please select where you\'re traveling from');
      return;
    }
    
    if (!formData.destination.trim()) {
      alert('Please select your destination');
      return;
    }
    
    if (!formData.transportMode) {
      alert('Please select a mode of transport');
      return;
    }

    setLoading(true);
    try {
      console.log('🚀 Generating AI-powered trip with:', formData);
      
      const aiData = await generateAIItinerary(
        formData.origin,
        formData.destination,
        formData.transportMode,
        formData.days,
        formData.budget,
        formData.travelers,
        numberOfPeople
      );
      
      console.log('✅ AI itinerary generated successfully');
      
      // Fetch real image from Unsplash
      let destinationImageUrl = "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800";
      
      try {
        const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
        
        if (UNSPLASH_ACCESS_KEY) {
          const cityName = formData.destination.split(',')[0].trim();
          
          const unsplashResponse = await fetch(
            `https://api.unsplash.com/search/photos?query=${encodeURIComponent(cityName + ' travel destination')}&per_page=1&orientation=landscape`,
            {
              headers: {
                'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`
              }
            }
          );
          
          if (unsplashResponse.ok) {
            const unsplashData = await unsplashResponse.json();
            if (unsplashData.results && unsplashData.results.length > 0) {
              destinationImageUrl = unsplashData.results[0].urls.regular;
            }
          }
        }
      } catch (imageError) {
        console.error('❌ Error fetching Unsplash image:', imageError);
      }

      const tripData = {
        origin: formData.origin,
        destination: formData.destination,
        transportMode: formData.transportMode,
        days: formData.days,
        budget: formData.budget,
        travelers: formData.travelers,
        numberOfPeople: numberOfPeople,
        imageUrl: destinationImageUrl,
        userId: auth.currentUser?.uid,
        itinerary: aiData.itinerary,
        hotels: aiData.hotels || [],
        restaurants: aiData.restaurants || [],
        costBreakdown: aiData.costBreakdown,
        localTips: aiData.localTips || [],
        transportation: aiData.transportation || {},
        createdAt: new Date().toISOString(),
        ...(selectedOrigin && {
          originData: {
            lat: selectedOrigin.lat,
            lon: selectedOrigin.lon,
            type: selectedOrigin.type
          }
        }),
        ...(selectedLocation && {
          locationData: {
            lat: selectedLocation.lat,
            lon: selectedLocation.lon,
            type: selectedLocation.type
          }
        })
      };

      console.log('💾 Saving trip to Firestore...');

      const docRef = await addDoc(collection(db, 'AITrips'), tripData);
      
      console.log('✅ Trip saved successfully with ID:', docRef.id);
      
      navigate(`/view-trip/${docRef.id}`);
      
    } catch (error) {
      console.error('❌ Error generating trip:', error);
      
      let errorMessage = 'Failed to generate trip. ';
      
      if (error.message.includes('API key')) {
        errorMessage += 'Groq API key is missing or invalid.';
      } else if (error.code === 'permission-denied') {
        errorMessage += 'Permission denied. Please check Firebase rules.';
      } else if (error.message) {
        errorMessage += error.message;
      } else {
        errorMessage += 'Please try again.';
      }
      
      alert(errorMessage);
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
            Tell us about your travel plans and we'll create a personalized itinerary with AI
          </p>

          <Card className="p-8 border border-border shadow-card">
            <div className="space-y-8">
              {/* Origin - From Where */}
              <div>
                <Label htmlFor="origin" className="text-lg font-semibold mb-3 block">
                  From where are you traveling?
                </Label>
                <LocationAutocomplete
                  value={formData.origin}
                  onChange={(value) => setFormData({ ...formData, origin: value })}
                  onPlaceSelected={handleOriginSelected}
                  placeholder="e.g., Bangalore, India"
                />
                {selectedOrigin && (
                  <div className="mt-3 p-3 bg-primary/10 rounded-md border border-primary/20">
                    <p className="text-sm text-primary font-medium">
                      ✓ Starting from: {selectedOrigin.name}
                    </p>
                  </div>
                )}
              </div>

              {/* Destination */}
              <div>
                <Label htmlFor="destination" className="text-lg font-semibold mb-3 block">
                  Where do you want to go?
                </Label>
                <LocationAutocomplete
                  value={formData.destination}
                  onChange={(value) => setFormData({ ...formData, destination: value })}
                  onPlaceSelected={handlePlaceSelected}
                  placeholder="e.g., Kerala, India"
                />
                {selectedLocation && (
                  <div className="mt-3 p-3 bg-primary/10 rounded-md border border-primary/20">
                    <p className="text-sm text-primary font-medium">
                      ✓ Traveling to: {selectedLocation.name}
                    </p>
                  </div>
                )}
              </div>

              {/* Transport Mode - Only show if both origin and destination are selected */}
              {selectedOrigin && selectedLocation && availableTransportModes.length > 0 && (
                <div>
                  <Label className="text-lg font-semibold mb-3 block">
                    How do you want to travel?
                  </Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {availableTransportModes.map((mode) => (
                      <Card
                        key={mode.value}
                        className={`p-6 cursor-pointer transition-all border-2 ${
                          formData.transportMode === mode.value
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => setFormData({ ...formData, transportMode: mode.value })}
                      >
                        <div className="text-3xl mb-2 text-center">{mode.icon}</div>
                        <h3 className="font-semibold text-center mb-1 text-sm">{mode.label}</h3>
                        <p className="text-xs text-muted-foreground text-center">
                          {mode.description}
                        </p>
                      </Card>
                    ))}
                  </div>
                  {availableTransportModes.length === 1 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      ℹ️ Only flight is available for international destinations
                    </p>
                  )}
                </div>
              )}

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
                <p className="text-sm text-muted-foreground mt-2">
                  {formData.travelers === 'Solo' && 'Costs will be shown as total (not per person)'}
                  {formData.travelers === 'Couple' && 'Costs will be calculated per person for 2 people'}
                  {formData.travelers === 'Family' && 'Costs will be calculated per person for 4 people'}
                  {formData.travelers === 'Friends' && 'Costs will be calculated per person for 3 people'}
                </p>
              </div>

              {/* Generate Button */}
              <Button
                size="lg"
                onClick={handleGenerate}
                disabled={loading || !formData.origin.trim() || !formData.destination.trim() || !formData.transportMode}
                className="w-full py-6 text-lg font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    AI is crafting your perfect trip...
                  </>
                ) : (
                  '✨ Generate AI-Powered Trip'
                )}
              </Button>
              
              {(!formData.origin || !formData.destination || !formData.transportMode) && (
                <p className="text-sm text-muted-foreground text-center -mt-4">
                  Please fill in all required fields to generate your trip
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateTrip;