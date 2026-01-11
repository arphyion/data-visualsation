/**
 * Box Plot Chart - Smoking Impact on Medical Charges
 * Shows the dramatic difference in charges between smokers and non-smokers
 */

class BoxPlot {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 40, right: 40, bottom: 60, left: 80 },
            colors: {
                smoker: '#E74C3C',
                nonSmoker: '#3498DB'
            },
            ...options
        };

        this.width = 0;
        this.height = 0;
        this.svg = null;
        this.tooltip = null;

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

    calculateBoxPlotStats(values) {
        const sorted = values.sort(d3.ascending);
        const q1 = d3.quantile(sorted, 0.25);
        const median = d3.quantile(sorted, 0.5);
        const q3 = d3.quantile(sorted, 0.75);
        const iqr = q3 - q1;
        const min = Math.max(d3.min(sorted), q1 - 1.5 * iqr);
        const max = Math.min(d3.max(sorted), q3 + 1.5 * iqr);

        // Find outliers
        const outliers = sorted.filter(v => v < min || v > max);

        return { q1, median, q3, min, max, outliers, mean: d3.mean(values) };
    }

    render() {
        // Group data by smoking status
        const smokerData = this.data.filter(d => d.smoker === 'yes').map(d => d.charges);
        const nonSmokerData = this.data.filter(d => d.smoker === 'no').map(d => d.charges);

        const smokerStats = this.calculateBoxPlotStats(smokerData);
        const nonSmokerStats = this.calculateBoxPlotStats(nonSmokerData);

        // Scales
        const xScale = d3.scaleBand()
            .domain(['Non-Smoker', 'Smoker'])
            .range([0, this.width])
            .padding(0.3);

        const yScale = d3.scaleLinear()
            .domain([0, d3.max([...smokerData, ...nonSmokerData])])
            .nice()
            .range([this.height, 0]);

        // Axes
        const xAxis = d3.axisBottom(xScale);
        const yAxis = d3.axisLeft(yScale)
            .tickFormat(d => `$${(d / 1000).toFixed(0)}k`);

        this.svg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0,${this.height})`)
            .call(xAxis)
            .selectAll('text')
            .style('font-size', '14px')
            .style('font-weight', '500');

        this.svg.append('g')
            .attr('class', 'y-axis')
            .call(yAxis)
            .selectAll('text')
            .style('font-size', '12px');

        // Y-axis label
        this.svg.append('text')
            .attr('class', 'axis-label')
            .attr('transform', 'rotate(-90)')
            .attr('y', -60)
            .attr('x', -this.height / 2)
            .attr('text-anchor', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '600')
            .style('fill', '#e0e0e0')
            .text('Medical Charges');

        // Chart title
        this.svg.append('text')
            .attr('class', 'chart-title')
            .attr('x', this.width / 2)
            .attr('y', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '16px')
            .style('font-weight', '700')
            .style('fill', '#ffffff')
            .text('Impact of Smoking on Medical Charges');

        // Draw box plots
        this.drawBoxPlot('Non-Smoker', nonSmokerStats, xScale, yScale, this.options.colors.nonSmoker);
        this.drawBoxPlot('Smoker', smokerStats, xScale, yScale, this.options.colors.smoker);
    }

    drawBoxPlot(label, stats, xScale, yScale, color) {
        const boxWidth = xScale.bandwidth();
        const center = xScale(label) + boxWidth / 2;
        const boxLeft = center - boxWidth * 0.3;
        const boxRight = center + boxWidth * 0.3;

        const g = this.svg.append('g')
            .attr('class', `box-plot box-plot-${label.toLowerCase().replace('-', '')}`);

        // Vertical line (min to max)
        g.append('line')
            .attr('class', 'whisker')
            .attr('x1', center)
            .attr('x2', center)
            .attr('y1', yScale(stats.min))
            .attr('y2', yScale(stats.max))
            .attr('stroke', color)
            .attr('stroke-width', 2)
            .attr('opacity', 0.6);

        // Min line
        g.append('line')
            .attr('class', 'whisker-cap')
            .attr('x1', boxLeft)
            .attr('x2', boxRight)
            .attr('y1', yScale(stats.min))
            .attr('y2', yScale(stats.min))
            .attr('stroke', color)
            .attr('stroke-width', 2);

        // Max line
        g.append('line')
            .attr('class', 'whisker-cap')
            .attr('x1', boxLeft)
            .attr('x2', boxRight)
            .attr('y1', yScale(stats.max))
            .attr('y2', yScale(stats.max))
            .attr('stroke', color)
            .attr('stroke-width', 2);

        // Box (Q1 to Q3)
        g.append('rect')
            .attr('class', 'box')
            .attr('x', boxLeft)
            .attr('y', yScale(stats.q3))
            .attr('width', boxRight - boxLeft)
            .attr('height', yScale(stats.q1) - yScale(stats.q3))
            .attr('fill', color)
            .attr('fill-opacity', 0.3)
            .attr('stroke', color)
            .attr('stroke-width', 2)
            .style('cursor', 'pointer')
            .on('mouseenter', (event) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('fill-opacity', 0.5);

                this.showTooltip(event, stats, label);
            })
            .on('mouseleave', (event) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('fill-opacity', 0.3);

                this.hideTooltip();
            });

        // Median line
        g.append('line')
            .attr('class', 'median')
            .attr('x1', boxLeft)
            .attr('x2', boxRight)
            .attr('y1', yScale(stats.median))
            .attr('y2', yScale(stats.median))
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 3);

        // Mean marker (diamond)
        g.append('path')
            .attr('class', 'mean')
            .attr('d', d3.symbol().type(d3.symbolDiamond).size(100))
            .attr('transform', `translate(${center},${yScale(stats.mean)})`)
            .attr('fill', '#FFC107')
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 2);

        // Outliers
        stats.outliers.forEach(outlier => {
            g.append('circle')
                .attr('class', 'outlier')
                .attr('cx', center + (Math.random() - 0.5) * 20)
                .attr('cy', yScale(outlier))
                .attr('r', 3)
                .attr('fill', color)
                .attr('opacity', 0.6);
        });
    }

    showTooltip(event, stats, label) {
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">${label}</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">Max:</span>
            <span class="tooltip-value">$${stats.max.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Q3:</span>
            <span class="tooltip-value">$${stats.q3.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Median:</span>
            <span class="tooltip-value">$${stats.median.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Mean:</span>
            <span class="tooltip-value" style="color: #FFC107;">$${stats.mean.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Q1:</span>
            <span class="tooltip-value">$${stats.q1.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Min:</span>
            <span class="tooltip-value">$${stats.min.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Outliers:</span>
            <span class="tooltip-value">${stats.outliers.length}</span>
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
        // Animate boxes growing from bottom
        this.svg.selectAll('.box')
            .attr('y', this.height)
            .attr('height', 0)
            .transition()
            .duration(1000)
            .delay(300)
            .ease(d3.easeElasticOut)
            .attr('y', function () { return d3.select(this).attr('y'); })
            .attr('height', function () { return d3.select(this).attr('height'); });

        // Animate whiskers
        this.svg.selectAll('.whisker, .whisker-cap, .median')
            .attr('opacity', 0)
            .transition()
            .duration(800)
            .delay(500)
            .attr('opacity', 1);

        // Animate outliers
        this.svg.selectAll('.outlier')
            .attr('r', 0)
            .transition()
            .duration(600)
            .delay((d, i) => 800 + i * 50)
            .attr('r', 3);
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
