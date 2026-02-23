/**
 * ==========================================
 * Configuration and Application State
 * ==========================================
 */
const config = {
    width: 1000,
    height: 600,
    margin: { top: 40, right: 100, bottom: 40, left: 60 },
    legendWidth: 20,
    legendHeight: 200,
    dataPath: "temperature_daily.csv"
};

const appState = {
    mode: 'max', // Toggle between 'max' and 'min'
    data: [],
    cellData: [],
    years: [],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
};

const scales = {};
let svg, chartGroup, tooltip;

/**
 * ==========================================
 * Core Initialization
 * ==========================================
 */
async function init() {
    try {
        const rawData = await d3.csv(config.dataPath);
        
        processData(rawData);
        setupSVG();
        initScales();
        drawAxes();
        drawLegend();
        drawMatrix();
        setupInteractivity();
        
        // Render the initial view based on default state ('max')
        updateView();
    } catch (error) {
        console.error("Error loading or processing data:", error);
        document.getElementById("chart-container").innerHTML = 
            "<p style='color:red;'>Failed to load data. Ensure 'temperature_daily.csv' is in the same directory and you are running a local server.</p>";
    }
}

/**
 * ==========================================
 * Data Processing
 * ==========================================
 */
function processData(rawData) {
    // 1. Parse dates and map strings to numbers
    appState.data = rawData.map(d => {
        const date = d3.timeParse("%Y-%m-%d")(d.date);
        return {
            date: date,
            year: date.getFullYear(),
            month: date.getMonth(),
            day: date.getDate(),
            minTemp: +d.min_temperature,
            maxTemp: +d.max_temperature
        };
    });

    // 2. Extract unique years and sort them
    appState.years = Array.from(new Set(appState.data.map(d => d.year))).sort();

    // 3. Group by Year, then by Month
    const nestedData = d3.rollup(appState.data, 
        v => {
            const dailyData = v.sort((a, b) => d3.ascending(a.day, b.day));
            return {
                daily: dailyData,
                maxTemp: d3.mean(v, d => d.maxTemp),
                minTemp: d3.mean(v, d => d.minTemp)
            };
        }, 
        d => d.year, 
        d => d.month
    );

    // 4. Flatten grouped data for D3 binding
    appState.cellData = [];
    for (let [year, months] of nestedData) {
        for (let [month, stats] of months) {
            appState.cellData.push({
                year: year,
                month: month,
                daily: stats.daily,
                maxTemp: stats.maxTemp,
                minTemp: stats.minTemp
            });
        }
    }
}

/**
 * ==========================================
 * SVG & Chart Setup
 * ==========================================
 */
function setupSVG() {
    svg = d3.select("#chart-container")
        .append("svg")
        .attr("width", config.width)
        .attr("height", config.height);

    chartGroup = svg.append("g")
        .attr("transform", `translate(${config.margin.left},${config.margin.top})`);
        
    tooltip = d3.select("#tooltip");
}

function initScales() {
    const innerWidth = config.width - config.margin.left - config.margin.right;
    const innerHeight = config.height - config.margin.top - config.margin.bottom;

    // Grid Scales
    scales.x = d3.scaleBand().domain(appState.years).range([0, innerWidth]).padding(0.05);
    scales.y = d3.scaleBand().domain(d3.range(12)).range([0, innerHeight]).padding(0.05);

    // Temperature Extents (Global)
    const minTempExtent = d3.extent(appState.cellData, d => d.minTemp);
    const maxTempExtent = d3.extent(appState.cellData, d => d.maxTemp);

    // Color Scales
    scales.colorMax = d3.scaleSequential(d3.interpolateReds).domain(maxTempExtent);
    scales.colorMin = d3.scaleSequential(d3.interpolateBlues).domain(minTempExtent);

    // Mini Chart Scales (Relative to cell dimensions)
    scales.miniX = d3.scaleLinear()
        .domain([1, 31]) 
        .range([0, scales.x.bandwidth()]);

    scales.miniY = d3.scaleLinear()
        .domain([minTempExtent[0], maxTempExtent[1]])
        .range([scales.y.bandwidth(), 0]); 
}

function drawAxes() {
    const xAxis = d3.axisTop(scales.x);
    chartGroup.append("g")
        .attr("class", "x axis")
        .call(xAxis);

    const yAxis = d3.axisLeft(scales.y).tickFormat(d => appState.months[d]);
    chartGroup.append("g")
        .attr("class", "y axis")
        .call(yAxis);
}

/**
 * ==========================================
 * Drawing Elements
 * ==========================================
 */
function drawMatrix() {
    const cells = chartGroup.selectAll(".cell")
        .data(appState.cellData)
        .enter()
        .append("g")
        .attr("class", "cell")
        .attr("transform", d => `translate(${scales.x(d.year)}, ${scales.y(d.month)})`);

    // Cell Backgrounds
    cells.append("rect")
        .attr("class", "cell-bg cell-border")
        .attr("width", scales.x.bandwidth())
        .attr("height", scales.y.bandwidth());

    // Mini Line Charts
    cells.append("path")
        .attr("class", "mini-line");

    // Tooltip Interactions
    cells.on("mouseover", handleMouseOver)
         .on("mousemove", handleMouseMove)
         .on("mouseout", handleMouseOut);
}

function drawLegend() {
    const legendGroup = svg.append("g")
        .attr("class", "legend")
        .attr("transform", `translate(${config.width - config.margin.right + 20}, ${config.margin.top})`);

    const defs = svg.append("defs");

    // Create Gradients
    createGradient(defs, "linear-gradient-max", d3.interpolateReds);
    createGradient(defs, "linear-gradient-min", d3.interpolateBlues);

    legendGroup.append("rect")
        .attr("id", "legend-rect")
        .attr("width", config.legendWidth)
        .attr("height", config.legendHeight);

    legendGroup.append("g")
        .attr("id", "legend-axis")
        .attr("transform", `translate(${config.legendWidth}, 0)`);
}

function createGradient(defs, id, interpolator) {
    const gradient = defs.append("linearGradient")
        .attr("id", id)
        .attr("x1", "0%").attr("y1", "100%")
        .attr("x2", "0%").attr("y2", "0%");
        
    d3.range(0, 1.01, 0.1).forEach(t => {
        gradient.append("stop")
            .attr("offset", `${t * 100}%`)
            .attr("stop-color", interpolator(t));
    });
}

/**
 * ==========================================
 * Interaction and Updates
 * ==========================================
 */
function updateView() {
    const isMax = appState.mode === 'max';
    const colorScale = isMax ? scales.colorMax : scales.colorMin;

    // Update Button
    document.getElementById("toggleModeBtn").innerText = 
        `Current Mode: ${isMax ? 'Maximum' : 'Minimum'} Temperature (Click to Switch)`;

    // Update Cell Colors
    chartGroup.selectAll(".cell-bg")
        .transition().duration(500)
        .style("fill", d => colorScale(isMax ? d.maxTemp : d.minTemp));

    // Update Mini Lines
    const lineGenerator = d3.line()
        .x(d => scales.miniX(d.day))
        .y(d => scales.miniY(isMax ? d.maxTemp : d.minTemp));

    chartGroup.selectAll(".mini-line")
        .transition().duration(500)
        .attr("d", d => lineGenerator(d.daily))
        .style("stroke", isMax ? "#500" : "#003");

    // Update Legend
    d3.select("#legend-rect")
        .style("fill", `url(#linear-gradient-${appState.mode})`);

    const legendScale = d3.scaleLinear()
        .domain(colorScale.domain())
        .range([config.legendHeight, 0]);

    d3.select("#legend-axis")
        .transition().duration(500)
        .call(d3.axisRight(legendScale).ticks(6));
}

function setupInteractivity() {
    document.getElementById("toggleModeBtn").addEventListener("click", () => {
        appState.mode = appState.mode === 'max' ? 'min' : 'max';
        updateView();
    });
}

/**
 * ==========================================
 * Tooltip Handlers
 * ==========================================
 */
function handleMouseOver(event, d) {
    d3.select(this).select("rect").style("stroke", "#000").style("stroke-width", "2px");
    tooltip.style("opacity", 1);
}

function handleMouseMove(event, d) {
    const monthName = appState.months[d.month];
    const tempVal = appState.mode === 'max' ? d.maxTemp.toFixed(1) : d.minTemp.toFixed(1);
    
    tooltip.html(`
        <strong>${monthName} ${d.year}</strong><br/>
        Avg ${appState.mode === 'max' ? 'Max' : 'Min'} Temp: ${tempVal}°C
    `)
    .style("left", (event.pageX + 15) + "px")
    .style("top", (event.pageY - 20) + "px");
}

function handleMouseOut() {
    d3.select(this).select("rect").style("stroke", "#fff").style("stroke-width", "1px");
    tooltip.style("opacity", 0);
}

// Boot up the application
init();