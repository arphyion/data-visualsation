/**
 * Radial Chart - Regional Charges Comparison
 * Circular bar chart comparing average charges across different regions
 */

class RadialChart {
    constructor(containerId, data, options = {}) {
        this.container = d3.select(containerId);
        this.data = data;
        this.options = {
            margin: { top: 40, right: 40, bottom: 40, left: 40 },
            colors: {
                'southwest': '#3498DB',
                'southeast': '#E74C3C',
                'northwest': '#F39C12',
                'northeast': '#1ABC9C'
            },
            ...options
        };

        this.width = 0;
        this.height = 0;
        this.innerRadius = 0;
        this.outerRadius = 0;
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
        // Use the smaller dimension to ensure it fits
        const radius = Math.min(this.width, this.height) / 2 - Math.max(this.options.margin.top, this.options.margin.right);
        this.innerRadius = 40; // Empty center
        this.outerRadius = radius;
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

    processData() {
        // Calculate average charge per region
        const regionalData = Array.from(d3.group(this.data, d => d.region), ([key, value]) => ({
            region: key,
            avgCharge: d3.mean(value, d => d.charges),
            count: value.length,
            smokerPct: d3.mean(value, d => d.smoker === 'yes' ? 1 : 0) * 100
        }));

        return regionalData.sort((a, b) => b.avgCharge - a.avgCharge);
    }

    render() {
        const processedData = this.processData();

        // Scales
        const x = d3.scaleBand()
            .range([0, 2 * Math.PI])
            .align(0)
            .domain(processedData.map(d => d.region));

        const y = d3.scaleLinear()
            .range([this.innerRadius, this.outerRadius])
            .domain([0, d3.max(processedData, d => d.avgCharge)]);

        // Chart title (in center)
        this.svg.append('text')
            .attr('class', 'chart-title-center')
            .attr('text-anchor', 'middle')
            .attr('dy', '-0.5em')
            .style('font-size', '12px')
            .style('fill', '#aaa')
            .text('Regional');

        this.svg.append('text')
            .attr('class', 'chart-title-center')
            .attr('text-anchor', 'middle')
            .attr('dy', '1em')
            .style('font-size', '14px')
            .style('font-weight', 'bold')
            .style('fill', '#fff')
            .text('Comparison');

        // Add bars
        this.svg.append('g')
            .selectAll('path')
            .data(processedData)
            .join('path')
            .attr('class', 'radial-bar')
            .attr('fill', d => this.options.colors[d.region] || '#ccc')
            .attr('d', d3.arc()
                .innerRadius(this.innerRadius)
                .outerRadius(d => y(d.avgCharge))
                .startAngle(d => x(d.region))
                .endAngle(d => x(d.region) + x.bandwidth())
                .padAngle(0.05)
                .padRadius(this.innerRadius))
            .on('mouseenter', (event, d) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('opacity', 0.8)
                    .attr('transform', 'scale(1.05)'); // Mild zoom effect

                this.showTooltip(event, d);
            })
            .on('mouseleave', (event) => {
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr('opacity', 1)
                    .attr('transform', 'scale(1)');

                this.hideTooltip();
            });

        // Add labels
        this.svg.append('g')
            .selectAll('g')
            .data(processedData)
            .join('g')
            .attr('text-anchor', function (d) { return (x(d.region) + x.bandwidth() / 2 + Math.PI) % (2 * Math.PI) < Math.PI ? 'end' : 'start'; })
            .attr('transform', d => {
                const rotationAngle = ((x(d.region) + x.bandwidth() / 2) * 180 / Math.PI - 90);
                const radius = y(d.avgCharge) + 10;
                return `rotate(${rotationAngle}) translate(${radius},0) ${rotationAngle > 90 || rotationAngle < -90 ? 'rotate(180)' : ''}`;
            })
            .append('text')
            .text(d => d.region)
            .style('font-size', '11px')
            .style('font-weight', 'bold')
            .style('fill', '#ddd')
            .attr('alignment-baseline', 'middle');
    }

    showTooltip(event, d) {
        this.tooltip
            .style('opacity', 1)
            .html(`
        <div class="tooltip-title">${d.region.toUpperCase()}</div>
        <div class="tooltip-content">
          <div class="tooltip-row">
            <span class="tooltip-label">Avg Charge:</span>
            <span class="tooltip-value">$${d.avgCharge.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
          </div>
          <div class="tooltip-row">
            <span class="tooltip-label">Smokers:</span>
            <span class="tooltip-value">${d.smokerPct.toFixed(1)}%</span>
          </div>
           <div class="tooltip-row">
            <span class="tooltip-label">Patients:</span>
            <span class="tooltip-value">${d.count}</span>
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
        // Radial scale requires a custom tween or just simple opacity/scale fade in
        // Since arc tweening is complex, we'll use a scale/fade entrance

        this.svg.selectAll('.radial-bar')
            .attr('opacity', 0)
            .style('transform', 'scale(0)')
            .transition()
            .duration(1000)
            .delay((d, i) => i * 150)
            .ease(d3.easeBackOut.overshoot(1.7))
            .attr('opacity', 1)
            .style('transform', 'scale(1)');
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
