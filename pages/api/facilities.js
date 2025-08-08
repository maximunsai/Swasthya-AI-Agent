// Mock database of healthcare facilities
const facilities = [
  {
    id: 1,
    name: 'Primary Health Centre, Gachibowli',
    address: 'Gachibowli, Hyderabad, Telangana',
    hours: '9:00 AM - 5:00 PM (Mon-Sat)',
    type: 'Government',
    specialties: ['General Medicine', 'Maternity'],
    distance: 2.5,
    pincode: '500032'
  },
  {
    id: 2,
    name: 'Basti Dawakhana, Hafeezpet',
    address: 'Hafeezpet, Hyderabad, Telangana',
    hours: '8:00 AM - 2:00 PM (Mon-Sat)',
    type: 'Government',
    specialties: ['General Medicine', 'Pediatrics'],
    distance: 3.0,
    pincode: '500049'
  },
  {
    id: 3,
    name: 'Osmania General Hospital',
    address: 'Afzal Gunj, Hyderabad, Telangana',
    hours: '24/7',
    type: 'Government',
    specialties: ['Multi-specialty'],
    distance: 8.0,
    pincode: '500012'
  },
  {
    id: 4,
    name: 'Apollo Hospital, Jubilee Hills',
    address: 'Jubilee Hills, Hyderabad, Telangana',
    hours: '24/7',
    type: 'Private',
    specialties: ['Cardiology', 'Neurology', 'Oncology'],
    distance: 5.0,
    pincode: '500033'
  },
  {
    id: 5,
    name: 'Gandhi Hospital',
    address: 'Secunderabad, Telangana',
    hours: '24/7',
    type: 'Government',
    specialties: ['Multi-specialty'],
    distance: 7.5,
    pincode: '500003'
  }
];

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  const { location, urgency, language } = req.body;
  const lang = language || 'en';
  
  // In a real app, we would use the location to find nearby facilities
  // For this demo, we'll return facilities based on urgency and location
  
  let filteredFacilities = [...facilities];
  
  // Filter by location (simplified for demo)
  if (location && location.length >= 3) {
    filteredFacilities = filteredFacilities.filter(facility => 
      facility.address.toLowerCase().includes(location.toLowerCase()) ||
      facility.pincode.includes(location)
    );
  }
  
  // If no facilities found for the location, return all facilities
  if (filteredFacilities.length === 0) {
    filteredFacilities = [...facilities];
  }
  
  // Sort by distance and prioritize government facilities
  filteredFacilities.sort((a, b) => {
    if (a.type === 'Government' && b.type !== 'Government') return -1;
    if (a.type !== 'Government' && b.type === 'Government') return 1;
    return a.distance - b.distance;
  });
  
  // Return top 3 facilities
  const topFacilities = filteredFacilities.slice(0, 3);
  
  // Format response based on language
  const formattedFacilities = topFacilities.map(facility => {
    return {
      name: facility.name,
      address: facility.address,
      hours: facility.hours,
      type: facility.type
    };
  });
  
  res.status(200).json({ facilities: formattedFacilities });
}