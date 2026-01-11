/**
 * Histogram Chart - BMI Distribution
 * Shows the distribution of BMI values with density curve overlay
 */

class Histogram {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 40, right: 40, bottom: 60, left: 80 },
            bins: 20,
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

    render() {
        const bmiValues = this.data.map(d => d.bmi);

        // Create histogram
        const histogram = d3.histogram()
            .domain(d3.extent(bmiValues))
            .thresholds(this.options.bins);

        const bins = histogram(bmiValues);

        // Scales
        const xScale = d3.scaleLinear()
            .domain(d3.extent(bmiValues))
            .range([0, this.width]);

        const yScale = d3.scaleLinear()
            .domain([0, d3.max(bins, d => d.length)])
            .nice()
            .range([this.height, 0]);

        // Color scale based on frequency
        const colorScale = d3.scaleSequential()
            .domain([0, d3.max(bins, d => d.length)])
            .interpolator(d3.interpolateViridis);

        // Axes
        const xAxis = d3.axisBottom(xScale).ticks(10);
        const yAxis = d3.axisLeft(yScale);

        this.svg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0,${this.height})`)
            .call(xAxis)
            .selectAll('text')
            .style('font-size', '12px');

        this.svg.append('g')
            .attr('class', 'y-axis')
            .call(yAxis)
            .selectAll('text')
            .style('font-size', '12px');

        // Axis labels
        this.svg.append('text')
            .attr('class', 'axis-label')
            .attr('x', this.width / 2)
            .attr('y', this.height + 45)
            .attr('text-anchor', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '600')
            .style('fill', '#e0e0e0')
            .text('Body Mass Index (BMI)');

        this.svg.append('text')
            .attr('class', 'axis-label')
            .attr('transform', 'rotate(-90)')
            .attr('y', -60)
            .attr('x', -this.height / 2)
            .attr('text-anchor', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '600')
            .style('fill', '#e0e0e0')
            .text('Frequency');

        // Chart title
        this.svg.append('text')
            .attr('class', 'chart-title')
            .attr('x', this.width / 2)
            .attr('y', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '16px')
            .style('font-weight', '700')
            .style('fill', '#ffffff')
            .text('BMI Distribution');

        // Draw bars
        this.svg.selectAll('.bar')
            .data(bins)
            .enter()
            .append('rect')
            .attr('class', 'bar')
            .attr('x', d => xScale(d.x0) + 1)
            .attr('width', d => Math.max(0, xScale(d.x1) - xScale(d.x0) - 2))
            .attr('y', d => yScale(d.length))
            .attr('height', d => this.height - yScale(d.length))
            .attr('fill', d => colorScale(d.length))
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 1)
            .style('cursor', 'pointer')
            .on('mouseenter', (event, d) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('opacity', 0.8);

                this.showTooltip(event, d);
            })
            .on('mouseleave', (event) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('opacity', 1);

                this.hideTooltip();
            });

        // Draw density curve
        this.drawDensityCurve(bmiValues, xScale, yScale);

        // Add BMI category markers
        this.addBMIMarkers(xScale);
    }

    drawDensityCurve(values, xScale, yScale) {
        // Simple kernel density estimation
        const kde = this.kernelDensityEstimator(this.kernelEpanechnikov(2), xScale.ticks(50));
        const density = kde(values);

        // Scale density to match histogram height
        const maxDensity = d3.max(density, d => d[1]);
        const maxBinHeight = d3.max(this.svg.selectAll('.bar').data(), d => d.length);
        const densityScale = maxBinHeight / maxDensity;

        const line = d3.line()
            .curve(d3.curveBasis)
            .x(d => xScale(d[0]))
            .y(d => yScale(d[1] * densityScale));

        this.svg.append('path')
            .datum(density)
            .attr('class', 'density-curve')
            .attr('fill', 'none')
            .attr('stroke', '#FFC107')
            .attr('stroke-width', 3)
            .attr('d', line)
            .attr('opacity', 0.8);
    }

    kernelDensityEstimator(kernel, X) {
        return function (V) {
            return X.map(x => [x, d3.mean(V, v => kernel(x - v))]);
        };
    }

    kernelEpanechnikov(k) {
        return function (v) {
            return Math.abs(v /= k) <= 1 ? 0.75 * (1 - v * v) / k : 0;
        };
    }

    addBMIMarkers(xScale) {
        const categories = [
            { value: 18.5, label: 'Underweight', color: '#3498DB' },
            { value: 25, label: 'Normal', color: '#2ECC71' },
            { value: 30, label: 'Overweight', color: '#F39C12' },
            { value: 35, label: 'Obese', color: '#E74C3C' }
        ];

        categories.forEach(cat => {
            if (cat.value >= xScale.domain()[0] && cat.value <= xScale.domain()[1]) {
                this.svg.append('line')
                    .attr('x1', xScale(cat.value))
                    .attr('x2', xScale(cat.value))
                    .attr('y1', 0)
                    .attr('y2', this.height)
                    .attr('stroke', cat.color)
                    .attr('stroke-width', 1)
                    .attr('stroke-dasharray', '3,3')
                    .attr('opacity', 0.4);

                this.svg.append('text')
                    .attr('x', xScale(cat.value))
                    .attr('y', -5)
                    .attr('text-anchor', 'middle')
                    .style('font-size', '10px')
                    .style('fill', cat.color)
                    .style('font-weight', '600')
                    .text(cat.label);
            }
        });
    }

    showTooltip(event, d) {
        const avgBMI = d3.mean(d);
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">BMI Range: ${d.x0.toFixed(1)} - ${d.x1.toFixed(1)}</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">Count:</span>
            <span class="tooltip-value">${d.length} patients</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Percentage:</span>
            <span class="tooltip-value">${((d.length / this.data.length) * 100).toFixed(1)}%</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Avg BMI:</span>
            <span class="tooltip-value">${avgBMI.toFixed(2)}</span>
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
        // Animate bars growing from bottom
        this.svg.selectAll('.bar')
            .attr('y', this.height)
            .attr('height', 0)
            .transition()
            .duration(800)
            .delay((d, i) => i * 30)
            .ease(d3.easeElasticOut.amplitude(1).period(0.5))
            .attr('y', function () { return d3.select(this).attr('y'); })
            .attr('height', function () { return d3.select(this).attr('height'); });

        // Animate density curve
        const densityCurve = this.svg.select('.density-curve');
        const totalLength = densityCurve.node().getTotalLength();

        densityCurve
            .attr('stroke-dasharray', totalLength + ' ' + totalLength)
            .attr('stroke-dashoffset', totalLength)
            .transition()
            .duration(2000)
            .delay(500)
            .ease(d3.easeLinear)
            .attr('stroke-dashoffset', 0);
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
