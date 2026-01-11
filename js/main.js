/**
 * Main Application Entry Point
 * Initializes the dashboard and coordinates all modules
 */

// Global Chart Instances
const charts = {
    boxPlot: null,
    scatterPlot: null,
    histogram: null,
    radialChart: null,
    donutChart: null,
    barChart: null,
    heatmap: null,
    areaChart: null
};

// Global Data State
let globalData = null;
let currentData = null;
let globalMetrics = null;
let filterController = null;

// Theme Configuration
const THEME_COLORS = {
    smoker: '#E74C3C',
    nonSmoker: '#3498DB',
    male: '#9B59B6',
    female: '#E91E63',
    regions: {
        'northeast': '#1ABC9C',
        'northwest': '#F39C12',
        'southeast': '#E74C3C',
        'southwest': '#3498DB'
    }
};

/**
 * Initialize the dashboard application
 */
async function initDashboard() {
    try {
        console.log('🚀 Initializing Medical Charges Dashboard...');

        // Show loading state
        showLoading();

        // Load data
        globalData = await DataLoader.loadCSV('medical-charges.csv');
        currentData = globalData; // Initialize current data

        // Validate data
        if (!DataLoader.validateData(globalData)) {
            throw new Error('Data validation failed');
        }

        // Calculate initial metrics
        globalMetrics = DataProcessor.calculateMetrics(globalData);
        console.log('Initial Metrics:', globalMetrics);

        // Initialize animations
        initAnimations();

        // Initialize metrics cards
        MetricsCards.init(globalMetrics);
        Animations.animateMetricCards(globalMetrics);

        // Initialize Filter Controller
        filterController = new FilterController(globalData, updateDashboard);

        // Initialize All Charts
        await initAllCharts(globalData);

        // Hide loading state
        hideLoading();

        // Start Page Load Animations (Header, etc)
        Animations.initPageLoad();

        console.log('✅ Dashboard initialized successfully!');

        // Add event listeners (Resize, etc)
        addGlobalEventListeners();

    } catch (error) {
        console.error('❌ Error initializing dashboard:', error);
        showError(error.message);
    }
}

/**
 * Initialize all charts with staggered delay
 * @param {Array} data - Data to render
 */
async function initAllCharts(data) {
    const chartConfig = [
        { id: '#box-plot-container', key: 'boxPlot', Class: BoxPlot, options: { colors: { smoker: THEME_COLORS.smoker, nonSmoker: THEME_COLORS.nonSmoker } } },
        { id: '#scatter-plot-container', key: 'scatterPlot', Class: ScatterPlot, options: { colors: { smoker: THEME_COLORS.smoker, nonSmoker: THEME_COLORS.nonSmoker } } },
        { id: '#histogram-container', key: 'histogram', Class: Histogram, options: {} },
        { id: '#radial-chart-container', key: 'radialChart', Class: RadialChart, options: { colors: THEME_COLORS.regions } },
        { id: '#area-chart-container', key: 'areaChart', Class: AreaChart, options: { colors: { smoker: THEME_COLORS.smoker, nonSmoker: THEME_COLORS.nonSmoker } } },
        { id: '#donut-chart-container', key: 'donutChart', Class: DonutChart, options: { colors: { male: THEME_COLORS.male, female: THEME_COLORS.female } } },
        { id: '#bar-chart-container', key: 'barChart', Class: BarChart, options: { colors: { smoker: THEME_COLORS.smoker, nonSmoker: THEME_COLORS.nonSmoker } } },
        { id: '#heatmap-container', key: 'heatmap', Class: Heatmap, options: {} }
    ];

    // Staggered initialization
    for (let i = 0; i < chartConfig.length; i++) {
        const config = chartConfig[i];

        // Small delay between charts for visual effect and UI responsiveness
        await new Promise(resolve => setTimeout(resolve, 150));

        if (document.querySelector(config.id)) {
            try {
                // Determine if class exists globally
                if (typeof config.Class !== 'undefined') {
                    charts[config.key] = new config.Class(config.id, data, config.options);
                } else {
                    console.warn(`Chart Class for ${config.key} is not defined (script might be missing).`);
                }
            } catch (err) {
                console.error(`Failed to initialize ${config.key}:`, err);
            }
        }
    }
}

/**
 * Update dashboard with filtered data
 * Callback for FilterController
 * @param {Array} filteredData - Filtered data array
 */
function updateDashboard(filteredData) {
    currentData = filteredData; // Update current state
    console.log(`Updating dashboard: ${filteredData.length} records`);

    // Recalculate and update metrics
    const newMetrics = DataProcessor.calculateMetrics(filteredData);
    MetricsCards.update(newMetrics);

    // Update all charts
    Object.keys(charts).forEach(key => {
        const chart = charts[key];
        if (chart && typeof chart.update === 'function') {
            chart.update(filteredData);
        }
    });
}

/**
 * Add global event listeners
 */
function addGlobalEventListeners() {
    // Listen for window resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            console.log('Window resized - recreating charts for responsiveness');

            // Destroy all charts
            Object.values(charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });

            // Re-initialize with current data (no stagger needed or maybe faster)
            // Just running initAllCharts again is simplest
            initAllCharts(currentData);

        }, 500); // Debounce 500ms
    });

    // Listen for visibility change
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            // Optional: Pause animations
        } else {
            // Optional: Resume animations
        }
    });
}

/**
 * Initialize animation settings
 */
function initAnimations() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion && typeof anime !== 'undefined') {
        anime.suspendWhenDocumentHidden = false;
    }
}

/**
 * Show loading state
 */
function showLoading() {
    const container = document.querySelector('.dashboard-container');
    if (document.querySelector('.loading-overlay')) return;

    const loadingHTML = `
        <div class="loading-overlay" style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(10, 10, 26, 0.95); display: flex; flex-direction: column;
            align-items: center; justify-content: center; z-index: 9999;
        ">
            <div class="loading-spinner" style="
                width: 60px; height: 60px; border: 4px solid rgba(255, 255, 255, 0.1);
                border-top-color: #00d4ff; border-radius: 50%; animation: rotate 1s linear infinite;
            "></div>
            <p style="margin-top: 1.5rem; color: rgba(255, 255, 255, 0.7); font-size: 1.125rem;">Loading dashboard...</p>
            <style>@keyframes rotate { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', loadingHTML);
}

/**
 * Hide loading state
 */
function hideLoading() {
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay && typeof anime !== 'undefined') {
        anime({
            targets: loadingOverlay,
            opacity: [1, 0],
            duration: 800,
            easing: 'easeOutQuad',
            complete: () => loadingOverlay.remove()
        });
    } else if (loadingOverlay) {
        loadingOverlay.remove();
    }
}

/**
 * Show error message
 */
function showError(message) {
    hideLoading();
    const errorHTML = `
        <div class="error-overlay" style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(10, 10, 26, 0.95); display: flex; flex-direction: column;
            align-items: center; justify-content: center; z-index: 9999; padding: 2rem;
        ">
            <div style="background: rgba(231, 76, 60, 0.1); border: 2px solid #E74C3C; border-radius: 1rem; padding: 2rem; text-align: center;">
                <h2 style="color: #E74C3C; margin-bottom: 1rem;">Error Loading Dashboard</h2>
                <p style="color: rgba(255, 255, 255, 0.7); margin-bottom: 1.5rem;">${message}</p>
                <button onclick="location.reload()" style="background: #E74C3C; color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 0.5rem; cursor: pointer;">Reload Page</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', errorHTML);
}

// Initialize on DOM Ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
} else {
    initDashboard();
}

// Export for debug/access
if (typeof window !== 'undefined') {
    window.DashboardApp = {
        initDashboard,
        updateDashboard,
        getCharts: () => charts,
        getData: () => globalData
    };
}
