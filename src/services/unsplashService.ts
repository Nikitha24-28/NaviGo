const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
const UNSPLASH_API_URL = 'https://api.unsplash.com/search/photos';

export const getDestinationImage = async (destination: string): Promise<string> => {
  try {
    const response = await fetch(
      `${UNSPLASH_API_URL}?query=${encodeURIComponent(destination + ' travel')}&per_page=1&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch image');
    }

    const data = await response.json();
    return data.results[0]?.urls?.regular || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
  } catch (error) {
    console.error('Error fetching destination image:', error);
    return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800';
  }
};
