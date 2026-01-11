/**
 * Correlation Heatmap
 * Shows correlations between numeric variables (Age, BMI, Children, Charges)
 */

class Heatmap {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 40, right: 20, bottom: 40, left: 60 },
            colors: ['#3498DB', '#fff', '#E74C3C'], // Negative, Zero, Positive
            ...options
        };

        this.width = 0;
        this.height = 0;
        this.svg = null;
        this.tooltip = null;
        this.xScale = null;
        this.yScale = null;
        this.colorScale = null;

        this.init();
    }

    init() {
        this.setupDimensions();
        this.setupSVG();
        this.setupTooltip();
        this.render();
        this.animate();
    }

    setupDimensions() {
        const containerRect = this.container.node().getBoundingClientRect();
        this.width = containerRect.width - this.options.margin.left - this.options.margin.right;
        this.height = containerRect.height - this.options.margin.top - this.options.margin.bottom;
    }

    setupSVG() {
        this.svg = this.container
            .append('svg')
            .attr('width', this.width + this.options.margin.left + this.options.margin.right)
            .attr('height', this.height + this.options.margin.top + this.options.margin.bottom)
            .append('g')
            .attr('transform', `translate(${this.options.margin.left},${this.options.margin.top})`);
    }

    setupTooltip() {
        this.tooltip = d3.select('body')
            .append('div')
            .attr('class', 'chart-tooltip')
            .style('opacity', 0);
    }

    calculateCorrelations() {
        // Variables to correlate
        const vars = ['age', 'bmi', 'children', 'charges'];
        const correlations = [];

        // Helper to calc pearson correlation
        const getCorrelation = (x, y) => {
            const n = x.length;
            const sumX = d3.sum(x);
            const sumY = d3.sum(y);
            const sumXY = d3.sum(x.map((xi, i) => xi * y[i]));
            const sumX2 = d3.sum(x.map(xi => xi * xi));
            const sumY2 = d3.sum(y.map(yi => yi * yi));

            const numerator = n * sumXY - sumX * sumY;
            const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

            return denominator === 0 ? 0 : numerator / denominator;
        };

        // Calculate matrix
        for (let i = 0; i < vars.length; i++) {
            for (let j = 0; j < vars.length; j++) {
                const v1 = vars[i];
                const v2 = vars[j];

                const x = this.data.map(d => d[v1]);
                const y = this.data.map(d => d[v2]);

                correlations.push({
                    row: v1,
                    col: v2,
                    value: getCorrelation(x, y)
                });
            }
        }

        return { matrix: correlations, vars };
    }

    render() {
        const { matrix, vars } = this.calculateCorrelations();

        // Scales
        this.xScale = d3.scaleBand()
            .range([0, this.width])
            .domain(vars)
            .padding(0.05);

        this.yScale = d3.scaleBand()
            .range([this.height, 0])
            .domain(vars)
            .padding(0.05);

        this.colorScale = d3.scaleLinear()
            .range(this.options.colors)
            .domain([-1, 0, 1]);

        // Labels
        this.svg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0,${this.height})`)
            .call(d3.axisBottom(this.xScale).tickFormat(d => d.charAt(0).toUpperCase() + d.slice(1)))
            .select('.domain').remove();

        this.svg.append('g')
            .attr('class', 'y-axis')
            .call(d3.axisLeft(this.yScale).tickFormat(d => d.charAt(0).toUpperCase() + d.slice(1)))
            .select('.domain').remove();

        // Chart Title
        this.svg.append('text')
            .attr('class', 'chart-title')
            .attr('x', this.width / 2)
            .attr('y', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '16px')
            .style('font-weight', '700')
            .style('fill', '#ffffff')
            .text('Feature Correlation Heatmap');

        // Draw squares
        this.svg.selectAll('.heatmap-cell')
            .data(matrix)
            .enter()
            .append('rect')
            .attr('class', 'heatmap-cell')
            .attr('x', d => this.xScale(d.col))
            .attr('y', d => this.yScale(d.row))
            .attr('width', this.xScale.bandwidth())
            .attr('height', this.yScale.bandwidth())
            .style('fill', d => this.colorScale(d.value))
            .style('stroke', '#1a1a2e')
            .style('stroke-width', 2)
            .on('mouseenter', (event, d) => {
                d3.select(event.currentTarget)
                    .style('stroke', '#fff')
                    .style('stroke-width', 2);
                this.showTooltip(event, d);
            })
            .on('mouseleave', (event) => {
                d3.select(event.currentTarget)
                    .style('stroke', '#1a1a2e')
                    .style('stroke-width', 2);
                this.hideTooltip();
            });

        // Add value labels
        this.svg.selectAll('.cell-label')
            .data(matrix)
            .enter()
            .append('text')
            .attr('class', 'cell-label')
            .attr('x', d => this.xScale(d.col) + this.xScale.bandwidth() / 2)
            .attr('y', d => this.yScale(d.row) + this.yScale.bandwidth() / 2)
            .attr('dy', '.35em')
            .attr('text-anchor', 'middle')
            .text(d => d.value.toFixed(2))
            .style('fill', d => Math.abs(d.value) > 0.5 ? '#1a1a2e' : '#fff')
            .style('font-size', '12px')
            .style('font-weight', 'bold')
            .style('pointer-events', 'none');
    }

    showTooltip(event, d) {
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">Correlation</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">${d.row} vs ${d.col}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Value:</span>
            <span class="tooltip-value">${d.value.toFixed(3)}</span>
          </div>
        </div>
      `)
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY - 15) + 'px');
    }

    hideTooltip() {
        this.tooltip
            .transition()
            .duration(200)
            .style('opacity', 0);
    }

    animate() {
        // Fade in cells
        this.svg.selectAll('.heatmap-cell')
            .attr('opacity', 0)
            .transition()
            .duration(800)
            .delay((d, i) => i * 50)
            .attr('opacity', 1);

        this.svg.selectAll('.cell-label')
            .attr('opacity', 0)
            .transition()
            .duration(800)
            .delay((d, i) => i * 50 + 200)
            .attr('opacity', 1);
    }

    update(newData) {
        this.data = newData;
        this.svg.selectAll('*').remove();
        this.render();
        this.animate();
    }

    destroy() {
        this.svg.selectAll('*').remove();
        this.tooltip.remove();
    }
}
