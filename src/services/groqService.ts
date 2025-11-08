const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface ItineraryDay {
  day: number;
  title: string;
  activities: {
    time: string;
    activity: string;
    description: string;
    estimatedCost: string;
  }[];
}

export interface CostBreakdown {
  accommodation: string;
  food: string;
  activities: string;
  transportation: string;
  total: string;
}

export interface TripItinerary {
  itinerary: ItineraryDay[];
  costBreakdown: CostBreakdown;
}

export const generateItinerary = async (
  destination: string,
  days: number,
  budget: string,
  travelers: string
): Promise<TripItinerary> => {
  const prompt = `Generate a detailed ${days}-day travel itinerary for ${destination} for ${travelers} with a ${budget} budget.

Return ONLY valid JSON in this exact format (no additional text):
{
  "itinerary": [
    {
      "day": 1,
      "title": "Day title",
      "activities": [
        {
          "time": "9:00 AM",
          "activity": "Activity name",
          "description": "Brief description",
          "estimatedCost": "$20"
        }
      ]
    }
  ],
  "costBreakdown": {
    "accommodation": "$200",
    "food": "$150",
    "activities": "$100",
    "transportation": "$80",
    "total": "$530"
  }
}`;

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'mixtral-8x7b-32768',
      messages: [
        {
          role: 'system',
          content: 'You are a travel planning expert. Return only valid JSON, no markdown or extra text.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to generate itinerary');
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content || '';
  
  // Clean the response - remove markdown code blocks if present
  const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  
  try {
    return JSON.parse(cleanContent);
  } catch (error) {
    console.error('Failed to parse itinerary:', cleanContent);
    throw new Error('Invalid itinerary format received');
  }
};
