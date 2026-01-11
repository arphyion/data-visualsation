/**
 * Data Processor Module
 * Handles data transformation and aggregation using D3.js utilities
 */

const DataProcessor = {
    /**
     * Calculate key metrics from the dataset
     * @param {Array} data - Raw data array
     * @returns {Object} Calculated metrics
     */
    calculateMetrics(data) {
        const totalPatients = data.length;
        const avgCharges = d3.mean(data, d => d.charges);
        const avgAge = d3.mean(data, d => d.age);
        const avgBMI = d3.mean(data, d => d.bmi);

        const smokerCount = data.filter(d => d.smoker === 'yes').length;
        const smokerPercentage = (smokerCount / totalPatients) * 100;

        return {
            totalPatients,
            avgCharges: Math.round(avgCharges * 100) / 100,
            avgAge: Math.round(avgAge * 10) / 10,
            avgBMI: Math.round(avgBMI * 10) / 10,
            smokerPercentage: Math.round(smokerPercentage * 10) / 10
        };
    },

    /**
     * Group data by a specific field
     * @param {Array} data - Data array
     * @param {string} field - Field to group by
     * @returns {Map} Grouped data
     */
    groupBy(data, field) {
        return d3.group(data, d => d[field]);
    },

    /**
     * Calculate statistics for a numeric field
     * @param {Array} data - Data array
     * @param {string} field - Numeric field name
     * @returns {Object} Statistics object
     */
    getFieldStats(data, field) {
        const values = data.map(d => d[field]);

        return {
            min: d3.min(values),
            max: d3.max(values),
            mean: d3.mean(values),
            median: d3.median(values),
            sum: d3.sum(values),
            extent: d3.extent(values)
        };
    },

    /**
     * Calculate charges by smoking status
     * @param {Array} data - Data array
     * @returns {Object} Charges breakdown
     */
    getChargesBySmoking(data) {
        const smokers = data.filter(d => d.smoker === 'yes');
        const nonSmokers = data.filter(d => d.smoker === 'no');

        return {
            smokers: {
                count: smokers.length,
                avgCharges: d3.mean(smokers, d => d.charges),
                medianCharges: d3.median(smokers, d => d.charges),
                minCharges: d3.min(smokers, d => d.charges),
                maxCharges: d3.max(smokers, d => d.charges)
            },
            nonSmokers: {
                count: nonSmokers.length,
                avgCharges: d3.mean(nonSmokers, d => d.charges),
                medianCharges: d3.median(nonSmokers, d => d.charges),
                minCharges: d3.min(nonSmokers, d => d.charges),
                maxCharges: d3.max(nonSmokers, d => d.charges)
            }
        };
    },

    /**
     * Calculate charges by region
     * @param {Array} data - Data array
     * @returns {Array} Regional statistics
     */
    getChargesByRegion(data) {
        const grouped = this.groupBy(data, 'region');
        const results = [];

        grouped.forEach((values, region) => {
            results.push({
                region,
                count: values.length,
                avgCharges: d3.mean(values, d => d.charges),
                medianCharges: d3.median(values, d => d.charges)
            });
        });

        return results;
    },

    /**
     * Calculate charges by gender
     * @param {Array} data - Data array
     * @returns {Object} Gender statistics
     */
    getChargesByGender(data) {
        const grouped = this.groupBy(data, 'sex');
        const results = {};

        grouped.forEach((values, sex) => {
            results[sex] = {
                count: values.length,
                percentage: (values.length / data.length) * 100,
                avgCharges: d3.mean(values, d => d.charges),
                medianCharges: d3.median(values, d => d.charges)
            };
        });

        return results;
    },

    /**
     * Calculate charges by number of children
     * @param {Array} data - Data array
     * @returns {Array} Children statistics
     */
    getChargesByChildren(data) {
        const grouped = this.groupBy(data, 'children');
        const results = [];

        grouped.forEach((values, children) => {
            results.push({
                children: +children,
                count: values.length,
                avgCharges: d3.mean(values, d => d.charges),
                medianCharges: d3.median(values, d => d.charges)
            });
        });

        return results.sort((a, b) => a.children - b.children);
    },

    /**
     * Create age cohorts
     * @param {Array} data - Data array
     * @returns {Array} Age cohort statistics
     */
    getAgeCohorts(data) {
        const cohorts = [
            { label: '18-25', min: 18, max: 25 },
            { label: '26-35', min: 26, max: 35 },
            { label: '36-45', min: 36, max: 45 },
            { label: '46-55', min: 46, max: 55 },
            { label: '56-64', min: 56, max: 64 }
        ];

        return cohorts.map(cohort => {
            const cohortData = data.filter(d => d.age >= cohort.min && d.age <= cohort.max);
            const smokers = cohortData.filter(d => d.smoker === 'yes');
            const nonSmokers = cohortData.filter(d => d.smoker === 'no');

            return {
                label: cohort.label,
                min: cohort.min,
                max: cohort.max,
                total: cohortData.length,
                avgCharges: d3.mean(cohortData, d => d.charges),
                smokers: {
                    count: smokers.length,
                    avgCharges: d3.mean(smokers, d => d.charges) || 0
                },
                nonSmokers: {
                    count: nonSmokers.length,
                    avgCharges: d3.mean(nonSmokers, d => d.charges) || 0
                }
            };
        });
    },

    /**
     * Calculate correlation between two numeric fields
     * @param {Array} data - Data array
     * @param {string} field1 - First field name
     * @param {string} field2 - Second field name
     * @returns {number} Correlation coefficient
     */
    calculateCorrelation(data, field1, field2) {
        const n = data.length;
        const x = data.map(d => d[field1]);
        const y = data.map(d => d[field2]);

        const meanX = d3.mean(x);
        const meanY = d3.mean(y);

        const numerator = d3.sum(x.map((xi, i) => (xi - meanX) * (y[i] - meanY)));
        const denomX = Math.sqrt(d3.sum(x.map(xi => Math.pow(xi - meanX, 2))));
        const denomY = Math.sqrt(d3.sum(y.map(yi => Math.pow(yi - meanY, 2))));

        return numerator / (denomX * denomY);
    },

    /**
     * Calculate correlation matrix for numeric fields
     * @param {Array} data - Data array
     * @returns {Array} Correlation matrix
     */
    getCorrelationMatrix(data) {
        const numericFields = ['age', 'bmi', 'children', 'charges'];
        const matrix = [];

        numericFields.forEach(field1 => {
            const row = [];
            numericFields.forEach(field2 => {
                const correlation = this.calculateCorrelation(data, field1, field2);
                row.push({
                    field1,
                    field2,
                    correlation: Math.round(correlation * 100) / 100
                });
            });
            matrix.push(row);
        });

        return matrix;
    },

    /**
     * Filter data based on criteria
     * @param {Array} data - Data array
     * @param {Object} filters - Filter criteria
     * @returns {Array} Filtered data
     */
    filterData(data, filters) {
        return data.filter(d => {
            // Age filter
            if (filters.ageMin !== undefined && d.age < filters.ageMin) return false;
            if (filters.ageMax !== undefined && d.age > filters.ageMax) return false;

            // BMI filter
            if (filters.bmiMin !== undefined && d.bmi < filters.bmiMin) return false;
            if (filters.bmiMax !== undefined && d.bmi > filters.bmiMax) return false;

            // Gender filter
            if (filters.sex && filters.sex.length > 0 && !filters.sex.includes(d.sex)) return false;

            // Smoker filter
            if (filters.smoker && filters.smoker.length > 0 && !filters.smoker.includes(d.smoker)) return false;

            // Region filter
            if (filters.region && filters.region.length > 0 && !filters.region.includes(d.region)) return false;

            // Children filter
            if (filters.children !== undefined && d.children !== filters.children) return false;

            return true;
        });
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataProcessor;
}
