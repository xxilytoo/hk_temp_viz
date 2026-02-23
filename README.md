# Hong Kong Temperature Matrix Visualization

A D3.js-based interactive heatmap visualization of Hong Kong's daily temperature data (1997–2017).

## Setup

### Prerequisites

- Python 3.x (or Node.js for `npx http-server`)
- A modern web browser (Chrome, Firefox, Safari, Edge)

### Files Included

- `index.html` - Main HTML page
- `main.js` - D3.js visualization code
- `style.css` - Styling
- `temperature_daily.csv` - Temperature data (1997–2017)

## Running the Visualization

### Option 1: Python HTTP Server (Recommended)

```bash
# Navigate to the project directory
cd /path/to/hk_temp_viz

# Start server on port 8001
python3 -m http.server 8001
```

Then open in your browser:
```
http://localhost:8001/index.html
```

### Option 2: Node.js HTTP Server

```bash
# Navigate to the project directory
cd /path/to/hk_temp_viz
npx http-server -p 8001
```

Then open:
```
http://localhost:8001/index.html
```


## Technical Stack

- **D3.js v7**: Data visualization
- **HTML5 / CSS3**: Structure and styling
- **JavaScript (ES6)**: Application logic

