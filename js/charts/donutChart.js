/**
 * Donut Chart - Gender Distribution
 * Animated donut chart showing male vs female distribution
 */

class DonutChart {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 20, right: 20, bottom: 20, left: 20 },
            colors: {
                male: '#9B59B6',
                female: '#E91E63'
            },
            ...options
        };

        this.width = 0;
        this.height = 0;
        this.radius = 0;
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
        this.width = containerRect.width;
        this.height = containerRect.height;
        this.radius = Math.min(this.width, this.height) / 2 - Math.max(this.options.margin.top, this.options.margin.right);
    }

    setupSVG() {
        this.svg = this.container
            .append('svg')
            .attr('width', this.width)
            .attr('height', this.height)
            .append('g')
            .attr('transform', `translate(${this.width / 2},${this.height / 2})`);
    }

    setupTooltip() {
        this.tooltip = d3.select('body')
            .append('div')
            .attr('class', 'chart-tooltip')
            .style('opacity', 0);
    }

    render() {
        // Process data
        const genderData = Array.from(d3.group(this.data, d => d.sex), ([key, value]) => ({
            gender: key,
            count: value.length,
            percentage: (value.length / this.data.length) * 100
        }));

        const color = d3.scaleOrdinal()
            .domain(['male', 'female'])
            .range([this.options.colors.male, this.options.colors.female]);

        const pie = d3.pie()
            .value(d => d.count)
            .sort(null)
            .padAngle(0.03);

        // Initial arc for animation (start angle = end angle)
        const arc = d3.arc()
            .innerRadius(this.radius * 0.6)
            .outerRadius(this.radius);

        const arcHover = d3.arc()
            .innerRadius(this.radius * 0.6)
            .outerRadius(this.radius * 1.05);

        // Draw slices
        const path = this.svg.selectAll('path')
            .data(pie(genderData))
            .enter()
            .append('path')
            .attr('class', 'slice')
            .attr('fill', d => color(d.data.gender))
            .attr('d', arc)
            .attr('stroke', '#1a1a2e')
            .style('stroke-width', '2px')
            .style('cursor', 'pointer')
            .each(function (d) { this._current = d; }) // Store the initial angles
            .on('mouseenter', (event, d) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('d', arcHover);

                this.showTooltip(event, d.data);

                // Update center text
                this.svg.select('.center-text-label').text(d.data.gender.toUpperCase());
                this.svg.select('.center-text-value').text(`${d.data.percentage.toFixed(1)}%`);
            })
            .on('mouseleave', (event, d) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('d', arc);

                this.hideTooltip();

                // Reset center text
                this.svg.select('.center-text-label').text('TOTAL');
                this.svg.select('.center-text-value').text(this.data.length);
            });

        // Add center text
        const centerGroup = this.svg.append('g')
            .attr('class', 'center-text')
            .style('pointer-events', 'none');

        centerGroup.append('text')
            .attr('class', 'center-text-label')
            .attr('text-anchor', 'middle')
            .attr('dy', '-0.5em')
            .style('font-size', '12px')
            .style('fill', '#aaa')
            .text('TOTAL');

        centerGroup.append('text')
            .attr('class', 'center-text-value')
            .attr('text-anchor', 'middle')
            .attr('dy', '1em')
            .style('font-size', '18px')
            .style('font-weight', 'bold')
            .style('fill', '#fff')
            .text(this.data.length);
    }

    showTooltip(event, d) {
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">${d.gender.toUpperCase()}</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">Count:</span>
            <span class="tooltip-value">${d.count}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Percentage:</span>
            <span class="tooltip-value">${d.percentage.toFixed(1)}%</span>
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
        // Animate slices drawing clockwise
        this.svg.selectAll('path')
            .transition()
            .duration(1000)
            .attrTween('d', (d) => {
                const i = d3.interpolate(d.startAngle + 0.1, d.endAngle);
                return (t) => {
                    d.endAngle = i(t);
                    return d3.arc()
                        .innerRadius(this.radius * 0.6)
                        .outerRadius(this.radius)(d);
                };
            });

        // Simple fade in for now since interpolation is tricky on empty start
        this.svg.selectAll('path')
            .attr('opacity', 0)
            .transition()
            .duration(800)
            .delay((d, i) => i * 200)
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
