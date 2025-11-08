export const travelerOptions = [
  { label: 'Solo Traveler', value: 'Solo', icon: 'User' },
  { label: 'Couple', value: 'Couple', icon: 'Users' },
  { label: 'Family', value: 'Family', icon: 'Users' },
  { label: 'Friends Group', value: 'Friends', icon: 'Users' },
];

export const budgetOptions = [
  { label: 'Budget', value: 'Budget', description: 'Cost-conscious travel', icon: 'DollarSign' },
  { label: 'Moderate', value: 'Moderate', description: 'Balanced comfort & cost', icon: 'DollarSign' },
  { label: 'Luxury', value: 'Luxury', description: 'Premium experiences', icon: 'DollarSign' },
];

export const daysOptions = Array.from({ length: 14 }, (_, i) => ({
  label: `${i + 1} ${i + 1 === 1 ? 'Day' : 'Days'}`,
  value: i + 1,
}));
