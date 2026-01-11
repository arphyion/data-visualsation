/**
 * Stacked Area Chart - Age Cohort Analysis
 * Shows charge distribution across age cohorts, stacked by smoker status
 */

class AreaChart {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 40, right: 40, bottom: 60, left: 60 },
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

    processData() {
        // Group ages into cohorts
        const cohorts = [
            { label: '18-25', min: 18, max: 25 },
            { label: '26-35', min: 26, max: 35 },
            { label: '36-45', min: 36, max: 45 },
            { label: '46-55', min: 46, max: 55 },
            { label: '56-64', min: 56, max: 64 }
        ];

        const cohortData = cohorts.map(c => {
            const inCohort = this.data.filter(d => d.age >= c.min && d.age <= c.max);
            const smokers = inCohort.filter(d => d.smoker === 'yes');
            const nonSmokers = inCohort.filter(d => d.smoker === 'no');

            return {
                cohort: c.label,
                total: d3.sum(inCohort, d => d.charges) / 1000000, // In millions
                smokerTotal: d3.sum(smokers, d => d.charges) / 1000000,
                nonSmokerTotal: d3.sum(nonSmokers, d => d.charges) / 1000000
            };
        });

        return cohortData;
    }

    render() {
        const processedData = this.processData();
        const categories = ['nonSmokerTotal', 'smokerTotal'];

        // Stack data
        const stackedData = d3.stack()
            .keys(categories)
            (processedData);

        // Scales
        this.xScale = d3.scalePoint()
            .domain(processedData.map(d => d.cohort))
            .range([0, this.width]);

        this.yScale = d3.scaleLinear()
            .domain([0, d3.max(stackedData, d => d3.max(d, sc => sc[1])) * 1.1])
            .range([this.height, 0]);

        const color = d3.scaleOrdinal()
            .domain(categories)
            .range([this.options.colors.nonSmoker, this.options.colors.smoker]);

        // Area generator
        const area = d3.area()
            .x(d => this.xScale(d.data.cohort))
            .y0(d => this.yScale(d[0]))
            .y1(d => this.yScale(d[1]))
            .curve(d3.curveMonotoneX);

        // Axes
        const xAxis = d3.axisBottom(this.xScale);
        const yAxis = d3.axisLeft(this.yScale)
            .tickFormat(d => `$${d.toFixed(1)}M`);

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

        // Labels
        this.svg.append('text')
            .attr('class', 'axis-label')
            .attr('x', this.width / 2)
            .attr('y', this.height + 40)
            .attr('text-anchor', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '600')
            .style('fill', '#e0e0e0')
            .text('Age Cohorts');

        this.svg.append('text')
            .attr('class', 'axis-label')
            .attr('transform', 'rotate(-90)')
            .attr('y', -45)
            .attr('x', -this.height / 2)
            .attr('text-anchor', 'middle')
            .style('font-size', '14px')
            .style('font-weight', '600')
            .style('fill', '#e0e0e0')
            .text('Total Charges (Millions)');

        this.svg.append('text')
            .attr('class', 'chart-title')
            .attr('x', this.width / 2)
            .attr('y', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '16px')
            .style('font-weight', '700')
            .style('fill', '#ffffff')
            .text('Total Charges by Age Cohort');

        // Draw areas
        this.svg.selectAll('.layer')
            .data(stackedData)
            .enter()
            .append('path')
            .attr('class', 'layer')
            .attr('d', area)
            .attr('fill', d => color(d.key))
            .attr('fill-opacity', 0.8)
            .on('mouseenter', (event, d) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('fill-opacity', 1.0)
                    .attr('stroke', '#fff')
                    .attr('stroke-width', 1);

                // Since it's an area, precise tooltip on hover is tricky on the area itself.
                // Usually better to show nearest point on x-axis.
                // For simplicity here just showing layer info.
            })
            .on('mouseleave', (event) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('fill-opacity', 0.8)
                    .attr('stroke', 'none');

                this.hideTooltip();
            });

        // Add points for interaction
        // We need to flatten the data to plot points
        // But points are stacked.
        // Iterating keys to place points
        categories.forEach(key => {
            this.svg.selectAll(`.point-${key}`)
                .data(processedData)
                .enter()
                .append('circle')
                .attr('class', `point-${key}`)
                // Calculate y position based on stack
                .attr('cx', d => this.xScale(d.cohort))
                .attr('cy', d => {
                    // Manually recover stack level
                    // smmokers is key 1, on top of nonSmokers key 0
                    let val = d[key];
                    if (key === 'smokerTotal') {
                        val += d['nonSmokerTotal'];
                    }
                    return this.yScale(val);
                })
                .attr('r', 4)
                .attr('fill', '#fff')
                .attr('stroke', color(key))
                .attr('stroke-width', 2)
                .attr('opacity', 0) // Hidden by default, show on hover area perhaps? 
                // Or just show them always as markers
                .attr('opacity', 1)
                .on('mouseenter', (event, d) => {
                    this.showTooltip(event, d.cohort, key, d[key]);
                    d3.select(event.currentTarget).attr('r', 6);
                })
                .on('mouseleave', (event, d) => {
                    this.hideTooltip();
                    d3.select(event.currentTarget).attr('r', 4);
                });
        });
    }

    showTooltip(event, cohort, category, value) {
        const label = category === 'smokerTotal' ? 'Smokers' : 'Non-Smokers';

        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">Cohort: ${cohort}</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">${label}:</span>
            <span class="tooltip-value">$${value.toFixed(2)} M</span>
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
        // Reveal from left to right with clip-path
        const clipId = 'area-clip-' + Math.random().toString(36).substr(2, 9);

        this.svg.append('clipPath')
            .attr('id', clipId)
            .append('rect')
            .attr('width', 0)
            .attr('height', this.height)
            .transition()
            .duration(1500)
            .ease(d3.easeLinear)
            .attr('width', this.width);

        this.svg.selectAll('.layer')
            .attr('clip-path', `url(#${clipId})`);

        this.svg.selectAll('circle')
            .attr('opacity', 0)
            .transition()
            .delay((d, i) => i * 100 + 500)
            .duration(500)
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
