/**
 * Data Loader Module
 * Handles loading and parsing of CSV data using D3.js
 */

const DataLoader = {
    /**
     * Load CSV data from file
     * @param {string} filePath - Path to CSV file
     * @returns {Promise<Array>} Parsed data array
     */
    async loadCSV(filePath) {
        try {
            console.log(`Loading data from ${filePath}...`);
            
            const data = await d3.csv(filePath, (d) => {
                // Parse and convert data types
                return {
                    age: +d.age,
                    sex: d.sex,
                    bmi: +d.bmi,
                    children: +d.children,
                    smoker: d.smoker,
                    region: d.region,
                    charges: +d.charges
                };
            });
            
            console.log(`Successfully loaded ${data.length} records`);
            return data;
            
        } catch (error) {
            console.error('Error loading CSV data:', error);
            throw error;
        }
    },

    /**
     * Validate loaded data
     * @param {Array} data - Data array to validate
     * @returns {boolean} True if data is valid
     */
    validateData(data) {
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.error('Invalid data: Data is empty or not an array');
            return false;
        }

        const requiredFields = ['age', 'sex', 'bmi', 'children', 'smoker', 'region', 'charges'];
        const firstRecord = data[0];
        
        const hasAllFields = requiredFields.every(field => field in firstRecord);
        
        if (!hasAllFields) {
            console.error('Invalid data: Missing required fields');
            return false;
        }

        console.log('Data validation passed');
        return true;
    },

    /**
     * Get data summary statistics
     * @param {Array} data - Data array
     * @returns {Object} Summary statistics
     */
    getSummary(data) {
        return {
            totalRecords: data.length,
            fields: Object.keys(data[0]),
            ageRange: [d3.min(data, d => d.age), d3.max(data, d => d.age)],
            bmiRange: [d3.min(data, d => d.bmi), d3.max(data, d => d.bmi)],
            chargesRange: [d3.min(data, d => d.charges), d3.max(data, d => d.charges)],
            uniqueRegions: [...new Set(data.map(d => d.region))],
            uniqueSexes: [...new Set(data.map(d => d.sex))],
            smokerCounts: {
                yes: data.filter(d => d.smoker === 'yes').length,
                no: data.filter(d => d.smoker === 'no').length
            }
        };
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataLoader;
}
