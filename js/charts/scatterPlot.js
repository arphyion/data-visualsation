/**
 * Scatter Plot Chart - Age vs Medical Charges
 * Interactive scatter plot with regression line, brush selection, and color/size encoding
 */

class ScatterPlot {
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
        this.xScale = null;
        this.yScale = null;

        this.init();
    }

    init() {
        this.setupDimensions();
        this.setupSVG();
        this.setupTooltip();
        this.setupScales();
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

    setupScales() {
        this.xScale = d3.scaleLinear()
            .domain([d3.min(this.data, d => d.age) - 2, d3.max(this.data, d => d.age) + 2])
            .range([0, this.width]);

        this.yScale = d3.scaleLinear()
            .domain([0, d3.max(this.data, d => d.charges) * 1.1])
            .range([this.height, 0]);

        this.sizeScale = d3.scaleSqrt()
            .domain(d3.extent(this.data, d => d.bmi))
            .range([4, 12]);
    }

    calculateRegression() {
        const n = this.data.length;
        const sumX = d3.sum(this.data, d => d.age);
        const sumY = d3.sum(this.data, d => d.charges);
        const sumXY = d3.sum(this.data, d => d.age * d.charges);
        const sumX2 = d3.sum(this.data, d => d.age * d.age);

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        return { slope, intercept };
    }

    render() {
        // Axes
        const xAxis = d3.axisBottom(this.xScale).ticks(8);
        const yAxis = d3.axisLeft(this.yScale)
            .ticks(8)
            .tickFormat(d => `$${(d / 1000).toFixed(0)}k`);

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
            .text('Age (years)');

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
            .text('Age vs Medical Charges');

        // Draw regression line
        const regression = this.calculateRegression();
        const lineData = [
            { x: d3.min(this.data, d => d.age), y: regression.intercept + regression.slope * d3.min(this.data, d => d.age) },
            { x: d3.max(this.data, d => d.age), y: regression.intercept + regression.slope * d3.max(this.data, d => d.age) }
        ];

        this.svg.append('line')
            .attr('class', 'regression-line')
            .attr('x1', this.xScale(lineData[0].x))
            .attr('y1', this.yScale(lineData[0].y))
            .attr('x2', this.xScale(lineData[1].x))
            .attr('y2', this.yScale(lineData[1].y))
            .attr('stroke', '#FFC107')
            .attr('stroke-width', 2)
            .attr('stroke-dasharray', '5,5')
            .attr('opacity', 0.7);

        // Draw data points
        const points = this.svg.selectAll('.data-point')
            .data(this.data)
            .enter()
            .append('circle')
            .attr('class', 'data-point')
            .attr('cx', d => this.xScale(d.age))
            .attr('cy', d => this.yScale(d.charges))
            .attr('r', d => this.sizeScale(d.bmi))
            .attr('fill', d => d.smoker === 'yes' ? this.options.colors.smoker : this.options.colors.nonSmoker)
            .attr('fill-opacity', 0.6)
            .attr('stroke', d => d.smoker === 'yes' ? this.options.colors.smoker : this.options.colors.nonSmoker)
            .attr('stroke-width', 1.5)
            .style('cursor', 'pointer')
            .on('mouseenter', (event, d) => this.showTooltip(event, d))
            .on('mouseleave', () => this.hideTooltip())
            .on('mouseenter.scale', function () {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('r', function () { return parseFloat(d3.select(this).attr('r')) * 1.5; })
                    .attr('fill-opacity', 0.9);
            })
            .on('mouseleave.scale', function () {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('r', function () { return parseFloat(d3.select(this).attr('r')) / 1.5; })
                    .attr('fill-opacity', 0.6);
            });

        // Legend
        this.drawLegend();
    }

    drawLegend() {
        const legend = this.svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${this.width - 150}, 20)`);

        const legendData = [
            { label: 'Smoker', color: this.options.colors.smoker },
            { label: 'Non-Smoker', color: this.options.colors.nonSmoker }
        ];

        legendData.forEach((item, i) => {
            const legendRow = legend.append('g')
                .attr('transform', `translate(0, ${i * 25})`);

            legendRow.append('circle')
                .attr('r', 6)
                .attr('fill', item.color)
                .attr('fill-opacity', 0.6)
                .attr('stroke', item.color)
                .attr('stroke-width', 1.5);

            legendRow.append('text')
                .attr('x', 15)
                .attr('y', 5)
                .style('font-size', '12px')
                .style('fill', '#e0e0e0')
                .text(item.label);
        });

        // Size legend
        legend.append('text')
            .attr('x', 0)
            .attr('y', 70)
            .style('font-size', '11px')
            .style('fill', '#999')
            .text('Size = BMI');
    }

    showTooltip(event, d) {
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">Patient Details</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">Age:</span>
            <span class="tooltip-value">${d.age} years</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Charges:</span>
            <span class="tooltip-value">$${d.charges.toLocaleString()}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">BMI:</span>
            <span class="tooltip-value">${d.bmi.toFixed(1)}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Smoker:</span>
            <span class="tooltip-value" style="color: ${d.smoker === 'yes' ? this.options.colors.smoker : this.options.colors.nonSmoker};">${d.smoker === 'yes' ? 'Yes' : 'No'}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Gender:</span>
            <span class="tooltip-value">${d.sex}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Region:</span>
            <span class="tooltip-value">${d.region}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Children:</span>
            <span class="tooltip-value">${d.children}</span>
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
        // Animate regression line drawing
        const regressionLine = this.svg.select('.regression-line');
        const totalLength = Math.sqrt(
            Math.pow(parseFloat(regressionLine.attr('x2')) - parseFloat(regressionLine.attr('x1')), 2) +
            Math.pow(parseFloat(regressionLine.attr('y2')) - parseFloat(regressionLine.attr('y1')), 2)
        );

        regressionLine
            .attr('stroke-dasharray', totalLength + ' ' + totalLength)
            .attr('stroke-dashoffset', totalLength)
            .transition()
            .duration(1500)
            .delay(500)
            .ease(d3.easeLinear)
            .attr('stroke-dashoffset', 0);

        // Animate points with stagger
        this.svg.selectAll('.data-point')
            .attr('opacity', 0)
            .attr('r', 0)
            .transition()
            .duration(600)
            .delay((d, i) => 300 + (i % 50) * 10)
            .ease(d3.easeBackOut)
            .attr('opacity', 1)
            .attr('r', d => this.sizeScale(d.bmi));
    }

    update(newData) {
        this.data = newData;
        this.svg.selectAll('*').remove();
        this.setupScales();
        this.render();
        this.animate();
    }

    destroy() {
        this.svg.selectAll('*').remove();
        this.tooltip.remove();
    }
}
