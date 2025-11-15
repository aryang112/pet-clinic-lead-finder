/**
 * Pet Clinic Lead Finder
 *
 * Finds newly opened pet clinics and veterinary practices across the US
 * using Google Places API.
 *
 * Usage:
 *   npm start
 *   or
 *   node src/index.js
 */

require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  apiKey: process.env.GOOGLE_PLACES_API_KEY,
  maxReviews: parseInt(process.env.MAX_REVIEWS || '10', 10), // Businesses with fewer than this many reviews
  searchRadius: parseInt(process.env.SEARCH_RADIUS || '50000', 10), // 50km radius per city
  businessTypes: [
    'veterinary_care',
    'pet_store'
  ],
  searchKeywords: [
    'veterinary clinic',
    'animal hospital',
    'pet clinic',
    'vet clinic'
  ],
  // Target cities - you can expand this list or load from external file
  targetCities: [
    { name: 'New York', state: 'NY', lat: 40.7128, lng: -74.0060 },
    { name: 'Los Angeles', state: 'CA', lat: 34.0522, lng: -118.2437 },
    { name: 'Chicago', state: 'IL', lat: 41.8781, lng: -87.6298 },
    { name: 'Houston', state: 'TX', lat: 29.7604, lng: -95.3698 },
    { name: 'Phoenix', state: 'AZ', lat: 33.4484, lng: -112.0740 },
    { name: 'Philadelphia', state: 'PA', lat: 39.9526, lng: -75.1652 },
    { name: 'San Antonio', state: 'TX', lat: 29.4241, lng: -98.4936 },
    { name: 'San Diego', state: 'CA', lat: 32.7157, lng: -117.1611 },
    { name: 'Dallas', state: 'TX', lat: 32.7767, lng: -96.7970 },
    { name: 'Austin', state: 'TX', lat: 30.2672, lng: -97.7431 },
    { name: 'Miami', state: 'FL', lat: 25.7617, lng: -80.1918 },
    { name: 'Seattle', state: 'WA', lat: 47.6062, lng: -122.3321 },
    { name: 'Denver', state: 'CO', lat: 39.7392, lng: -104.9903 },
    { name: 'Boston', state: 'MA', lat: 42.3601, lng: -71.0589 },
    { name: 'Atlanta', state: 'GA', lat: 33.7490, lng: -84.3880 }
  ]
};

/**
 * Search for places using Google Places API (Text Search)
 */
async function searchPlaces(query, location) {
  const url = 'https://maps.googleapis.com/maps/api/place/textsearch/json';

  try {
    const response = await axios.get(url, {
      params: {
        query: query,
        location: `${location.lat},${location.lng}`,
        radius: CONFIG.searchRadius,
        key: CONFIG.apiKey
      }
    });

    if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
      throw new Error(`API Error: ${response.data.status} - ${response.data.error_message || ''}`);
    }

    return response.data.results || [];
  } catch (error) {
    console.error(`Error searching for "${query}" in ${location.name}:`, error.message);
    return [];
  }
}

/**
 * Get detailed information about a place
 */
async function getPlaceDetails(placeId) {
  const url = 'https://maps.googleapis.com/maps/api/place/details/json';

  try {
    const response = await axios.get(url, {
      params: {
        place_id: placeId,
        fields: 'name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,opening_hours,business_status',
        key: CONFIG.apiKey
      }
    });

    if (response.data.status !== 'OK') {
      throw new Error(`API Error: ${response.data.status}`);
    }

    return response.data.result;
  } catch (error) {
    console.error(`Error fetching details for place ${placeId}:`, error.message);
    return null;
  }
}

/**
 * Main function to scan cities for new pet clinics
 */
async function scanCities() {
  console.log('🔍 Pet Clinic Lead Finder');
  console.log('═'.repeat(60));
  console.log(`Target: Businesses with ≤ ${CONFIG.maxReviews} reviews`);
  console.log(`Cities to scan: ${CONFIG.targetCities.length}`);
  console.log('═'.repeat(60));
  console.log('');

  if (!CONFIG.apiKey) {
    console.error('❌ Error: GOOGLE_PLACES_API_KEY not found in .env file\n');
    console.log('To get an API key:');
    console.log('1. Go to https://console.cloud.google.com/');
    console.log('2. Create a project or select existing one');
    console.log('3. Enable "Places API"');
    console.log('4. Create credentials (API Key)');
    console.log('5. Add to .env: GOOGLE_PLACES_API_KEY=your_key_here\n');
    process.exit(1);
  }

  const allLeads = [];
  const seenPlaceIds = new Set();
  let totalSearches = 0;
  let totalApiCalls = 0;

  for (const city of CONFIG.targetCities) {
    console.log(`\n📍 Searching in ${city.name}, ${city.state}...`);

    for (const keyword of CONFIG.searchKeywords) {
      const query = `${keyword} in ${city.name}, ${city.state}`;
      console.log(`   🔎 "${keyword}"...`);

      const places = await searchPlaces(query, city);
      totalSearches++;
      totalApiCalls++;

      console.log(`   Found ${places.length} results`);

      // Filter and process results
      let newLeadsInThisSearch = 0;
      for (const place of places) {
        // Skip duplicates
        if (seenPlaceIds.has(place.place_id)) {
          continue;
        }
        seenPlaceIds.add(place.place_id);

        // Filter: Only include places with low review count
        const reviewCount = place.user_ratings_total || 0;
        if (reviewCount > CONFIG.maxReviews) {
          continue;
        }

        // Get detailed information
        await sleep(100); // Rate limiting - be nice to the API
        const details = await getPlaceDetails(place.place_id);
        totalApiCalls++;

        if (details && details.business_status === 'OPERATIONAL') {
          console.log(`   ✅ ${details.name} (${reviewCount} reviews)`);

          allLeads.push({
            name: details.name,
            address: details.formatted_address,
            phone: details.formatted_phone_number || 'N/A',
            website: details.website || 'N/A',
            rating: details.rating || 'N/A',
            reviewCount: details.user_ratings_total || 0,
            city: city.name,
            state: city.state,
            placeId: place.place_id,
            googleMapsUrl: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`
          });
          newLeadsInThisSearch++;
        }
      }

      if (newLeadsInThisSearch > 0) {
        console.log(`   📊 Added ${newLeadsInThisSearch} new leads`);
      }

      // Rate limiting between searches
      await sleep(500);
    }
  }

  console.log(`\n\n${'═'.repeat(60)}`);
  console.log(`✅ Scan complete!`);
  console.log(`   Total leads found: ${allLeads.length}`);
  console.log(`   API calls made: ${totalApiCalls}`);
  console.log(`   Estimated cost: $${(totalApiCalls * 0.017).toFixed(2)}`);
  console.log('═'.repeat(60));

  return allLeads;
}

/**
 * Export leads to CSV
 */
function exportToCSV(leads) {
  const outputDir = path.join(__dirname, '../output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
  const filename = `pet-clinic-leads-${timestamp}.csv`;
  const filepath = path.join(outputDir, filename);

  // CSV header
  const headers = [
    'Business Name',
    'Address',
    'Phone',
    'Website',
    'Rating',
    'Review Count',
    'City',
    'State',
    'Google Maps URL',
    'Place ID'
  ];

  // CSV rows
  const rows = leads.map(lead => [
    escapeCsv(lead.name),
    escapeCsv(lead.address),
    escapeCsv(lead.phone),
    escapeCsv(lead.website),
    lead.rating,
    lead.reviewCount,
    lead.city,
    lead.state,
    lead.googleMapsUrl,
    lead.placeId
  ]);

  // Write CSV
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  fs.writeFileSync(filepath, csvContent, 'utf8');
  console.log(`\n📄 Results exported to: ${filepath}`);

  return filepath;
}

/**
 * Export leads to JSON (for programmatic use)
 */
function exportToJSON(leads) {
  const outputDir = path.join(__dirname, '../output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
  const filename = `pet-clinic-leads-${timestamp}.json`;
  const filepath = path.join(outputDir, filename);

  fs.writeFileSync(filepath, JSON.stringify(leads, null, 2), 'utf8');
  console.log(`📄 Results also exported to: ${filepath}`);

  return filepath;
}

/**
 * Escape CSV values
 */
function escapeCsv(value) {
  if (typeof value !== 'string') return value;
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Sleep utility for rate limiting
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Display summary statistics
 */
function displaySummary(leads) {
  console.log('\n📊 LEAD SUMMARY');
  console.log('═'.repeat(60));
  console.log(`Total leads found: ${leads.length}`);

  if (leads.length === 0) {
    console.log('\n⚠️  No leads found.');
    console.log('Try adjusting MAX_REVIEWS in .env or adding more cities.');
    console.log('═'.repeat(60));
    return;
  }

  // Group by city
  const byCity = {};
  leads.forEach(lead => {
    const key = `${lead.city}, ${lead.state}`;
    byCity[key] = (byCity[key] || 0) + 1;
  });

  console.log('\nLeads by city:');
  Object.entries(byCity)
    .sort((a, b) => b[1] - a[1])
    .forEach(([city, count]) => {
      console.log(`  ${city.padEnd(25)} ${count} leads`);
    });

  // Contact info availability
  const withWebsite = leads.filter(l => l.website !== 'N/A').length;
  const withPhone = leads.filter(l => l.phone !== 'N/A').length;

  console.log(`\nContact info availability:`);
  console.log(`  With phone number: ${withPhone}/${leads.length} (${Math.round(withPhone/leads.length*100)}%)`);
  console.log(`  With website:      ${withWebsite}/${leads.length} (${Math.round(withWebsite/leads.length*100)}%)`);

  // Review count distribution
  const zeroReviews = leads.filter(l => l.reviewCount === 0).length;
  const lowReviews = leads.filter(l => l.reviewCount > 0 && l.reviewCount <= 5).length;
  const medReviews = leads.filter(l => l.reviewCount > 5).length;

  console.log(`\nReview distribution:`);
  console.log(`  0 reviews:    ${zeroReviews} (brand new!)`);
  console.log(`  1-5 reviews:  ${lowReviews}`);
  console.log(`  6+ reviews:   ${medReviews}`);

  console.log('═'.repeat(60));
}

// Main execution
(async () => {
  try {
    const leads = await scanCities();

    if (leads.length === 0) {
      console.log('\n⚠️  No leads found. Exiting without creating output files.');
      return;
    }

    displaySummary(leads);
    exportToCSV(leads);
    exportToJSON(leads);

    console.log('\n✅ Done! You can now use these leads for outreach.\n');
    console.log('Next steps:');
    console.log('  1. Import CSV to your CRM');
    console.log('  2. Prioritize leads with 0-3 reviews (newest)');
    console.log('  3. Reach out via phone/email');
    console.log('  4. Offer free trial of your review automation\n');

  } catch (error) {
    console.error('\n❌ Script failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
})();
