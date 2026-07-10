# CarFinder - Used Cars Listing Website

A professional, responsive used cars listing website with advanced filtering, favorites, and local data loading.

## Files

- **index.html** - HTML structure
- **styles.css** - All styling
- **script.js** - JavaScript logic (handles filtering and favorites)
- **data.js** - Car data as JavaScript array (loads before script.js)
- **convert.py** - Optional helper to convert a CSV into data.js
- **README.md** - This file

## How to Run Locally

1. Keep all files in the same folder
2. Open `index.html` in your browser
3. The site automatically loads cars from `data.js`

## Deploy to GitHub + Vercel

1. Create a new repository on GitHub and upload all files (or use git):
   ```
   git init
   git add .
   git commit -m "CarFinder site"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/carfinder.git
   git push -u origin main
   ```
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click **Add New → Project** and import the repository
4. Framework preset: **Other** (static site — no build step needed)
5. Click **Deploy** — your site goes live at `carfinder-xxx.vercel.app`

## Adding Your Own CSV Data

Your CSV file structure should be:
```
Brand,Model,Year,Price,Mileage,Color,Condition
Toyota,Camry,2020,18500,45000,Silver,Excellent
Honda,Civic,2019,16200,52000,Blue,Good
```

**Steps:**

1. Save your CSV as `cars.csv` in the same folder
2. Run: `python convert.py`
3. The new `data.js` is created automatically with all your data

The generated format looks like:
```javascript
const carDataArray = [
  { id: 1, brand: "Toyota", model: "Camry", year: 2020, price: 18500, mileage: 45000, color: "Silver", condition: "Excellent" },
  { id: 2, brand: "Honda", model: "Civic", year: 2019, price: 16200, mileage: 52000, color: "Blue", condition: "Good" }
];
```

## CSV Column Requirements

| Column | Type | Example |
|--------|------|---------|
| Brand | string | Toyota, Honda, Ford |
| Model | string | Camry, Civic, Mustang |
| Year | integer | 2020, 2019, 2021 |
| Price | integer | 18500, 16200, 22000 |
| Mileage | integer | 45000, 52000, 68000 |
| Color | string | Silver, Blue, Red |
| Condition | string | Excellent, Good, Fair |

## Features

✅ **Filters:**
- Brand, Model (dependent on brand), Year range, Price range
- Max mileage, Color, Condition

✅ **Favorites:**
- Click the heart icon to like cars
- Liked cars are saved in the browser (localStorage)
- Click the heart button in the top-right to see only liked cars

✅ **Professional Design:**
- Clean, modern UI with gradient header
- Card-based layout with hover effects
- Responsive (works on mobile, tablet, desktop)
- Color-coded condition badges

✅ **Performance:**
- Loads data once on page load
- Filters work instantly with 1000+ cars
- No external dependencies

## Customization

### Change colors

Edit `styles.css` — the header gradient uses `#1e3c72` and `#2a5298`; search for those hex codes to change the accent colors.

### Add more car fields

1. Add the field to each object in `data.js`
2. Add a filter in `index.html` (copy a `.filter-group`)
3. Update the `filterCars()` function in `script.js`

### Change placeholder images

In `script.js`, find the `placehold.co` URL in `carCardHTML()` and replace it with your own image URLs or API.

## Troubleshooting

**"Error loading cars data" message**
- Check that `data.js` is in the same folder as `index.html`
- Make sure `data.js` is loaded BEFORE `script.js` in index.html
- Check browser console for errors (F12 → Console)

**Filters not working**
- Make sure field names match exactly in `data.js` (brand, model, year, price, mileage, color, condition)
- Clear browser cache and reload

**Liked cars don't persist**
- Make sure your browser allows localStorage
- Disable private/incognito mode

## Browser Support

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## License

Free to use and modify for personal or commercial projects.
