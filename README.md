# Pet Clinic Lead Finder 🐾

Automated lead generation tool to find newly opened pet clinics and veterinary practices across the US using Google Places API.

Perfect for targeting new businesses that don't yet have review automation systems in place!

## Features

- 🔍 **Smart Discovery**: Searches major US cities for pet clinics and veterinary practices
- 📊 **New Business Focus**: Filters for businesses with low review counts (likely new/recently opened)
- 📁 **Dual Export**: Saves results as both CSV (for CRM import) and JSON (for programmatic use)
- 💰 **Cost Tracking**: Displays estimated API costs for each scan
- ⚙️ **Configurable**: Customize cities, review thresholds, and search radius
- 🚀 **Fast & Reliable**: Built-in rate limiting and error handling

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Configure API Key

1. Get a Google Places API key:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create/select a project
   - Enable **"Places API"**
   - Create an **API Key** under Credentials
   - (Optional) Restrict key to Places API only

2. Create `.env` file:

```bash
cp .env.example .env
```

3. Edit `.env` and add your API key:

```env
GOOGLE_PLACES_API_KEY=your_actual_api_key_here
MAX_REVIEWS=10
SEARCH_RADIUS=50000
```

### 3. Run

```bash
npm start
```

## Output

Results are saved to the `output/` directory:

- **CSV file**: `pet-clinic-leads-YYYY-MM-DD.csv` - Import to Excel, Google Sheets, or CRM
- **JSON file**: `pet-clinic-leads-YYYY-MM-DD.json` - Use programmatically

### CSV Columns

| Column | Description |
|--------|-------------|
| Business Name | Clinic/practice name |
| Address | Full street address |
| Phone | Phone number (if available) |
| Website | Website URL (if available) |
| Rating | Google rating (1-5 stars) |
| Review Count | Total number of reviews |
| City | City name |
| State | State abbreviation |
| Google Maps URL | Direct link to Google Maps listing |
| Place ID | Unique Google identifier |

## Configuration

### Environment Variables

Edit `.env` to customize:

```env
# Maximum reviews to consider "new" (default: 10)
MAX_REVIEWS=10

# Search radius in meters (default: 50km)
SEARCH_RADIUS=50000

# Your Google Places API key
GOOGLE_PLACES_API_KEY=your_key_here
```

### Target Cities

Edit `src/index.js` to add/remove cities:

```javascript
targetCities: [
  { name: 'New York', state: 'NY', lat: 40.7128, lng: -74.0060 },
  { name: 'Seattle', state: 'WA', lat: 47.6062, lng: -122.3321 },
  // Add more cities here...
]
```

Get coordinates from [LatLong.net](https://www.latlong.net/)

### Search Keywords

Customize what types of businesses to find:

```javascript
searchKeywords: [
  'veterinary clinic',
  'animal hospital',
  'pet clinic',
  'vet clinic',
  // Add more keywords...
]
```

## Cost Estimation

**Google Places API Pricing (as of 2024):**
- Text Search: $0.032 per request
- Place Details: $0.017 per request

**Typical scan costs:**
- 15 cities × 4 keywords = 60 text searches = **$1.92**
- ~100 place details calls = **$1.70**
- **Total: ~$3-5 per full scan**

Google offers $200/month free credits, so your first ~40 scans are free!

## Example Output

```
🔍 Pet Clinic Lead Finder
════════════════════════════════════════════════════════════
Target: Businesses with ≤ 10 reviews
Cities to scan: 15
════════════════════════════════════════════════════════════

📍 Searching in New York, NY...
   🔎 "veterinary clinic"...
   Found 20 results
   ✅ Happy Paws Veterinary (3 reviews)
   ✅ Downtown Animal Hospital (5 reviews)
   📊 Added 2 new leads

...

════════════════════════════════════════════════════════════
✅ Scan complete!
   Total leads found: 47
   API calls made: 147
   Estimated cost: $2.50
════════════════════════════════════════════════════════════

📊 LEAD SUMMARY
════════════════════════════════════════════════════════════
Total leads found: 47

Leads by city:
  New York, NY              8 leads
  Los Angeles, CA           6 leads
  Chicago, IL               5 leads
  ...

Contact info availability:
  With phone number: 42/47 (89%)
  With website:      31/47 (66%)

Review distribution:
  0 reviews:    12 (brand new!)
  1-5 reviews:  28
  6+ reviews:   7
════════════════════════════════════════════════════════════

📄 Results exported to: output/pet-clinic-leads-2024-01-15T14-30-00.csv
📄 Results also exported to: output/pet-clinic-leads-2024-01-15T14-30-00.json

✅ Done! You can now use these leads for outreach.
```

## Tips for Cold Outreach

### Prioritize Leads

1. **0-3 reviews** = Brand new (best targets!)
2. **Has website** = More professional, easier to reach
3. **Has phone** = Can call directly

### Pitch Strategy

**Pain Points to Address:**
- "Most pet clinics lose 60% of potential reviews because they don't ask"
- "New clinics need reviews to compete with established practices"
- "Google Business Profile with <10 reviews ranks lower in search"

**Your Offer:**
- Free trial for first 30 days
- Only pay if they get results
- Easy setup, no technical knowledge needed
- Automated SMS after each appointment

### Multi-Channel Approach

1. **Phone call** (warmest, highest conversion)
2. **Email** (if they have a contact form)
3. **Google Business Message** (via Google Maps)
4. **LinkedIn** (find the owner/manager)

## Troubleshooting

### "Error: GOOGLE_PLACES_API_KEY not found"

Make sure you:
1. Created `.env` file (copy from `.env.example`)
2. Added your API key to `.env`
3. API key doesn't have quotes around it

### "API Error: REQUEST_DENIED"

- Verify Places API is enabled in Google Cloud Console
- Check that API key is correct
- Make sure billing is enabled (required even for free tier)

### "No leads found"

Try:
- Increase `MAX_REVIEWS` in `.env` (e.g., 15 or 20)
- Add more cities to `targetCities` array
- Adjust search keywords

### "Rate limit exceeded"

- Script includes automatic rate limiting (100ms delay)
- If still hitting limits, increase `sleep()` values in code
- Check your Google Cloud quotas

## Development

### Project Structure

```
pet-clinic-lead-finder/
├── src/
│   └── index.js          # Main script
├── output/               # Generated CSV/JSON files (gitignored)
├── .env                  # Your API keys (gitignored)
├── .env.example          # Environment template
├── .gitignore           # Git ignore rules
├── package.json         # Dependencies
└── README.md            # This file
```

### Adding Features

Some ideas for enhancements:

- [ ] Email finder integration (Hunter.io, RocketReach)
- [ ] Scrape social media presence
- [ ] Track business opening dates via other APIs
- [ ] Automated email outreach
- [ ] CRM integration (Salesforce, HubSpot)
- [ ] Scheduled runs (cron job)
- [ ] Web dashboard to view results

## License

MIT - Feel free to use for your business!

## Support

Questions? Issues? Open an issue on GitHub or contact the maintainer.

---

**Happy hunting! 🎯**
